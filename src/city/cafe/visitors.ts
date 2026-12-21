import type { Point } from "../plan";
import type { Resident } from "../people";
import type { Encounter } from "../sidewalks";
import { counter, flagship, local, room, tables } from "./plan";

const pairs=[
  ["Noa","The ferry went by just as we reached the pier.","Ray","Good excuse to ride the wheel again."],
  ["Fran","Did your sister get on the team?","Kim","Starting in goal on Saturday!"],
  ["Ama","Maple thinks every tennis ball in the park is hers.","Cal","I saw her try to bring three back at once."],
  ["Dom","The maple here comes from my uncle's farm.","Kit","Can you ask him for a bottle?"],
];
export function cafeLife(eye:Point,time:number,appear:(r:Resident)=>void,say:(e:Encounter)=>void) {
  if(Math.abs(eye.x-flagship.x)>105 || Math.abs(eye.z-flagship.z)>96) return;
  appear({...local(10,-6.1),height:room.floor,id:93001,facing:Math.PI/2,walking:false,
    barista:true,drink:"cortado",shirt:"#fdf2de"});
  if(Math.hypot(eye.x-counter.x,eye.z-counter.z)<3.45) {
    say({...counter,name:"Alder Roastery",line:"Our maple cortado is two shots and a little warm milk.",
      action:"Order cortado",reply:"Here you go. There is a free seat by the window.",cafe:"cortado"});
  }
  tables.forEach(({x,z},i)=>{
    const [a,line,b,reply]=pairs[i];
    const first=(time+2.71*i)%9<4.5;
    const id=93010+i*4;
    for(const s of [-1,1]) {
      const speaking=first===(s<0);
      appear({x:x+s*.906,z,id:id+s,height:room.floor,facing:s<0 ? 0:Math.PI,
        seated:true,coffee:true,speaking,walking:false,drink:i%2 ? "house":"cortado"});
    }
    say({x,z,name:first ? a:b,line:first ? line:reply,replyName:first ? b:a,reply:first ? reply:line,
      action:"Join table",locals:{topic:"coffee",speaker:first ? id-1:id+1,listener:first ? id+1:id-1}});
  });
}
