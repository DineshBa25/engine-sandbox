import {SceneShader} from "../../SceneShader";
import * as T from "three";
import {glideAngles} from "../../aircraft/approach";
import {bay} from "../../aircraft/gannet";
import type {Lighting} from "../lighting";

// All lenses share one draw per sector. Direction, colour transition and
// luminance are evaluated in metres from the aircraft, including in orbit.
export function lenses(root:T.Group,light:Lighting,daylight=.22){
  const points:number[]=[],rgb:number[]=[],optics:number[]=[];
  function lamp(u:number,v:number,h:number,color:string,size=.7,side=0,slope=0){
    points.push(v,h,-u);
    new T.Color(color).toArray(rgb,rgb.length);
    optics.push(size,side,slope);
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));
    g.setAttribute("tint",new T.Float32BufferAttribute(rgb,3));
    g.setAttribute("lens",new T.Float32BufferAttribute(optics,3));
    const m=new SceneShader({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{night:light.lamps,wet:light.front.wet,daylight:{value:daylight}},
      vertexShader:`
        attribute vec3 tint,lens;
        uniform float night,wet,daylight;
        varying vec3 glow;
        varying float damp;
        void main(){
          vec4 eye=modelViewMatrix*vec4(position,1.);
          vec3 rel=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
          float d=max(1.,-eye.z);
          float forward=-lens.y*rel.z;
          float show=lens.y==0.?1.:smoothstep(.42,.85,forward/d);
          float beam=lens.z>0.?float(-rel.y>forward*lens.z):1.;
          vec3 hue=mix(vec3(1.,.012,.008),tint,beam);
          float haze=exp(-pow(d*(.00019+.00022*wet),2.));
          glow=hue*haze*show*(lens.y==0.?(daylight+night*1.6):1.85);
          damp=position.y<.6?wet*(1.-smoothstep(110.,380.,d)):0.;
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp((3.+170./d)*lens.x,1.,12.)*(1.+damp*2.);
        }`,
      fragmentShader:`
        varying vec3 glow;
        varying float damp;
        void main(){
          vec2 p=(gl_PointCoord-.5)*(1.+damp*2.);
          float r=length(p);
          float q=exp(-r*r*20.)+.22*max(0.,1.-2.*r);
          if(p.y>0.)q+=.38*damp*exp(-abs(p.x)*13.-p.y*2.8);
          gl_FragColor=vec4(glow,q);
          #include <colorspace_fragment>
        }`
    });
    root.add(new T.Points(g,m));
  }
  return {lamp,finish};
}

export type Lamp=ReturnType<typeof lenses>["lamp"];
export function runwayLights(lamp:Lamp,axis:number){
  const white="#fff2ca",green="#30eea0",red="#ff2415";
  for(let u=30;u<bay.length;u+=60){
    for(const edge of [-1,1])lamp(u,axis+edge*30.5,.26,white,1.1);
  }
  for(const side of [1,-1]){
    const light=(u:number,v:number,tint:string,size=1,h=.12,angle=0)=>
      lamp(side===1 ? u:bay.length-u,axis+v*side,h,tint,size,side,angle);
    for(let u=15;u<bay.length-15;u+=15){
      const remain=bay.length-u;
      light(u,0,remain<300 || remain<900 && u%30===0 ? red:white,.81);
    }
    for(let v=-30;v<=30;v+=3){
      light(1,v,green,1.32);
      light(bay.length-1,v,red,1.18);
    }
    for(let u=30;u<=900;u+=30){
      const span=u===300 ? 15:u===150 ? 9:2;
      for(let v=-span;v<=span;v+=2)light(-u,v,white,1,.9);
      for(const s of [-1,1]){
        if(u<=270)light(-u,s*10,red,1.25,.9);
        if(u%60===0)for(let j=0;j<3;j++)light(u,s*(10+j),white,.8);
      }
    }
    glideAngles.forEach((a,i)=>light(300,-64+9*i,white,1.8,.84,Math.tan(a*Math.PI/180)));
  }
}
