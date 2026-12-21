import * as T from "three";
import type { Motorist } from "../mobility";
import type { Pose } from "../plan";
import type { RoadFrame } from "../roadFrame";
import { roadBodies, trafficBody } from "../fleet/specs";
import type { WeatherFront } from "./conditions";

// Keep all spray in one draw. Each trailing tire gets one quad stream whose
// particles age in the shader, so traffic doesn't allocate per-drop objects.
export function tireSpray(world:T.Group,front:WeatherFront) {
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
  const travel=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("origin",origin);
  geometry.setAttribute("travel",travel);
  const material=new T.ShaderMaterial({
    uniforms:{wet:front.wet,seconds:front.clock},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float wet, seconds;
      attribute vec4 origin;
      attribute vec3 travel;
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
        vec2 drift=travel.xy*(.09+age*speed*(.086+.096*s));
        vec2 fan=vec2(-travel.y,travel.x)*((side-.5)*(.31+.86*age)+origin.z*.18);
        vec2 p=origin.xy-drift+fan;
        float h=.09+age*(.28+.73*intensity)*(.31+s*.79);
        vec4 at=modelViewMatrix*vec4(p.x,h,p.y,1.);
        at.xy+=position.xy*(.104+age*.44)*length(modelMatrix[0].xyz);
        alpha=wet*(.07+.15*intensity)*smoothstep(1.6,5.,speed)*(1.-age)*(1.-age);
        puff=position.xy;
        gl_Position=projectionMatrix*at;
      }`,
    fragmentShader:`
      varying vec2 puff;
      varying float alpha;
      void main(){
        gl_FragColor=vec4(.56,.67,.73,alpha*max(0.,1.-dot(puff,puff)));
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.frustumCulled=false;
  mesh.visible=false;
  mesh.name="Tire spray";
  world.add(mesh);
  function tires(x:number,z:number,{length,width}:ReturnType<typeof trafficBody>,heading:number,speed:number,id:number) {
    if(speed<=1.6 || geometry.instanceCount>=capacity) return;
    const dx=Math.cos(heading), dz=Math.sin(heading);
    for(let side=-1;side<=1;side+=2) {
      const i=geometry.instanceCount++;
      const track=side*(width*.5-.12);
      origin.setXYZW(i,x-length*.33*dx-track*dz,z-length*.33*dz+track*dx,side,(id%97)*71+side*33);
      travel.setXYZ(i,dx,dz,speed);
    }
  }
  return (p:Pose,cars:Motorist[],driver:Pose,car?:Pick<RoadFrame,"kind"|"velocity">)=>{
    geometry.instanceCount=0;
    mesh.visible=false;
    if(front.wet.value<.01 || p.height>50) return;
    const close=(x:number,z:number)=>(p.x-x)**2+(p.z-z)**2<68**2;
    if(car && close(driver.x,driver.z))
      tires(driver.x,driver.z,roadBodies[car.kind],driver.heading+(car.velocity<0 ? 0:Math.PI),Math.abs(car.velocity),0);
    for(const c of cars) if(!c.bike && close(c.x,c.z)) tires(c.x,c.z,trafficBody(c),c.heading,c.speed,c.id+1);
    if(!geometry.instanceCount) return;
    origin.needsUpdate=travel.needsUpdate=true;
    mesh.visible=true;
  };
}
