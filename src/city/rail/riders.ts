import { line, leg, passage, stops } from "./line";
import type { Resident } from "../people";
import type { Pose } from "../plan";
import { locals } from "./talk";

const seated=[-3.721,-3.149,-2.005,1.433,2.577,3.721];

// One cohort for each departure, from the lift to the carriage and out at
// the other end. Each door has separate boarding and exit time slots.
export function commuters(eye:Pose,time:number,appear:(r:Resident)=>void,speaker?:number) {
  if(eye.height>78 || Math.abs(eye.z-line.z)>98) return;
  const train=passage(time);
  const height=line.deck;
  for(const [i,s] of stops.entries()) {
    if(Math.abs(eye.x-s.x)>110) continue;
    for(const sign of [-1,1]) {
      const id=95501+i*16+sign*4;
      for(let j=0;j<2;j++) appear({
        x:s.x+sign*10.25+.96*j,z:line.z-8.41,height,id:id+j,
        seated:true,facing:Math.PI/2,walking:false,coffee:j===1,
        speaking:j===0 && (time+id)%9<4,
      });
    }
  }
  if(Math.abs(eye.x-train.x)<106) {
    for(const {id,end,shirt} of locals) {
      appear({id,shirt,x:train.x+end*14.319,z:line.z+1.13,height,
        facing:-Math.PI/2,seated:true,coffee:true,walking:false,speaking:speaker===id,
        look:speaker===id ? .96*end:.18*Math.sin(time+id)});
    }
    for(const car of [-1,0,1]) for(const side of [-1,1]) {
      seated.forEach((x,i)=>{
        const id=95600+(car+1)*20+(side+1)*5+i;
        if(id%4===1 || x*car>3 || (car===0 && side===-1 && Math.abs(x)<2)) return;
        appear({id,x:train.x+11.17*car+x,z:line.z+side*1.13,height,
          facing:-side*Math.PI/2,seated:true,coffee:id%3===1,
          walking:false,phone:id%3===2,look:id%3===1 ? undefined:id%3===2 ? .14:.32*Math.sin(time*.78+id)});
      });
    }
  }
  const trip=Math.floor(time/leg);
  const elapsed=time-trip*leg;
  // The next boarding group starts walking from the lift *before* the
  // train arrives. Keep a clear lane on each side of the hanging signs.
  for(const car of [-1,0,1]) for(const wave of ["exit","board","next"]) {
    const leaving=wave==="exit",next=wave==="next";
    const t=leaving ? elapsed-1.26:10.26-elapsed+(next ? leg:0);
    const id=95813+car+((trip+(leaving ? 0:next ? 2:1))%6)*7;
    const distance=Math.max(0,t)*1.52;
    const lane=leaving ? 3.61:5.72;
    const turning=Math.max(0,distance-lane);
    const turnEnd=car===0 ? 0:10.02;
    const stationOffset=car*(11.17-Math.min(turnEnd,turning));
    const base=next ? train.to.x:leaving || t>0 ? train.from.x:train.x;
    const x=base+stationOffset+(car===0 ? .42*Math.min(1,distance/3)*(leaving ? 1:-1):0);
    const z=line.z-.12-Math.min(lane,distance)-Math.max(0,turning-turnEnd);
    if(z<line.porch+.65) continue;
    const along=turning>0 && turning<turnEnd;
    const facing=along ? (car<0)===leaving ? 0:Math.PI:leaving || t<=0 ? -Math.PI/2:Math.PI/2;
    appear({x,z,height,id,walking:t>0,stridePhase:distance*4.2,facing});
  }
}
