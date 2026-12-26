import type { DrivetrainTelemetry } from "../engine";
import type { RoadModel } from "./fleet/specs";
import type { Pose } from "./plan";
import type { Pass } from "./parking/access";

// The two central lanes pass between the paired islands, entered from
// Library Street or Union Square. Metres in the shared city coordinates.
export const station={name:"Alder Fuel",x:-1055,z:-295};
export const forecourt={name:station.name,x:station.x+30,z:station.z-2.8,heading:0};
export const pumps=[-6,6].flatMap(dx=>[-6,6].map(dz=>({x:station.x+dx,z:station.z+dz})));
export const gallon=3.785411784, price=3.69;
const rate=9*gallon/60;

// US gallons. Reference trims use the Acura fact sheet and GM short-box
// manual. The remaining presets use representative tank sizes.
const tanks:Record<RoadModel,number>={
  integra:12.4,sierra:24,camry:15.8,bronco:20.8,mustang:16,prius:11.3,sienna:18,
  miata:11.89,pickup:26,mini:11.6,carrera:16.9,runner:23,
};
export const capacity=(kind:RoadModel)=>tanks[kind]*gallon;
type Power=Pick<DrivetrainTelemetry,"running"|"engineRpm"|"inputTorque"|"throttle"|"vehicleSpeed"|"timeScale">;

// Approximate fuel flow in L/h from positive shaft work and accessory load.
// Closed-throttle overrun cuts injection until the engine approaches idle.
export function fuelRate(kind:RoadModel,s:Power) {
  if(!s.running || s.throttle<1 && s.vehicleSpeed>2 && s.engineRpm>1550) return 0;
  const idle=kind==="sierra" ? 1.55:kind==="integra" ? .68:tanks[kind]*.055;
  const kw=Math.max(0,s.inputTorque)*s.engineRpm*Math.PI/30000;
  return idle*(1+Math.max(0,s.engineRpm-850)/3200)+kw*(kind==="sierra" ? .38:.34);
}

function alongside(p:Pose) {
  if(Math.abs(p.x-station.x)>11 || Math.abs(p.z-station.z)>11 || Math.abs(p.height)>.5) return;
  if(Math.abs(Math.sin(p.heading))>.39) return;
  return pumps.find(pump=>{
    const lateral=Math.abs(p.z-pump.z);
    return Math.abs(p.x-pump.x)<3.3 && lateral>=1.7 && lateral<=4.15;
  });
}

export function fuelSystem(kind:RoadModel) {
  const key="port-alder.fuel.v1."+kind;
  const full=capacity(kind);
  let litres=full*.8;
  try {
    const text=localStorage.getItem(key);
    const saved=Number(text);
    if(text?.trim() && Number.isFinite(saved) && saved>=0 && saved<=full)litres=saved;
  } catch { /* The tank also works in memory. */ }
  let previous=litres;
  let start=litres;
  let active=false,receipt=false,ready=false;
  let bay:typeof pumps[number]|undefined;
  const save=()=>{
    if(litres===previous)return;
    previous=litres;
    try { localStorage.setItem(key,String(litres)); } catch { /* Private browsing. */ }
  };
  function stop() {
    if(active)receipt=true;
    active=ready=false;
    save();
  }
  function toggle() {
    if(active)stop();
    else if(ready && litres<full) {
      start=litres;
      active=true;
      receipt=false;
    }
  }
  function step(p:Pose,s:Power,dt:number,walking:boolean):Pass|undefined {
    const here=walking ? undefined:alongside(p);
    if(bay!==here) {
      stop();
      receipt=false;
      bay=here;
    }
    const still=Math.abs(s.vehicleSpeed)<.05;
    ready=!!here && still && !s.running;
    if(active && !ready)stop();
    if(!still || s.running)receipt=false;
    if(active) {
      litres=Math.min(full,litres+dt*rate);
      if(litres===full)stop();
    } else {
      litres=Math.max(0,litres-dt*s.timeScale*fuelRate(kind,s)/3600);
    }
    if(Math.abs(litres-previous)>.05 || !litres) save();
    const name=station.name;
    if(!here) {
      if(!litres && !walking && still) return {name,detail:"Roadside fuel +5 L",take:()=>{
        if(litres===0){litres=5;save();}
      }};
      return;
    }
    if(!still)return {name,detail:"Stop beside pump"};
    if(s.running)return {name,detail:"Turn engine off"};
    const added=litres-start;
    const total="$"+(added/gallon*price).toFixed(2);
    if(active)return {name,detail:"Stop · "+added.toFixed(1)+" L · "+total,take:toggle};
    if(litres===full)return {name,detail:receipt ? "Full · "+total : "Tank full"};
    return {name,detail:(receipt ? "Resume · ":"Refuel · ")+litres.toFixed(1)+" / "+full.toFixed(1)+" L",take:toggle};
  }
  return {step,stop,save,get litres(){return litres;}};
}
