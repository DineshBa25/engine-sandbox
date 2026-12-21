import { harbor, pier, soundPier, type Point } from "../plan";

export const quay=harbor-pier.length;
export const ports=[
  {name:"Harbor Pier",x:pier.x+16,z:quay+2.7},
  {name:soundPier.name,x:soundPier.x-16,z:quay+2.7},
];
export type Port=typeof ports[number];
export const dwell=20, crossing=90, leg=dwell+crossing;
export const halfBeam=5.5, entrance=1.45;
const ramp=16;
const smooth=(x:number)=>{
  const t=Math.max(0,Math.min(1,x));
  return t*t*(3-2*t);
};

// Integrate a trapezoidal speed profile. Docking is sideways; the opposite
// bridge takes over on the return leg so the gangway always faces the city.
export function passage(seconds:number) {
  const trip=Math.floor(seconds/leg), t=seconds-trip*leg;
  const origin=Math.abs(trip%2);
  const from=ports[origin], to=ports[1-origin];
  const run=Math.max(0,t-dwell), left=crossing-run;
  const distance=run<ramp ? run*run/(2*ramp) :
    left<ramp ? crossing-ramp-left*left/(2*ramp) : run-ramp/2;
  const cruise=(to.x-from.x)/(crossing-ramp);
  const speed=cruise*Math.min(1,run/ramp,left/ramp);
  const out=smooth(Math.min(run,left)/26);
  const moored=t<dwell;
  const latch=Math.min(t,dwell-t);
  const gate=smooth((latch-1)/1.3);
  return {from,to,trip, t, x:from.x+distance*cruise, z:quay-halfBeam-1-30*out,
    y:pier.deck+.088*out*Math.sin(seconds*1.21),speed,moored,
    gate, plank:smooth(latch), open:gate===1, remaining:(moored ? dwell:leg)-t};
}
export type Passage=ReturnType<typeof passage>;

export function notice(port:Port,boat:Passage) {
  const here=boat.from===port;
  if(here && boat.moored)
    return boat.open ? "Board now / "+Math.ceil(dwell-2.3-boat.t)+" s" : boat.t<dwell/2 ? "Docking":"Gate closed";
  return "Due in "+Math.ceil((here ? 2*leg:leg)-boat.t)+" s";
}

export function atPort(p:Point) {
  if(p.z<quay || p.z>quay+6) return;
  return ports.find(port=>Math.abs(p.x-port.x)<3.8);
}

export function hitsFerry(x:number,z:number,height:number,r:number,time:number) {
  if(z>quay+r || z<quay-42-r || height>11.6+r) return false;
  const ship=passage(time),u=Math.abs(x-ship.x)-r,v=Math.abs(z-ship.z)-r,h=height-ship.y-r;
  return u<19 && v<halfBeam && (h<1.15 || (u<13 && v<4.5 && h<3.2) ||
    (u<11 && v<3.4 && h<6.1) || (Math.abs(x-ship.x)<.5+r && v<1.6 && h<11.1));
}
