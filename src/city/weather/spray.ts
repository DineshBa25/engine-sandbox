import {SceneShader} from "../../SceneShader";
import * as T from "three";
import type { Motorist } from "../mobility";
import type { Pose } from "../plan";
import type { RoadFrame } from "../roadFrame";
import { roadBodies, trafficBody } from "../fleet/specs";
import type { WeatherFront } from "./conditions";
import { exposure, garageCover, type WheelStations } from "./shelter";
import { siteAt } from "../parking/sites";
import { groundAt } from "../highlands/route";

type SprayLight={sky:{value:T.Color};lamps:{value:number};pools:T.Texture};
type Car=Pick<RoadFrame,"kind"|"velocity">&Partial<Pick<RoadFrame,"beam"|"brake">>;

// Keep all spray in one draw. Each trailing tire gets one quad stream whose
// particles age in the shader, so traffic doesn't allocate per-drop objects.
export function tireSpray(world:T.Group,front:WeatherFront,light?:SprayLight) {
  const particles=28, capacity=144;
  const geometry=new T.InstancedBufferGeometry();
  const seed=new Float32Array(particles*6);
  const vertices=[];
  for(let i=0;i<particles;i++) {
    seed.fill(i,6*i,6*(i+1));
    vertices.push(-1,-1,0,1,-1,0,1,1,0, -1,-1,0,1,1,0,-1,1,0);
  }
  geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute("seed",new T.BufferAttribute(seed,1));
  const origin=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  const travel=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  const slope=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("origin",origin);
  geometry.setAttribute("travel",travel);
  geometry.setAttribute("roadSlope",slope);
  const material=new SceneShader({
    uniforms:{wet:front.wet,seconds:front.clock,skyTint:light?.sky??{value:new T.Color("#c1d9ed")},
      lamps:light?.lamps??{value:0},streetPools:{value:light?.pools??null}},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float wet, seconds;
      attribute vec4 origin;
      attribute vec4 travel;
      attribute vec3 roadSlope;
      uniform sampler2D streetPools;
      uniform vec3 skyTint;
      uniform float lamps;
      varying vec3 mist;
      attribute float seed;
      varying float alpha;
      varying vec2 puff;
      float randomAt(float id) {return fract(sin(id*27.19)*42891.31);}
      void main() {
        float speed=travel.z;
        float rate=seconds*2.75;
        float id=seed+origin.w;
        float age=fract(rate+randomAt(id));
        float cycle=floor(rate+randomAt(id));
        float s=randomAt(id+cycle*2.71);
        float side=randomAt(id*.68+cycle);
        float intensity=smoothstep(1.6,15.,speed);
        float trail=.09+age*speed*(.086+.096*s);
        vec2 drift=travel.xy*trail;
        vec2 fan=vec2(-travel.y,travel.x)*((side-.5)*(.31+.86*age)+origin.z*.18);
        vec2 p=origin.xy-drift+fan;
        // Sky and local street lighting scatter through the water. Compute
        // once per quad corner, outside the overlapping fragment layers.
        vec2 uvRoad=(p+vec2(2900.,1600.))/vec2(4096.,3072.);
        vec2 pools=vec2(0.);
        if(all(greaterThanEqual(uvRoad,vec2(0.))) && all(lessThanEqual(uvRoad,vec2(1.))))
          pools=texture2D(streetPools,uvRoad).gb;
        mist=skyTint*vec3(.78,.84,.9)+lamps*
          (vec3(.41,.24,.095)*pools.x+vec3(.15,.28,.42)*pools.y);
        // A plume leaving the front axle in reverse is in the headlamps.
        // Tail and brake lights catch droplets as they pass the bumper.
        float scatter=roadSlope.z;
        vec3 light=scatter<0. ? vec3(.81,.88,1.):vec3(1.,.033,.009);
        mist+=light*abs(scatter)*smoothstep(.22,.96,trail)*(1.-age*.63);
        float h=roadSlope.x+roadSlope.y*trail+.09+age*(.28+.73*intensity)*(.31+s*.79);
        vec4 at=modelViewMatrix*vec4(p.x,h,p.y,1.);
        at.xy+=position.xy*(.104+age*.44)*length(modelMatrix[0].xyz);
        alpha=wet*travel.w*(.07+.15*intensity)*smoothstep(1.6,5.,speed)*(1.-age)*(1.-age);
        puff=position.xy;
        gl_Position=projectionMatrix*at;
      }`,
    fragmentShader:`
      varying vec2 puff;
      varying float alpha;
      varying vec3 mist;
      void main(){
        gl_FragColor=vec4(mist,alpha*max(0.,1.-dot(puff,puff)));
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.frustumCulled=false;
  mesh.visible=false;
  mesh.name="Tire spray";
  world.add(mesh);
  function tires(x:number,z:number,{length,width}:ReturnType<typeof trafficBody>,heading:number,speed:number,id:number,
    axles?:WheelStations,reverse=false,floor=0,pitch=0,braking=false,manualLights=false) {
    if(speed<=1.6 || geometry.instanceCount>=capacity) return;
    const dx=Math.cos(heading), dz=Math.sin(heading);
    const trail=axles ? (reverse ? -axles.front:axles.rear):length*.33;
    // Height at the trailing axle and grade in the direction of the spray.
    const grade=Math.sin(pitch)*(reverse ? 1:-1);
    const height=floor+grade*trail;
    const cover=!id && (height || grade) ? garageCover(siteAt(x,z),height):0;
    if(cover===1)return;
    const level=manualLights ? 1:light?.lamps.value??0;
    const scatter=reverse ? -.44*level:braking ? .46:.068*level;
    for(let side=-1;side<=1;side+=2) {
      const track=side*(axles?.half??(width*.5-.12));
      const u=x-trail*dx-track*dz,v=z-trail*dz+track*dx;
      const amount=exposure(u,v)*(1-cover);
      if(!amount || geometry.instanceCount>=capacity)continue;
      const i=geometry.instanceCount++;
      origin.setXYZW(i,u,v,side,(id%97)*71+side*33);
      travel.setXYZW(i,dx,dz,speed,amount);
      slope.setXYZ(i,height,grade,scatter);
    }
  }
  return (p:Pose,cars:Motorist[],driver:Pose,car?:Car,axles?:WheelStations)=>{
    geometry.instanceCount=0;
    mesh.visible=false;
    if(front.wet.value<.01 || p.height-groundAt(p.x,p.z)>50) return;
    const close=(x:number,z:number)=>(p.x-x)**2+(p.z-z)**2<68**2;
    if(car && close(driver.x,driver.z))
      tires(driver.x,driver.z,roadBodies[car.kind],driver.heading+(car.velocity<0 ? 0:Math.PI),
        Math.abs(car.velocity),0,axles,car.velocity<0,driver.height,driver.pitch,car.brake,
        car.beam!==undefined && car.beam!=="auto");
    for(const c of cars) if(!c.bike && close(c.x,c.z))
      tires(c.x,c.z,trafficBody(c),c.heading,c.speed,c.id+1,undefined,false,c.floor,c.motion?.pitch,c.braking);
    if(!geometry.instanceCount) return;
    origin.needsUpdate=travel.needsUpdate=slope.needsUpdate=true;
    mesh.visible=true;
  };
}
