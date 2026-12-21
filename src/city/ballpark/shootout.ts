import type { Point } from "../plan";

export const pitch={x:-2225,z:-660,y:.24,half:48,spot:37};
export const kits=["#d93432","#168cb0"];
export const gate={x:pitch.x+35,z:pitch.z+35.6};
export const coffee={x:gate.x-10,z:gate.z-2.4};
export function atStadium(p:Point) {
  return Math.abs(p.x-gate.x)<4.3 && p.z>=gate.z-1.2 && p.z<gate.z+4.32;
}
export function gateHeading(p:Point) {
  return Math.atan2(p.z-gate.z+2,p.x-gate.x);
}
export type Lane=-1|0|1;
export const sides=["Left","Center","Right"];
export type Choice={kick:number;lane:Lane};
export type Visit={returnTo:Point; stands:boolean; choice?:Lane; state:Match};
export const interval=7.6;
const contact=4.3, flight=.65, total=10;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
function random(index:number) {
  const a=Math.sin(127.13*index+1.713)*45234.543;
  return a-Math.floor(a);
}
function attempt(kick:number,book:Choice[]) {
  const pick=book.find(c=>c.kick===kick);
  const target=kick%2===0 && pick ? pick.lane:Math.floor(random(kick*3)*3)-1;
  const dive=kick%2 && pick ? pick.lane:Math.floor(random(kick*3+1)*3)-1;
  return {target,dive,goal:target!==dive,claimed:!!pick};
}

// Field, crowd, commentary and both clients use absolute simulation time.
// Only the visitor's decisions need to travel over the shared city channel.
export function match(seconds:number,book:Choice[]=[]) {
  const kick=Math.floor((seconds+1e-9)/interval);
  const index=kick%total, home=index%2===0;
  const t=seconds-kick*interval;
  const elapsed=t-contact;
  const next=kick+Number(elapsed>=-1e-9);
  const shot=attempt(kick,book);
  const u=elapsed>=flight-1e-9 ? 1:clamp(elapsed/flight);
  const result=u===1;
  const finished=index===total-1 && result;
  const score=[0,0];
  for(let i=0;i<index+Number(result);i++) {
    if(attempt(kick-index+i,book).goal) score[i%2]++;
  }
  const team=home ? "Alder":"Rovers";
  const status=finished ? (score[0]===score[1] ? "All square" : (score[0]>score[1] ? "Alder":"Rovers")+" win!") :
    result ? (shot.goal ? team+" score!" : "Saved!") : elapsed>=0 ? "Shot away" :
    shot.claimed ? (home ? "Your kick":"In goal") : team+" to kick";
  const queued=book.find(c=>c.kick===next)?.lane;
  return {...shot,kick,index,home,elapsed,u,result,score,finished,status,queued,next,
    remaining:next*interval+contact-seconds, cheer:result && shot.goal===home};
}
export type Match=ReturnType<typeof match>;
export function choose(book:Choice[],seconds:number,lane:Lane) {
  const {next,kick}=match(seconds,book);
  return [...book.filter(c=>c.kick!==next && c.kick>=kick-kick%total),{kick:next,lane}];
}

export function play(m:Match) {
  const {elapsed:t,target,dive,goal,u}=m;
  const wide=target*2.74;
  const high=target===0 ? 1.06:.83+.62*random(m.kick*3+2);
  const after=Math.max(0,t-flight);
  // Parabolic flight to the goal plane, then into netting or back off gloves.
  const bounce=clamp(after/(goal ? .57:.78));
  const x=pitch.spot+(goal ? 11:10.56)*u+(goal ? 1.46*clamp(after/.16)-.63*bounce : -4*bounce);
  const y=pitch.y+.113+(high-.113)*u*(1-bounce)+4.905*flight**2*u*(1-u)+
    (goal ? .31:.66)*4*bounce*(1-bounce);
  const z=wide*u*(goal ? 1:.96-.18*bounce);
  const run=clamp(1+t/1.32);
  const step=clamp(t/.46), follow=clamp((t-.45)/1.96);
  const jump=clamp((t+.12)/.77);
  const reach=Math.sin(jump*Math.PI/2)*(1-clamp((after-.77)/1.35));
  const signal=clamp(1+t/1.4)*(1-jump);
  const shift=dive*(.32*signal+1.38*reach);
  return {
    ball:{x,y,z},
    shooter:{x:pitch.spot-.44-4.2*(1-run*run)+step*.66+follow*1.4,
      z:-.13-.77*(1-run)-follow*1.81,running:(run>0 && !step) || (follow>0 && follow<1),
      swing:Math.sin(Math.PI*clamp((t+.155)/.39))-Math.sin(Math.PI*clamp((t+.4)/.29))*.72},
    keeper:{x:pitch.half-.36,z:shift,lean:dive*reach,block:reach,
      lift:Math.sin(jump*Math.PI)*.33,gloves:high},
  };
}
