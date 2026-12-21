import {poolShot,ballRadius,limits} from "../interiors/break";

export const tableX=10,tableZ=8.6,ballY=.92;
export type Match=ReturnType<typeof match>;

// Straight pool practice: clear all fifteen balls in as few shots as possible.
// The rack belongs to the room, so walking away doesn't erase progress.
export function match(){
  const shot=poolShot(),cue=shot.balls[0];
  let angle=0,power=93,strokes=0,scratches=0,cleared=0,best=Infinity;
  let elapsed=0,start=0,dirty=true,playing=false,message="Clear all 15";
  let confirming=false;
  const input=()=>playing && !confirming && !shot.running && cleared<15;
  function aim(x:number,z:number){
    if(input() && Math.hypot(x-cue.x,z-cue.z)>.018)angle=Math.atan2(z-cue.z,x-cue.x);
  }
  function adjust(radians:number,percent=0){
    if(!input())return;
    angle+=radians;
    power=Math.min(100,Math.max(6,power+percent));
  }
  function shoot(){
    if(!input())return;
    shot.strike(angle,.34+power*.071);
    strokes++;
    elapsed=0;
    start=shot.sound.pocket;
  }
  function reset(){
    if(shot.running)return;
    shot.rack();
    elapsed=angle=strokes=scratches=cleared=0;
    power=93;dirty=true;confirming=false;
    message="Clear all 15";
  }
  function advance(dt:number){
    const started=shot.running;
    if(started)elapsed+=Math.max(dt,0);
    const moved=shot.advance(elapsed);
    if(started && !shot.running){
      const count=shot.balls.filter(b=>b.sunk).length;
      const pots=count-cleared;
      cleared=count;
      if(shot.sound.pocket-start>pots){
        scratches++;message="Scratch / +1";
      }else message=pots ? pots+" sunk":"Aim again";
      if(!cleared && strokes===1)power=52;
      else if(strokes===1)power=45;
      if(cleared===15){
        best=Math.min(strokes+scratches,best);
        message="Cleared / best "+best;
      }
    }
    const update=moved || dirty;
    dirty=false;
    return update;
  }
  // First contact of the moving cue ball with a cushion or another ball.
  function guide(){
    const x=Math.cos(angle),z=Math.sin(angle);
    const wall=(dir:number,at:number,limit:number)=>dir ? (Math.sign(dir)*limit-at)/dir:Infinity;
    let d=Math.min(wall(x,cue.x,limits.x),wall(z,cue.z,limits.z));
    let hit:typeof cue|undefined;
    for(const b of shot.balls){
      if(b===cue || b.sunk)continue;
      const u=b.x-cue.x,v=b.z-cue.z;
      const forward=u*x+v*z,delta=(2*ballRadius)**2-(u*z-v*x)**2;
      if(forward<=0 || delta<0)continue;
      const near=forward-Math.sqrt(delta);
      if(near<d){d=Math.max(0,near);hit=b;}
    }
    return {x:cue.x+x*d,z:cue.z+z*d,d,hit};
  }
  return {
    shot,aim,adjust,shoot,reset,advance,guide,
    get playing(){return playing;},set playing(on:boolean){playing=on;confirming=false;},
    get confirming(){return confirming;},set confirming(on:boolean){confirming=on && !shot.running;},
    get angle(){return angle;},get power(){return Math.round(power);},
    get strokes(){return strokes;},get scratches(){return scratches;},get cleared(){return cleared;},
    get message(){return shot.running ? "Rolling":message;},
  };
}
