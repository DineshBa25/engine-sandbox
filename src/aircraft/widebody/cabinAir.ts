import type {Core} from "./core";

const follow=(flow:number,target:number,dt:number)=>
  flow+Math.max(-dt*.87,Math.min(.31*dt,target-flow));

// Normal operation, both crossbleeds open for an APU start. A pack is
// fed by the associated engine pair once the aircraft is self-sufficient.
// Flow is a fraction of nominal delivery, not a pressure calculation.
export class CabinAir{
  left=0;
  right=0;
  ground=1;
  auxiliaryLoad=0;

  get supply(){return Math.min(1,this.ground*.79+(this.left+this.right)*.5);}

  onEngines(){
    this.ground=this.auxiliaryLoad=0;
    this.left=this.right=1;
  }

  step(dt:number,ground:boolean,auxiliary:boolean,cores:Core[]){
    const running=(i:number)=>cores[i].lit && cores[i].n3>=55;
    const port=running(0) || running(1),starboard=running(2) || running(3);
    // Starter air has priority. Both pack valves close during a start
    // on the shared manifold, while the electric recirculation continues.
    const open=!ground && !cores.some(core=>core.starter);
    const shared=auxiliary && (!port || !starboard);
    this.ground=follow(this.ground,ground ? 1:0,dt);
    this.left=follow(this.left,open && (shared || port) ? 1:0,dt);
    this.right=follow(this.right,open && (shared || starboard) ? 1:0,dt);
    this.auxiliaryLoad=shared && open ? .114*(this.left+this.right):0;
  }
}
