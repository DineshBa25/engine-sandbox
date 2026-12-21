import * as T from "three";
import type {House} from "../houseKit";
import {seeded,type Point} from "../../plan";
import {lodge} from "../route";
import {model} from "../../harbor/model";
import {bay,bronze,centre,count,first,iron,last,valve} from "./plan";
import {structure} from "./structure";
import {planting} from "./planting";
import {pollinators} from "./pollinators";

function irrigation(h:House) {
  const b=model();
  const wheel=model(),x=valve.x,z=valve.z;
  b.box(iron,[x+.08,.813,z],.211,.66,.321);
  b.box(bronze,[x-.046,.857,z],.076,.475,.237);
  wheel.add(new T.TorusGeometry(.137,.019,7,26).rotateY(Math.PI/2),"#ba3927",[0,0,0]);
  wheel.add(new T.CylinderGeometry(.041,.041,.142,9).rotateZ(Math.PI/2),bronze,[0,0,0]);
  for(let i=0;i<5;i++)wheel.span("#a6321c",[0,0,0],[0,.132*Math.cos(1.257*i),.132*Math.sin(1.257*i)],.024);
  const hand=h.movable(h.room,wheel,"Orchid house / mist valve");
  hand.position.set(x-.149,.839,z);
  for(const s of [-1,1]){
    const u=centre+s*.697;
    b.add(new T.CylinderGeometry(.025,.025,first-last,9).rotateX(Math.PI/2),bronze,[u,3.562,(first+last)/2]);
    for(let i=0;i<=count;i++){
      const v=first-i*bay;
      b.box(iron,[u,3.707,v],.026,.34,.026);
      if(i<count)b.add(new T.CylinderGeometry(.054,.023,.114,10),bronze,[u,3.49,v-bay*.5]);
    }
  }
  h.decor(b,"Orchid house / irrigation");
  const rand=seeded(37027);
  const drops=Array.from({length:1152},(_,i)=>({side:i%2 ? -1:1,z:first-(.5+Math.floor(i/2)%count)*bay,
    offset:rand(),rate:.51+rand()*.39,angle:rand()*Math.PI*2,r:Math.sqrt(rand())*.693}));
  const points=new T.BufferGeometry();
  const coords=new T.BufferAttribute(new Float32Array(drops.length*3),3);
  coords.setUsage(T.DynamicDrawUsage);
  points.setAttribute("position",coords);
  const mat=new T.PointsMaterial({size:.012,color:"#bffcff",transparent:true,opacity:.68,depthWrite:false});
  const mist=new T.Points(points,mat);
  mist.name="Orchid house / mist";
  mist.frustumCulled=false;
  mist.visible=false;
  h.room.add(mist);
  let on=false,open=0;
  h.action(x,z,1.633,"Orchid house / irrigation","Mist orchids","Stop mist",drizzle=>{
    on=drizzle;
    return on ? "The misters are watering the hanging baskets.":"Mist off.";
  });
  return (time:number,dt:number,nearby:boolean)=>{
    if(!nearby) {
      mist.visible=false;
      return;
    }
    open=T.MathUtils.damp(open,on ? 1:0,5,dt);
    hand.rotation.x=open*Math.PI*1.82;
    mist.visible=open>.005;
    if(!mist.visible)return;
    mat.opacity=open*.73;
    drops.forEach(({side,z,offset,rate,angle,r},i)=>{
      const t=(time*rate+offset)%1;
      coords.setXYZ(i,centre+side*(.697+.57*t)+t*r*Math.cos(angle),3.435-t*(1.824+.911*t),z+t*r*Math.sin(angle));
    });
    coords.needsUpdate=true;
  };
}

export function conservatory(h:House) {
  structure(h);
  planting(h);
  const butterflies=pollinators(h),mist=irrigation(h);
  let lastTime=0;
  return (p:Point,time:number)=>{
    const dt=Math.min(.15,Math.max(0,time-lastTime));
    lastTime=time;
    const nearby=Math.abs(p.x-lodge.x-centre)<24 && Math.abs(p.z-lodge.z-first)<29;
    butterflies(time,dt,nearby);
    mist(time,dt,nearby);
  };
}
