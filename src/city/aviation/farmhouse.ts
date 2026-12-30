import * as T from "three";
import {homesteads} from "./farmGround";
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
const trim="#fff2d9",glass="#48697c",stone="#827969",timber="#805a38";
type V=[number,number,number];

// Front doors and garden gates face the lane on either side of the road.
// Keep the house, its paving, lamp and collision volume on one building pad.
export function farmhouse(b:Batch,c:CanvasRenderingContext2D,solids:ReturnType<typeof obstacles>,
  lamp:Lamp,x:number,y:number,z:number,side:number){
  const [siding,slate,shutter,door]=finishes[(x*7+Math.floor(z))&3];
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
  function gable(a:number,h:number,d:number,l:number,w:number,rise:number){
    for(const i of [-1,1]){
      const end=a+i*l/2;
      b.faces(siding,[p(end,h,d-w/2),p(end,h,d+w/2),p(end,h+rise,d)]);
      slope(a,h+rise,d,l+.86,w/2+.45,rise*(1+.9/w),i);
      for(const k of [-1,1])b.span(trim,p(end+i*.42,h+rise,d),
        p(end+i*.42,h-.9*rise/w,d+k*(w/2+.45)),.17);
    }
    box("#383d42",a,h+rise+.098,d,l+.9,.14,.26);
  }

  fill("#729049",1,.2,36,27);
  fill("#3445258c",2,-1,17,12);
  fill("#c3ad84",0,-12,2.1,10);
  fill("#baa47d",-11,-13.4,22,2);
  fill("#b79a74",11,3,5,16);
  box(stone,0,.25,0,14.86,.74,9.92);
  box(siding,0,3.42,0,14.5,5.64,9.6);
  box(trim,0,3.42,0,14.7,.16,9.78);
  box(trim,0,6.12,0,14.8,.32,9.86);
  gable(0,6.24,0,14.5,9.6,3.02);
  // Attached kitchen and a masonry chimney with a projecting cap.
  box(siding,-3.2,1.7,7.2,7.4,3.64,5.2);
  gable(-3.2,3.52,7.2,7.4,5.2,1.53);
  box("#904933",4.94,8.78,.91,1.06,3.1,1.12);
  box(stone,4.94,10.29,.91,1.25,.2,1.32);
  box("#412e24",4.94,10.46,.91,.66,.18,.72);
  for(const i of [-1,1]){
    for(const d of [-4.83,4.83])box(trim,7.23*i,3.36,d,.22,5.71,.22);
    for(const a of [-5.3,-2.72,0,2.72,5.3])for(const h of [1.96,4.83]){
      if(h<3 && (!a || i>0 && a<0))continue;
      box(trim,a,h,4.84*i,1.38,1.88,.14);
      box(glass,a,h,4.925*i,1.12,1.59,.07);
      box(trim,a,h,4.97*i,1.17,.085,.07);
      box(trim,a,h,4.97*i,.064,1.6,.07);
      for(const k of [-1,1])box(shutter,a+.87*k,h,4.85*i,.34,1.82,.12);
    }
    for(const d of [-2.38,2.38])for(const h of [1.96,4.83]){
      box(trim,7.29*i,h,d,.19,1.88,1.48);
      box(glass,7.4*i,h,d,.08,1.6,1.2);
      box(trim,7.46*i,h,d,.08,.09,1.26);
    }
    box(trim,7.29*i,7.1,0,.16,.94,1.16);
    box(shutter,7.4*i,7.1,0,.09,.68,.92);
    box(glass,-3.18+1.9*i,1.82,9.81,1.48,1.28,.11);
  }
  box(trim,0,1.82,-4.91,1.75,2.56,.22);
  box(door,0,1.76,-5.04,1.39,2.35,.08);
  box(glass,0,2.19,-5.1,.98,1.04,.065);
  box("#e3ae58",.54,1.56,-5.13,.105,.19,.16);
  // Full-length veranda, stairs, hanging lantern and low railings.
  box(timber,0,.34,-6.02,13.86,.6,2.5);
  slope(0,3.85,-4.71,14.52,2.93,.81,-1);
  for(const a of [-6.72,-3.95,-1.35,1.35,3.95,6.72]){
    box(trim,a,1.85,-7.06,.2,2.61,.2);
    box(stone,a,.81,-7.06,.36,.45,.36);
  }
  for(const i of [-1,1]){
    box(trim,i*4.04,1.45,-7.08,5.46,.135,.16);
    box(trim,i*4.04,.8,-7.08,5.46,.105,.13);
    for(let j=0;j<11;j++)box(trim,i*(1.65+j*.47),1.12,-7.08,.08,.64,.08);
    box("#53452c",i*4.35,.021,-7.98,5.03,.23,1.2);
    b.addOwned(new T.CylinderGeometry(.365,.233,.66,14),"#b85834",p(i*1.83,.25,-8.14));
    b.addOwned(new T.CylinderGeometry(.41,.4,.12,14),"#da774e",p(i*1.83,.54,-8.14));
  }
  for(let j=0;j<3;j++)box(stone,0,.44-j*.18,-7.42-.33*j,2.4,.22,.35);
  box("#ffdb82",0,2.83,-6.87,.24,.35,.24);
  lamp(-z+side*6.9,x,y+2.78,"#ffd499",1.09);
  // A slatted two-seat bench against the wall keeps the door clear.
  for(const a of [2.44,4.36])for(const d of [-5.25,-5.73])
    box("#293830",a,.89,d,.086,.51,.086);
  for(let i=0;i<4;i++){
    box("#c18b54",3.4,1.11,-5.22-.16*i,2.27,.077,.137);
    box("#a87141",3.4,1.29+.14*i,-5.16,2.27,.117,.09);
  }
  solids.add(x,z,14.73,9.7,y+9.46);
  solids.add(x+3.4,z-side*5.46,2.26,.74,y+1.76);
  solids.add(x+12.92,z+3*side,6.96,11,y+.61);
  for(const i of [-1,1]){
    solids.add(x+4.04*i,z-side*7.52,5.55,1.86,y+1.75);
    solids.add(x+8.73*i,z-side*12.1,14.52,.19,y+1.19);
    solids.add(x-23+24.05*i,z-side*57.43,39.19,.2,y+1.12);
  }
  solids.add(x+4.94,z+.91*side,1.1,1.15,y+10.56);
  solids.add(x-3.2,z+7.2*side,7.45,5.2,y+5.17);

  // Timber boundary with an opening opposite the steps, and a kitchen plot.
  for(const i of [-1,1]){
    for(let j=0;j<6;j++)box("#f3eed9",i*(1.6+2.85*j),.54,-12.1,.24,1.35,.24);
    for(const h of [.43,.98])box("#efebd1",8.73*i,h,-12.1,14.3,.16,.12);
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
