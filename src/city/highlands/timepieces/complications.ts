// Mean lunar cycle measured from the January 2000 new moon (UTC).
const epoch=Date.UTC(2000,0,6,18,14),period=29.530588853*86400000;
const names=["New moon","Waxing crescent","First quarter","Waxing gibbous",
  "Full moon","Waning gibbous","Last quarter","Waning crescent"];

export function moonPhase(now:number){
  const cycle=(now-epoch)/period;
  const age=cycle-Math.floor(cycle);
  const lit=(1-Math.cos(age*2*Math.PI))/2;
  return {name:names[Math.round(age*8)%8],lit,waxing:age<.5};
}

// Use a monotonic clock so leaving the room or switching watches doesn't
// lose elapsed time, even though offscreen movements aren't being drawn.
export function chronograph(){
  let elapsed=0,start:number|undefined;
  function seconds(now=performance.now()){
    return (elapsed+(start===undefined ? 0:now-start))/1000;
  }
  function toggle(now=performance.now()){
    if(start===undefined)start=now;
    else {elapsed+=now-start;start=undefined;}
  }
  function reset(){
    start=undefined;
    elapsed=0;
  }
  return {seconds,toggle,reset,get running(){return start!==undefined;}};
}

export function reading(t:number) {
  const two=(value:number)=>String(Math.floor(value)%60).padStart(2,"0");
  return (t>=3600 ? Math.floor(t/3600)+":":"")+two(t/60)+":"+two(t)+"."+Math.floor(t*10)%10;
}
