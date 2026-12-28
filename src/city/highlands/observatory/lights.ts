import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {fleet,acts,formation,interval,length} from "./formations";
import type {House} from "../houseKit";

// Match neighbors in screen space before takeoff. The LED coordinates
// and both palettes are uploaded once; a single clock drives every move.
function frames(){
  const poses=acts.map((_,i)=>formation(i));
  const angle=Math.atan2;
  for(const pose of poses)pose.sort((a,b)=>angle(a.y,a.x)-angle(b.y,b.x));
  return poses.map((pose,i)=>{
    const next=poses[(i+1)%poses.length];
    const from:number[]=[],to:number[]=[],a:number[]=[],b:number[]=[];
    for(let j=0;j<fleet;j++){
      const p=pose[j],q=next[j];
      from.push(p.x,p.y);to.push(q.x,q.y);
      a.push(...new T.Color(p.color).toArray());
      b.push(...new T.Color(q.color).toArray());
    }
    const geo=new T.PlaneGeometry(1,1);
    for(const [name,array,size] of [["start",from,2],["end",to,2],["first",a,3],["last",b,3]] as const)
      geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(array),size));
    return geo;
  });
}

export function lights(h:House){
  const clock={value:0},act={value:0},phase={value:0};
  const material=new SceneShader({
    transparent:true,depthWrite:false,uniforms:{clock,act,phase,lamps:h.lamps},
    vertexShader:`
      uniform float clock,act,phase,lamps;
      attribute vec2 start,end;
      attribute vec3 first,last;
      varying vec2 p;
      varying vec3 light;
      varying float fade;
      void main(){
        float i=float(gl_InstanceID);
        float k=fract(i*.618033);
        float blend=smoothstep(5.+k*.65,7.3+k*.69,phase);
        float glow=sin(3.14159265*blend);
        float t=clock;
        vec2 xy=mix(start,end,blend);
        vec3 pos=vec3(xy,0.);
        if(act==1. && start.y < -12.)
          pos.y+=sin(3.*t+start.x*.34)*1.09*(1.-blend);
        if(act==2.){
          float wing=.463+.415*sin(t*3.17);
          pos.z+=abs(xy.x)*sin(wing)*(1.-blend);
          pos.x*=mix(cos(wing),1.,blend);
        }
        if(act==3.){
          float w=phase*(1.-blend)*.173;
          pos.xy=mat2(cos(w),sin(w),-sin(w),cos(w))*xy;
        }
        pos.z+=glow*(k-.5)*22.;
        pos.y+=glow*sin(i*72.316)*6.8;
        float launch=smoothstep(0.,1.6,clock-.6*k);
        pos.y-=(1.-launch)*(24.+k*23.);
        fade=launch*(1.-smoothstep(30.9,32.,clock))*mix(1.,.64,glow);
        float flicker=sin(phase*6.-length(xy)*.463+i*.014);
        light=mix(first,last,blend)*(.942+.18*flicker);
        vec4 mv=modelViewMatrix*vec4(pos,1.);
        mv.xy+=position.xy*length(modelMatrix[0].xyz)*mix(4.2,5.6,lamps);
        gl_Position=projectionMatrix*mv;
        p=uv*2.-1.;
      }`,
    fragmentShader:`
      varying vec3 light;
      varying vec2 p;
      varying float fade;
      uniform float lamps;
      void main(){
        float r=length(p);
        float led=1.-smoothstep(.151,.249,r);
        float halo=exp(-r*4.)*(1.-smoothstep(.66,1.,r));
        float alpha=max(halo*(.756+.378*lamps),led)*fade;
        vec3 pigment=pow(max(light,vec3(0.)),vec3(1.51))*(.81+lamps*.6);
        gl_FragColor=vec4(pigment+.326*lamps*(1.-smoothstep(0.,.151,r)),alpha);
        #include <colorspace_fragment>
      }`,
  });
  const geometries=frames();
  const mesh=new T.InstancedMesh(geometries[0],material,fleet);
  mesh.name="Meridian / 360 lights";
  mesh.frustumCulled=false;
  mesh.position.set(132,75,-37);
  mesh.scale.setScalar(1.19);
  mesh.rotation.order="YXZ";
  mesh.rotation.y=-1.224;
  mesh.rotation.x=-.43;
  mesh.visible=false;
  h.root.add(mesh);
  mesh.addEventListener("dispose",()=>{
    for(const geo of geometries)if(geo!==mesh.geometry)geo.dispose();
  });
  return (elapsed:number|undefined)=>{
    mesh.visible=elapsed!==undefined && elapsed>=0 && elapsed<length;
    if(!mesh.visible || elapsed===undefined)return;
    clock.value=elapsed;
    phase.value=elapsed%interval;
    act.value=Math.floor(elapsed/interval);
    mesh.geometry=geometries[act.value];
  };
}
