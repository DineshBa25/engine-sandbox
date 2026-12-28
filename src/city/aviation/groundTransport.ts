import {benches,hall} from "../../aircraft/jet/arrivals";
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

// A one-way pickup road. The kerb lane is reserved for taxis. Add the
// transfers to the existing fleet batches so lamps, wheels and LOD agree.
export function transfers(t:number){
  const floor=hall.floor-.12,heading=Math.PI/2;
  const cars:ParkingSpace[]=[];
  for(const z of [1,8,15,22]){
    cars.push({x:hall.x+406.78,z:hall.z+z,floor,heading,cab:true});
  }
  for(let lane=0;lane<3;lane++)for(let i=0;i<7;i++){
    const travel=t*(4.2+lane*1.27)+i*68+lane*23;
    const z=travel%476-238;
    const display=(["camry","prius","sienna","runner"] as const)[(lane+i)%4];
    const drop=Math.max(0,Math.abs(z)-187)*2.99/62;
    cars.push({x:hall.x+410.5+lane*3.37,z:hall.z+z,heading,travel,display,floor:floor-drop});
  }
  return cars;
}
