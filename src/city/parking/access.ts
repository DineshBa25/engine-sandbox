import type {Point,Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import {locate,vehicleBay,bayNumber,type Locator} from "./locator";
import {deckTrail,liftDoor} from "./trail";
import {foyerFace,inCab,inLanding,lobbyFace,parkadeFace,spaFace} from "./cabPlan";
import type {RoadModel} from "../fleet/specs";
import {lodge} from "../highlands/route";
import {annex,attraction,inSpa,liftLevels,spaCentre,spaLevel} from "./sites";
import type {WashStatus} from "./wash/plan";
import {rise,run,local,worldPoint,endWall,floorY,kiosk,onDeck,siteAt,progress,floorName,cellar,type Garage} from "./sites";

export type Receipt={serial:string;elapsed:number;amount:string;paid:boolean};
export type Pass={name:string;detail:string;take?:()=>void;plan?:Locator;entry?:Garage;receipt?:Receipt;wash?:WashStatus};
export type Lift={g:Garage;level:number;parked?:number;bay?:string;select:(floor:number)=>string};
export function dispenser(g:Garage) {
  let open=0,issued:number|undefined,number=0,previous=0;
  let entered=false,paidAt:number|undefined;
  let hosted=false;
  const ticket=()=>String(number).padStart(3,"0");
  // The time printed on a paid ticket belongs to the transaction, not
  // the next half-hour boundary the player happens to drive through.
  const minutes=()=>Math.max(0,Math.floor(((paidAt??previous)-(issued??previous))/60));
  const fee=()=>hosted ? "$0.00":"$"+Math.min(24,2+2*Math.floor(minutes()/30))+".00";
  function checkIn(){
    hosted=entered=true;
    issued=paidAt=previous;
    number++;
    return ticket();
  }
  function receipt():Receipt|undefined {
    if(issued!==undefined)return {serial:ticket(),elapsed:minutes(),amount:fee(),paid:paidAt!==undefined};
  }
  function validate(){
    if(issued===undefined || paidAt!==undefined)return "Exit cleared";
    paidAt=previous;
    return "Ticket "+ticket()+" paid / "+fee()+" / Exit cleared";
  }
  function station(walker:Pose):Encounter|undefined {
    if(g.private || !onDeck(g,walker))return;
    const p=worldPoint(g,kiosk.u,kiosk.v);
    if(Math.hypot(p.x-walker.x,p.z-walker.z)>2.29)return;
    const name=g.name+" / Pay station";
    if(issued===undefined || paidAt!==undefined) return {...p,name,line:"$2 per half hour / $24 max",action:"Check ticket",
      reply:paidAt!==undefined ? "Ticket "+ticket()+" paid / Exit cleared":"Collect a ticket when you drive in."};
    return {...p,name,line:"Ticket "+ticket()+" / "+minutes()+" min",action:"Pay "+fee(),reply:"",use:validate};
  }
  function update(driver:Pose,clock:number,walking:boolean,walker?:Pose) {
    const {u,v}=local(g,driver.x,driver.z);
    const near=Math.abs(v)<4.52 && u>=(g.private ? -8.72:-10) && u<=6 && Math.abs(driver.height-g.base)<1.4;
    const depth=progress(g,driver.height);
    const inGarage=u>=-17 && u<=run+17 && v>=-19 && v<=endWall(g) && depth>.48;
    if(inGarage && depth>1.42)entered=true;
    if((!inGarage && !near) || (near && entered && u< -6)) {
      issued=undefined;entered=hosted=false;paidAt=undefined;
    }
    const paid=paidAt!==undefined;
    const due=entered && issued!==undefined && !paid;
    const permit=g.private || !due && (issued!==undefined || entered);
    const dt=Math.min(.16,Math.max(0,clock-previous));
    previous=clock;
    const visitor=walking && walker && Math.abs(walker.height-g.base)<1 && Math.hypot(walker.x-g.x,walker.z-g.z)<6;
    const climbing=g.private && Math.abs(v)<4 && u>0 && u<18 && depth>.05;
    const speed=g.private ? 1.24:2.4;
    open=Math.min(1,Math.max(0,open+(near && permit || climbing || visitor ? 1:-1)*speed*dt));
    const p=walking ? walker:driver;
    const deck=p && Math.abs(p.x-g.x)<57 && Math.abs(p.z-g.z)<59 && siteAt(p.x,p.z)===g && onDeck(g,p);
    if(walking ? !deck:!(near || inGarage))return;
    const pass:Pass={name:g.name,detail:""};
    if(issued!==undefined)pass.receipt=receipt();
    if(deck && p && progress(g,p.height)>.53)pass.plan=locate(g,driver,p,walking);
    if(walking)return pass;
    if(!g.private && !pass.plan && issued!==undefined && !entered)pass.entry=g;
    if(near && due){
      pass.detail="Pay "+fee()+" to exit";
      pass.take=validate;
    } else if(!permit && !entered) {
      pass.detail="Take ticket";
      pass.take=()=>{if(issued===undefined){issued=clock;number++;}};
    } else {
      const n=Math.min(g.levels,Math.max(1,Math.round(depth/rise)));
      const label=issued===undefined ? g.private ? "Private":"Exit clearance":
        "Ticket "+ticket()+" / "+(paid ? "Paid":minutes()+" min");
      pass.detail=(near && open<.97 ? "Opening":near ? "Gate open":floorName(g,n)+" of "+g.levels)+" / "+label;
    }
    return pass;
  }
  function blocked(x:number,z:number,y:number,r:number) {
    if((r<.7 && !g.private) || y<g.base-.8 || y>g.base+3.6 || open>.96)return false;
    const {u,v}=local(g,x,z);
    return Math.abs(u+1.644)<r+.098 && Math.abs(v)<4+r;
  }
  return {update,blocked,station,checkIn,get openness(){return open;}};
}

export function parkingGuide(p:Pose,driver?:Pose,kind?:RoadModel) {
  const g=siteAt(p.x,p.z);
  const spa=inSpa(p.x,p.z,p.height);
  if(!g || !spa && !onDeck(g,p))return;
  const n=spa ? spaLevel:Math.max(1,Math.min(g.levels,Math.round(progress(g,p.height)/rise)));
  if(g.private && p.x>g.x+cellar.entry)return Math.abs(p.z-g.z-cellar.centre)<=cellar.half ?
    {text:"The cellar / Return through oak doors",heading:0}:{text:"Hillclimb Club / Race the red car",heading:Math.PI};
  const room=annex(g,n);
  if(room && p.z>=g.z+room.entry)return {text:room.guide,heading:room.heading};
  let aim=liftAt(g,n);
  // On leaving the car, face the first clear aisle instead of the far side
  // of a switchback wall. HUD refreshes don't need to rebuild the trail.
  if(!spa && driver && kind){
    const plan=locate(g,driver,p,true);
    const path=deckTrail(g,n,"Lift",kind,plan.car)(plan.player)?.path;
    const first=path?.find(q=>Math.hypot(q.u-plan.player.u,q.v-plan.player.v)>.25);
    if(first)aim=worldPoint(g,first.u,first.v);
  }
  const gallery=room ? " + "+room.stop:g.above && n===g.levels ? " + View":"";
  return {text:floorName(g,n)+" / "+(g.private ? "Foyer lift":g.above ? "Street lift":"Lobby lift")+gallery+(spa ? "":" / P for route"),
    heading:Math.atan2(p.z-aim.z,p.x-aim.x)};
}

export function lobbyStop(g:Garage) {
  if(g.above)return worldPoint(g,-16.3,14);
  return g.private ? {x:lodge.x+foyerFace.x+1.03,z:lodge.z+foyerFace.z}:worldPoint(g,8,14.65);
}
export function liftAt(g:Garage,level:number) {
  if(g.private && level===spaLevel)return {x:spaCentre.x,z:spaCentre.z+spaFace-.982};
  const door=liftDoor(g);
  return level ? worldPoint(g,door.u,door.v):lobbyStop(g);
}
export function parkedLevel(g:Garage,driver:Point & {height:number}) {
  const n=Math.round(progress(g,driver.height)/rise);
  if(n<1 || n>g.levels || siteAt(driver.x,driver.z)!==g)return;
  return n;
}
export function floorShortcut(n:number) {
  return n<10 ? String(n):"Shift+"+String(n-10);
}
export function shortcutFloor(key:string,code:string,shift:boolean) {
  if(shift && /^Digit[0-9]$/.test(code))return 10+Number(code.slice(-1));
  if(/^[0-9]$/.test(key))return Number(key);
}
export function floorLabel(g:Garage,n:number) {
  if(!n)return g.private ? "Glasshouse foyer":g.above ? "Street entrance":"Street lobby";
  if(g.private)return n===spaLevel ? "B2 / Spa":"B1 / Motor gallery";
  const title=attraction(g,n);
  return "Garage "+floorName(g,n)+(title ? " / "+title:"");
}
export function liftPrompt(g:Garage,walker:Pose,driver:Point & {height:number}):Encounter|undefined {
  const level=Math.round(progress(g,walker.height)/rise);
  if(level<0 || level>liftLevels(g) || Math.abs(walker.height-floorY(g,level))>.32)return;
  const p=liftAt(g,level);
  if(Math.hypot(p.x-walker.x,p.z-walker.z)>1.58){
    const {u,v}=local(g,walker.x,walker.z);
    if(level===0){
      if(g.private ? !inLanding(walker.z-p.z,lodge.x+foyerFace.x-walker.x):
          !(g.above ? inLanding(v-14,u-parkadeFace):inLanding(v-15,u+2-lobbyFace)))return;
    }else if(g.private && level===spaLevel){
      if(!inLanding(walker.x-spaCentre.x,walker.z-spaCentre.z-spaFace))return;
    }else if(!inCab(g,u,v))return;
  }
  const parked=parkedLevel(g,driver);
  const stall=parked ? vehicleBay(driver):undefined;
  const dest=level ? 0:parked??1;
  function select(n:number){
    if(!Number.isInteger(n) || n<0 || n>liftLevels(g) || n===level)return floorLabel(g,level);
    const next=liftAt(g,n);
    Object.assign(walker,next,{height:floorY(g,n),pitch:0,heading:g.private ? n ? Math.PI/2:Math.PI:n ? Math.PI:Math.PI/2});
    return floorLabel(g,n)+" / "+g.name;
  }
  return {...p,name:g.name,line:"Lift",action:"Lift to "+floorLabel(g,dest),reply:"",
    lift:{g,level,parked,bay:stall && bayNumber(stall.bay),select},use:()=>select(dest)};
}
