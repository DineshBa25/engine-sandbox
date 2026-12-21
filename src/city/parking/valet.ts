import type {Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {RoadModel} from "../fleet/specs";
import {bodyOffset} from "../parked";
import {hotelAt,hotels,type Hotel} from "./hotels";
import {crossing} from "./arrival/paving";
import {spaces,bayNumber} from "./locator";
import {floorY,worldPoint,type Garage} from "./sites";
import type {Pass} from "./access";

export const podium={u:9.09,d:3.167};
export function stand(h:Hotel,side:number) {
  return {x:h.x+podium.u-15,z:h.z+side*(32-podium.d)};
}
const door=(h:Hotel,side:number)=>({x:h.x,z:h.z+side*(32-crossing)});
const number=(s:number)=>String(s).padStart(2,"0");
const at=(x:number,z:number,height:number,heading:number):Pose=>({x,z,height,heading,pitch:0,bank:0});
type Blocked=(x:number,z:number,height:number,radius:number)=>boolean;

function bayFor(h:Hotel,kind:RoadModel,count:number) {
  const g=h.garage,n=1+count%g.levels;
  const available=spaces(g,n).filter(b=>!b.model && !b.charging && b.side>0);
  // Each public floor reserves two ordinary spaces on the lift side.
  const bay=available[Math.floor(count/g.levels)%available.length];
  const p=worldPoint(g,bay.u,bay.v);
  return {bay:bayNumber(bay),n,parked:at(p.x+bodyOffset(kind),p.z,floorY(g,n),Math.PI)};
}

type Slip=ReturnType<typeof bayFor> & {hotel:Hotel;serial:string};
type Handoff={hotel:Hotel;side:number;collect:boolean;elapsed:number;placed:boolean};
export const duration=1.62;
const beside=(p:Pose,q:{x:number;z:number},radius:number)=>Math.abs(p.height)<.3 && Math.hypot(p.x-q.x,p.z-q.z)<radius;

// The hand-off uses the same rig and actual parking-space occupancy as
// self-parking. The walker stays at the desk while the car changes levels.
export function valet() {
  let slip:Slip|undefined,requested:Hotel|undefined,transfer:Handoff|undefined;
  let occupied=false;
  let delivered:{hotel:Hotel;side:number}|undefined;
  const visits=new Map<Hotel,number>();
  function offer(driver:Pose,speed:number):Pass|undefined {
    const hotel=hotelAt(driver.x,driver.z);
    if(!hotel || Math.abs(driver.height)>.27 || slip || transfer)return;
    const stop=door(hotel,driver.z<hotel.z ? -1:1);
    if(Math.abs(driver.z-stop.z)>7.82)return;
    const ready=beside(driver,stop,4.7) && Math.abs(driver.x-stop.x)<2 && Math.abs(speed)<.59;
    if(!ready)return {name:hotel.name,detail:"Valet / Stop at crossing"};
    return {name:hotel.name,detail:"Valet parking",take:()=>{requested=hotel;}};
  }
  function begin(driver:Pose,speed:number) {
    const hotel=requested;
    requested=undefined;
    // Validate again in the driving frame: the button may have been
    // painted before a map jump, or the player may already be moving.
    if(!hotel || hotelAt(driver.x,driver.z)!==hotel || !offer(driver,speed)?.take)return;
    const side=Math.sign(driver.z-hotel.z);
    transfer={hotel,side,elapsed:0,collect:false,placed:false};
    return transfer;
  }
  function prompt(walker:Pose):Encounter|undefined {
    if(transfer || Math.abs(walker.height)>.35)return;
    if(delivered) {
      const desk=stand(delivered.hotel,delivered.side);
      if(beside(walker,desk,2.61))return {...desk,name:delivered.hotel.name+" / Valet",
        line:"Your car is ready at the crossing.",action:"Drive away",reply:"",use:()=>{drive=true;return "Enjoy your drive."; }};
      delivered=undefined;
    }
    if(!slip)return;
    const {hotel,serial}=slip;
    const side=Math.sign(walker.z-hotel.z);
    const desk=stand(hotel,side);
    if(!beside(walker,desk,2.58))return;
    return {...desk,name:hotel.name+" / Valet",line:occupied ? "Lane blocked / Try either entrance":"Claim "+serial+" / Parking included",
      action:"Bring my car",reply:"",use:()=>{
        if(!slip || slip.serial!==serial || transfer || !beside(walker,desk,2.58))return "Check the valet ticket.";
        transfer={hotel,side,elapsed:0,collect:true,placed:false};
        return "";
      }};
  }
  function tick(dt:number,kind:RoadModel,issue:(g:Garage)=>string,blocked:Blocked,
      walker:Pose,place:(p:Pose)=>void) {
    const trip=transfer;
    if(!trip)return;
    trip.elapsed+=dt;
    if(trip.placed){
      if(trip.elapsed>=duration)transfer=undefined;
      return;
    }
    if(trip.elapsed<duration*.44)return;
    trip.placed=true;
    const {hotel,side}=trip;
    const desk=stand(hotel,side);
    if(trip.collect){
      const {x,z}=door(hotel,side);
      // Face the street at this entrance. Check a full crew-cab footprint
      // and keep both the guest and the collection point out of traffic.
      const offset=bodyOffset(kind);
      for(const shift of [0,-4.75,4.75,-9.5]){
        const centre=z+side*shift;
        if([-2.1,0,2.1].some(d=>blocked(x,centre+d,0,1.28)))continue;
        place(at(x,centre+side*offset,0,-side*Math.PI/2));
        Object.assign(walker,at(desk.x+1.94,desk.z,0,Math.atan2(desk.z-centre,desk.x+1.94-x)));
        slip=undefined;
        delivered={hotel,side};
        occupied=false;
        return;
      }
      // Never trap the player behind a delivery screen if the lane is
      // occupied. The ticket remains valid at both doors.
      transfer=undefined;
      occupied=true;
      return;
    }
    const count=visits.get(hotel)??0;
    const slot=bayFor(hotel,kind,count);
    const serial=number(hotels.indexOf(hotel)+1)+"-"+issue(hotel.garage);
    visits.set(hotel,count+1);
    slip={hotel,serial,...slot};
    place(slot.parked);
    Object.assign(walker,at(desk.x+2.313,desk.z+side*.683,0,side*.204));
  }
  let drive=false;
  function clear(){slip=requested=transfer=delivered=undefined;occupied=drive=false;}
  return {offer,begin,prompt,tick,clear,get pending(){return !!requested;},get drive(){return drive;},
    get slip(){return slip;},get transfer(){return transfer;}};
}

export type Valet=ReturnType<typeof valet>;
