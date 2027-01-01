import * as T from "three";
import {downstairs,homesteads,porchSteps,upstairs,frontFence,frontPier} from "./farmGround";
import {potWall,stairPot} from "./porchPots";
import {columns} from "./porchRoof";
import type {Encounter} from "../sidewalks";
import type {Point,obstacles} from "../plan";
import type {Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";

export const finishes=[
  ["#efe5ce","#445760","#29504c","#983e29"],
  ["#d2dac6","#8c4938","#37504e","#2c5550"],
  ["#ad4637","#34454e","#2b4c43","#215247"],
  ["#e7ca8d","#485256","#6a4030","#275157"]
];
const trim="#fff2d9",stone="#827969",timber="#805a38";
export const finishAt=(x:number,z:number)=>finishes[(x*7+Math.floor(z))&3];
type V=[number,number,number];

// Front doors and garden gates face the lane on either side of the road.
// Keep the house, its paving, lamp and collision volume on one building pad.
export function farmhouse(b:Batch,c:CanvasRenderingContext2D,solids:ReturnType<typeof obstacles>,
  lamp:Lamp,x:number,y:number,z:number,side:number){
  const [siding,slate,shutter]=finishAt(x,z);
  const p=(a:number,h:number,d:number):V=>[x+a,y+h,z+side*d];
  const box=(color:string,a:number,h:number,d:number,l:number,t:number,w:number)=>
    b.box(color,p(a,h,d),l,t,w);
  const fill=(color:string,a:number,d:number,l:number,w:number)=>{
    c.fillStyle=color;c.fillRect(x+a-l/2,z+side*d-w/2,l,w);
  };
  function slope(a:number,h:number,d:number,l:number,run:number,rise:number,sign:number){
    const len=Math.hypot(run,rise);
    b.addOwned(new T.BoxGeometry(l,.19,len).rotateX(side*sign*Math.atan2(rise,run)),slate,
      p(a,h-rise/2,d+sign*run/2));
    box(trim,a,h-rise-.14,d+sign*run,l,.25,.12);
  }
  function gable(a:number,h:number,d:number,l:number,w:number,rise:number,attached=false){
    for(const i of [-1,1]){
      const end=a+i*l/2;
      b.faces(siding,[p(end,h,d-w/2),p(end,h,d+w/2),p(end,h+rise,d)]);
      // The kitchen roof dies into the rear wall instead of bringing
      // an eave and fascia through the dining room ceiling.
      const eave=(sign:number)=>attached && sign<0 ? -.14:.45;
      slope(a,h+rise,d,l+.86,w/2+eave(i),rise*(1+2*eave(i)/w),i);
      for(const k of [-1,1])b.span(trim,p(end+i*.42,h+rise,d),
        p(end+i*.42,h-2*eave(k)*rise/w,d+k*(w/2+eave(k))),.17);
    }
    box("#383d42",a,h+rise+.098,d,l+.9,.14,.26);
  }

  fill("#729049",1,.2,36,27);
  fill("#3445258c",2,-1,17,12);
  fill("#c3ad84",0,-12,2.1,10);
  fill("#baa47d",-11,-13.4,22,2);
  fill("#b79a74",11,3,5,16);
  box(stone,0,.25,0,14.86,.74,9.92);
  // Leave the stairwell open through the belt course. The wall panels
  // and sashes share the same openings from the porch and the hall.
  for(const s of [-1,1]){
    box(trim,0,3.4,s*4.81,14.7,.16,.16);
    box(trim,s*7.27,3.4,0,.16,.16,9.46);
    // Leave the lower edge at 5.96. The sloping roof drops to 6.27
    // at the outside of this board, below the previous 6.28 top.
    box(trim,0,6.085,s*4.82,14.8,.25,.22);
    box(trim,s*7.29,6.12,0,.22,.32,9.43);
  }
  gable(0,6.24,0,14.5,9.6,3.02);
  // Attached kitchen and a masonry chimney with a projecting cap.
  box(stone,-3.2,.24,7.29,7.4,.76,5);
  gable(-3.2,3.52,7.2,7.4,5.2,1.53,true);
  box("#904933",4.94,8.23,4.06,1.06,4.2,1.12);
  box(stone,4.94,10.29,4.06,1.25,.2,1.32);
  box("#412e24",4.94,10.46,4.06,.66,.18,.72);
  for(const i of [-1,1]){
    for(const d of [-4.83,4.83])box(trim,7.23*i,3.36,d,.22,5.71,.22);
    box(trim,7.29*i,7.1,0,.16,.94,1.16);
    box(shutter,7.4*i,7.1,0,.09,.68,.92);
  }
  // Full-length veranda, stairs, hanging lantern and low railings.
  box("#513b29",0,.314,-6.02,13.86,.548,2.5);
  slope(0,3.85,-4.71,14.52,2.93,.81,-1);
  for(const a of columns){
    box(trim,a,1.85,-7.06,.2,2.61,.2);
    box(stone,a,.81,-7.06,.36,.45,.36);
  }
  for(const i of [-1,1]){
    box(trim,i*4.04,1.45,-7.08,5.46,.135,.16);
    box(trim,i*4.04,.8,-7.08,5.46,.105,.13);
    for(let j=0;j<11;j++)box(trim,i*(1.65+j*.47),1.12,-7.08,.08,.64,.08);
    box("#53452c",i*4.35,.021,-7.909,4.99,.23,1.11);
    b.addOwned(potWall(stairPot),"#b85834",p(i*1.83,stairPot.center,-8.14));
    b.addOwned(new T.CylinderGeometry(.357,.353,.028,18),"#352314",p(i*1.83,.514,-8.14));
  }
  const {edge,rise,run,half,count}=porchSteps;
  for(let j=0;j<count;j++){
    const top=downstairs-(j+1)*rise-.048;
    box(stone,0,(top-.04)/2,-edge-(j+.5)*run,2*half-.044,top+.04,run);
  }
  lamp(-z+side*6.87,x,y+2.756,"#ffd499",1.09);
  // A slatted two-seat bench against the wall keeps the door clear.
  for(const a of [2.44,4.36])for(const d of [-5.25,-5.73])
    box("#293830",a,.89,d,.086,.51,.086);
  for(let i=0;i<4;i++){
    box("#c18b54",3.4,1.11,-5.22-.16*i,2.27,.077,.137);
    box("#a87141",3.4,1.29+.14*i,-5.16,2.27,.117,.09);
  }
  // The roof and chimney still stop aircraft. Room walls, furnishings
  // and the moving door have their own ground-level contact shapes.
  solids.add(x,z,14.73,9.7,y+9.46,y+6.06);
  solids.cameraWall(x,z,14.73,9.7,y+9.46,y,-side*2.42);
  solids.cameraWall(x-3.2,z+7.2*side,7.45,5.2,y+5.17,y);
  solids.add(x+3.4,z-side*5.46,2.26,.74,y+1.76);
  solids.add(x+12.92,z+3*side,6.96,11,y+.61);
  for(const i of [-1,1]){
    solids.add(x+4.04*i,z-side*7.52,5.55,1.86,y+1.75);
    solids.add(x-23+24.05*i,z-side*57.43,39.19,.2,y+1.12);
  }
  solids.add(x+4.94,z+4.06*side,1.1,1.15,y+10.56,y+6.05);
  solids.add(x-3.2,z+7.2*side,7.45,5.2,y+5.17,y+upstairs-.1);

  // Timber boundary with an opening opposite the steps, and a kitchen plot.
  for(const i of [-1,1]){
    const {bays,mid,length}=frontFence(i);
    solids.add(x+mid,z+side*frontPier.z,length+.27,.19,y+1.19);
    solids.add(x+i*frontPier.offset,z+side*frontPier.z,.31,.31,y+frontPier.top);
    for(let j=0;j<=bays;j++)box("#f3eed9",i*(frontPier.offset+2.85*j),.54,frontPier.z,.24,1.35,.24);
    for(const h of [.43,.98])box("#efebd1",mid,h,frontPier.z,length+.05,.16,.12);
  }
  for(let j=0;j<5;j++){
    const a=10+j*1.46;
    box("#624b30",a,.086,3,.98,.32,11);
    for(const i of [-1,1])box(timber,a+.51*i,.082,3,.08,.41,11.2);
  }
}

export function porchSeat(eye:Point & {height:number}):Encounter|undefined{
  if(eye.x<780)return;
  for(const h of homesteads){
    const distance=(h.z-eye.z)*h.side;
    if(distance<5.36 || distance>6.92 || Math.abs(eye.x-h.x-3.4)>1.88 || Math.abs(eye.height-h.level-.64)>.08)continue;
    const stool={x:h.x+3.4,z:h.z-5.5*h.side},name="South Inlet";
    return {...stool,name,line:"Farmhouse porch",action:"Sit on porch",reply:"",
      place:{name,stool,picnic:true,heading:h.side*1.25,pitch:-.094,
        cup:{x:stool.x+.73,z:stool.z,y:h.level+1.15}}};
  }
}
