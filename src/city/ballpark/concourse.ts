import type { Resident } from "../people";
import type { Pose } from "../plan";
import type { Encounter } from "../sidewalks";
import { atStadium, gate, kits, pitch, coffee, type Match } from "./shootout";

export function concourse(eye:Pose,t:number,m:Match,appear:(r:Resident)=>void,say:(e:Encounter)=>void) {
  if(eye.height>0 || Math.hypot(eye.x-gate.x,eye.z-gate.z)>86) return;
  const tally=m.score.join(" - ");
  if(atStadium(eye)) say({...gate,stadium:true,name:"Gate 04 / Alder FC",
    line:"Penalty shootout   "+tally+"   /   "+m.status,action:"Join match",reply:""});
  appear({x:coffee.x,z:coffee.z+.56,id:80301,facing:Math.PI/2,walking:false,barista:true,drink:"match"});
  say({x:coffee.x,z:coffee.z+2.66,cafe:"match",name:"Alder Coffee",line:"Double espresso for the second half?",
    reply:"One extra shot for extra time. Enjoy!",action:"Order coffee"});
  for(const s of [-1,1]) {
    appear({x:gate.x+s*.59,z:gate.z-1.1,id:80010+s,shirt:"#ffbe20",
      walking:false,speaking:s===1,facing:Math.PI/2});
    for(let i=0;i<4;i++) {
      const x=gate.x+s*(6.2+i*4.3);
      if(s<0 && i===1) continue;
      for(const d of [-1,1]) appear({x:x+d*.65,z:gate.z-.9,id:80110+s*20+i*3+d,walking:false,
        shirt:kits[Number(d===s && i%2===0)],facing:d<0 ? 0:Math.PI,coffee:i%2===0,speaking:d*Math.sin(t)>0});
      const winning=m.score[0]>m.score[1],tie=m.score[0]===m.score[1];
      const [line,reply]=[
        [m.result ? m.status:"How's the shootout going?",tally+(tie ? ". Neck and neck.":winning ? ". We've got the lead!":". Rovers are ahead.")],
        ["You know their keeper?","Yeah, watch which foot he leans on before a kick."],
        ["Are we getting a cab after this?","The stand's out by Gate 04."],
        ["I'm running on two hours of sleep.","They do a great double espresso here."],
      ][i];
      const pair=80110+s*20+i*3;
      say({x,z:gate.z,name:"Vic",replyName:"Lee",action:"Listen in",line,reply,
        locals:{topic:"match",speaker:pair-1,listener:pair+1}});
    }
  }
  // Keep the concourse lanes inside the sidewalk routes, leaving the gate clear.
  for(let i=0;i<18;i++) {
    const side=i%2===0 ? 1:-1;
    const a=i*2*Math.PI/18+t*.091;
    const x=pitch.x-19+side*(14.6+12.2*Math.cos(a));
    const z=gate.z+.32+Math.sin(a)*1.12;
    appear({x,z,id:80600+i,shirt:kits[i%2],walking:true,coffee:i%4===0,
      facing:Math.atan2(1.12*Math.cos(a),-side*12.2*Math.sin(a))});
  }
}
