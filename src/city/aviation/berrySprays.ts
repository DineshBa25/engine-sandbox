import * as T from "three";
import {model,instances} from "../harbor/model";
import type {cityView} from "../visibility";

type V=[number,number,number];

// One pair of shoots per bush at walking distance. Leaves fold along
// the midrib. The small dark discs face out of the fruiting cluster.
function shoots(){
  const parts=model();
  const foliage=["#537c34","#44722d","#70973e","#38643a","#6a8a3c"];
  function leaf(origin:V,bearing:number,rise:number,color:string){
    const c=Math.cos(bearing),s=Math.sin(bearing);
    const point=(t:number,u:number,v:number):V=>[
      origin[0]+c*t-s*u,origin[1]+rise*t+v,origin[2]+s*t+c*u
    ];
    const mid=point(.057,0,.006),tip=point(.118,0,-.007);
    for(const side of [-1,1]){
      const back=point(.033,.019*side,.009),front=point(.078,.024*side,.009);
      parts.faces(color,[origin,mid,back,back,mid,front,front,mid,tip]);
    }
  }
  for(const side of [-1,1]){
    const a:V=[.08*side,.29,0],b:V=[.49*side,.62,.07];
    const c:V=[.77*side,side<0 ? .73:.82,.14];
    const end:V=[c[0]+.125*side,c[1]+.047,c[2]+.06];
    parts.span("#794629",a,b,.009);
    parts.span("#805438",b,c,.006);
    parts.span("#a39546",c,end,.004);
    for(let i=0;i<9;i++){
      const from=i<5 ? b:c,to=i<5 ? c:end,t=i<5 ? (i+1)/5:(i-4)/4;
      const base:V=[0,0,0];
      for(let k=0;k<3;k++)base[k]=from[k]+(to[k]-from[k])*t;
      leaf(base,Math.atan2(i%2 ? -1:1,side*.58)+i*.39-.95,.48*Math.sin(i*4.12)*side,foliage[i%5]);
    }
    const neck:V=[c[0]+.059*side,c[1]-.026,c[2]];
    parts.span("#ae8855",c,neck,.004);
    parts.span("#917147",neck,[neck[0],neck[1]-.054,neck[2]],.003);
    for(let i=0;i<7;i++){
      const angle=i*2.4;
      const x=neck[0]+Math.cos(angle)*.019,z=neck[2]+Math.sin(angle)*.019,y=neck[1]-.007-i*.0079;
      const berry:V=[x,y,z];
      parts.span("#b19550",[neck[0],y+.007,neck[2]],berry,.0024);
      const paint=i===0 ? "#a66582":i%3 ? "#43568c":"#657bb1";
      parts.addOwned(new T.SphereGeometry(.0119,6,4).scale(1,.58,1),paint,berry);
      const spot:V=[x+.0112*Math.cos(angle),y-.001,z+.0112*Math.sin(angle)];
      parts.addOwned(new T.CircleGeometry(.004,5).rotateY(Math.PI/2-angle),"#182541",spot);
    }
  }
  return parts.finish();
}

export function fruitSprays(root:T.Group,view:ReturnType<typeof cityView>,bushes:T.Matrix4[]){
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const mesh=instances(root,shoots(),bushes.length,material);
  mesh.name="Hay Ridge / fruiting shoots";
  mesh.receiveShadow=true;
  const list=view.batch(mesh),base=new T.Vector3();
  const near=(eye:T.Vector3)=>eye.distanceToSquared(base)<6*6;
  return (visible:boolean)=>{
    mesh.visible=visible;
    if(!visible)return;
    list.candidates.length=0;
    for(const m of bushes){
      base.setFromMatrixPosition(m);
      if(view.fromCamera(near))list.candidates.push(m);
    }
    list.draw(true);
  };
}
