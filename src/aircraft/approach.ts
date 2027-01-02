import {SceneShader} from "../SceneShader";
import * as T from "three";
import { pavedHalfWidth,stopway,strip } from "./flight";
import {southPath,standArc,standPath,standWidth,throat,wideStand} from "./alderStand";
import { arrivalExit,elbow,exits,jetStand,returnLane,taxi } from "./taxiways";
import type { WeatherFront } from "../city/weather/conditions";

// One fixed set of four units, shared by the Skyhawk and 738.
// Keep the outer unit clear of the parallel taxiway on the 18 end.
// The optical center projects 14.5 cm beyond the case. A nearly flush
// billboard can lose samples against the housing as the camera pitches.
export const alderPapi={station:325,offset:.48,height:.48,inset:10,spacing:8,
  angles:[2.5,2+5/6,3+1/6,3.5]};
const rad=Math.PI/180;
export const thresholds=[
  {x:strip.start,approach:1,number:36},
  {x:strip.end,approach:-1,number:18},
] as const;

// The fourth optical parameter is the lamp family, or the display slot
// within a PAPI bar for units with a positive transition angle.
const edge=1,threshold=2,center=3,touchdown=4,identifier=5;
const foot=.3048;
const caution=Math.min(2000*foot,(strip.start-strip.end)/2);

export function approachLights(world:T.Group,lamps:{value:number},front?:WeatherFront) {
  const optics:T.Matrix4[]=[], cases:T.Matrix4[]=[], colors:T.Color[]=[];
  const params:number[]=[];
  const warm="#fff4d3", red="#ff1720";
  function lens(x:number,y:number,z:number,color:string,r:number,side=0,angle=0,slot=0) {
    optics.push(new T.Matrix4().makeTranslation(x,y,z));
    colors.push(new T.Color(color));
    params.push(r,side,Math.tan(rad*angle),slot);
  }
  for(const s of [-1,1]) {
    for(let x=strip.start-10;x>strip.end;x-=60) {
      if(s<0 && (Math.abs(x-wideStand.x)<throat || exits.some(e=>Math.abs(e.x-x)<taxi.halfWidth)))continue;
      lens(x,.3,s*(strip.halfWidth+.4),warm,.15,0,0,edge);
      cases.push(new T.Matrix4().makeScale(.21,.22,.21).setPosition(x,.11,s*(strip.halfWidth+.4)));
    }
    for(const {x} of exits){
      const limit=x===arrivalExit.x ? returnLane.cz:taxi.apron;
      for(let z=-pavedHalfWidth-1;z>limit+1;z-=5.8)
        lens(x+s*taxi.halfWidth,.12,z,"#289cff",.117);
    }
    // Blue edges follow the two radii independently. A closer spacing
    // on the outside of the bend makes it readable in rain.
    for(let i=0;i<=4;i++){
      const {x,z}=elbow(Math.PI*i/8,s*taxi.halfWidth);
      lens(x,.12,z,"#289cff",.112);
    }
    for(let x=returnLane.cx+24;x<taxi.minX;x+=24)
      lens(x,.11,taxi.parallel+s*taxi.halfWidth,"#289cff",.106);
    for(let x=-12;x>=-576;x-=18) {
      if(s>0 && exits.some(e=>Math.abs(x-e.x)<taxi.halfWidth+1)) continue;
      lens(x,.11,-82+s*33,"#2796ff",.092);
    }
    for(let u=pavedHalfWidth+1;u<wideStand.end;u+=12)
      lens(wideStand.x+s*standWidth(u),.11,-u,"#289cff",.113);
  }
  // Alternating lead-off lights end at the holding position. Green
  // centerline lights then guide the pilot past B to the J1 turn.
  const green="#30ef94";
  for(let d=6;d<standArc+wideStand.stop-wideStand.radius-7;d+=6){
    const {u,v}=standPath(d);
    lens(v,.032,-u,u<wideStand.hold && d%12===0 ? "#ffcd4d":green,.095);
    if(v-wideStand.x>1)lens(southPath(d).v,.032,-u,green,.095);
  }
  for(let i=0,z=-strip.halfWidth-1;z>returnLane.cz+1;i++,z-=5.5)
    lens(arrivalExit.x,.031,z,z>=taxi.hold && i%2===0 ? "#ffcd4d":green,.09);
  for(let i=0;i<=4;i++){
    const {x,z}=elbow(Math.PI*i/8);
    lens(x,.031,z,green,.092);
  }
  const steps=Math.ceil((jetStand.x-taxi.radius-returnLane.cx)/15);
  for(let i=1;i<=steps;i++)
    lens(returnLane.cx+(jetStand.x-taxi.radius-returnLane.cx)*i/steps,.031,taxi.parallel,green,.087);
  for(let i=1;i<=4;i++){
    const a=Math.PI*i/8;
    lens(jetStand.x-taxi.radius*(1-Math.sin(a)),.031,
      taxi.parallel-taxi.radius*(1-Math.cos(a)),green,.086);
  }
  for(const {x,approach:s} of thresholds) {
    // Flush red stopway lights face a departing pilot only. No second
    // green threshold or extension to the centreline on short final.
    const limit=s>0 ? stopway.south:stopway.north;
    for(let z=-strip.halfWidth;z<=strip.halfWidth;z+=3)
      lens(limit,.052,z,red,.115,-s,0,threshold);
    for(let d=15;d<Math.abs(limit-x)-5;d+=15)for(const side of [-1,1])
      lens(x+s*d,.052,side*strip.halfWidth,red,.115,-s,0,threshold);
    for(let z=-strip.halfWidth;z<=strip.halfWidth;z+=3) {
      lens(x-s,.084,z,"#23ff9b",.138,s,0,threshold);
      lens(x-s,.084,z,red,.138,-s,0,threshold);
    }
    // Streets cross the extended centreline beyond both ends. A pair of
    // directional REIL units identifies each end inside the field boundary.
    for(const side of [-1,1]){
      const z=side*(strip.halfWidth+40*foot);
      cases.push(new T.Matrix4().makeScale(.5,.56,.65).setPosition(x-s,.28,z));
      lens(x-s+s*.26,.43,z,"#f6fbff",.24,s,0,identifier);

      // Three flush fixtures per bar, at 100 ft intervals. Stop at
      // midfield on the short strip, with no overlap between directions.
      const zone=Math.min(3000*foot,(strip.start-strip.end)/2);
      for(let i=1;i*100*foot<=zone;i++){
        for(let j=0;j<3;j++){
          lens(x-s*i*100*foot,.036,side*(37.5+5*j)*foot,warm,.084,s,0,touchdown);
        }
      }
    }
  }
  // Flush centreline lights: alternating red/white then solid red near
  // the far end. Direction matters when landing on the reciprocal runway.
  for(let x=strip.end+20;x<strip.start;x+=15) for(const {x:start,approach:s} of thresholds) {
    const remaining=strip.start-strip.end-Math.abs(start-x);
    lens(x,.034,0,remaining<300 || (remaining<900 && (x-strip.end-20)%30===0) ? red:warm,.079,s,0,center);
  }
  // Paint the glide path last so a white lamp in the same distant
  // pixel cannot turn a red indication into a false white.
  for(const {x,approach:s} of thresholds) {
    // A four-unit PAPI on the pilot's left. Each lens switches from red to
    // white at a different angle; on a 3-degree approach the inner two are red.
    for(const [i,a] of alderPapi.angles.entries()) {
      const u=x-s*alderPapi.station,z=s*(strip.halfWidth+alderPapi.inset+alderPapi.spacing*(3-i));
      cases.push(new T.Matrix4().makeScale(.67,.64,1.36).setPosition(u,.32,z));
      lens(u+s*alderPapi.offset,alderPapi.height,z,"#fffce2",.35,s,a,3-i);
    }
  }
  const bases=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:"#e1aa52"}),cases.length);
  cases.forEach((matrix,i)=>bases.setMatrixAt(i,matrix));
  // Each lamp shares one instance with its reflection. The second quad
  // (z=1) is a patch on the ground and only submitted on wet pavement.
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute([0,1].flatMap(z=>[
    -.5,.5,z, .5,.5,z, -.5,-.5,z, .5,-.5,z,
  ]),3));
  geometry.setIndex([0,2,1,2,3,1,4,6,5,6,7,5]);
  geometry.setAttribute("optic",new T.InstancedBufferAttribute(new Float32Array(params),4));
  const viewport=new T.Vector4(), screenHeight={value:1};
  const sources=new T.InstancedMesh(geometry,new SceneShader({
    uniforms:{lamps,screenHeight,clock:front?.clock??{value:.25},
      rain:front?.rain??{value:0},fog:front?.fog??{value:0},wet:front?.wet??{value:0}},
    // Premultiplied light. Only PAPI cores attenuate the background.
    transparent:true,depthWrite:false,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    // At approach distances, a lens and its housing can share a depth
    // sample. Keep depth testing against intervening scenery.
    polygonOffset:true,polygonOffsetUnits:-2,
    vertexShader:`
      attribute vec4 optic;
      uniform float lamps;
      uniform float screenHeight,clock,rain,fog,wet;
      varying vec3 tint;
      varying vec2 point;
      varying float power,signal;
      varying vec2 pavement;
      void main(){
        vec4 local=instanceMatrix[3];
        vec4 at=modelViewMatrix*local;
        vec3 toEye=cameraPosition-(modelMatrix*local).xyz;
        bool approach=optic.z>0.;
        signal=approach ? 1.:0.;
        float visible=optic.y==0. ? 1.:smoothstep(.82,.96,normalize(toEye).x*optic.y);
        tint=instanceColor;
        if(approach) {
          float slope=toEye.y/max(.01,optic.y*toEye.x);
          tint=mix(vec3(1.,.004,.001),tint,smoothstep(optic.z-.00036,optic.z+.00036,slope));
        }
        float scale=length(modelMatrix[0].xyz);
        float distanceM=length(toEye)/scale;
        float radius=max(optic.x,distanceM*(approach ? .00156:.00072)*(.2+.8*lamps));
        float metresPerPixel=max(.0001,-2.*at.z/(projectionMatrix[1][1]*screenHeight*scale));
        if(approach) {
          // Far away, adjacent red and white lights can land in one pixel.
          // Leave the runway edge visible. Spread the distant glow along the
          // bar, keeping the physical cases and transition angles unchanged.
          float extra=max(0.,5.*metresPerPixel-${alderPapi.spacing.toFixed(1)});
          float inset=max(0.,5.4*metresPerPixel-${alderPapi.inset.toFixed(1)});
          at.xy+=modelViewMatrix[2].xy*optic.y*(inset+optic.w*extra);
          radius=max(min(radius,4.),2.2*metresPerPixel);
          power=visible*(1.-smoothstep(2800.,5000.,distanceM));
        } else if(optic.w==0.) {
          // Taxiway lights retain their shorter range.
          power=visible*(1.-smoothstep(750.,3000.,distanceM))*(.24+.76*lamps);
        } else {
          bool edge=optic.w==${edge}.;
          bool threshold=optic.w==${threshold}.;
          bool center=optic.w==${center}.;
          bool touchdown=optic.w==${touchdown}.;
          bool flash=optic.w==${identifier}.;
          float along=abs(toEye.x)/max(.01,length(toEye));
          if(edge) {
            float remaining=toEye.x>0. ? local.x-(${strip.end.toFixed(1)}) : ${strip.start.toFixed(1)}-local.x;
            if(remaining<${caution.toFixed(2)})tint=mix(tint,vec3(1.,.47,.015),smoothstep(.3,.88,along));
          }
          // At a shallow angle multiple lamps share the same screen pixel.
          // Reduce their combined intensity while preserving the runway shape.
          float slope=abs(toEye.y)/max(.01,length(toEye));
          float spacing=edge ? 60. : center ? 15. : 30.48;
          float pitch=spacing*slope/metresPerPixel;
          float coverage=clamp(pitch,.085,1.);
          if(threshold)coverage=clamp(2.9/metresPerPixel,.22,1.);
          if(touchdown)coverage*=clamp(1.524/metresPerPixel,.24,1.);
          // Once the runway is only a few pixels wide, the bars merge
          // into the edge lights. Preserve the two edges and green sill.
          float overlap=smoothstep(2.5,7.,metresPerPixel);
          if(touchdown)coverage*=1.-.78*overlap;
          if(center || edge)coverage*=1.-.26*overlap;
          radius=max(optic.x,metresPerPixel*(edge ? .95 : threshold ? .88 : .73));
          float reach=1.-smoothstep(2900.,4700.,distanceM);
          power=visible*reach*coverage*(.32+.68*lamps);
          if(flash) {
            // Paired unidirectional identifiers flash twice a second. Fade
            // near the runway and above their approach cone.
            float pulse=1.-smoothstep(.07,.22,fract(clock*2.));
            radius=max(optic.x,1.45*metresPerPixel);
            power=visible*reach*pulse*smoothstep(45.,150.,distanceM)*(1.-smoothstep(.12,.3,slope));
          }
          power*=1.-rain*.25*smoothstep(900.,3600.,distanceM);
        }
        power*=1.-fog*smoothstep(300.,1500.,distanceM);
        if(power<.001) {
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        pavement=vec2(0.);
        if(position.z>0.) {
          // Project the reflection toward the eye. Start at the reflected
          // light position on a flat water film and spread it along the
          // viewing ray to approximate the roughness of wet asphalt.
          float height=toEye.y/scale;
          if(approach || optic.w==${identifier}. || power<.01 ||
              distanceM>230. || height<=0. || height>32.) {
            gl_Position=vec4(2.,2.,2.,1.);
            return;
          }
          vec2 ray=toEye.xz/scale;
          vec2 axis=ray/max(.01,length(ray));
          float fraction=local.y/(height+local.y);
          float span=min(.46,1.65/(height+1.));
          float width=clamp(.33+length(ray)*.006,.33,1.5);
          pavement=local.xz+ray*(fraction+(position.x+.39)*span)
            +vec2(axis.y,-axis.x)*position.y*width;
          point=vec2(position.x+.39,position.y*2.);
          power*=wet*(.12+.65*lamps)*(1.-smoothstep(100.,230.,distanceM))
            *(1.-smoothstep(12.,32.,height));
          signal=optic.w==0. ? -2. : -1.;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(pavement.x,.014,pavement.y,1.);
          return;
        }
        at.xy+=position.xy*radius*scale*8.;
        point=position.xy*4.;
        gl_Position=projectionMatrix*at;
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying vec2 point;
      varying float power,signal;
      varying vec2 pavement;
      // Reject reflected light outside the asphalt, including the inner
      // grass island at the curved exit. Z is pavement.y in the shader.
      bool taxiPavement(vec2 p){
        if(abs(p.x - ${wideStand.x.toFixed(1)})<${wideStand.halfWidth.toFixed(1)}){
          float flare=clamp((-p.y-${wideStand.flare.toFixed(1)})/${(wideStand.apron-wideStand.flare).toFixed(1)},0.,1.);
          float halfWidth=mix(${throat.toFixed(1)},${wideStand.halfWidth.toFixed(1)},flare);
          return p.y<=0. && p.y>=-${wideStand.end.toFixed(1)} && abs(p.x - ${wideStand.x.toFixed(1)})<=halfWidth;
        }
        if(p.y>-${pavedHalfWidth.toFixed(1)})return false;
        if(p.x<${taxi.minX.toFixed(1)}){
          if(p.y>=${returnLane.cz.toFixed(1)})
            return abs(p.x - ${arrivalExit.x.toFixed(1)})<=${taxi.halfWidth.toFixed(1)};
          if(p.x>=${returnLane.cx.toFixed(1)})
            return abs(p.y - ${taxi.parallel.toFixed(1)})<=${taxi.halfWidth.toFixed(1)};
          float d=length(p-vec2(${returnLane.cx.toFixed(1)},${returnLane.cz.toFixed(1)}));
          return abs(d-${taxi.radius.toFixed(1)})<=${taxi.halfWidth.toFixed(1)};
        }
        if(p.y<=${taxi.apron.toFixed(1)})return p.x<=${taxi.maxX.toFixed(1)} && p.y>=-178.;
        return ${exits.slice(0,2).map(e=>"abs(p.x - "+e.x.toFixed(1)+")<="+taxi.halfWidth.toFixed(1)).join(" || ")};
      }
      void main(){
        float r=dot(point,point);
        float falloff=1.-smoothstep(.08,.27,r)+.23*exp(-1.8*r);
        if(signal<0.) {
          if(signal< -1.5){
            if(!taxiPavement(pavement))discard;
          }else{
            bool beyond=pavement.x<${strip.end.toFixed(1)} || pavement.x>${strip.start.toFixed(1)};
            if(abs(pavement.y)>(beyond ? ${strip.halfWidth.toFixed(1)} : ${pavedHalfWidth.toFixed(1)}) ||
                pavement.x<${stopway.north.toFixed(1)} || pavement.x>${stopway.south.toFixed(1)})discard;
          }
          float ripple=.8+.2*sin(pavement.x*4.6+sin(pavement.y*32.));
          falloff=smoothstep(-.11,.01,point.x)*(1.-smoothstep(.04,.89,point.x))
            *exp(-4.*point.y*point.y)*ripple;
        }
        float intensity=min(1.,power*falloff);
        gl_FragColor=vec4(tint,max(0.,signal)*intensity);
        #include <colorspace_fragment>
        gl_FragColor.rgb*=intensity;
      }`,
  }),optics.length);
  sources.onBeforeRender=renderer=>{
    geometry.setDrawRange(0,front && front.wet.value>0 ? 12:6);
    renderer.getCurrentViewport(viewport);
    screenHeight.value=Math.max(1,viewport.w/renderer.getPixelRatio());
  };
  optics.forEach((matrix,i)=>{
    sources.setMatrixAt(i,matrix);
    sources.setColorAt(i,colors[i]);
  });
  sources.name="Runway 18/36 lights";
  world.add(sources,bases);
}
