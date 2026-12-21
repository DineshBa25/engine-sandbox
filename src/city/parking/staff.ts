import type {Point} from "../plan";
import type {Resident} from "../people";
import type {Encounter} from "../sidewalks";
import {hotels} from "./hotels";
import {podium} from "./valet";
import {annex,hasWash,garages} from "./sites";
import type {Salon} from "./arrival/lounge";
import {menu} from "../coffee";

const desks=[
  ...hotels.flatMap(({x,z,name,suite,tip})=>[-1,1].map(side=>({
    name,x:x-15,z:z+side*32,side,guest:true,
    answer:"The gold lift under the chandelier goes up to the "+suite+". "+tip,
  }))),
  ...garages.filter(g=>!g.private).map(g=>{
    const n=g.levels,wing=annex(g,n);
    return {name:g.name,x:g.x-15,z:g.z-2,side:-1,guest:false,
      answer:wing ? "Take the lift to B"+n+" for "+wing.label+". Open the bay map and select "+wing.stop+" for directions.":
        hasWash(g,n) ? "Drive down to B"+n+" for the automatic wash. The pay station is beside the lift.":
        "The lift goes down to B"+n+". There's a ticket machine on each level."};
  }),
];

export function reception(eye:Point,time:number,appear:(r:Resident)=>void,say:(e:Encounter)=>void,salons:Salon[]) {
  for(const [i,{x,z,side,name,drink}] of salons.entries()){
    if(Math.abs(x-eye.x)>36 || Math.abs(z-eye.z)>38)continue;
    const id=170000+i*3;
    appear({id,x:x-1.85,z,facing:0,walking:false,height:.15,barista:true,drink,sheltered:true});
    if(i%3!==2)appear({id:id+1,x:x+8.4,z:z+side*1.826,height:.514,facing:-side*Math.PI/2,
      walking:false,seated:true,coffee:i%2===1,book:i%2===0,sheltered:true});
    if(eye.x>=x-.42 && Math.hypot(eye.x-x,eye.z-z)<2.31)say({x,z,cafe:drink,name,
      line:"The house specialty is our "+menu[drink].name.toLowerCase()+".",
      action:"Order "+menu[drink].name.toLowerCase(),reply:"Here you go. Press B by the sofa to take a seat."});
  }
  for(const [i,lobby] of desks.entries()) {
    if(Math.abs(eye.x-lobby.x)>61 || Math.abs(eye.z-lobby.z)>48)continue;
    const id=150001+i*12;
    const {x,z,side:s,name}=lobby;
    const at=(u:number,d:number)=>({x:x+u,z:z-d*s});
    const desk=at(5.13,12.54);
    const isNear=Math.hypot(eye.x-desk.x,eye.z-desk.z)<2.63;
    appear({...at(5.13,14.667),id,facing:s*Math.PI/2,walking:false,
      height:.154,shirt:"#263846",sheltered:true,speaking:isNear});
    if(isNear)say({...desk,name:name+" / Concierge",action:"Ask concierge",
      line:lobby.guest ? "First time in Port Alder?":"Need help finding your way downstairs?",reply:lobby.answer});
    if(!lobby.guest)continue;
    for(const d of [-1,1]) {
      appear({...at(-5.33+.33*d,7.4+1.79*d),height:.536,id:id+5+d,coffee:d===1,book:d===-1,
        facing:s*d*Math.PI/2,walking:false,seated:true,sheltered:true});
    }
    const bell=at(podium.u-.889,podium.d+.327);
    appear({...bell,id:id+3,height:.15,facing:.23*Math.sin(.61*time),walking:false,shirt:"#803b35",sheltered:true});
    const deskAt=at(podium.u,podium.d);
    if(Math.hypot(eye.x-deskAt.x,eye.z-deskAt.z)<2.58)say({...deskAt,name:name+" / Porter",line:"Welcome to "+name+".",
      action:"Ask about parking",reply:"Stop your car at the striped crossing and choose Valet parking. Both entrances take your ticket."});
  }
}
