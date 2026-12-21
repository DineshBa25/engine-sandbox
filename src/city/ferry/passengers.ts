import type { Resident } from "../people";
import { pier, type Point } from "../plan";
import { booths } from "./vessel";
import { dwell, halfBeam, leg, passage, ports, quay, type Passage } from "./line";

export const mae=150700;

// Three sets of riders. After a crossing they spend a full round trip
// on shore. Outgoing and incoming groups use opposite halves of the gate.
export function transfers(ship:Passage,appear:(person:Resident)=>void) {
  for(const offset of [-1,0,1]) {
    const departure=ship.trip+offset;
    const sign=departure%2 ? -1:1;
    const leaving=offset<0;
    const port=leaving ? ship.from:ports[Math.abs(departure%2)];
    for(let i=0;i<3;i++) {
      const id=mae+100+((departure%3+3)%3)*3+(Math.floor(departure/3)%2 ? 2-i:i);
      // Everyone moves at the same rate. First through walks furthest
      // along the opposite rail, leaving room for the next two riders.
      const start=1.42+i*1.18, end=1.42+(2-i)*1.18;
      const aboard=halfBeam-1, ashore=halfBeam+4.17, span=ashore-aboard;
      const clock=offset===1 ? ship.t-leg:ship.t;
      const dist=(clock-(leaving ? 2.4:6.94))*1.41;
      const length=start+span+end;
      const progress=Math.min(length,Math.max(0,dist));
      const along=leaving ? progress:length-progress;
      const x=.64+Math.max(0,end-along,along-span-end);
      const z=aboard+Math.min(span,Math.max(0,along-end));
      const riding=z===aboard;
      let walking=progress>0 && progress<length;
      let facing=(walking ? leaving:riding) ? Math.PI/2:-Math.PI/2;
      if(walking && x>.64) facing=(progress>(leaving ? end:start) ? sign:-sign)>0 ? 0:Math.PI;
      let u=sign*x;
      // Once the boat departs, circle back to the other queue on the dock.
      if(leaving && ship.t>dwell) {
        const walk=Math.min(1,(ship.t-dwell)/5.9);
        u-=sign*(start+end+1.28)*walk;
        walking=walk<1;
        facing=walking ? sign===1 ? Math.PI:0 : -Math.PI/2;
      }
      appear({id,x:(riding ? ship.x:port.x)+u,z:(riding ? ship.z:quay-halfBeam-1)+z,
        height:riding ? ship.y:pier.deck,walking,facing,coffee:id%3===0,phone:!walking && id%3===1,
        sheltered:true,stridePhase:dist*4.25});
    }
  }
}

export function commuters(eye:Point,time:number,appear:(person:Resident)=>void,speaker?:number) {
  if(eye.z>quay+90) return;
  const ship=passage(time);
  transfers(ship,appear);
  if(Math.abs(eye.x-ship.x)>106) return;
  const {x,y:height,z}=ship;
  for(let i=0;i<booths.length;i++) {
    const side=i%3 ? -1:1;
    for(const f of [-1,1]) {
      const id=mae+20+i*2+(f===1 ? 1:0);
      appear({id,x:x+booths[i]+f*.974,z:z+.94*side,height,seated:true,walking:false,
        facing:f===1 ? Math.PI:0,sheltered:true,speaking:i!==3 && f*Math.cos(time*1.36+i)>0,
        coffee:f===-1 && i%2===1,book:i===3 && f===1});
    }
  }
  appear({id:mae,x:x+1.97,z:z+2.42,height,walking:false,facing:2.49,shirt:"#ff923f",sheltered:true,speaking:speaker===mae});
  for(const side of [-1,1]) {
    appear({id:mae+3+side,x:x+14.2*side,z:z-2.8,height,walking:false,seated:true,facing:Math.PI/2,coffee:side===1});
    appear({id:mae+8+side,x:x+15*side,z:z+.08,height,walking:false,dog:side===-1,
      facing:side===-1 ? Math.PI:0,phone:side===1});
  }
}
