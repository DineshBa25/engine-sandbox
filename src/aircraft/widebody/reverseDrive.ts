import {Servo} from "./surfaceServo";

// Safran A380 ETRAS. Each inboard engine has its own electric drive.
// One normalized stroke keeps the two halves of a nacelle together.
// Speed, acceleration, the small speed tolerance and the N1 limit
// during rundown are estimates for the simulator.
export const sleeveRate=.69;
export class ReverseDrive extends Servo{
  strike=0;
  constructor(private speed:number){super(0,1,2.55);}

  advance(dt:number,selected:boolean,ground:boolean,n1:number){
    const before=this.position;
    const unloading=before===1 && ground && n1>36;
    const target=selected || unloading ? 1:0;
    this.move(target,this.speed*(target ? 1:.94),dt);
    // The deploy stop and stow latch ring briefly through the pylon.
    // A mid-stroke reversal has no impact until a stop is reached.
    if(this.position!==before && (this.position===0 || this.position===1)){
      this.strike=this.position ? .68:1;
    }else if(this.strike){
      this.strike*=Math.exp(-dt/.073);
      if(this.strike<.001)this.strike=0;
    }
  }
}
