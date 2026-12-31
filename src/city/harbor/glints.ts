import * as T from "three";
import {harbor,pier,soundPier} from "../plan";
import type {City} from "../scenery";

export const railZ=(i:number)=>harbor-i*(pier.length-.42)/33;
export const railOffset=pier.width/2-.42;

// Both the fixture and its image on the bay use the same stations.
export function pierLamps(x:number){
  const lamps=[];
  for(const side of [-1,1])for(let i=2;i<=33;i+=6){
    lamps.push({x:x+side*railOffset,y:4.52,z:railZ(i),side});
  }
  return lamps;
}

// Project the virtual image of each lamp onto the water between the eye
// and its source. Small waves stretch that point along the sight line.
// Work in pier metres so both mirrors, walking and the floating aircraft
// origin can use the same geometry without redrawing the scene.
const vertex=`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec4 lamp;
  uniform float rain;
  varying vec2 surface,patchUV;
  varying vec3 edge;
  void main(){
    vec3 eye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)
      /dot(modelMatrix[0].xyz,modelMatrix[0].xyz);
    vec2 delta=eye.xz-lamp.xz;
    float d=max(length(delta),.01);
    vec2 ray=delta/d;
    float elevation=lamp.y+2.;
    float distanceToImage=d*elevation/(elevation+max(eye.y+2.,.01));
    float blur=1.+.45*rain;
    float width=(.57+.023*d)*blur;
    float stretch=min(d*.56,(1.38+.265*d)*blur);
    float along=clamp(distanceToImage+position.y*stretch,0.,d);
    patchUV=vec2(position.x,(along-distanceToImage)/stretch);
    surface=lamp.xz+along*ray+vec2(-ray.y,ray.x)*position.x*width;
    edge=vec3((surface.x-lamp.x)*lamp.w-.42,${harbor}.0-surface.y,
      (1.-smoothstep(80.,170.,d))*(1.-smoothstep(16.,52.,eye.y))
      *smoothstep(0.,2.,delta.x*lamp.w));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(surface.x,-1.989,surface.y,1.);
    #include <logdepthbuf_vertex>
  }`;

const fragment=`
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float clock,lamps,rain;
  varying vec2 surface,patchUV;
  varying vec3 edge;
  void main(){
    #include <logdepthbuf_fragment>
    vec2 p=surface+clock*vec2(.19,-.27);
    float footprint=length(fwidth(surface));
    float detail=1.-smoothstep(.09,.7,footprint);
    float wave=sin(p.x*2.6+p.y*4.1+sin(p.y*2.-clock))
      +.65*cos(p.y*7.2-p.x*1.7+clock);
    float crest=sin(p.y*17.+p.x*3.+wave*3.1+clock*2.);
    float x=patchUV.x+.119*wave;
    float y=patchUV.y;
    float core=exp2(-13.*x*x-3.6*y*y);
    float halo=exp2(-4.*x*x-2.3*y*y);
    float broken=mix(.32,smoothstep(-.33,.98,.6*wave+crest),detail);
    float rim=smoothstep(0.,.7,min(edge.x,edge.y));
    float fade=1.-smoothstep(.78,1.,max(abs(patchUV.x),abs(y)));
    float shine=lamps*edge.z*rim*fade*(.13*halo+1.29*broken*core);
    gl_FragColor=vec4(vec3(1.,.72,.36),shine*(1.-.24*rain));
  }`;

export function pierReflections(city:City){
  const material=new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,
    uniforms:{clock:city.front.clock,rain:city.front.rain,lamps:city.lamps},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true
  });
  function rail(x:number){
    const sources=pierLamps(x);
    const plane=new T.PlaneGeometry(2,2);
    const g=new T.InstancedBufferGeometry();
    g.setIndex(plane.index);
    g.setAttribute("position",plane.attributes.position);
    g.setAttribute("lamp",new T.InstancedBufferAttribute(
      new Float32Array(sources.flatMap(l=>[l.x,l.y,l.z,l.side])),4));
    g.instanceCount=sources.length;
    const centre=new T.Vector3(x,-2,harbor-pier.length/2);
    g.boundingSphere=new T.Sphere(centre,235);
    const patches=new T.Mesh(g,material);
    patches.name="Pier lanterns on the water";
    patches.renderOrder=-1;
    city.world.add(patches);
    const near=(eye:T.Vector3)=>eye.y<52 && centre.distanceToSquared(eye)<235**2;
    return ()=>{patches.visible=city.lamps.value>0 && city.view.fromCamera(near);};
  }
  const harborLights=rail(pier.x),soundLights=rail(soundPier.x);
  function show(){
    harborLights();
    soundLights();
  }
  return ()=>{if(!city.view.waitForCamera(show))show();};
}
