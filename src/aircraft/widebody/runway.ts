import type {Circuit} from "./circuit";
import {fanIdle,fanLoad,fanTarget} from "./core";
import {liftCoefficient,liftScale,trimIncidence} from "./wingLoad";

const g=9.80665,unit=(x:number)=>Math.min(1,Math.max(0,x));
const forwardPower=(speed:number,density:number)=>3*density*Math.max(.42,1-speed*.002);
const drag=(s:Circuit,q:number,cl:number)=>
  q*(.021+.036*cl*cl+.051*s.flaps+.009*s.slats+.027*s.gear+.103*s.controls.spoilers);

// Estimate a lever setting for four running engines in flight. Feed
// forward the steady load, leaving the actual response to the cores.
export function powerFor(s:Circuit,density:number,q:number,accel:number){
  const cl=g/(q*Math.cos(s.bank));
  const force=drag(s,q,cl)+g*s.climbRate/s.speed+accel;
  const power=(force*s.fuel.ratio-.115)/forwardPower(s.speed,density);
  return unit(unit(power)**(1/1.65)*1.009);
}

// Forces per unit mass. Use the same thrust lapse, polar and tire drag
// during the guided roll and on either side of a manual handoff.
export function acceleration(s:Circuit,speed:number,density:number,q:number,cl:number){
  const forward=forwardPower(speed,density);
  const reverse=2.5*Math.max(.12,unit((s.speed/48)**2));
  let thrust=0;
  for(let i=0;i<4;i++){
    // Only the inner pair redirects the bypass stream. Use actual
    // spool speeds, including the lag between a lever change and N1.
    const power=unit(fanLoad(s.n1[i]))**1.65*.25;
    const cascade=s.controls.sleeve(i)?.position??0;
    // At idle a fully diverted inner fan offsets one outer engine.
    thrust+=.115*.25*(1-2*cascade)*unit(s.n1[i]/fanIdle);
    thrust+=power*(forward-(forward+reverse)*cascade);
  }
  const support=1-q*cl*s.controls.liftRemaining/g;
  // Soft ground adds rolling resistance as each axle leaves the
  // shoulder. Keep enough authority to taxi back under power.
  const gear=s.gearState;
  const wheel=s.height ? 0:(.148+gear.pavement.grass*(.31+.09*gear.wet))*Math.max(.14,unit(support));
  return thrust/s.fuel.ratio-drag(s,q,cl)-wheel;
}

// Airbus Safety First, Engine Thrust Management and A Focus on the
// Takeoff Rotation. Static start with a four-engine stabilization check.
// The intermediate and reduced takeoff settings and VR are estimates for
// this short circuit. The manual pilot retains the full lever range.
const intermediate=29,takeoff=64,rotation=3*Math.PI/180;
const ready=Array.from({length:4},(_,i)=>fanTarget(i,intermediate)-.45);
export class Departure{
  private released=false;
  private pitchRate=0;
  private brakeRelease=0;
  lastAcceleration=0;
  roll(s:Circuit,dt:number){
    if(!this.released){
      this.released=ready.every((n,i)=>s.cores[i].lit && s.n1[i]>=n);
      if(!this.released){s.thrust=intermediate;return false;}
    }
    s.thrust=takeoff;
    this.brakeRelease=Math.min(1,this.brakeRelease+dt/.4);
    if(s.airspeed>=s.fuel.rotation*1852/3600)this.pitchRate=Math.min(rotation,this.pitchRate+dt*rotation/.32);
    const previous=s.pitch;
    s.pitch=Math.min(.135,previous+dt*this.pitchRate);
    const v=s.speed,air=s.airspeed,q=liftScale(s,air,1),cl=liftCoefficient(s,s.pitch);
    this.lastAcceleration=this.brakeRelease*acceleration(s,air,1,q,cl);
    s.speed=Math.max(0,v+dt*this.lastAcceleration);
    s.u+=(s.eastbound ? 1:-1)*dt*(s.speed+v)*.5;
    if(s.pitch<=.035)return false;
    const pressure=liftScale(s,s.airspeed,1)*s.controls.liftRemaining;
    if(pressure*cl<g)return false;
    // End rotation at the lift balance within the last step. Otherwise
    // the guided pitch controller has to push the nose down one frame.
    s.pitch=Math.max(previous,trimIncidence(s,pressure,0));
    return true;
  }
}
