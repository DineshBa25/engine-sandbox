import * as T from "three";
import {instances,model} from "../../harbor/model";
import {seeded} from "../../plan";
import type {House} from "../houseKit";
import {bronze,centre,first,last,iron,nectar,type V} from "./plan";
import {ring,turn} from "../interiors/decor";

function wing(side:number) {
  const b=model();
  // Two scalloped lobes, dark venation and a border of small ivory spots.
  for(const back of [false,true]){
    const r=back ? .067:.101,z=back ? .056:-.052;
    const at=(i:number,f:number):V=>{
      const a=i*Math.PI/9,t=(1+.036*Math.cos(7*a))*f;
      return [side*r*(.81+t*Math.cos(a)),0,z+(.054*Math.sin(a)-.024*Math.cos(a))*t];
    };
    for(let i=0;i<18;i++){
      const p=at(i,1),q=at(i+1,1);
      b.faces("#101725",[[0,0,0],p,q]);
      const mid:V=[side*.039,.001,z*.72];
      const a=at(i+.073,.776),d=at(i+.968,.776);
      a[1]=d[1]=.001;
      b.faces(i%3 ? "#fda543":"#fc7126",[mid,a,d]);
      b.faces("#ee882a",[[mid[0],-.001,mid[2]],[a[0],-.001,a[2]],[d[0],-.001,d[2]]]);
      if(i%2===0)b.add(new T.OctahedronGeometry(.005),i%6 ? "#fff7d6":"#5ee5ff",at(i,.876));
    }
  }
  return b.finish();
}

export function pollinators(h:House) {
  const group=new T.Group(),rand=seeded(33772),body=model();
  group.name="Orchid house / glasswings";
  h.room.add(group);
  const b=model();
  turn(b,iron,[nectar.x,.654,nectar.z],[[.065,0],[.04,.093],[.039,.352],[.107,.406],[.194,.497],[0,.497]],16);
  ring(b,bronze,[nectar.x,1.146,nectar.z],.191,.016);
  for(let i=-1;i<2;i++){
    const v=nectar.z+.097*i;
    b.add(new T.CylinderGeometry(.077,.077,.014,12),"#f09f48",[nectar.x,1.16,v]);
    b.add(new T.CylinderGeometry(.046,.046,.014,12),"#ffe598",[nectar.x,1.17,v]);
  }
  h.decor(b,"Orchid house / nectar stand");
  const bugs=Array.from({length:17},(_,i)=>({a:rand()*6.28,size:.39+.317*rand(),
    x:(i%2 ? 1:-1)*(.524+.317*rand()),y:1.29+.878*rand(),
    z:last+1.13+(first-last-2.26)*rand(),rate:.619+.439*rand()}));
  body.add(new T.SphereGeometry(.011,6,5).scale(1,1,6),"#15151c",[0,0,0]);
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const bodies=instances(group,body.finish(),bugs.length,material);
  const wings=[-1,1].map(s=>instances(group,wing(s),bugs.length,material.clone()));
  for(const mesh of [bodies,...wings]){
    mesh.frustumCulled=false;
    mesh.name="Glasswings";
  }
  const pose=new T.Object3D(),m=new T.Matrix4();
  let feeding=false,closeness=0;
  h.action(nectar.x,nectar.z,1.594,"Orchid house / nectar","Feed butterflies","Cover nectar",on=>{
    feeding=on;
    return on ? "The butterflies are gathering at the orange slices.":"The butterflies are returning to the orchids.";
  });
  return (time:number,dt:number,nearby:boolean)=>{
    group.visible=nearby;
    if(!nearby)return;
    closeness=T.MathUtils.damp(closeness,feeding ? 1:0,1.241,dt);
    bugs.forEach(({a,x,y,z,size,rate},i)=>{
      const t=time*rate+a;
      const near=i<10 ? closeness:0;
      const r=.262+.169*(i%3);
      pose.position.set(
        T.MathUtils.lerp(centre+x+.287*Math.cos(t*1.51),nectar.x+.185+r*Math.sin(t),near),
        T.MathUtils.lerp(y+.19*Math.cos(t*1.641),1.291+i*.048+.135*Math.sin(t*1.95),near),
        T.MathUtils.lerp(z+.847*Math.sin(t),nectar.z+r*Math.cos(t),near));
      pose.rotation.set(.119*Math.cos(t),a+t+.269*Math.sin(t),.221*Math.sin(t*1.81));
      pose.scale.setScalar(size);
      pose.updateMatrix();
      bodies.setMatrixAt(i,pose.matrix);
      const fold=.42+.783*Math.sin(t*34);
      for(let j=0;j<2;j++)wings[j].setMatrixAt(i,m.makeRotationZ(j ? fold:-fold).premultiply(pose.matrix));
    });
    for(const mesh of [bodies,...wings])mesh.instanceMatrix.needsUpdate=true;
  };
}
