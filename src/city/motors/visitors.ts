import { atStreetLevel } from "../paving";
import type { Resident } from "../people";
import type { Pose } from "../plan";
import type { Encounter } from "../sidewalks";
import { vehicles } from "../../components/powertrain/vehicles";
import { bar, entrance, insideHall, inventory, testDriveAt } from "./lot";

export function salesFloor(eye:Pose,time:number,appear:(person:Resident)=>void,say:(e:Encounter)=>void) {
  const {x,z}=entrance;
  if(eye.height>56 || Math.abs(eye.x-x)>91 || Math.abs(eye.z-z)>118) return;
  const clerk={x:x+2.29,z:z+2.2};
  appear({...clerk,id:85101,walking:false,shirt:"#e15c32",speaking:true,facing:2.34});
  appear({...bar,z:bar.z-1.04,id:85102,walking:false,barista:true,drink:"showroom",facing:Math.PI/2});
  const pair={x:x-7,z:bar.z};
  for(const s of [-1,1]) {
    appear({...pair,x:pair.x+s*1.67,id:85110+s,seated:true,coffee:true,walking:false,facing:s===1?Math.PI:0,
      speaking:s*Math.sin(time)>.3,height:.19});
    const t=time*.19+s;
    const reach=(z-bar.z-8)/2;
    appear({x:x+s*9.17,z:z-3.6-reach+reach*Math.sin(t),id:85120+s,coffee:s>0,walking:true,
      facing:Math.atan2(Math.cos(t),-s*.31)});
  }
  if(!atStreetLevel(eye.height)) return;
  const slot=testDriveAt(eye);
  if(slot) {
    const spec=vehicles[slot.display];
    say({x:slot.x,z:slot.z,demo:slot.display,name:spec.name,line:spec.edition,action:"Test drive",reply:""});
  }
  if(eye.z>=z) say({...clerk,name:"Mina / Alder Motors",action:"Ask about cars",
    line:"All "+inventory.length+" cars are available for test drives.",
    reply:"The 911 and 4Runner are by the espresso bar. The Integra and Sierra are outside."});
  if(insideHall(eye) && eye.z<bar.z+5) {
    say({...bar,z:bar.z+.87,cafe:"showroom",name:"Alder Espresso",action:"Order coffee",
      line:"Want a coffee while you decide?",reply:"Double shot. Careful with the new upholstery!"});
    say({...pair,name:"Jules",line:"Can our dog fit in a Miata?",action:"Listen in",replyName:"Dev",
      locals:{topic:"cars",speaker:85109,listener:85111},
      reply:"He can. Where are you going to sit?"});
  }
}
