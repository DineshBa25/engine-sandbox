import {SceneShader} from "../../SceneShader";
import * as T from "three";
import { harbor, seeded, soundPier } from "../plan";
import { bursts, type SetTime } from "./show";

// One GPU batch for all shells. Absolute time and seeded trajectories keep
// the trails identical from the cockpit and street, even after a dropped frame.
export function fireworks(world:T.Group) {
  const rand=seeded(49207);
  const origin:number[]=[],scatter:number[]=[],tint:number[]=[];
  const paint=new T.Color();
  const colors=["#ff625a","#46e8fa","#ffbe59","#a588ff","#fff3de"];
  const rays=86,trail=8;
  for(const [i,at] of bursts.entries()) {
    const x=[0,-36,44,-12,46,-49,37,-28,4][i],height=[74,82,72,95,68,70,83,71,101][i];
    for(let n=0;n<rays;n++) {
      const a=n*2.39996,s=i%3===1 ? .1*Math.cos(n):1-2*(n+.5)/rays;
      const r=Math.sqrt(1-s*s),speed=(25+14*rand())*(i===8 ? 1.34:1);
      paint.set(n%5===0 ? "#fff9ee":colors[i%colors.length]);
      for(let j=0;j<trail;j++) {
        origin.push(x,height,0,at+j*.047);
        scatter.push(r*Math.cos(a)*speed,r*Math.sin(a)*speed,s*speed,j/trail);
        tint.push(paint.r,paint.g,paint.b);
      }
    }
  }
  const geo=new T.PlaneGeometry();
  for(const [name,a,size] of [["launch",origin,4],["scatter",scatter,4],["tint",tint,3]] as const)
    geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(a),size));
  const clock={value:0};
  const material=new SceneShader({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{clock},
    vertexShader:`
      uniform float clock;
      attribute vec4 launch,scatter;
      attribute vec3 tint;
      varying vec3 paint;
      varying vec2 coord;
      varying float strength;
      void main(){
        float t=clock-launch.w;
        if(t< -1.15 || t>2.2 || (t<0. && gl_InstanceID%${rays*trail}>=${trail})){
          gl_Position=vec4(3.,3.,3.,1.);return;
        }
        vec3 p=launch.xyz;
        if(t<0.) {
          float climb=1.+t/1.15;
          p.xy*=vec2(.7+.3*climb,climb*(1.67-.67*climb));
        } else {
          p+=scatter.xyz*(1.-exp(-t*1.55))*.71;
          p.y-=3.4*t*t;
          p.x+=2.7*t;
        }
        float tail=1.-scatter.w;
        float fade=1.-smoothstep(.68,2.2,t);
        float scale=length(modelMatrix[0].xyz);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float radius=max(scale*2.13,-mv.z*.0024)*tail;
        mv.xy+=position.xy*radius;
        gl_Position=projectionMatrix*mv;
        coord=uv*2.-1.;
        paint=t<0.?vec3(1.,.79,.39):tint;
        strength=fade*tail;
      }`,
    fragmentShader:`
      varying vec3 paint;
      varying vec2 coord;
      varying float strength;
      void main(){
        float light=1.-smoothstep(0.,1.,length(coord));
        gl_FragColor=vec4(paint*(1.+.6*light),light*strength);
        #include <colorspace_fragment>
      }`,
  });
  const sparks=new T.InstancedMesh(geo,material,tint.length/3);
  sparks.position.set(soundPier.x,0,harbor-170);
  sparks.boundingSphere=new T.Sphere(new T.Vector3(0,50,0),112);
  sparks.name="Sound Pier / fireworks";
  sparks.visible=false;
  world.add(sparks);
  return (set:SetTime)=>{
    clock.value=set.local;
    sparks.visible=set.burst && set.local>bursts[0]-1.15 && set.local<bursts[bursts.length-1]+2.6;
  };
}
