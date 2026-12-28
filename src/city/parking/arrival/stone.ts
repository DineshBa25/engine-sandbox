import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {display} from "./collection";

const floorFinish=`
  varying vec2 localPoint;
  varying vec3 ray;
  uniform vec3 stone,jet,metal;
  uniform float span,depth,lift;

  float shadow(vec2 p,vec2 size){
    vec2 d=max(abs(p)-size,0.);
    return exp(-3.8*length(d));
  }
  float inlay(float d,float r){
    float a=max(.002,fwidth(d)*.54);
    return 1.-smoothstep(r-a,r+a,abs(d));
  }
  float pool(vec2 p){
    return exp(-dot(p,p)*.21);
  }
  void main(){
    vec2 p=localPoint;
    float x=abs(p.x),d=min(p.y,depth-p.y);
    vec2 grid=p/1.191;
    vec2 line=abs(fract(grid+.5)-.5);
    float tone=fract(sin(dot(floor(grid+.5),vec2(8.42,1.36)))*635.31);
    vec2 veining=p*vec2(3.3,2.6);
    float q=veining.x+.52*veining.y+sin(veining.y+1.26*veining.x)*1.4+.55*sin(veining.y*3.138-.82*veining.x);
    float vein=1.-smoothstep(.0,.19,abs(sin(q+sin(q*1.473)*.4+.39*sin(veining.y*7.))));
    float noise=fract(sin(dot(floor(p*151.),vec2(25.485,81.41)))*254.01);
    float stripe=abs(x-2.246);
    vec3 tint=mix(stone,jet,.94*inlay(stripe,.152));
    tint=mix(tint,metal,inlay(stripe-.135,.013));
    float diamonds=abs(fract(p.y*1.67)-.5)/1.67+stripe;
    tint=mix(tint,metal,inlay(diamonds,.085));
    // Brass and stone compass under the main chandelier.
    vec2 rose=p-vec2(0.,7.4);
    float r=length(rose),a=atan(rose.x,rose.y+.0001)*8./3.14159;
    float ring=inlay(r,1.968);
    tint=mix(tint,jet,ring);
    float spoke=abs(fract(a*.5)-.5);
    float rayTip=mix(1.055,1.746,step(.5,fract(a*.25)));
    float blade=(1.-spoke*3.)*rayTip;
    tint=mix(tint,mix(metal,stone,step(0.,sin(a*3.14159))),inlay(r,max(0.,blade)));
    tint=mix(tint,metal,inlay(r-.212,.032)+inlay(r-1.912,.014)+inlay(r-1.81,.016));
    tint=mix(tint,stone,inlay(r,.177));
    float grout=inlay(min(line.x,line.y),.003);
    tint*=.89+.132*tone-.13*vein+.078*noise-.24*grout*(1.-ring);

    float shade=shadow(p-vec2(5.63,7.4),vec2(.94));
    shade+=shadow(p-vec2(-5.63,depth-6.),vec2(.94));
    shade+=shadow(p-vec2(-4.28,depth-6.),vec2(1.24,2.54));
    shade+=shadow(p-vec2(-5.39,7.4),vec2(1.7,2.446));
    shade+=shadow(p-vec2(5.39,depth-6.),vec2(1.7,2.446));
    shade+=shadow(p-vec2(5.131,13.526),vec2(2.17,.68));
    shade+=shadow(p-vec2(5.131,15.72),vec2(2.15,.119));
    shade+=lift*shadow(p-vec2(0.,12.071),vec2(1.8,.578));
    shade+=exp(-3.4*max(0.,length(p-vec2(${display.u},${display.d}))-${display.r}));
    shade+=shadow(vec2(x-3.14,p.y-1.257),vec2(.32));
    shade+=shadow(vec2(x-3.28,p.y-17.57),vec2(.32));
    float falloff=smoothstep(0.,2.84,min(span*.5-x,d));
    float light=.41+.278*falloff+.47*pool(rose)+.395*pool(p-vec2(-5.39,7.4));
    light+=.41*pool(p-vec2(-5.19,13.571))+.37*pool(p-vec2(5.39,depth-6.));
    light+=.47*exp(-abs(x-2.5))+.34*exp(-abs(d-.57));
    light+=.24*pool(p-vec2(5.21,12.44));
    light+=.39*pool(p-vec2(-2.58,depth-6.));
    vec3 result=tint*light;
    // Reflect the ceiling strips and glass pendants in the local floor plane.
    vec3 v=normalize(ray);
    vec2 c=p-v.xz*5./max(.06,v.y);
    float mask=smoothstep(0.,2.,min(c.y,depth-c.y));
    float shine=mask*exp(-5.8*abs(abs(c.x)-2.51));
    vec2 lamp=rose-v.xz*3.84/max(.06,v.y);
    shine+=pool(lamp)*(.75+.29*cos(9.*length(lamp)+sin(lamp.x*4.))+.13*sin(17.*lamp.y));
    result+=vec3(1.,.727,.424)*(.103+.226*pow(clamp(1.-v.y,0.,1.),3.))*shine;
    gl_FragColor=vec4(result*(1.-.615*min(1.,shade)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Rooms vary in depth independently of the cloned furniture template.
export function stoneFloors(){
  const samples=new Map<string,T.Mesh>();
  return (span:number,depth:number,color:string,dark:string,hasLift:boolean)=>{
    const key=[span,depth,color,hasLift].join("/");
    if(!samples.has(key)){
      const material=new SceneShader({
        uniforms:{span:{value:span},depth:{value:depth},lift:{value:Number(hasLift)},
          stone:{value:new T.Color(color)},jet:{value:new T.Color(dark)},metal:{value:new T.Color("#d7a554")}},
        vertexShader:`
          varying vec2 localPoint;
          varying vec3 ray;
          void main(){
            localPoint=position.xz;
            ray=(cameraPosition-(modelMatrix*vec4(position,1.)).xyz)*mat3(modelMatrix);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
        fragmentShader:floorFinish,
      });
      const tiles=new T.PlaneGeometry(span-.689,depth-.78).rotateX(-Math.PI/2).translate(0,.139,depth/2);
      samples.set(key,new T.Mesh(tiles,material));
    }
    return samples.get(key)!.clone();
  };
}
