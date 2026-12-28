import {SceneShader} from "../../SceneShader";
import * as T from "three";
import { fuelPad, station } from "../fuel";
import type { TireContact } from "../tireSound";
import type { WeatherFront } from "./conditions";
import { exposure } from "./shelter";

// A local ring of short strips. A wheel carries a film in from the
// uncovered apron. Transfer weakens with rolling distance and time at rest.
const capacity=512,life=24;
function ribbons(world:T.Group,front:WeatherFront) {
  const geometry=new T.InstancedBufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3));
  geometry.setIndex([0,1,2,0,2,3]);
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),18);
  geometry.instanceCount=0;
  function attribute(name:string) {
    const data=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(name,data);
    return data;
  }
  const start=attribute("startEdge"),end=attribute("endEdge"),ink=attribute("transfer");
  const material=new SceneShader({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{seconds:front.clock},
    vertexShader:`
      attribute vec4 startEdge,endEdge,transfer;
      uniform float seconds;
      varying vec2 road;
      varying float amount,side,along,halfWidth;
      void main(){
        vec4 edge=mix(startEdge,endEdge,position.x);
        road=edge.xy+position.y*edge.zw;
        halfWidth=length(startEdge.zw);
        side=position.y*halfWidth;
        along=transfer.w+position.x*length(endEdge.xy-startEdge.xy);
        amount=mix(transfer.x,transfer.y,position.x)*(1.-smoothstep(4.,${life}.0,seconds-transfer.z));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(road.x,0.,road.y,1.);
      }`,
    fragmentShader:`
      varying vec2 road;
      varying float amount,side,along,halfWidth;
      void main(){
        float a=abs(side);
        float px=max(.001,fwidth(side));
        float fade=1.-smoothstep(halfWidth-.019,halfWidth,a);
        float grooves;
        if(halfWidth>.1) {
          // The Sierra tyre has four staggered rows of tread blocks.
          float block=along*25.46+floor(side/.057)*.3+abs(side)*5.;
          float cut=min(a,abs(a-.057));
          grooves=max(1.-smoothstep(.003,.006,cut),
              (1.-smoothstep(.08,.26,abs(fract(block)-.5)))*(1.-smoothstep(.2,.7,fwidth(block))));
        } else {
          // Crown channels at 19 and 52 mm either side of centre.
          grooves=1.-smoothstep(.002,.005,min(abs(a-.019),abs(a-.052)));
        }
        float grain=fract(52.982*fract(dot(floor(road*163.),vec2(.06711,.00584))));
        float contact=1.-.92*grooves*(1.-smoothstep(.004,.022,px));
        gl_FragColor=vec4(.008,.015,.023,amount*fade*contact*(.38+.19*grain));
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name="Wet tyre tracks at Alder Fuel";
  mesh.position.set(station.x,.023,station.z);
  mesh.visible=false;
  world.add(mesh);
  let next=0,expires=0;
  return {
    age(now:number) {
      if(now>=expires) {
        mesh.visible=false;
        next=geometry.instanceCount=0;
      }
    },
    put(a:Print,u:number,v:number,dx:number,dz:number,amount:number,now:number) {
      const first=!a.dx && !a.dz;
      start.setXYZW(next,a.u,a.v,first ? dx:a.dx,first ? dz:a.dz);
      end.setXYZW(next,u,v,dx,dz);
      ink.setXYZW(next,a.amount,amount,now,a.travel);
      for(const field of [start,end,ink])field.needsUpdate=true;
      next=(next+1)%capacity;
      geometry.instanceCount=Math.min(capacity,geometry.instanceCount+1);
      expires=now+life;
      mesh.visible=true;
    },
  };
}

type Print={u:number;v:number;dx:number;dz:number;amount:number;travel:number;water:number};
export function wetTracks(world:T.Group,front:WeatherFront) {
  const prints:Print[]=Array.from({length:4},()=>({u:0,v:0,dx:0,dz:0,amount:0,travel:0,water:0}));
  let strips:ReturnType<typeof ribbons>|undefined,previous=-1;
  return (contact?:TireContact)=>{
    const now=front.clock.value;
    strips?.age(now);
    const wheels=contact?.apron?.wheels;
    if(!contact || !wheels || front.wet.value<=.001) {
      previous=-1;
      return;
    }
    const width=contact.radius>.4 ? .114:.095;
    for(let i=0;i<wheels.length;i++) {
      const {u,v,continuous}=wheels[i],a=prints[i];
      const outside=exposure(station.x+u,station.z+v);
      const water=front.wet.value*outside;
      if(!continuous || previous<0 || now<previous) {
        a.u=u;a.v=v;a.water=water;
        a.dx=a.dz=a.travel=a.amount=0;
        continue;
      }
      const x=u-a.u,z=v-a.v;
      const d=Math.hypot(x,z);
      a.water=Math.max(water,a.water*Math.exp(-(now-previous)/12));
      if(d<.105)continue;
      a.water=Math.max(water,a.water*Math.exp(-d/(contact.radius*11)));
      const amount=a.water*(1-outside);
      let dx=-width*z/d,dz=width*x/d;
      // Keep both edges in the same order when backing over a print.
      if(dx*a.dx+dz*a.dz<0) { dx=-dx;dz=-dz; }
      if(Math.max(a.amount,amount)>.028 && Math.abs(u)<fuelPad.halfX && Math.abs(v)<fuelPad.halfZ) {
        strips??=ribbons(world,front);
        strips.put(a,u,v,dx,dz,amount,now);
      }
      a.dx=dx;a.dz=dz;a.amount=amount;a.travel+=d;
      a.u=u;a.v=v;
    }
    previous=now;
  };
}
