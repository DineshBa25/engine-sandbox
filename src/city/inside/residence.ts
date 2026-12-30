import {center,worldPoint,type Address} from "./addresses";
import type {Rect,Feature,Layout} from "./layout";
import type {HomeAction} from "../architecture/homeAccess";
import type {Point,Pose} from "../plan";

export type Motion={open:boolean;travel:number};
export type Panel=Point & Motion & {name:string;side:number;alongZ?:boolean};
export type Sash=Point & Motion & {blind:boolean};
export type Switches={lit:boolean;hearth:boolean;tv:boolean;cooktops:Set<number>;panels:Panel[];windows:Sash[];exit:Motion};
const homes=new WeakMap<Address,Map<number,Switches>>();
export function switches(a:Address,index:number){
  let levels=homes.get(a);
  if(!levels)homes.set(a,levels=new Map());
  let state=levels.get(index);
  if(!state){
    state={lit:true,hearth:false,tv:false,cooktops:new Set(),panels:[],windows:[],exit:{open:false,travel:0}};
    levels.set(index,state);
  }
  return state;
}
export const panelWidth=1.43;
export const panelOffset=.209;
const featureWallZ=.012;
export function door(state:Switches,name:string,x:number,z:number,side:number,alongZ=false){
  if(!state.panels.some(p=>p.x===x && p.z===z))
    state.panels.push({name,x,z,side,alongZ,open:false,travel:0});
}
export function panelBlocks(door:Panel,x:number,z:number,r:number,travel=door.travel){
  const dx=x-door.x,dz=z-door.z;
  const u=door.alongZ ? dz:dx,v=door.alongZ ? -dx:dz;
  return Math.abs(u-door.side*panelWidth*travel)<panelWidth/2+r && Math.abs(v-panelOffset)<.084+r;
}
export function slide(state:Switches,dt:number,p?:{x:number;z:number}){
  const drive=(m:Motion)=>Math.max(0,Math.min(1,m.travel+dt*(m.open ? 1:-1)*1.85));
  state.exit.travel=drive(state.exit);
  for(const w of state.windows)w.travel=drive(w);
  for(const panel of state.panels){
    const next=drive(panel);
    if(p && next<panel.travel && panelBlocks(panel,p.x,p.z,.32,next))panel.open=true;
    else panel.travel=next;
  }
}
export type RoomKit={
  add:(kind:Feature,x:number,z:number,w:number,d:number,turn?:number)=>void;
  wall:(x:number,z:number,w:number,d:number,glass:boolean)=>void;
  stair?:{sign:number};w:number;d:number;seed:number;
};
// Compose the ground floor around a clear entry axis and keep stair landings
// free, even when a plan is mirrored onto the opposite side of the street.
export function residence(a:Address,index:number,{add,wall,stair,w,d,seed}:RoomKit){
  const state=switches(a,index);
  const style=a.style??0,side=!index && !stair && a.patio ? a.patio.side:seed%2 ? 1:-1;
  const rear=-1.18+((seed>>>5)%7)*.073;
  const closed=index>0 || !stair || style===0 || style===4;
  const back=(rear-d)/2;
  const privateSide=index>0 || !stair;
  const bedrooms=index>0 && seed%4!==0;
  const bath=privateSide;
  const rearUse=(s:number):Feature=>{
    if(s===side)return privateSide ? "bed":"kitchen";
    if(index)return bedrooms ? "bed":(["piano","desk","atelier"] as const)[style%3];
    return stair ? "table":"kitchen";
  };
  // A bathroom with its own entrance, not a path through the bedroom.
  // Leave a lobby in front and keep the centre rear pane behind frosted glass.
  if(bath){
    const front=-3.64,half=1.71;
    for(const s of [-1,1]){
      wall(s*half,(front-d)/2,.143,d+front,false);
      wall(s*(half+panelWidth/2)/2,front,half-panelWidth/2,.141,false);
    }
    door(state,"Bathroom",0,front,side);
    add("bath",0,-d+.877,3.16,1.55);
  }
  if(closed){
    if(!bath)wall(0,back,.153,d+rear,false);
    for(const s of [-1,1]){
      const kind=rearUse(s);
      const label=kind==="bed" ? s===side ? "Bedroom":"Guest room":kind==="kitchen" ? "Kitchen":
        kind==="table" ? "Dining room":kind==="piano" ? "Music room":"Study";
      const x=s*(1.94+(style%3)*.16);
      const start=Math.abs(x)-panelWidth/2,end=start+panelWidth;
      wall(s*start/2,rear,start,.15,!privateSide);
      wall(s*(w+end)/2,rear,w-end,.15,!privateSide && style===4);
      door(state,label,x,rear,s);
    }
  }else{
    const run=[1,2.18,2.96,1.29,1][style];
    for(const s of [-1,1])wall(s*(w-run/2),rear,run,.162,style===3);
  }
  for(const s of [-1,1]){
    const kind=rearUse(s);
    const againstWall=kind==="kitchen" || kind==="desk";
    if(bath){
      // Use the width of the rear suite for a side-facing bed or galley;
      // a clear strip beside the lobby connects the bathroom to both rooms.
      const work=kind!=="bed";
      add(kind,s*(work ? 5.24:4.62),back-.035,work ? 1.91:3.24,3.61,s);
      add(work ? kind==="kitchen" ? "island":"stacks":"wardrobe",s*(work ? 2.59:2.28),back-.977,
        work ? 1.07:.81,2.61,-s);
    }else{
      add(kind,s*(againstWall ? 5.04:3.61),back,againstWall ? 2.41:4.27,3.64,s);
      if(againstWall)add(kind==="kitchen" ? "island":"stacks",s*1.58,back,1.36,2.85,s);
    }
  }
  const position=(s:number,feature:Feature)=>{
    const narrow=stair?.sign===s;
    const shift=(seed>>>8)%4*.065;
    // Face lounge seating towards the fireplace/TV rather than the hallway.
    add(feature,s*(narrow ? 2.83:3.65),narrow ? 3.14:3.36-shift,narrow ? 2.81:4.089,
      narrow ? 3.48:3.46,feature==="sofa" && style!==2 ? 2:s);
  };
  const interests:Feature[]=["stacks","piano","atelier","aquarium","desk"];
  const interest=interests[(style+(seed>>>7)%3)%interests.length];
  position(-side,index ? "armchair":"sofa");
  position(side,index ? interest:!stair ? "table":interest);
  if(!index){
    // The focal point faces the sofa. At the top of the steps the passage
    // runs from side to side, so this low wall is ground-floor only.
    const type:Feature=style===3 ? "media":style===1 ? "aquarium":style===2 ? "stacks":"hearth";
    add(type,-side*4.53,featureWallZ,2.86,.738);
  }
}

function nearFeature(p:Point,b:Rect,range:number) {
  return Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.w/2),Math.max(0,Math.abs(p.z-b.z)-b.d/2))<range;
}

export function loungeSeat(a:Address,plan:Layout,q:Point):Pose|undefined{
  const seat=plan.bays.find(b=>(b.kind==="sofa" || b.kind==="armchair") && nearFeature(q,b,1.18));
  if(!seat)return;
  const turn=seat.turn*Math.PI/2;
  const x=seat.x+Math.sin(turn)*.55,z=seat.z-Math.cos(turn)*.55;
  const focus=seat.kind==="sofa" && seat.turn===2 && plan.bays.find(b=>b.z===featureWallZ);
  const heading=focus ? Math.atan2(z-focus.z,x-focus.x):turn-Math.PI/2;
  return {...worldPoint(center(a,plan.floor),x,z),heading:heading-a.yaw,pitch:-.09,height:plan.floor.y,bank:0};
}

export function windowAction(plan:Layout,q:Point):HomeAction|undefined{
  let best:Sash|undefined,range=2.47;
  for(const win of plan.controls?.windows??[]){
    const d=Math.hypot(win.x-q.x,win.z-q.z);
    if(d<range){best=win;range=d;}
  }
  if(!best)return;
  const sash=best;
  const title=sash.blind ? sash.open ? "Raise shade":"Lower shade":sash.open ? "Close window":"Open window";
  return {title,use(){sash.open=!sash.open;}};
}

export function homeAction(address:Address,plan:Layout,q:Point,seated=false):HomeAction|undefined{
  const state=plan.controls;
  if(!state)return;
  const e=address.entrance;
  if(e?.open && plan.floor.frontage && q.z>plan.d-.29 && Math.abs(q.x)<.57)
    return {title:"Clear doorway",blocked:true,use(){}};
  if(!seated && e && plan.floor===address.levels[0] && Math.hypot(q.x,q.z-plan.d)<1.75){
    return {title:e.open ? "Close front door":"Open front door",use:()=>e.set(!e.open)};
  }
  const patio=address.patio;
  if(!seated && patio && plan.floor===address.levels[0] && Math.hypot(q.x+4*patio.side,q.z+plan.d)<1.91)
    return {title:patio.open ? "Close patio door":"Open patio door",use:()=>patio.set(!patio.open)};
  const liftX=plan.floor.frontage?.liftX??0;
  if(!seated && plan.floor.use!=="house" && Math.hypot(q.x-liftX,q.z-plan.d)<1.79){
    const lift=address.levels.length>1 && !plan.floor.attic;
    return {title:(state.exit.open ? "Close ":"Open ")+(lift ? "lift doors":"exit doors"),
      use(){state.exit.open=!state.exit.open;}};
  }
  let panel:Panel|undefined,range=2.15;
  for(const p of state.panels){
    const d=Math.hypot(q.x-p.x,q.z-p.z);
    if(d<range){panel=p;range=d;}
  }
  if(panel && !seated){
    const blocked=panel.open && panelBlocks(panel,q.x,q.z,.32,0);
    return {title:blocked ? "Clear doorway":(panel.open ? "Close ":"Open ")+panel.name.toLowerCase(),
      blocked,use(){if(!blocked)panel.open=!panel.open;}};
  }
  if(!seated)for(const b of plan.bays){
    if(b.kind!=="kitchen" || !nearFeature(q,b,1.24))continue;
    const angle=b.turn*Math.PI/2;
    if((q.z-b.z)*Math.cos(angle)-(q.x-b.x)*Math.sin(angle)<.35)continue;
    const active=state.cooktops.has(b.id);
    return {title:active ? "Turn cooktop off":"Turn cooktop on",use(){
      if(active)state.cooktops.delete(b.id);
      else state.cooktops.add(b.id);
    }};
  }
  const feature=plan.bays.find(b=>b.kind==="hearth" || b.kind==="media");
  if(feature && (seated || q.z>=feature.z && nearFeature(q,feature,1.85))){
    if(feature.kind==="media")return {title:state.tv ? "Turn TV off":"Turn TV on",use(){state.tv=!state.tv;}};
    return {title:state.hearth ? "Put out fire":"Light fireplace",use(){state.hearth=!state.hearth;}};
  }
}
