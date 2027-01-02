import * as T from "three";
import {canvasMap,mesh,paint} from "./geometry";
import {pavedHalfWidth} from "./flight";
import {standMasts,standWidth,tugHome,wideStand} from "./alderStand";
import {airfieldSurface} from "./airfieldSurface";
import type {WeatherFront} from "../city/weather/conditions";

// One surface, including the two flared edges. Texture metres are
// measured from the centre of D and from the runway centreline.
export function wideApron(world:T.Group,front:WeatherFront,lamps:{value:number}){
  const {x,halfWidth:w,stop,end,flare,apron,radius:r,hold,lane}=wideStand;
  const positions:number[]=[],uv:number[]=[],index:number[]=[];
  const length=end-pavedHalfWidth;
  for(const u of [pavedHalfWidth,flare,apron,end]){
    const i=positions.length/3;
    for(const sign of [-1,1]){
      const dx=sign*standWidth(u);
      positions.push(x+dx,0,-u);
      uv.push(.5+dx/(2*w),(u-pavedHalfWidth)/length);
    }
    if(i)index.push(i-2,i-1,i,i,i-1,i+1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const material=paint("#ffffff",0,.94);
  material.map=canvasMap(1024,1024,c=>{
    c.scale(1024/(2*w),1024/length);
    c.translate(w,end);
    c.fillStyle="#4c515a";c.fillRect(-w,-end,2*w,length);
    c.fillStyle="#737b81";c.fillRect(-w,-end,2*w,end-apron);
    // Service traffic stays outside the cross-hatched wing clearance.
    for(const s of [-1,1]){
      c.fillStyle="#484f57";
      c.fillRect(s*52,-end,s*8,end-apron);
      c.fillRect(s*9,-end,s*44,9);
    }
    for(let dx=-w;dx<w;dx+=9){
      for(let z=-end;z< -pavedHalfWidth;z+=9){
        c.fillStyle=(dx+z)%4===0 ? "#20283114":"#e8f2ff08";
        c.fillRect(dx,z,9,9);
        c.strokeStyle="#1b25334d";c.lineWidth=.085;c.strokeRect(dx,z,9,9);
      }
    }
    for(const s of [-1,1]){
      c.fillStyle="#ebece7";
      for(const d of [52,60])c.fillRect(s*d,-(d===52 ? end-9:end),.17,(d===52 ? end-9:end)-apron);
      c.fillRect(s*9,-end+9,s*43,.17);
      for(let u=apron+3;u<end-8;u+=6)c.fillRect(s*56,-u,.15,3);
      for(let dx=11;dx<58;dx+=6)c.fillRect(s*dx,-end+4.5,s*3,.15);
      c.fillStyle="#b93731";c.fillRect(s*45.5,-stop-11,s*.43,stop+11-apron);
      c.fillStyle="#1b20283d";
      c.fillRect(s*(lane+.55),-flare,s*(wideStand.shoulder-.55),flare-pavedHalfWidth);
      for(const d of [lane,lane+.55]){
        c.beginPath();
        c.moveTo(s*d,-pavedHalfWidth);c.lineTo(s*d,-flare);c.lineTo(s*(d+w-wideStand.shoulder-lane),-apron);
        c.lineWidth=.19;c.strokeStyle="#ffca52";c.stroke();
      }
      c.beginPath();
      c.moveTo(s*45,-apron);c.lineTo(s*45,-stop-11);c.lineTo(0,-stop-11);
      c.strokeStyle="#f0f0ec";c.lineWidth=.26;c.stroke();
      // Outside the wing envelope, mark the equipment keep-clear strip.
      c.strokeStyle="#efb5a4";c.lineWidth=.19;
      for(let i=0;i<19;i++){
        const z=-apron-4.1*i;
        c.beginPath();c.moveTo(s*46,z);c.lineTo(s*51,z-4);c.stroke();
      }
    }
    c.fillStyle="#ffcb52";
    for(const u of [hold,hold-1]){
      c.fillRect(-lane,-u,2*lane,.3);
      for(let j=-lane;j<lane;j+=1.5)c.fillRect(j,-u+2,1,.3);
    }
    c.beginPath();
    c.arc(-r,-r,r,Math.PI/2,0,true);
    c.moveTo(r,0);c.arc(r,-r,r,Math.PI/2,Math.PI);
    c.lineTo(0,-stop);c.moveTo(-4,-stop);c.lineTo(4,-stop);
    c.strokeStyle="#262423";c.lineWidth=.68;c.stroke();
    c.strokeStyle="#ffcb52";c.lineWidth=.32;c.stroke();
    c.fillRect(-6,-stop-9,12,6);
    c.fillStyle="#20272c";c.font="bold 5px sans-serif";c.textAlign="center";
    c.fillText("W1",0,-stop-4.25);
    // Keep the tractor box ahead of the stop and the nose overhang.
    c.strokeStyle="#f1f1e9";c.lineWidth=.2;
    c.strokeRect(-3,-tugHome-10,6,11);
    c.fillStyle="#f1f1e9";c.font="bold 2.5px sans-serif";
    c.fillText("TUG",0,-tugHome-4.5);
    for(const side of [-1,1]){
      c.fillStyle="#ae302a";c.fillRect(side*9-4,-hold-6,8,3.5);
      c.fillStyle="#ffffff";c.font="bold 2.7px sans-serif";
      c.fillText("18–36",side*9,-hold-3.25);
      for(let d=10;d<=26;d+=8){
        c.fillStyle="#e5e7de";c.fillRect(side*d-.175,-stop-4,.35,5);
      }
    }
  });
  // Shade the four pools of light in the existing wet pavement pass.
  // Distance is measured on the ramp, independent of camera origin.
  material.onBeforeCompile=shader=>{
    shader.uniforms.apronLamps=lamps;
    shader.fragmentShader="uniform float apronLamps;\n"+shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      vec2 offsetW1=vec2(abs(pavement.x-(${x.toFixed(1)}))-34.,-pavement.y);
      float a=length(offsetW1-vec2(0.,${standMasts[0].toFixed(1)}));
      float b=length(offsetW1-vec2(0.,${standMasts[1].toFixed(1)}));
      float pool=2.-smoothstep(0.,76.,a)-smoothstep(0.,76.,b);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.55,.57,.54)*apronLamps*pool;`);
  };
  airfieldSurface(material,front);
  material.customProgramCacheKey=()=>"wet-w1";
  const apronMesh=mesh(world,geometry,material,[0,0,0]);
  apronMesh.name="Port Alder / D to W1";
  apronMesh.receiveShadow=true;
}
