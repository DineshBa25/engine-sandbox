import type {Circuit} from "./circuit";
import type {ManualFlight} from "./manual";

// A manual session owns a fixed set of instruments, actuators and
// integrators. Index their scalar state once, including typed delay lines.
// Restoring in place keeps the pilot, panel, wing and audio references valid.
type Field={target:Record<string,unknown>,key:string};
function fields(s:Circuit,pilot:ManualFlight){
  const list:Field[]=[];
  const seen=new Set<object>([pilot.inputs,s.gearState.wake,s.gearState.turf]);
  function add(owner:object,keys=Object.keys(owner)){
    if(seen.has(owner))return;
    seen.add(owner);
    const target=owner as Record<string,unknown>;
    for(const key of keys){
      const value=target[key];
      if(value && typeof value==="object")add(value);
      else list.push({target,key});
    }
  }
  // Pilot bindings and the current weather stay live. Never walk the
  // scene, guided route, delayed audio or the particle histories.
  add(pilot.motion,["slip","lateral"]);
  const state:(keyof Circuit)[]=[
    "elapsed","timer","u","v","height","yaw","pitch","bank","gear","speed","climbRate",
    "steering","distance","thrust","lever","started","rotation","n1","cores","fuel",
    "air","apu","highLift","brakes","gearState","controls","hydraulics","ride","manual"
  ];
  add(s,state);
  return list;
}

// One checkpoint per simulated second, with enough lead time to fly
// the flare again. A short flight starts back at manual takeover.
const capacity=16;
export class FlightHistory{
  private readonly fields:Field[];
  private readonly frames:unknown[][];
  private count=0;
  private next=0;
  constructor(s:Circuit,pilot:ManualFlight){
    this.fields=fields(s,pilot);
    this.frames=Array.from({length:capacity},()=>new Array(this.fields.length));
  }
  record(time:number){
    if(time+1e-8<this.next)return;
    this.next=this.count ? this.next+1:time+1;
    const frame=this.frames[this.count++%capacity];
    for(let i=0;i<this.fields.length;i++){
      const {target,key}=this.fields[i];
      frame[i]=target[key];
    }
  }
  get available(){return this.count>0;}
  restore(){
    const frame=this.frames[Math.max(0,this.count-capacity)%capacity];
    for(let i=0;i<this.fields.length;i++){
      const {target,key}=this.fields[i];
      target[key]=frame[i];
    }
    this.count=this.next=0;
  }
}
