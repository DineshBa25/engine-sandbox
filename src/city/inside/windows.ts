import {bays,flank,roomBays} from "../architecture/homeBays";
import type {Address} from "./addresses";
import type {Kit} from "./kit";
import type {Layout} from "./layout";

function register(l:Layout,side:number,u:number,v:number,blind=false){
  const eyes=l.controls!.windows;
  const c=Math.cos(side*Math.PI/2),s=Math.sin(side*Math.PI/2);
  const x=u*c+v*s,z=v*c-u*s;
  const existing=eyes.find(w=>w.x===x && w.z===z);
  if(existing)return existing;
  const sash={x,z,open:false,travel:0,blind};
  eyes.push(sash);
  return sash;
}

export function shades(k:Kit,l:Layout,side:number,half:number,back:number,count:number,sill:number,top:number){
  if(!l.controls)return;
  const {ink,wood,stone}=l.palette;
  const span=half/count;
  const shade=l.seed%2 ? stone:"#af9772";
  for(let i=-count;i<count;i++){
    const u=(i+.5)*span;
    if(!side && Math.abs(u)<1.2)continue;
    const state=register(l,side,u,back,true);
    k.box(wood,u,top-.057,back-.108,span-.07,.12,.209);
    const steps=10,step=(top-sill-.22)/steps;
    for(let j=0;j<steps;j++){
      const t=j;
      k.track(0,-step*(t+.5),()=>state.travel);
      k.box(shade,u,top-.145,back-.144-.003*t,span-.15,step+.006,.003);
    }
    k.track(0,-step*steps,()=>state.travel);
    k.box(ink,u,top-.195,back-.149,span-.131,.045,.054);
    k.track();
  }
}

// Cut actual openings in the room lining. The exterior shader draws the
// same panes from outside, so neither face needs transparent wall geometry.
export function houseWall(k:Kit,a:Address,plan:Layout,side:number,half:number,back:number){
  const {box,glass}=k;
  const {floor,palette:{wood,ink,gold,stone,rust},seed}=plan;
  const upstairs=floor!==a.levels[0];
  const row=(upstairs ? bays.high:bays.low)-floor.y;
  const radius=side%2 ? flank.halfWidth:bays.halfWidth;
  const bottom=row-bays.halfHeight,top=row+bays.halfHeight,h=floor.height;
  const waist=seed%3===1 ? ink:wood;
  const fabric=seed%5===0 ? rust:"#f2dfc0";
  const entry=side===0 && !upstairs;
  let left=-half;
  const pier=(right:number)=>{
    const x=(right+left)/2;
    box(stone,x,h/2,back,right-left,h,.117);
    if(right-left>2.5 && side%2){
      box(waist,x,1.07,back-.069,right-left,2.14,.03);
      const count=Math.floor((right-left)/.21);
      for(let j=0;j<count;j++)
        box(wood,left+(j+.5)*(right-left)/count,1.07,back-.095,.057,2.14,.05);
      box(gold,x,2.14,back-.102,right-left,.039,.063);
    }
  };
  for(const x of roomBays(side,upstairs,a.yaw)){
    const span=radius*2;
    const patio=side===2 && !upstairs && a.patio && x===a.patio.side*4;
    if(entry && x>0 || patio){
      const u=patio ? x:0;
      pier(u-.704);
      left=u+.704;
      const rise=2.74-floor.y;
      box(stone,u,(h+rise)/2,back,1.41,h-rise,.117);
      box(wood,u,rise+.068,back-.018,1.76,.136,.29);
      box(wood,u,rise+.018,back+.30,1.465,.042,.644);
      for(const s of [-1,1]){
        box(wood,u+s*.781,rise/2,back-.05,.164,rise,.236);
        box(wood,u+s*.735,rise/2,back+.3,.073,rise,.644);
        box(gold,u+s*.776,rise/2,back-.177,.022,rise,.032);
      }
      box(wood,u,-.026,back+.31,1.46,.063,.675);
      if(patio)continue;
    }
    pier(x-radius);
    left=x+radius;
    box(stone,x,bottom/2,back,span,bottom,.117);
    box(stone,x,(top+h)/2,back,span,h-top,.117);
    const privacy=side===2 && x===0 && (upstairs || !plan.stair);
    if(privacy){
      box("#a6bdbe",x,row,back,span,2*bays.halfHeight,.047);
    }else{
      const pane=register(plan,side,x,back);
      for(const s of [-1,1]){
        if(s===1)k.track(-radius+.097,0,()=>pane.travel);
        const u=x+s*radius/2,v=back-s*.051;
        glass("#a9cddb",u,row,v,radius,2*bays.halfHeight,.019);
        box(ink,u,row+.438,v,radius,.045,.051);
        for(const t of [-1,1]){
          box(ink,u+t*(radius/2-.025),row,v,.052,2*bays.halfHeight,.058);
          box(ink,u,row+t*(bays.halfHeight-.021),v,radius,.039,.058);
        }
        if(s===1)box(gold,x+.04,row-.066,v-.063,.038,.153,.069);
        k.track();
      }
    }
    box(wood,x,bottom,back-.036,span+.249,.079,.291);
    box(waist,x,top,back-.035,span+.182,.113,.229);
    for(const s of [-1,1]){
      const edge=x+s*radius;
      box(wood,edge,row,back-.039,.093,2*bays.halfHeight,.197);
      if(!side || seed%3===2)continue;
      for(let i=0;i<4;i++){
        const width=.059+(i%2)*.022;
        box(fabric,edge-s*i*.052,row-.022,back-.137-i%2*.039,width,1.684,.071);
      }
    }
    if(seed%3===2 || !side){
      const n=(seed+side)%4+2;
      for(let j=0;j<n;j++)box(j%2 ? fabric:stone,x,top-.076*j-.061,back-.118,span+.027,.079,.048);
      box(waist,x,top-.076*n-.037,back-.118,span+.047,.033,.064);
    }
  }
  pier(half);
}
