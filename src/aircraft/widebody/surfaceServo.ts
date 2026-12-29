export class Servo{
  constructor(private min:number,private max:number,private acceleration:number){}
  position=0;
  rate=0;
  travel=0;
  move(target:number,limit:number,seconds:number){
    if(seconds<=0 || (this.position===target && !this.rate))return;
    // Ramp drive speed up and down. Start braking a stopping distance
    // before the order. Reversing the stick cannot reverse a moving rod
    // instantly. Limit the substep even at accelerated playback rates.
    const acceleration=this.acceleration;
    const steps=Math.ceil(seconds*120),dt=seconds/steps,step=acceleration*dt;
    for(let i=0;i<steps;i++){
      const gap=target-this.position;
      const braking=Math.sqrt(2*acceleration*Math.abs(gap)+.25*step*step)-.5*step;
      const request=Math.sign(gap)*Math.min(limit,braking);
      const velocity=Math.max(this.rate-step,Math.min(this.rate+step,request));
      const next=this.position+(this.rate+velocity)*.5*dt;
      const arrived=(target-next)*gap<=0 && (gap!==0 || Math.abs(this.rate)<=step);
      const position=arrived ? target:Math.min(this.max,Math.max(this.min,next));
      this.travel+=Math.abs(position-this.position);
      this.position=position;
      this.rate=arrived || position!==next ? 0:velocity;
      if(arrived)break;
    }
  }
}

export class SurfaceServo extends Servo{
  constructor(min:number,max:number){super(min,max,520);}
  get angle(){return this.position;}
  set angle(value:number){this.position=value;}
}
