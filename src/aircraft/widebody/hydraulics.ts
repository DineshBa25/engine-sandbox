import type {Circuit} from "./circuit";
import {gearMotion} from "./gearMotion";
import {flapRate,slatRate} from "./highLift";
import {hpHz} from "./core";

// ATSB AO-2010-089, pp. 216–225, figure B58. The two pumps on each
// of engines 1 and 2 feed Green, engines 3 and 4 feed Yellow. Estimate
// relative displacement from actual strokes for the acoustic model.
export class HydraulicDemand{
  private previousGear=1;
  private flap=0;
  private slat=0;
  private tail=0;
  private reverse=0;
  private wings=[new Float64Array(11),new Float64Array(11)];
  green=0;
  yellow=0;

  advance(s:Circuit,dt:number){
    const c=s.controls,h=s.highLift;
    // The paired elevators and rudders share duty across the systems.
    // The two flap motors are hydraulic, the second slat motor electric.
    const tail=.007*c.rudder.travel+.004*(c.elevators.drives[0].travel+c.elevators.drives[1].travel);
    const shared=Math.abs(tail-this.tail)+.26*Math.abs(h.flap-this.flap)/flapRate+
      .73*Math.abs(c.reversers-this.reverse);
    let green=shared+.21*Math.abs(h.slat-this.slat)/slatRate,yellow=shared;
    this.reverse=c.reversers;this.flap=h.flap;this.slat=h.slat;this.tail=tail;
    for(let k=0;k<2;k++){
      const side=k ? -1:1,prior=this.wings[k];
      // Project the aileron horns onto the cylinders. Share the outer
      // blade between circuits. The centre follows the delayed order.
      for(let i=0;i<3;i++){
        const horn=Math.sin(c.aileron(side,i,s.flaps)),stroke=Math.abs(horn-prior[i]);
        if(i===0)green+=.21*stroke;
        else if(i===1)yellow+=.19*stroke;
        else {green+=.058*stroke;yellow+=.058*stroke;}
        prior[i]=horn;
      }
      for(let i=1;i<=8;i++){
        const ram=c.spoilerTravel(side,i),stroke=Math.abs(ram-prior[2+i]);
        if(i%2)yellow+=1.27*stroke;
        else green+=1.27*stroke;
        prior[2+i]=ram;
      }
    }
    if(s.gear!==this.previousGear){
      const a=gearMotion(this.previousGear),b=gearMotion(s.gear);
      const noseAndBody=Math.abs(b.fold-a.fold),doors=Math.abs(b.door-a.door);
      green+=.83*Math.abs(b.wingDoor-a.wingDoor)+2.03*Math.abs(b.wingFold-a.wingFold)+.67*noseAndBody+.25*doors;
      yellow+=1.31*doors+3.04*noseAndBody+.32*Math.abs(b.centre-a.centre);
      this.previousGear=s.gear;
    }
    // Seed the positions silently at a runway or final approach start.
    if(dt<=0){this.green=this.yellow=0;return;}
    this.green=response(this.green,green,dt);
    this.yellow=response(this.yellow,yellow,dt);
  }
  load(i:number){return i<2 ? this.green:this.yellow;}
}

function response(last:number,travel:number,dt:number){
  const wanted=Math.min(1,travel/dt);
  if(!wanted && last<.001)return 0;
  return wanted+(last-wanted)*Math.exp(-dt/(wanted>last ? .045:.113));
}

// EASA E.012 §9 confirms the two accessory drives. The gear ratio and
// nine piston ripple order are estimates. At fixed N3 the pump angle
// changes delivery and loudness without shifting shaft pitch.
export const pumpSpeed=(n3:number)=>hpHz(n3)*.438;
export function pumpLevel(n3:number,demand:number){
  const speed=n3/59;
  return Math.min(1,speed*speed)*Math.min(1,demand/Math.max(.2,speed));
}
