import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {canvasMap} from "../../aircraft/geometry";
import {seeded} from "../plan";

// Keep the same size and blush after the fruit leaves its spur.
export type Harvest={size:number;tint:string;orin?:boolean};
export const stalkHeight=.079;

function peel(mixed:boolean){
  const rand=seeded(65731);
  const map=canvasMap(256,mixed ? 256:128,c=>{
    const blush=c.createLinearGradient(0,0,0,128);
    for(const [t,color] of [[0,"#61250e"],[.14,"#f7ad43"],[.26,"#fa6234"],
        [.5,"#da2821"],[.79,"#bc2424"],[.92,"#fd8034"],[1,"#732718"]] as const)
      blush.addColorStop(t,color);
    c.fillStyle=blush;c.fillRect(0,0,256,128);
    // Narrow, broken vertical stripes and small pale skin pores. Wrap
    // marks through the seam so rotating an apple never reveals a join.
    for(let i=0;i<890;i++){
      const stripe=i<172,r=stripe ? .35+rand()*2:.23+rand()*.47;
      const a=rand()*256,y=rand()*128,h=stripe ? 5+rand()*38:r,angle=stripe ? rand()*.09-.045:0;
      c.fillStyle=stripe ? (i%5 ? "#a10f1e38":"#fff37a40"):"#fff2adac";
      for(const x of [a,a<128 ? a+256:a-256]){
        c.beginPath();c.ellipse(x,y,r,h,angle,0,Math.PI*2);c.fill();
      }
    }
    if(!mixed)return;
    // The lower half of the same skin sheet holds the golden Orin.
    // Clip the russet strokes to the second fruit, including at the seam.
    c.save();
    c.translate(0,128);
    c.beginPath();c.rect(0,0,256,128);c.clip();
    const gold=c.createLinearGradient(0,0,0,128);
    for(const [at,tint] of [[0,"#865329"],[.12,"#b6ad47"],[.36,"#e3db67"],
      [.65,"#c1ca4a"],[.91,"#91a63b"],[1,"#704629"]] as const)gold.addColorStop(at,tint);
    c.fillStyle=gold;c.fillRect(0,0,256,128);
    for(let i=0;i<860;i++){
      const u=rand()*256,v=rand()*128,r=.26+rand()*.58;
      const h=i<54 ? 2+rand()*5:r;
      c.fillStyle=i%5 ? "#78481c9e":"#fffdc5ce";
      for(const x of [u,u<128 ? u+256:u-256]){
        c.beginPath();c.ellipse(x,v,r,h,.24,0,Math.PI*2);c.fill();
      }
    }
    c.restore();
  });
  map.wrapS=T.RepeatWrapping;
  return map;
}

const sections=16;
const profile=[[0,-41],[16,-51],[33,-52],[47,-40],[59,-12],[62,9],
  [59,29],[47,46],[30,54],[20,53],[9,45],[0,39]];

// Reuse the skin and its UV seam down the lane. Keep the original
// shoulder, waist and lower curve when the stalk is too small to see.
export function distantApples(source:T.InstancedMesh){
  const geometry=new T.BufferGeometry(),indices:number[]=[];
  for(const [name,data] of Object.entries(source.geometry.attributes))geometry.setAttribute(name,data);
  for(let i=0;i<sections;i+=2){
    const a=i*profile.length,b=(i+2)*profile.length;
    indices.push(b+3,a+3,b,a+3,b+3,a+5,b+5,a+5,b+3,
      a+5,b+5,a+7,b+7,a+7,b+5,a+7,b+7,a+11);
  }
  geometry.setIndex(indices);
  return new T.InstancedMesh(geometry,source.material,source.instanceMatrix.count);
}

export function ripeApples(count:number,mixed=false){
  // Revolve a dimpled crown, rounded shoulders and a recessed calyx.
  const body=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(.001*r,.001*h)),sections);
  const {position,uv}=body.attributes;
  for(let i=0;i<position.count;i++){
    const angle=uv.getX(i)*Math.PI*2,dy=position.getY(i);
    const rib=Math.cos(angle*5+.3)*(.009+Math.abs(dy)*.37);
    position.setXYZ(i,position.getX(i)*(1+rib),dy*(1+rib),position.getZ(i)*(1+rib));
  }
  // Average the duplicated seam normals and close both polar fans.
  body.computeVertexNormals();
  const n=body.attributes.normal,step=profile.length;
  for(let i=0;i<step;i++){
    const j=position.count-step+i;
    const v=new T.Vector3().fromBufferAttribute(n,i).add(new T.Vector3().fromBufferAttribute(n,j)).normalize();
    n.setXYZ(i,v.x,v.y,v.z);n.setXYZ(j,v.x,v.y,v.z);
  }
  for(let i=0;i<position.count;i+=step){
    n.setXYZ(i,0,-1,0);n.setXYZ(i+step-1,0,1,0);
  }
  const stalk=new T.CylinderGeometry(.0034,.0027,stalkHeight-.036,6);
  stalk.translate(0,(stalkHeight+.036)/2,0);
  for(let i=0;i<stalk.attributes.position.count;i++){
    const p=stalk.attributes.position;
    p.setX(i,p.getX(i)+.005*Math.sin(Math.PI*(p.getY(i)-.036)/(stalkHeight-.036)));
    stalk.attributes.uv.setXY(i,0,-1);
  }
  const shape=mergeGeometries([body,stalk])!;
  const material=new T.MeshStandardMaterial({map:peel(mixed),roughness:.39});
  if(mixed)shape.setAttribute("orin",new T.InstancedBufferAttribute(new Uint8Array(count),1));
  material.customProgramCacheKey=()=>mixed ? "orchard-cultivars":"orchard-peel";
  material.onBeforeCompile=s=>{
    if(mixed)s.vertexShader="attribute float orin;\n"+s.vertexShader.replace(
      "#include <uv_vertex>",`#include <uv_vertex>
        if(vMapUv.y>=0.)vMapUv.y=.5*(1.-orin)+mix(.012,.488,vMapUv.y);`);
    s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        if(vMapUv.y<0.)diffuseColor.rgb=vec3(.11,.047,.009);`);
  };
  return new T.InstancedMesh(shape,material,count);
}
