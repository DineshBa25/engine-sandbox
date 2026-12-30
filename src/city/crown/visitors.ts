import type { Resident } from "../people";
import type { Pose } from "../plan";
import type { Encounter } from "../sidewalks";
import { atCrown, coffeeBar, crown, forecourt, overlook, stations } from "./visit";

export function sightseeing(eye:Pose,time:number,appear:(r:Resident)=>void,say:(e:Encounter)=>void) {
  if(Math.abs(eye.x-crown.x)>110 || Math.abs(eye.z-crown.z)>110) return;
  if(eye.height<50) {
    appear({x:forecourt.x-2.9,z:forecourt.z-1,walking:false,id:84001,facing:1.18,shirt:"#1d6975",speaking:true,sheltered:true});
    for(let i=0;i<10;i++) {
      const a=i*Math.PI*.2+time*.066;
      appear({...overlook(a,13),id:84010+i,walking:true,facing:a+Math.PI/2,coffee:i%3===0});
    }
    if(atCrown(eye)) say({...forecourt,tower:true,name:"Crown Center",
      line:"The express lift goes straight to the "+crown.level+" m sky deck.",action:"Ride up",reply:""});
    return;
  }
  const height=crown.level;
  const deck=Math.abs(eye.height-height)<.01;
  if(Math.abs(eye.height-height)>62) return;
  for(let i=0;i<20;i++) {
    const d=i%2 ? 1:-1;
    const a=i*Math.PI/10+time*(d===1 ? .071:-.082);
    const pos=overlook(a,16.25+d*.83);
    appear({...pos,height,id:84100+i,walking:true,facing:a+d*Math.PI/2,coffee:i%3===0});
  }
  appear({...coffeeBar,x:coffeeBar.x+1.15,walking:false,height,id:84301,facing:Math.PI,barista:true,drink:"sky"});
  if(!deck) return;
  say({...coffeeBar,x:coffeeBar.x-1.19,name:"Sky Bar",cafe:"sky",action:"Order coffee",
    line:"An espresso above the clouds?",reply:"Our high-altitude blend. Easy on the way down!"});
  for(const [i,station] of stations.entries()) {
    const pos=overlook(station.angle,21.41);
    if(Math.hypot(pos.x-eye.x,pos.z-eye.z)<2.5)
      say({...pos,name:station.title,lens:i,line:"Look through the binoculars.",action:"View",reply:""});
  }
  for(const [i,angle] of [-2.2,-.35,2.13].entries()) {
    const p=overlook(angle,20.82);
    const [line,reply]=[
      ["See that little red wheel?","It's the Alder Eye. One lap takes nearly two minutes."],
      ["I can see the traffic on the bridge!","Try the brass binoculars. You can pick out individual cars."],
      ["Can you hear the espresso machine?","Best view in town, and they do a good dark roast."],
    ][i];
    const speaking=Math.floor(time/3.5+i)%2 ? -1:1;
    for(const s of [-1,1]) appear({...overlook(angle+s*.033,20.82),height,id:84200+3*i+s,walking:false,
      facing:angle-s*1.15,speaking:s===speaking,coffee:i===2});
    say({...p,name:"On the sky deck",line,reply,action:"Listen in",replyName:["Leo","Ruby","Nina"][i],
      locals:{topic:"sky",speaker:84200+3*i+speaking,listener:84200+3*i-speaking}});
  }
}
