import {soundZ} from "../../aircraft/jet/landing";
import {wharfSeats} from "../../aircraft/jet/pier";
import {causeway,pierZ,roadAt} from "../../aircraft/jet/causeway";
import {benches,hall,type Passenger} from "../../aircraft/jet/arrivals";
import type {Resident} from "../people";
import type {ParkingSpace} from "../fleet";

export function terminalPassengers(t:number,appear:(person:Resident)=>void){
  let id=83700;
  function guest(x:number,z:number,facing:number,opts:Partial<Resident>={}){
    appear({x:hall.x+x,z:hall.z+z,height:hall.floor+.016,id:id++,walking:false,
      sheltered:true,facing,...opts});
  }
  // The two banks share a beam. Keep passengers at the actual seat pitch.
  benches.forEach(([x,z],i)=>{
    for(const seat of [1+i%3,6+i%2,10+i%4]){
      const side=(seat+i)%2 ? -1:1;
      guest(x+.414*side,z+(seat-6.5)*.674,side>0 ? 0:Math.PI,
        {seated:true,phone:seat<4,book:seat>9,coffee:seat===6});
    }
  });
  for(const x of [334,336,377,380]){
    guest(x,x<350 ? 3.86:7.24,-Math.PI/2,{shirt:"#186375",typing:true,look:Math.sin(t*.73+x)*.18});
  }
  for(const x of [368,370,378,381]){
    guest(x,-3.32,-Math.PI/2,{phone:x===368,look:Math.cos(t*.62+x)*.3});
  }
  guest(378,4.55,Math.PI/2,{speaking:true});
  guest(379.5,4.48,Math.PI/2,{phone:true});
  guest(403.72,2.67,0,{phone:true});
  guest(403.6,4.11,-.27,{coffee:true});
  guest(403.78,-3.91,.27,{parcel:true});
  for(const side of [-1,1]){
    const progress=(t*1.31+(side>0 ? 52:0))%110;
    guest(401.18+side*.87,(progress-55)*side,side*Math.PI/2,{walking:true,stridePhase:t*9.4});
  }
}

export function quayPassengers(t:number,appear:(person:Resident)=>void){
  let id=83800;
  function guest(x:number,z:number,facing:number,opts:Partial<Resident>={}){
    appear({x:hall.x+x,z:hall.z+z,height:1.812,id:id++,walking:false,
      sheltered:x>=-878 && x<=-820 && Math.abs(z-pierZ)<6.7,facing,...opts});
  }
  for(const [i,[x,z,w,d]] of wharfSeats.entries()){
    if(i%4===1)continue;
    guest(x,z,w<d ? 0:Math.sign(z-pierZ)*Math.PI/2,
      {seated:true,phone:i%3===0,book:i%3===1,coffee:i%3===2});
  }
  for(const side of [-1,1]){
    const direction=side*Math.PI/2;
    for(let i=0;i<4;i++){
      const journey=(t*1.15+41*i)%164;
      guest(-837+side*(journey-82),pierZ+side*2.75,side>0 ? 0:Math.PI,
        {walking:true,stridePhase:t*8.7+i,parcel:i===2,coffee:i===0});
    }
    for(let i=0;i<12;i++){
      const journey=(t*1.21+i*78)%936;
      guest(-921+side*1.37,1960+side*(journey-468),direction,
        {walking:true,stridePhase:t*8.9+i,parcel:i%6===2,phone:i%5===1});
    }
    guest(-753,pierZ+side*5.1,0,{phone:side>0});
    guest(-907,pierZ+side*23.84,direction,{coffee:true});
    guest(-830,pierZ+side*3.58,Math.PI,{speaking:true});
    for(let i=0;i<5;i++){
      const d=(t*1.26+22*i)%110;
      guest(-828+side*(d-55),soundZ+side*2.71,side>0 ? 0:Math.PI,
        {walking:true,stridePhase:t*9.2+i,coffee:i===0,phone:i===4});
    }
    for(let i=0;i<6;i++){
      const d=(t*1.04+i*21)%126-63;
      guest(-888+side*.7,soundZ+d*side,direction,{walking:true,stridePhase:t*8.2+i});
    }
    guest(-771,soundZ+side*8,0,{phone:true});
    guest(-884,soundZ+side*6,Math.PI,{speaking:true});
  }
}

// A one-way pickup road. The kerb lane is reserved for taxis. Add the
// transfers to the existing fleet batches so lamps, wheels and LOD agree.
export function transfers(t:number,p?:Passenger){
  const floor=hall.floor-.12,heading=Math.PI/2;
  const cars:ParkingSpace[]=[];
  for(const z of [-18,-11,-4]){
    cars.push({x:hall.x+410.46,z:hall.z+z,floor,heading,cab:true});
  }
  const route=causeway(),ride=p?.ride;
  const taxi=ride?.pose??roadAt(p?.shore ? route.pier:0);
  cars.push({x:hall.x+taxi.x,z:hall.z+taxi.z,floor:taxi.y,heading:taxi.heading,
    travel:ride?.d,cab:true,motion:{pitch:taxi.pitch,bend:ride ? Math.tan(ride.steer)/2.7:0,stop:!!ride && ride.accel<-.6}});
  if(!ride && !p?.shore || ride && Math.abs(ride.pose.z)<650){
    for(let lane=0;lane<2;lane++)for(let i=0;i<6;i++){
      const travel=t*(5.44+lane*1.27)+i*61+lane*23;
      const z=travel%366-183;
      const display=(["camry","prius","sienna","runner"] as const)[(lane+i)%4];
      cars.push({x:hall.x+413.8+lane*3.41,z:hall.z+z,heading,travel,display,floor});
    }
  }
  // Populate the opposite carriageway on the long runs. Vehicles outside
  // the local view are culled before asking the city fleet for an instance.
  const home=ride ? ride.home:p?.shore;
  const start=home ? 660:route.pier+610,end=home ? route.pier-254:route.length-1140;
  const span=end-start;
  for(let i=0;i<32;i++){
    const travel=t*13.25+i*(span/32);
    const at=roadAt(start+travel%span);
    if(Math.hypot(at.x-taxi.x,at.z-taxi.z)>475)continue;
    const display=(["camry","runner","prius","sienna","mustang","pickup"] as const)[i%6];
    cars.push({x:hall.x+at.x,z:hall.z+at.z,floor:at.y,heading:at.heading,travel,display,
      motion:{pitch:at.pitch,bend:at.bend,stop:false}});
  }
  return cars;
}

// The dispatch desk and seats are in the eastern bay of Port Alder arrivals.
export function alderPassengers(t:number,appear:(person:Resident)=>void){
  let id=83900;
  function guest(x:number,z:number,facing:number,attrs:Partial<Resident>={}){
    appear({x,z,id:id++,height:.105,walking:false,sheltered:true,facing,...attrs});
  }
  for(const z of [-135,-137,-156,-158]){
    guest(-264.55,z,Math.PI,{seated:true,phone:z===-137,book:z===-158});
  }
  for(const z of [-144.6,-147.4]){
    guest(-264,z,Math.PI,{typing:true,shirt:"#117875",look:.16*Math.sin(t+z)});
  }
  guest(-266.6,-144.6,0,{speaking:true});
  guest(-275.65,-141.68,Math.PI,{phone:true});
  guest(-275.46,-150.3,Math.PI,{look:.28*Math.cos(t)});
  guest(-273.35,-206.6,Math.PI,{sheltered:false,phone:true,height:.06});
  guest(-268.8,-123.1,Math.PI/2,{shirt:"#ffb731",height:.01});
}
