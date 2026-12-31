import {garden} from "../architecture/marketGarden";
import {pavilion,stationBlock} from "../fuel";

// The inner sidewalk stream turns off Airport Road, crosses the pavilion
// and comes back along the other fountain walk. Measure the four arcs
// and the stop separately so neither changes the walker’s stride length.
export function marketCircuit(length:number,width:number,radius:number,speed:number){
  const approach=width/2,across=pavilion.z-stationBlock.z+.89;
  // Use the inside edge of the 3.625 m aisle beside each drinking bay.
  // The dog leads on the right, up to 52 cm toward the fountain. Keep
  // its paws beyond the player's 81 cm yielding radius at the centreline.
  const branch=garden.offset-1.375,turn=1.1,arc=turn*Math.PI/2;
  const straight=approach-across-2*turn;
  const half=2*arc+straight+branch-turn;
  const rectangle=2*(length+width),perimeter=rectangle-(8-2*Math.PI)*radius;
  const start=perimeter/2+length/2-radius-branch-turn;
  const extra=2*(half-branch-turn),pause=5.8*speed;
  const loop=perimeter+extra+pause;
  // The outbound walk is a reflection of the inbound walk, traversed
  // in reverse. Both sides meet the path through the compass tangentially.
  function inbound(d:number){
    if(d<arc){
      const a=d/turn;
      return {x:branch+turn*(1-Math.sin(a)),z:approach-turn*(1-Math.cos(a)),facing:Math.PI+a};
    }
    d-=arc;
    if(d<straight)return {x:branch,z:approach-turn-d,facing:1.5*Math.PI};
    d-=straight;
    if(d<arc){
      const a=d/turn;
      return {x:branch-turn*(1-Math.cos(a)),z:across+turn*(1-Math.sin(a)),facing:1.5*Math.PI-a};
    }
    return {x:branch-turn-(d-arc),z:across,facing:Math.PI};
  }
  function sample(offset:number){
    const laps=Math.floor(offset/loop),s=offset-laps*loop;
    // Stop to one side of the compass, between the door posts and well
    // outside the diagonal bench bays. Ease the last and first steps.
    const wait=s-start-half+3.72,ramp=.42;
    let delay=Math.min(pause,Math.max(0,wait));
    if(Math.abs(wait)<ramp)delay=(wait+ramp)**2/(4*ramp);
    else if(Math.abs(wait-pause)<ramp)delay=pause-(pause-wait+ramp)**2/(4*ramp);
    const walked=offset-delay-laps*pause,d=s-delay-start;
    if(d<0 || d>=2*half){
      const distance=(s-delay-(d<0 ? 0:extra))*rectangle/perimeter;
      return {distance,walked,stopped:false};
    }
    const pos=inbound(d<=half ? d:2*half-d);
    if(d>half){
      pos.x=-pos.x;
      pos.facing=2*Math.PI-pos.facing;
    }
    return {pos,walked,stopped:wait>=ramp && wait<=pause-ramp};
  }
  return {loop,sample};
}
