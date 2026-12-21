import {floorY,local,rise,run,lane,turn,progress,siteAt,type Garage} from "./sites";
import type {Point,Pose} from "../plan";
import {stalls,type Stall} from "./layout";

const plans=new Map<Garage,ReturnType<typeof stalls>[]>();
export function spaces(g:Garage,n:number) {
  let floors=plans.get(g);
  if(!floors){
    floors=Array.from({length:g.levels},(_,i)=>stalls(g,i+1));
    plans.set(g,floors);
  }
  return floors[n-1];
}
export const bayNumber=(s:Stall)=>String(s.id).padStart(2,"0");
export const freeSpaces=(g:Garage,n:number)=>availability(g,n).open;
export type Occupant={g:Garage;n:number;bay:Stall};

export function availability(g:Garage,n:number,car?:Occupant) {
  const parked=car?.g===g && car.n===n ? car.bay:undefined;
  let open=0,ev=0;
  for(const bay of spaces(g,n)){
    if(bay.model || bay.id===parked?.id)continue;
    open++;
    if(bay.charging)ev++;
  }
  return {open,ev,parked};
}

export function vehicleBay(car:Point & {height:number}) {
  const g=siteAt(car.x,car.z);
  if(!g)return;
  const n=Math.round(progress(g,car.height)/rise);
  if(n<1 || n>g.levels || Math.abs(car.height-floorY(g,n))>=.27)return;
  const {u,v}=local(g,car.x,car.z);
  const bay=spaces(g,n).find(b=>!b.model && Math.abs(v-b.v)<1.89 && Math.abs(u-b.u)<1.016);
  if(bay)return {g,n,bay};
}

function marker(g:Garage,p:Pose) {
  const {u,v}=local(g,p.x,p.z);
  // SVG +x is the first ramp's downhill direction, +y is the cross aisle.
  const angle=p.heading+(g.private ? Math.PI:Math.PI/2);
  return {u,v,angle:angle*180/Math.PI};
}
export function locate(g:Garage,car:Pose,p:Pose,walking:boolean) {
  const player=marker(g,p),vehicle=marker(g,car);
  const n=Math.max(1,Math.min(g.levels,Math.round(progress(g,p.height)/rise)));
  const level=Math.round(progress(g,car.height)/rise);
  const here=level===n && siteAt(car.x,car.z)===g && Math.abs(car.height-floorY(g,n))<.27;
  const bays=spaces(g,n);
  const occupant=vehicleBay(car);
  const parked=here ? occupant?.bay:undefined;
  let closest:Stall|undefined;
  let metres=Infinity,count=0;
  // Do not route through the switchback walls. Passing the nearer end
  // of a divided aisle can make a farther-looking bay quicker to reach.
  for(const bay of bays){
    if(bay.model || bay===parked)continue;
    count++;
    let start=player.u;
    let approach=0,detour=false;
    for(let i=0;i<2;i++){
      if(n===g.levels && i===n%2)continue;
      const centre=i*turn;
      if(Math.abs(player.v-centre)<lane && start>=0 && start<=run) {
        const end=i ? 0:run;
        approach=Math.abs(start-end);
        start=end;
      } else if((player.v-centre)*(bay.v-centre)<0)detour=true;
    }
    const dx=detour ? Math.min(Math.abs(start+3)+Math.abs(bay.u+3),
      Math.abs(run+3-start)+Math.abs(run+3-bay.u)):Math.abs(start-bay.u);
    const dist=approach+dx+Math.abs(player.v-bay.v);
    // Leave the chargers free for EVs when a general-purpose bay is open.
    if(!closest || (closest.charging && !bay.charging) || (closest.charging===bay.charging && dist<metres)){
      metres=dist;
      closest=bay;
    }
  }
  return {g,n,bays,player,car:here ? vehicle:undefined,walking,level:siteAt(car.x,car.z)===g ? level:0,parked,
    occupant:occupant?.g===g ? occupant:undefined,closest,count};
}
export type Locator=ReturnType<typeof locate> & {loan?:import("./keys").KeyFob};
