import * as T from "three";
import type {BeamBlock,obstacles,Pose} from "./plan";
import {fogLayout,lampLayout,type BeamMode} from "./fleet/lamps";
import type {RoadModel} from "./fleet/specs";

const width=256;
export const normalSpread=.54,wideSpread=.88;
const narrowSlope=Math.tan(normalSpread),wideSlope=Math.tan(wideSpread);

// A shallow ray catches the faces of rough stones even where the smooth
// surface normal gives almost no diffuse response. Fade through tangency
// at a crest, and fall away more gently off axis than the raised lenses.
// Use the filtered, already wet-darkened stone colour and this lamp only.
export const aggregateScatter=`
  float incidence=max(0.,dot(geometryNormal,directLight.direction));
  float grazing=smoothstep(0.,.014,incidence)/(1.+5.*incidence);
  vec3 scatter=aggregate*directLight.color*(grazing/(1.+43.*axis));
  totalEmissiveRadiance+=scatter/(1.+2.*scatter);
`;

// Ground receivers only. Each channel holds the first solid along a fan
// of horizontal rays, in eighths of a metre. No extra scene render.
// Three sorts mapped spots first, preserving right, left, fog R, fog L.
// Other materials still use the center ray. For pavement, restore the
// near field past a clipped projector, including its optical pattern.
const lighting=T.ShaderChunk.lights_fragment_begin
.replace("spotLight = spotLights[ i ];",`
  spotLight = spotLights[ i ];
  #if NUM_SPOT_LIGHT_SHADOWS == 0 && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_MAPS && UNROLLED_LOOP_INDEX < 4
    spotLight.distance = max(spotLight.distance, roadReach[UNROLLED_LOOP_INDEX]);
  #endif`)
.replace("inSpotLightMap = all(",`
  #if NUM_SPOT_LIGHT_SHADOWS == 0 && SPOT_LIGHT_MAP_INDEX < 4
    if ( roadReach[SPOT_LIGHT_MAP_INDEX] > 0. && vSpotLightCoord[ i ].w > 0. )
      spotLightCoord.z = min(spotLightCoord.z, .999);
  #endif
  inSpotLightMap = all(`)
.replace("#undef SPOT_LIGHT_MAP_INDEX",`
  #if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS ) && ( SPOT_LIGHT_MAP_INDEX < 4 )
    if ( roadShadeActive && inSpotLightMap && directLight.visible ) {
      float first = texture2D(roadDepth,vec2(spotLightCoord.x,.5))[SPOT_LIGHT_MAP_INDEX] * 31.875;
      float distanceM = vSpotLightCoord[ i ].w * roadUnit;
      float blocked = smoothstep(first+.06,first+.55,distanceM);
      directLight.color *= 1. - blocked * (1. - smoothstep(18.,26.,first));
    }
    #ifdef STREET_RETROREFLECTION
      // Each lamp contributes only after its own depth test. Return most
      // light near the source direction, less to a high or offset camera.
      if ( inSpotLightMap && directLight.visible ) {
        float axis = max(0.,1.-dot(geometryViewDir,directLight.direction));
        vec3 returnLight = directLight.color * roadReturn / (1.+115.*axis);
        totalEmissiveRadiance += returnLight / (1.+returnLight*.42);
        #ifdef ROAD_AGGREGATE
          ${aggregateScatter}
        #endif
      }
    #endif
  #endif
  #undef SPOT_LIGHT_MAP_INDEX`);

export function trafficShadows() {
  const pixels=new Uint8Array(width*4);
  const map=new T.DataTexture(pixels,width,1);
  map.magFilter=map.minFilter=T.LinearFilter;
  const active={value:false},unit={value:1},reach={value:new T.Vector4(0,0,0,0)};
  let eye:Pose, fx=0,fz=0,fore=0,half=0,low=0,offset=0,frontY=0,fogY=0,enabled=false;
  function begin(driver:Pose,scale:number,kind?:RoadModel,mode?:BeamMode,
    solids?:Pick<ReturnType<typeof obstacles>,"forEachBeamBlock">) {
    enabled=!!kind;
    active.value=false;
    reach.value.setScalar(0);
    if(!kind)return;
    eye=driver;
    unit.value=1/scale;
    fx=-Math.cos(driver.heading);
    fz=-Math.sin(driver.heading);
    const lamp=lampLayout(kind);
    fore=lamp.front;
    half=lamp.frontZ;
    frontY=driver.height+lamp.frontY;
    const fog=mode==="fog" && fogLayout(kind);
    low=fog ? fog.front:0;
    offset=fog ? fog.z:0;
    fogY=fog ? driver.height+fog.y:0;
    pixels.fill(255);
    // A 26 m fan plus the bumper offset fits inside 35 m even on a
    // diagonal. Fog lamps are wider but their throw is only 17 m.
    solids?.forEachBeamBlock(eye.x,eye.z,35,fixed);
    if(active.value)for(let i=0;i<(low ? 4:2);i++) {
      // Extend only a projector whose axis is covered by this fan.
      // A moving car added later must never extend a wall-clipped light.
      const mid=width*2+i;
      if(pixels[mid]<255 || pixels[mid-4]<255)reach.value.setComponent(i,(i<2 ? 25:17)*scale);
    }
  }
  // Intersect the visible edges of a rotated body with each lamp's fan.
  // Clip an edge crossing the bumper plane before projecting its ends.
  function edge(index:number,slope:number,a:number,b:number,c:number,d:number) {
    if(a<=.01 && c<=.01)return;
    if(a<=.01) {b+=(d-b)*(.01-a)/(c-a);a=.01;}
    if(c<=.01) {d+=(b-d)*(.01-c)/(a-c);c=.01;}
    const x1=b/a,x2=d/c,step=2*slope/width;
    const start=Math.max(0,Math.ceil((Math.min(x1,x2)+slope)/step-.5));
    const end=Math.min(width,Math.floor((Math.max(x1,x2)+slope)/step+.5));
    if(start>=end)return;
    const cross=a*d-b*c;
    for(let j=start;j<end;j++){
      const ray=(j+.5)*step-slope;
      const depth=cross/(d-b-ray*(c-a));
      if(depth>0 && depth<26){
        const p=4*j+index;
        pixels[p]=Math.min(pixels[p],Math.round(depth*8));
        active.value=true;
      }
    }
  }
  function cast(index:number,slope:number,x:number,z:number,u:number,v:number,w:number,h:number) {
    // Only the faces visible from the light can be nearest.
    const a=x*u+z*v>0 ? -1:1,b=x*w+z*h>0 ? -1:1;
    const p=x+a*u+b*w,q=z+a*v+b*h;
    edge(index,slope,p,q,p-2*a*u,q-2*a*v);
    edge(index,slope,p,q,p-2*b*w,q-2*b*h);
  }
  function fixed(b:BeamBlock) {
    const base=b.clearance??b.base;
    const main=frontY>=base && frontY<=b.height;
    const fog=low && fogY>=base && fogY<=b.height;
    if(!main && !fog)return;
    const dx=b.x-eye.x,dz=b.z-eye.z;
    const along=dx*fx+dz*fz,right=dz*fx-dx*fz;
    const u=-fx*b.length/2,v=fz*b.length/2,w=-fz*b.width/2,h=-fx*b.width/2;
    if(along+Math.abs(u)+Math.abs(w)<Math.min(fore,low||fore))return;
    if(main) {
      cast(0,narrowSlope,along-fore,right-half,u,v,w,h);
      cast(1,narrowSlope,along-fore,right+half,u,v,w,h);
    }
    if(fog) {
      cast(2,wideSlope,along-low,right-offset,u,v,w,h);
      cast(3,wideSlope,along-low,right+offset,u,v,w,h);
    }
  }
  function add(x:number,z:number,yaw:number,length:number,breadth:number,floor=0) {
    if(!enabled || Math.abs(floor-eye.height)>.85)return;
    const dx=x-eye.x,dz=z-eye.z;
    const along=dx*fx+dz*fz,right=dz*fx-dx*fz;
    if(along<-3 || along>33 || Math.abs(right)>Math.max(0,along)*(low ? wideSlope:narrowSlope)+6)return;
    const a=yaw-eye.heading,c=Math.cos(a),s=Math.sin(a);
    const u=c*length/2,v=s*length/2,w=-s*breadth/2,h=c*breadth/2;
    cast(0,narrowSlope,along-fore,right-half,u,v,w,h);
    cast(1,narrowSlope,along-fore,right+half,u,v,w,h);
    if(low){
      cast(2,wideSlope,along-low,right-offset,u,v,w,h);
      cast(3,wideSlope,along-low,right+offset,u,v,w,h);
    }
  }
  function apply(shader:Parameters<T.Material["onBeforeCompile"]>[0]) {
    shader.uniforms.roadShadeActive=active;
    shader.uniforms.roadReach=reach;
    shader.uniforms.roadDepth={value:map};
    shader.uniforms.roadUnit=unit;
    shader.fragmentShader="uniform sampler2D roadDepth; uniform bool roadShadeActive; uniform float roadUnit; uniform vec4 roadReach;\n"+
      shader.fragmentShader.replace("#include <lights_fragment_begin>",lighting);
  }
  return {map,begin,add,apply,get enabled(){return enabled;},
    upload(){if(active.value)map.needsUpdate=true;}};
}
