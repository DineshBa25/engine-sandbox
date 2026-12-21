import {run} from "../sites";

export const mid=run/2,span=8.9,edge=3.41;
export const ends=[mid-span,mid+span];
export const post={width:.68,depth:.62};

// Leave the crossover usable even when the wash is idle. Only the two
// pairs of entrance columns reach the ground; the carriage hangs from rails.
export function washBlocked(u:number,v:number,r:number) {
  return Math.abs(Math.abs(u-mid)-span)<r+post.width/2 &&
    Math.abs(Math.abs(v)-edge)<r+post.depth/2;
}

export const phases=["Pre-rinse","Snow foam","Clear rinse","Air dry"];
export const duration=4.25,cycle=phases.length*duration;
export const bridgeU=(time:number)=>mid-5*Math.cos(time*Math.PI/duration);
export type WashStatus={active:boolean;label:string;fraction:number};
export const colors={idle:"#66edff",hold:"#ffb441",ready:"#50ffaf",busy:"#84c7ff",foam:"#ffabdf"};
export const signs=[
  {title:"AUTO WASH",line:"DRIVE IN   /   COMPLIMENTARY",tone:colors.idle},
  {title:"LINE UP",line:"FOLLOW THE BLUE STRIPS",tone:colors.hold},
  {title:"STOP",line:"APPLY BRAKE",tone:colors.hold},
  {title:"READY",line:"START WASH   /   17 SEC",tone:colors.ready},
  ...phases.map((phase,i)=>({title:phase.toUpperCase(),line:"HOLD POSITION    /    "+(i+1)+" OF 4",
    tone:i===1 ? colors.foam:colors.busy})),
  {title:"ALL CLEAR",line:"PLEASE DRIVE OUT",tone:colors.ready},
];
