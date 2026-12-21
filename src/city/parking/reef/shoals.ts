import * as T from "three";
import {model,instances} from "../../harbor/model";
import {seeded} from "../../plan";
import {underwater,type Sea} from "./light";
import {feederName,length} from "./plan";

type P=[number,number,number];
const navy="#091c3c",lemon="#ffcf22",ice="#fff8d3";
function swimmer(species:"shark"|"blue"|"gold") {
  const b=model(),big=species==="shark",blue=species==="blue";
  const skin=big ? "#638192":blue ? "#2760ee":lemon;
  const h=big ? .126:.293;
  const body=(x:number,y:number,z:number,w:number,d:number,r:number,c:string)=>
    b.add(new T.SphereGeometry(1,16,9).scale(w,d,r),c,[x,y,z]);
  body(0,0,0,.508,h,.114,skin);
  if(big) {
    body(-.265,0,0,.454,.091,.085,skin);
    body(.025,-.035,0,.463,.099,.111,"#b8d1db");
    b.faces(skin,[[-.19,.081,0],[-.168,.345,0],[.05,.103,0],
      [-.609,0,0],[-.926,.268,0],[-.745,.016,0],
      [-.607,0,0],[-.949,-.188,0],[-.738,.043,0]]);
  } else {
    const rim=blue ? navy:"#e27719";
    for(const s of [-1,1]){
      b.faces(rim,[[-.386,.082*s,0],[-.451,.363*s,0],[.234,.215*s,0]]);
      b.faces(lemon,[[-.332,0,0],[-.693,s*.233,0],[-.624,0,0]]);
    }
    body(-.408,0,0,.102,.112,.053,rim);
    body(.431,-.038,0,.115,.066,.057,skin);
  }
  for(const s of [-1,1]) {
    const x=big ? .368:.318,z=big ? .074:.088;
    const eye=big ? .028:.046;
    body(x,.041,s*z,eye,eye,.019,ice);
    body(x+.006,.04,s*(z+.009),.74*eye,.74*eye,.018,navy);
    if(big) {
      b.faces(skin,[[.146,-.03,s*.088],[-.215,-.093,s*.486],[-.037,-.021,s*.094]]);
      for(let i=0;i<4;i++)b.span("#293f53",[.18-i*.027,-.021,.115*s],[.19-i*.027,.042,.112*s],.007);
      b.span(navy,[.334,-.061,.069*s],[.442,-.05,.042*s],.009);
    } else if(blue) {
      body(-.095,.063,s*.093,.316,.13,.021,navy);
      body(-.156,.072,s*.107,.115,.057,.013,"#3480ff");
      b.faces(lemon,[[.05,-.052,.108*s],[.191,-.012,.112*s],[.012,-.092,.178*s]]);
    } else {
      for(const [i,d] of [-.246,.011,.22].entries()){
        const m=i===1 ? .29:.237,r=i===1 ? .115:.102;
        body(d,0,0,.071,m+.029,r+.012,navy);
        body(d-.049,0,0,.034,m+.021,r+.014,ice);
      }
    }
  }
  return b.finish();
}
function ray() {
  const b=model(),hue="#254660";
  b.add(new T.SphereGeometry(1,14,9).scale(.561,.124,.352),hue,[0,0,0]);
  for(const s of [-1,1]){
    const point=(u:number,v:number):P=>[.479-.776*u-v*(1.06-.997*u),-.076*u*u,s*(.051+u*1.16)];
    for(let i=0;i<9;i++){
      const a=i/9,d=(i+1)/9;
      b.faces(hue,[point(a,0),point(a,1),point(d,0),point(d,0),point(a,1),point(d,1)]);
      const pos=point(a,.32);
      b.add(new T.SphereGeometry(.026,6,4),"#91ccdd",pos);
    }
    b.add(new T.SphereGeometry(.039,8,5),navy,[.318,.079,s*.217]);
  }
  b.span(hue,[-.47,0,0],[-1.596,-.18,0],.027);
  return b.finish();
}

export function shoals(root:T.Group,sea:Sea) {
  const rand=seeded(97013),count=24;
  const gold=instances(root,swimmer("gold"),count,underwater(sea,"fish"));
  const blue=instances(root,swimmer("blue"),count,underwater(sea,"fish"));
  const sharks=instances(root,swimmer("shark"),2,underwater(sea,"shark"));
  const rays=instances(root,ray(),3,underwater(sea,"ray"));
  gold.name=feederName;
  for(const mesh of [gold,blue,sharks,rays])mesh.frustumCulled=false;
  const fish=Array.from({length:count},()=>({a:rand()*6.28,h:rand()*1.738,r:rand(),size:rand()*.244+.303}));
  const pose=new T.Object3D();
  function swim(mesh:T.InstancedMesh,i:number,x:number,y:number,z:number,dx:number,dz:number,scale:number,pitch=0) {
    pose.position.set(x,y,z);
    pose.rotation.set(0,-Math.atan2(dz,dx),pitch,"YXZ");
    pose.scale.setScalar(scale);
    pose.updateMatrix();
    mesh.setMatrixAt(i,pose.matrix);
  }
  return (t:number,meal:number)=>{
    const swarm=Math.min(1,meal*.284)*Math.min(1,(14-meal)*.387);
    for(let i=0;i<count;i++){
      const {a,h,r,size}=fish[i],s=i%2 ? 1:-1;
      const q=a*.39+t*.42+i*1.63;
      swim(blue,i,6.677+(4.912+r)*Math.cos(q),1.644+h+.18*Math.sin(t+q),s*(3.168+.561*Math.sin(q)+.38*r),
        -4.91*Math.sin(q),s*.561*Math.cos(q),size,.077*Math.cos(t+q));
      const d=t*(.488+.188*r)+a+2*r,zSpan=4.526-(3.91-.655*r)*swarm;
      const x=length+2.131+.865*Math.cos(d)-(.567+r*.445)*swarm;
      const y=1.287+h+.24*Math.cos(d*2)+swarm*(.268-h*.56+.325*Math.cos(t*1.244+a*8));
      swim(gold,i,x,y,Math.sin(d)*zSpan,-.926*Math.sin(d),zSpan*Math.cos(d),size,-.197*Math.sin(d));
    }
    for(let i=0;i<3;i++){
      const a=i*2.094+t*.298;
      swim(rays,i,7.818+5.366*Math.cos(a),3.971+.365*Math.cos(a)+.425*i,4.966*Math.sin(a),
        -5.366*Math.sin(a),4.966*Math.cos(a),1.028+.156*i,.096*Math.sin(t));
    }
    for(let i=0;i<2;i++){
      const a=t*.243+i*Math.PI;
      // The ends of this oval cross the sides of the curved glass.
      // Climb above the tunnel before crossing the centreline.
      const climb=Math.cos(a);
      swim(sharks,i,8.88+6.85*climb,2.386+2.85*climb*climb,3.871*Math.sin(a),
        -6.85*Math.sin(a),3.871*climb,1.828,-.411*Math.sin(2*a));
    }
    for(const m of [blue,gold,rays,sharks])m.instanceMatrix.needsUpdate=true;
  };
}

export function currents(root:T.Group) {
  const n=182;
  const beads=instances(root,new T.IcosahedronGeometry(1),n,new T.MeshBasicMaterial({color:"#acefff",transparent:true,opacity:.45,depthWrite:false}));
  const food=instances(root,new T.SphereGeometry(.023,6,4),52,new T.MeshBasicMaterial({color:"#ffca8b"}));
  beads.frustumCulled=food.frustumCulled=false;
  const rand=seeded(159);
  const bubbles=Array.from({length:n},(_,i)=>({
    x:1.457+i%4*3.336+rand()*.271,z:(i%8<4 ? 1:-1)*(3.03+rand()*.253),
    a:rand()*6.28,r:.012+rand()*.022,
  }));
  const mat=new T.Matrix4();
  return (t:number,meal:number)=>{
    for(let i=0;i<n;i++) {
      const {x,z,a,r}=bubbles[i];
      const y=(a+t*(.397+r*6.7))%6.28;
      mat.makeScale(r,r,r).setPosition(x+.149*Math.sin(y*5+a),.516+y,z+.127*Math.cos(y*6));
      beads.setMatrixAt(i,mat);
    }
    beads.instanceMatrix.needsUpdate=true;
    food.visible=meal>0;
    if(meal<=0)return;
    for(let i=0;i<food.count;i++){
      const {a,z}=bubbles[i],d=(14-meal)*.617-a*.34;
      mat.makeScale(1,1,1).setPosition(length+1.39+.397*Math.sin(a),4.46-d,z*.34*Math.cos(7*a+d*.493));
      food.setMatrixAt(i,mat);
    }
    food.instanceMatrix.needsUpdate=true;
  };
}
