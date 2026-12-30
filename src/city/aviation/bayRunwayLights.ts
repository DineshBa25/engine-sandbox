import * as T from "three";
import {SceneShader} from "../../SceneShader";
import {bay,bayGlidePoint,e4,taxiExits,taxiHalf} from "../../aircraft/gannet";
import {arrival,exitArc,inbound} from "../../aircraft/widebody/taxiPath";
import {slope} from "../../aircraft/ils";
import type {Lighting} from "../lighting";
import {bayReflections} from "./bayReflections";
import type {Lamp} from "./bayLights";

// FAA AC 150/5340-30J §7.5.4.2.3 and Table 7-2, height group 4.
// One fixed bar per approach, 100 m beyond the nominal intercept.
// Outer to inner in minutes of arc. Port Alder keeps its standard angles.
const station=bayGlidePoint+100;
export const bayPapi={
  height:.69,offset:.43,
  slopes:[-35,-15,15,35].map(minutes=>Math.tan(slope+minutes*Math.PI/10800))
};
// Positive side looks east on 09. The PAPI bar is always on the left.
export const papiBars=[0,bay.separation].flatMap(axis=>[1,-1].map(side=>{
  const u=side===1 ? station:bay.length-station;
  return {axis,side,u,stations:bayPapi.slopes.map((_,i)=>axis-side*(bay.width/2+15+9*(3-i)))};
}));

const taxiway=0,edge=1,centre=2,sill=3,zone=4,approach=5,flasher=6,papi=7,lead=8;
const white="#fff3da",red="#ff2012",green="#22ffa0";

// FAA AC 150/5340-30J §§4.3.2, 4.3.5 and Table 4-1. Follow the same
// centre path as the taxi guide and paint. Start on the tangent,
// merge opposing exits once and end the alternating run beyond the hold.
export function exitLights(put:(u:number,v:number,yaw:number,yellow:boolean)=>void){
  const steps=Math.ceil(exitArc/7.6);
  const last=e4.hold+6;
  const intervals=Math.ceil((last-bay.radius)/15);
  const spacing=(last-bay.radius)/intervals;
  for(const exit of taxiExits){
    for(const west of [true,false]){
      if(west ? exit===e4.u:exit===taxiExits[0])continue;
      const route=arrival(exit,west);
      for(let i=0;i<steps;i++){
        const {u,v,yaw}=inbound(exitArc*i/steps,route);
        // Count back from the last yellow. An odd run starts with two greens.
        put(u,v,yaw,i>0 && (steps+intervals-i)%2===0);
      }
    }
    for(let i=0;bay.radius+i*spacing<=bay.parallel-bay.radius;i++){
      put(exit,bay.radius+i*spacing,Math.PI,i<=intervals && (intervals-i)%2===0);
    }
  }
}

// FAA AIM 2-1. Each point is one lamp. Keep both parallel strips and
// their taxiways together so the PAPI cores can cover any background glow.
export function bayRunwayLights(root:T.Group,light:Lighting){
  const reflections=bayReflections(root,light,opticsShader);
  const positions:number[]=[],rgb:number[]=[],optics:number[]=[];
  function lamp(u:number,v:number,height:number,color:string,kind:number,side=0,size=1,code=0){
    positions.push(v,height,-u);
    const tint=new T.Color(color);
    tint.toArray(rgb,rgb.length);
    if(kind<=zone || kind===lead)reflections.add(u,v,height,tint,kind,side);
    optics.push(kind,side,size,code);
  }
  const taxi:Lamp=(u,v,h,color,size=.7)=>lamp(u,v,h,color,taxiway,0,size);
  function finish(){
    exitLights((u,v,yaw,yellow)=>lamp(u,v,.055,yellow ? "#ffbd22":"#10ff85",lead,yaw));
    for(const axis of [0,bay.separation]){
      for(let u=30;u<bay.length;u+=60)for(const s of [-1,1]){
        // Recess the edge fixture at taxiway mouths.
        const exit=(axis ? s<0:s>0) && taxiExits.some(x=>Math.abs(x-u)<=taxiHalf*2);
        lamp(u,axis+s*(bay.width/2+.5),exit ? .04:.26,white,edge);
      }
    }
    for(const {axis,side} of papiBars){
      const put=(d:number,v:number,tint:string,kind:number,height=.055,size=1,code=0)=>
        lamp(side>0 ? d:bay.length-d,axis+v*side,height,tint,kind,side,size,code);
      for(let u=15;u<bay.length-15;u+=15){
        const left=bay.length-u;
        put(u,0,left<300 || left<900 && u%30===0 ? red:white,centre);
      }
      for(let v=-30;v<=30;v+=3){
        put(1,v,green,sill,.115);
        put(bay.length-1,v,red,sill,.115);
      }
      for(let u=30;u<=900;u+=30){
        const span=u===300 ? 15:u===150 ? 9:2;
        for(let v=-span;v<=span;v+=2)put(-u,v,white,approach,.94);
        if(u>300)put(-u,0,"#f2fbff",flasher,.96,1,(900-u)/600);
        for(const s of [-1,1]){
          if(u<=270)put(-u,s*10,red,approach,.94,1.18);
          for(let j=0;j<3;j++)put(u,s*(11.4+j*1.52),white,zone);
        }
      }
    }
    for(const {side,u,stations} of papiBars){
      stations.forEach((v,i)=>lamp(u-side*bayPapi.offset,v,bayPapi.height,white,papi,side,3-i,bayPapi.slopes[i]));
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    g.setAttribute("tint",new T.Float32BufferAttribute(rgb,3));
    g.setAttribute("lens",new T.Float32BufferAttribute(optics,4));
    const viewport=new T.Vector4(),pixels={value:1},ratio={value:1};
    const reduced=typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)");
    const material=new SceneShader({
      transparent:true,depthWrite:false,blending:T.CustomBlending,
      blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
      uniforms:{pixels,ratio,night:light.lamps,rain:light.front.rain,
        fog:light.front.fog,clock:light.front.clock,sequence:{value:reduced && reduced.matches ? 0:1}},
      vertexShader:opticsShader+vertexShader,fragmentShader,
    });
    const group=new T.Points(g,material);
    group.name="Gannet Bay runway and approach lights";
    group.onBeforeRender=renderer=>{
      renderer.getCurrentViewport(viewport);
      ratio.value=renderer.getPixelRatio();
      pixels.value=Math.max(1,viewport.w/ratio.value);
    };
    reflections.finish();
    root.add(group);
  }
  return {taxi,finish};
}

const opticsShader=`
float lampBeam(float kind,float side,vec3 ray,float range){
  if(kind==${lead}.){
    // The two lenses face along the tangent of the bend.
    float aim=abs(dot(ray.xz,vec2(cos(side),-sin(side))))/range;
    return mix(.14,1.,smoothstep(.28,.87,aim));
  }
  float front=side==0.?1.:smoothstep(.78,.95,side*ray.z/range);
  // A pilot lined up on the other strip sees only the spill from
  // the high-intensity beam. Retain the wider edge lights for turns
  // and the full near-field pattern when crossing a threshold.
  if(kind!=${taxiway}. && kind!=${papi}.){
    float outside=smoothstep(.10,.30,abs(ray.x)/range)*smoothstep(130.,420.,range);
    front*=mix(1.,kind==${edge}. ? .21:.04,outside);
  }
  return front;
}
vec3 lampColour(float kind,vec3 colour,vec3 position,vec3 ray,float range){
  if(kind==${edge}.){
    float left=ray.z>0.?${bay.length}.+position.z:-position.z;
    if(left<610.)colour=mix(colour,vec3(1.,.42,.008),smoothstep(.35,.88,abs(ray.z)/range));
  }
  // On approach from the parallel, the fixture just outside the
  // hold is green. Its runway-facing lens is yellow.
  if(kind==${lead}. && position.x>${e4.hold}. && ray.x>0.)colour=vec3(.005,1.,.235);
  return colour;
}`;

const vertexShader=`
attribute vec3 tint;
attribute vec4 lens;
uniform float night,rain,fog,pixels,ratio,clock,sequence;
varying vec3 colour;
varying float power,signal;
void main(){
  vec4 eye=modelViewMatrix*vec4(position,1.);
  vec3 ray=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
  float range=max(1.,length(ray));
  float kind=lens.x;
  float side=lens.y;
  float front=lampBeam(kind,side,ray,range);
  float mpp=max(.001,-2.*eye.z/(projectionMatrix[1][1]*pixels));
  float visibility=1.-fog*smoothstep(200.,1600.,range);
  visibility*=1.-rain*.48*smoothstep(550.,5200.,range);
  float reach=1.-smoothstep(3650.,7350.,range);
  float size=clamp(3.4+138./range,3.4,11.)*lens.z;
  colour=lampColour(kind,tint,position,ray,range);
  signal=0.;
  if(kind==${papi}.){
    // Separate the glows at small angular sizes. Do not move the
    // optical origin used for the elevation or the housing geometry.
    float slope=ray.y/max(.01,side*ray.z);
    float white=smoothstep(lens.w-.00034,lens.w+.00034,slope);
    colour=mix(vec3(1.,.003,.001),tint,white);
    // Keep four distinct cores on a short phone screen. Allow room
    // for a full dark pixel between adjacent half-power contours.
    float gap=max(0.,5.*mpp-9.);
    float inset=max(0.,5.4*mpp-15.);
    eye.xy-=modelViewMatrix[0].xy*side*(inset+gap*lens.z);
    front*=smoothstep(.95,.983,side*ray.z/range);
    size=clamp(9.8+260./range,9.8,16.);
    power=front*visibility*(1.-smoothstep(6300.,9000.,range));
    signal=1.;
  }else if(kind==${flasher}.){
    // A brief pulse travels inwards twice a second over the outer
    // 600 m, then goes dark before the next pass.
    float phase=fract(clock*2.);
    float pulse=1.-smoothstep(.01,.083,abs(phase-(.09+.75*lens.w)));
    size=6.5;
    power=front*visibility*reach*sequence*pulse*smoothstep(120.,420.,range);
  }else{
    // Project lamp spacing onto the image plane. Where many lights
    // occupy one pixel their combined brightness should stay bounded.
    float spacing=kind==${centre}.?15.:kind==${edge}.?60.:kind==${taxiway}.?20.:30.;
    float pitch=spacing*length(ray.xy)/(range*mpp);
    float coverage=clamp(pitch,.055,1.);
    float intensity=mix(.36,.95,night);
    if(kind==${lead}.){
      float nearTurn=1.-smoothstep(75.,230.,range);
      size*=1.2+.48*nearTurn;
      intensity=mix(.21,1.,night);
      coverage*=mix(.28,1.,nearTurn);
      reach=1.-smoothstep(235.,520.,range);
      signal=1.;
    }else if(kind==${taxiway}.){
      intensity=mix(.095,.62,night);
      reach=1.-smoothstep(900.,3100.,range);
    }else if(kind==${sill}.){
      coverage=clamp(3./mpp,.2,1.);
      size*=1.18;
      intensity=mix(.62,1.,night);
    }else if(kind==${edge}.){
      size*=1.13;
    }else if(kind==${approach}.){
      coverage*=clamp(2./mpp,.24,1.);
      intensity=mix(.56,.96,night);
    }else if(kind==${zone}.){
      coverage*=clamp(1.52/mpp,.13,1.);
    }
    power=visibility*reach*intensity*coverage*front;
  }
  gl_PointSize=max(1.,size*ratio);
  gl_Position=power<.001 ? vec4(2.,2.,2.,1.):projectionMatrix*eye;
}`;

const fragmentShader=`
varying vec3 colour;
varying float power,signal;
void main(){
  vec2 p=(gl_PointCoord-.5);
  float r=length(p);
  float q=exp(-r*r*23.)+.15*max(0.,1.-2.*r);
  if(signal>.5)q=1.-smoothstep(.109,.245,r)+.18*exp(-r*r*11.);
  float intensity=min(1.,power*q);
  gl_FragColor=vec4(colour,signal*intensity);
  #include <colorspace_fragment>
  gl_FragColor.rgb*=intensity;
}`;
