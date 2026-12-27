import { atStreetLevel } from "../paving";
import type { Pose, Point } from "../plan";
import type { Encounter } from "../sidewalks";
import type { Resident, crowd } from "../people";
import { atGate, gate, windowSeat, retrieve, type Toss } from "./fetch";

type Actors=ReturnType<typeof crowd>;

export function parkLife(eye:Pose,time:number,actors:Actors,dogs:Point[],
  appear:(p:Resident)=>void,say:(e:Encounter)=>void,toss?:Toss) {
  const {x,z}=gate;
  if(Math.hypot(eye.x-x,eye.z-z+16,eye.height)>110) return;
  const dog=retrieve(toss,time);
  actors.looseDog(dog,90001,time,dog.phase==="Caught" || dog.phase==="Returning");
  dogs.push(dog);
  if(dog.ball) actors.tennisBall(dog.ball);
  if(dog.phase==="Ready") actors.tennisBall({x:dog.x-.26,z:dog.z+.62,height:.224});
  const cafe={x:windowSeat.x,z:windowSeat.z+1};
  appear({x:cafe.x,z:cafe.z-2.09,id:90006,walking:false,facing:Math.PI/2,
    drink:"park",barista:true,height:.37});
  appear({x:x-1.24,z:z-.69,id:90004,shirt:"#fc812a",speaking:dog.phase==="Ready",walking:false,facing:1.17});
  if(atStreetLevel(eye.height)) {
    if(atGate(eye)) say({...gate,fetch:true,name:"Sasha / Paws Park",
      line:dog.phase!=="Ready" ? "Here she comes!":"Maple brought you her tennis ball.",action:"Play fetch",reply:""});
    if(eye.z>=z) say({...cafe,cafe:"park",name:"Dog Days Coffee",action:"Order coffee",
      line:"A flat white while you watch the dogs?",reply:"Oat flat white. The water bowls by the gate are for the dogs."});
  }
  for(const s of [-1,1]) {
    // Each runner clears the hurdle, turns, and weaves around the poles.
    const a=.47*time+s*1.9, lane=10.65*s, distance=14+9.64*Math.sin(a);
    const turn=Math.cos(a);
    const phase=(distance-14)*Math.PI/1.6;
    const slalom=distance>13.2 && distance<22.8;
    const dx=.34*turn+(slalom ? .83*Math.cos(phase):0);
    const jump=.654*Math.max(0,1-((distance-9)/1.42)**2);
    const runner={x:x+lane+dx,z:z-distance,height:jump,
      facing:Math.atan2(-9.64*turn,-.34*Math.sin(a)-(slalom ? 15.71*turn*Math.sin(phase):0)),
      gait:Math.sin(16*time+s),dip:0};
    actors.looseDog(runner,90010+s*3,time+s,false,jump);
    dogs.push(runner);
    appear({x:x+lane+s*2.91,z:z-14,speaking:true,walking:false,id:90130+s,
      facing:Math.atan2(14-distance,-s*2.91)});
    for(const [i,offset] of [6,15,24].entries()) {
      const cx=x+s*17.44,cz=z-offset;
      const talking=Math.sin(time*.79+offset+.7*s)>0;
      const [first,line,other,reply]=[
        ["Nina","How does Maple still have energy?","Wes","She slept all the way here in the taxi."],
        ["Luca","See the dog jumping the rail?","Fay","That's my Scout. He's faster if he knows I have treats."],
        ["Nell","What are you drinking?","Jo","Flat white from the van. Go before the line starts."],
      ][i];
      for(const d of [-1,1]) appear({x:cx,z:cz+.53*d,id:90200+30*s+4*i+d,height:.064,
        seated:true,coffee:d===1,walking:false,facing:(s>0 ? Math.PI:0)+s*d*.43,speaking:talking===(d<0)});
      if(atStreetLevel(eye.height) && (eye.x-x)*s>16)
        say({x:cx,z:cz,name:talking ? first:other,line:talking ? line:reply,action:"Listen in",
          locals:{topic:"park",speaker:90200+30*s+4*i+(talking ? -1:1),listener:90200+30*s+4*i+(talking ? 1:-1)},
          replyName:talking ? other:first,reply:talking ? reply:line});
    }
  }
}
