import {pivot} from "./taxiPath";

// A common pitch order goes to both sides. The inboard and outboard
// panels have different chord, inertia and hinge loads. Their rates are
// estimates. Angles are in degrees relative to the trimmed stabilizer.
export const elevatorDegrees=(command:number)=>command*(command<0 ? 20:30);
export const elevatorChord=(z:number)=>3.75-.193*z;
export const tailHinge={x:66,y:8.23,sweep:.295,rise:.162};
export const trimPivot={x:65.24,y:8.28};
export const trimRate=1.25;
const rad=Math.PI/180;
function panel(a:number,b:number,rate:number){
  const root=elevatorChord(a),tip=elevatorChord(b);
  const z=a+(b-a)*(root+2*tip)/(3*(root+tip));
  const x=tailHinge.x+tailHinge.sweep*z;
  const area=(b-a)*(root+tip)*.5;
  // First moment of planform area about the reference station.
  const moment=area*(x+.25*elevatorChord(z)-pivot);
  return {start:a,end:b,rate,z,moment};
}
export const elevatorPanels=[panel(2.72,8.57,56),panel(8.62,14.97,59)] as const;
const [inner,outer]=elevatorPanels;
const fraction=outer.moment/(inner.moment+outer.moment);

class Servo{
  angle=0;
  rate=0;
  travel=0;
  move(target:number,limit:number,seconds:number){
    if(seconds<=0 || (this.angle===target && !this.rate))return;
    // Ramp valve flow up and down. Start braking a stopping distance
    // before the order. Reversing the stick cannot reverse a moving rod
    // instantly. Limit the substep even at accelerated playback rates.
    const acceleration=520;
    const steps=Math.ceil(seconds*120),dt=seconds/steps,step=acceleration*dt;
    for(let i=0;i<steps;i++){
      const gap=target-this.angle;
      const braking=Math.sqrt(2*acceleration*Math.abs(gap)+.25*step*step)-.5*step;
      const request=Math.sign(gap)*Math.min(limit,braking);
      const velocity=Math.max(this.rate-step,Math.min(this.rate+step,request));
      const next=this.angle+(this.rate+velocity)*.5*dt;
      const arrived=(target-next)*gap<=0 && (gap!==0 || Math.abs(this.rate)<=step);
      const angle=arrived ? target:Math.min(30,Math.max(-20,next));
      this.travel+=Math.abs(angle-this.angle);
      this.angle=angle;
      this.rate=arrived || angle!==next ? 0:velocity;
      if(arrived)break;
    }
  }
}

export class Elevators{
  readonly drives=[new Servo(),new Servo()] as const;
  get degrees(){
    const [a,b]=this.drives;
    return a.angle+fraction*(b.angle-a.angle);
  }
  get command(){
    const angle=this.degrees;
    return angle/(angle<0 ? 20:30);
  }
  // An explicit pose sets both pairs without creating a hydraulic stroke.
  set command(value:number){
    for(const drive of this.drives){
      drive.angle=elevatorDegrees(value);
      drive.rate=0;
    }
  }
  get effort(){
    const [a,b]=this.drives;
    const inner=Math.sin(a.angle*rad),outer=Math.sin(b.angle*rad);
    const moment=inner+fraction*(outer-inner);
    return moment/Math.sin((moment<0 ? 20:30)*rad);
  }
  advance(command:number,seconds:number){
    const target=elevatorDegrees(Math.max(-1,Math.min(1,command)));
    for(let i=0;i<this.drives.length;i++)this.drives[i].move(target,elevatorPanels[i].rate,seconds);
  }
}
