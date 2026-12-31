import type { DrivetrainTelemetry } from "../engine";
import type { RoadModel } from "./fleet/specs";
import { blocks, halfRoad, type Pose } from "./plan";
import type { Pass } from "./parking/access";

// The two central lanes pass between the paired islands, entered from
// Library Street or Union Square. Metres in the shared city coordinates.
export const station={name:"Alder Fuel",x:-1055,z:-295};
export const stationBlock=blocks.find(b=>b.x===station.x && b.z===-270)!;
export const apron={
  x:station.x,z:stationBlock.z-stationBlock.width/4+1.25,
  length:stationBlock.length-5,width:stationBlock.width/2-2.5,
};
// Safe door access covers the entire lot. The hose still reaches
// only a correctly aligned car beside a dispenser.
export function onForecourt(p:Pick<Pose,"x"|"z"|"height">) {
  return Math.abs(p.x-apron.x)<apron.length/2 && Math.abs(p.z-apron.z)<apron.width/2 && Math.abs(p.height)<.5;
}
export const marketFront=station.z+16.1;
export const coolerOffsets=Array.from({length:5},(_,i)=>1.5+i*2.16);
export const coolerFace=marketFront+6.29;
export const pumpRoof={x:station.x,z:station.z,length:24.23,width:22.23,top:6.2875};
// Expansion cuts and the two edges of each slotted drain, in metres.
export const fuelPad={jointX:4,jointZ:3.7,halfX:12,halfZ:11.1,grate:.161,end:10.94};
export const canopyLights={y:5.01,spacing:4,rows:[2.4,8.66],length:.84,width:.6};
export const marketRoof={x:station.x,z:marketFront+3.161,length:25.78,width:9.13,top:4.1945};
export const marketGreen={...stationBlock,z:stationBlock.z+stationBlock.width/4,width:stationBlock.width/2};
// The eaves form a regular octagon. Measure the distance to the nearest
// edge, including the four angled faces, for the rain, sound and paving.
export const pavilion={x:marketGreen.x,z:marketGreen.z,edge:5.36,eave:3.48,peak:5.28};
export function pavilionDepth(x:number,z:number) {
  const a=Math.abs(x-pavilion.x),b=Math.abs(z-pavilion.z);
  return pavilion.edge-Math.max(a,b,(a+b)*Math.SQRT1_2);
}
export function greenHint(p:Pick<Pose,"x"|"z"|"height">){
  if(Math.abs(p.x-marketGreen.x)>marketGreen.length/2 ||
    Math.abs(p.z-marketGreen.z)>marketGreen.width/2 || Math.abs(p.height)>.4)return;
  const distance=Math.round(Math.hypot(p.x-pavilion.x,p.z-pavilion.z));
  return distance<7 ? "Market Green":"Pavilion · "+distance+" m";
}

export function insideMarket(p:Pick<Pose,"x"|"z"|"height">) {
  return Math.abs(p.x-station.x)<12.24 && p.z>marketFront && p.z<marketFront+7.37 &&
    p.height>=0 && p.height<3.78;
}

// The forecourt is open on four sides. Fade the rain bed over the last
// metre of each overhang, leaving the actual city weather unchanged.
export function stationRainGain(p:Pick<Pose,"x"|"z"|"height">) {
  if(p.height<0 || p.height>=pumpRoof.top || Math.abs(p.x-station.x)>=marketRoof.length/2)return 1;
  if(p.z>stationBlock.z){
    const depth=pavilionDepth(p.x,p.z);
    return 1-.47*Math.max(0,Math.min(1,depth,pavilion.eave+depth*(pavilion.peak-pavilion.eave)/pavilion.edge-p.height));
  }
  const roof=p.z<marketFront-2 ? pumpRoof:marketRoof;
  const depth=Math.min(roof.length/2-Math.abs(p.x-roof.x),roof.width/2-Math.abs(p.z-roof.z),roof.top-p.height);
  return 1-(roof===pumpRoof ? .34:.6)*Math.min(1,Math.max(0,depth));
}
// The two pump lanes continue through a 14 m opening on each side.
// Facing north, the right-hand lane is on the east side of the apron.
export const drivewayHalf=7, pumpLane=2.8;
export const stationExits=[-1,1].map(side=>({
  side,x:station.x+side*(stationBlock.length/2+halfRoad),
  z:station.z+side*pumpLane,
}));
export const forecourt={name:station.name,x:station.x+30,z:station.z-pumpLane,heading:0};
export const pumps=[-6,6].flatMap(dx=>[-6,6].map(dz=>({x:station.x+dx,z:station.z+dz})));
export const gallon=3.785411784, price=3.69;
const rate=9*gallon/60;
export const fuelCharge=(litres:number)=>(litres/gallon*price).toFixed(2);
export type MeterReading=(pump:number,side:number,litres:number,flow:boolean)=>void;

// US gallons. Reference trims use the Acura fact sheet and GM short-box
// manual. The remaining presets use representative tank sizes.
const tanks:Record<RoadModel,number>={
  integra:12.4,sierra:24,camry:15.8,bronco:20.8,mustang:16,prius:11.3,sienna:18,
  miata:11.89,pickup:26,mini:11.6,carrera:16.9,runner:23,
};
export const capacity=(kind:RoadModel)=>tanks[kind]*gallon;
type Power=Pick<DrivetrainTelemetry,"running"|"firing"|"engineRpm"|"inputTorque"|"throttle"|"vehicleSpeed"|"timeScale">;

// Approximate fuel flow in L/h from positive shaft work and accessory load.
// Closed-throttle overrun cuts injection until the engine approaches idle.
export function fuelRate(kind:RoadModel,s:Power) {
  const injecting=s.firing ?? !(s.throttle<1 && s.vehicleSpeed>2 && s.engineRpm>1550);
  if(!s.running || !injecting) return 0;
  const idle=kind==="sierra" ? 1.55:kind==="integra" ? .68:tanks[kind]*.055;
  const kw=Math.max(0,s.inputTorque)*s.engineRpm*Math.PI/30000;
  return idle*(1+Math.max(0,s.engineRpm-850)/3200)+kw*(kind==="sierra" ? .38:.34);
}

export function pumpBeside(p:Pose) {
  if(Math.abs(p.x-station.x)>11 || Math.abs(p.z-station.z)>11 || Math.abs(p.height)>.5) return;
  if(Math.abs(Math.sin(p.heading))>.39) return;
  return pumps.find(pump=>{
    const lateral=Math.abs(p.z-pump.z);
    return Math.abs(p.x-pump.x)<3.3 && lateral>=1.7 && lateral<=4.15;
  });
}

export function fuelSystem(kind:RoadModel,display?:MeterReading) {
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
  let side=0;
  const show=()=>{
    if(bay)display?.(pumps.indexOf(bay),side,litres-start,active);
  };
  const save=()=>{
    if(litres===previous)return;
    previous=litres;
    try { localStorage.setItem(key,String(litres)); } catch { /* Private browsing. */ }
  };
  function stop() {
    if(active) {
      receipt=true;
      active=false;
      show();
    }
    ready=false;
    save();
  }
  function toggle() {
    if(active)stop();
    else if(ready && litres<full) {
      // Pausing and resuming at the same nozzle is still one delivery.
      if(!receipt)start=litres;
      active=true;
      receipt=false;
      show();
    }
  }
  function step(p:Pose,s:Power,dt:number,walking:boolean):Pass|undefined {
    const here=walking ? undefined:pumpBeside(p);
    const face=here ? Math.sign(p.z-here.z):0;
    if(bay!==here || side!==face) {
      stop();
      receipt=false;
      bay=here;
      side=face;
    }
    const still=Math.abs(s.vehicleSpeed)<.05;
    ready=!!here && still && !s.running;
    if(active && !ready)stop();
    if(!still || s.running)receipt=false;
    if(active) {
      litres=Math.min(full,litres+dt*rate);
      if(litres===full)stop();
      else show();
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
    const total="$"+fuelCharge(added);
    if(active)return {name,detail:"Stop · "+added.toFixed(1)+" L · "+total,take:toggle};
    if(litres===full)return {name,detail:receipt ? "Full · "+total : "Tank full"};
    return {name,detail:(receipt ? "Resume · ":"Refuel · ")+litres.toFixed(1)+" / "+full.toFixed(1)+" L",take:toggle};
  }
  return {step,stop,save,get litres(){return litres;}};
}
