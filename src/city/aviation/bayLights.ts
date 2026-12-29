import {SceneShader} from "../../SceneShader";
import * as T from "three";
import type {Lighting} from "../lighting";

// Town, terminal and harbour lights share one draw per sector.
export function lenses(root:T.Group,light:Lighting,daylight=.22){
  const points:number[]=[],rgb:number[]=[],optics:number[]=[];
  function lamp(u:number,v:number,h:number,color:string,size=.7){
    points.push(v,h,-u);
    new T.Color(color).toArray(rgb,rgb.length);
    optics.push(size);
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));
    g.setAttribute("tint",new T.Float32BufferAttribute(rgb,3));
    g.setAttribute("lens",new T.Float32BufferAttribute(optics,1));
    const m=new SceneShader({
      // Screen blend in display space so a row of overlapping concourse
      // lamps seen end-on doesn't saturate into a second runway.
      transparent:true,depthWrite:false,blending:T.CustomBlending,
      blendSrc:T.OneFactor,blendDst:T.OneMinusSrcColorFactor,
      uniforms:{night:light.lamps,wet:light.front.wet,daylight:{value:daylight}},
      vertexShader:`
        attribute vec3 tint;
        attribute float lens;
        uniform float night,wet,daylight;
        varying vec4 glow;
        varying float damp;
        void main(){
          vec4 eye=modelViewMatrix*vec4(position,1.);
          float d=max(1.,-eye.z);
          float haze=exp(-pow(d*(.00019+.00022*wet),2.));
          float density=mix(1.,.19,smoothstep(200.,1900.,d));
          glow=vec4(tint,haze*density*mix(daylight*.45,1.,night));
          damp=position.y<.6?wet*(1.-smoothstep(110.,380.,d)):0.;
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp((3.+170./d)*lens,1.,12.)*(1.+damp*2.);
        }`,
      fragmentShader:`
        varying vec4 glow;
        varying float damp;
        void main(){
          vec2 p=(gl_PointCoord-.5)*(1.+damp*2.);
          float r=length(p);
          float q=exp(-r*r*20.)+.22*max(0.,1.-2.*r);
          if(p.y>0.)q+=.38*damp*exp(-abs(p.x)*13.-p.y*2.8);
          gl_FragColor=vec4(glow.rgb,min(1.,glow.a*q));
          #include <colorspace_fragment>
          gl_FragColor.rgb*=gl_FragColor.a;
        }`
    });
    root.add(new T.Points(g,m));
  }
  return {lamp,finish};
}

export type Lamp=ReturnType<typeof lenses>["lamp"];
