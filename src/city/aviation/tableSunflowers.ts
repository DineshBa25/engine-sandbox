import * as T from "three";
import type {Batch} from "./bayPavement";

type Point=[number,number,number];

// Two rows of curved rays overlap the seed disc. All three heads
// share one draw with the jug, including the little golden florets.
function sunflower(b:Batch,x:number,y:number,z:number,turn:T.Quaternion){
  const at=(u:number,v:number,h:number):Point=>{
    const p=new T.Vector3(u,v,h).applyQuaternion(turn);
    return [x+p.x,y+p.y,z+p.z];
  };
  const seed=new T.OctahedronGeometry(.0026);
  b.addOwned(new T.SphereGeometry(.031,16,7).scale(1,1,.58),"#562716",[x,y,z],turn);
  for(let i=0;i<39;i++){
    const t=Math.sqrt((i+.5)/39),r=.029*t,a=2.4*i;
    b.add(seed,t>.79 ? "#ed9120":i%2 ? "#a45919":"#703418",
      at(Math.cos(a)*r,Math.sin(a)*r,.0178*Math.sqrt(1-(r/.031)**2)));
  }
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,c=Math.cos(a),s=Math.sin(a);
    const short=!!(i%2),depth=short ? -.005:.003;
    const ray=(r:number,w:number,h:number)=>at(c*r-s*w,s*r+c*w,h+depth);
    const root=ray(.017,0,0),left=ray(.038,.009,.003),right=ray(.038,-.009,.003);
    const fold=ray(.042,0,0),p=ray(.057,.009,.008),q=ray(.057,-.009,.009);
    const reach=(short ? .066:.076)+.003*Math.sin(13*i);
    const end=ray(reach,.004,.011+.006*Math.cos(i)),ridge=ray(.059,0,.004);
    b.faces("#df7214",[root,left,fold,root,fold,right]);
    b.faces(short ? "#f9a713":"#ffd236",[left,p,fold,p,ridge,fold,p,end,ridge]);
    b.faces(short ? "#eb9210":"#ffb919",[right,fold,q,q,fold,ridge,q,ridge,end]);
  }
}

// Attach both halves of the leaf at the same point on the cut stem.
function leaf(b:Batch,start:Point,yaw:number){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const point=(r:number,h:number,w=0):Point=>[start[0]+c*r-s*w,start[1]+h,start[2]+s*r+c*w];
  const centre=point(.051,.023),end=point(.114,-.014);
  for(const side of [-1,1]){
    const base=point(.017,.009,.022*side),edge=point(.045,.015,.036*side);
    const tip=point(.081,.002,.019*side);
    b.faces(side===1 ? "#558124":"#709936",[start,base,centre,base,edge,centre,edge,tip,centre,tip,end,centre]);
  }
}

export function tableSunflowers(b:Batch,base:number){
  for(const d of [-1,0,1]){
    const u=d*.096,h=base+(d===0 ? .433:d>0 ? .348:.31),v=-.91+d*.057;
    const joint:Point=[u*.3,base+.244,-.91+d*.016];
    b.span("#496129",[0,base+.164,-.91],joint,.009);
    b.span("#698030",joint,[u,h,v],.009);
    leaf(b,joint,2.094*d+.42);
    const turn=new T.Quaternion().setFromEuler(new T.Euler(-.39,1.57*d+.31,0,"YXZ"));
    sunflower(b,u,h,v,turn);
  }
}
