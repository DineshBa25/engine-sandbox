import { harbor, pier, soundPier, type Pose } from "../plan";
import type { Resident } from "../people";
import type { Encounter } from "../sidewalks";
import { audience, desk, stage, stands, tracks, type SetTime } from "./show";

const front=Math.PI/2;
const height=pier.deck;
const x=soundPier.x;

export function festivalGuests(eye:Pose,set:SetTime,time:number,appear:(p:Resident)=>void,say:(e:Encounter)=>void) {
  if(Math.abs(eye.x-x)>120 || Math.abs(eye.z-desk.z)>152) return;
  const {beat,track,local,burst}=set;
  const dancing=beat*Math.PI;
  // Leave the centre line open, both for wheelchair access and the view from sound.
  for(const side of [-1,1]) {
    for(let i=0;i<27;i++) {
      const id=81030+side*(i+1);
      const u=1.55+(i%5)*1.79+.37*Math.sin(i*17+side)+.14*Math.sin(dancing+.7*i);
      const z=stage.z+8.3+Math.floor(i/5)*2.48+.69*Math.sin(i*2.36+side);
      appear({id,x:x+side*u,z,height,facing:-front-side*u*.049+.14*Math.sin(dancing+i),
        walking:false,act:"dance",rhythm:dancing+(i%3)*.18,look:.12*Math.sin(i+time)});
    }
    // A separate walking loop outside the audience and the food queues.
    for(let i=0;i<13;i++) {
      const a=i*2*Math.PI/13+side*time*.047;
      const px=x+side*(21.9+6*Math.cos(a)),pz=harbor-43+36*Math.sin(a);
      appear({id:81100+side*(i+1),x:px,z:pz,walking:true,height,coffee:i%4===2,
        dog:i===3,facing:Math.atan2(side*36*Math.cos(a),-6*Math.sin(a))});
    }
    for(let k=0;k<4;k++) {
      const px=x+side*12.9,z=harbor-8-k*8;
      const pair=81200+side*30+4*k;
      const speaker=(Math.floor(time/4)+k)%2 ? 1:-1;
      for(const j of [-1,1]) appear({id:pair+j,x:px+j*.99,z,walking:false,coffee:true,
        speaking:speaker===j,height,facing:j===1 ? Math.PI:0});
      const first=speaker===1;
      say({x:px,z:z+.79,name:first ? "Kit":"Ben",replyName:first ? "Ben":"Kit",
        action:"Listen in",locals:{topic:"music",speaker:pair+speaker,listener:pair-speaker},
        line:first ? "Wait, I know this one!":"Want to see the fireworks?",
        reply:first ? "It's "+track.title+". They cut it right here on the pier.":"Sure. Let's head to the mixing desk down the middle."});
    }
  }
  for(const [i,p] of stands.entries()) {
    appear({id:81304+i*7,x:p.x,z:p.z+.11,height:height+.14,walking:false,facing:front,
      sheltered:true,speaking:true,barista:i===0,drink:i===0 ? "sound":undefined,shirt:p.color});
    const [line,action,reply]=[
      ["Local honey. Want a cold brew?","Order coffee","A little orange zest on top. Enjoy the show!"],
      ["We just brought the grill up to heat.","Try a taco","Crispy rockfish, pickled cabbage and a squeeze of lime."],
      ["Ever tried basil in lemonade?","Try a sample","We bruise the leaves with a wooden spoon. Helps the oils come out."],
      ["Looking for the band?","Ask what's playing",track.title+" by Low Water. They'll sign the sleeve after the set."],
    ][i];
    say({x:p.x,z:p.z+1.75,name:p.title,action,line,reply,cafe:i===0 ? "sound":undefined});
  }
  const band={height:stage.floor,facing:front,walking:false,rhythm:dancing};
  appear({...band,id:81401,x,z:stage.z+3,act:"vocals",shirt:"#feb535",speaking:true});
  appear({...band,id:81403,x:x-3.8,z:stage.z+2,act:"guitar",shirt:"#31a6a1"});
  appear({...band,id:81407,x:x+3.8,z:stage.z+2,act:"keys",shirt:"#ff604e"});
  appear({...band,id:81414,x,z:stage.z-.9,act:"drums",seated:true,shirt:"#cbd1ed"});
  appear({id:81422,x:desk.x-2.32,z:desk.z+.75,height,facing:.56,walking:false,speaking:true,shirt:"#28202f"});
  const distance=Math.hypot(eye.x-desk.x,eye.z-desk.z);
  if(distance<4.5 && eye.z>desk.z) {
    const live=burst && local<14;
    say({...audience,name:"Low Water / "+track.title,
      line:live ? "Fireworks over the bay. Look above the stage.":"Cue the next song and fireworks. Tune in on 94.7 FM in the car.",
      action:live ? "Watch show":"Cue "+tracks[set.next].title,show:live ? "watch":"cue",reply:""});
  }
  if(Math.abs(eye.x-x)<4 && Math.abs(eye.z-harbor)<5.6) {
    say({x,z:harbor+1,name:"Sound Pier",action:"Join show",show:"enter",
      line:"Low Water is playing "+track.title+". Head to the mixing desk or walk through the market.",reply:""});
  }
}
