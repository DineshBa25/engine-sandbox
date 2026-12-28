import type {Point} from "./arrivals";
import {clamp} from "./engines";

// Port Alder uses city coordinates. The return may leave the nose wheel
// up to two metres off the line, so only the far end of the path is fixed.
export const entryX=-271.5,apronZ=-126.5,streetZ=-165.5,claim={x:-279,z:-146};
export const stair={height:3.04,platform:1.96,riseCount:17,tread:.284,width:1.7};
// One reversible service cycle. Stop, lower the four feet, swing L1 and
// finally extend the forward guard into the cleared space by the door.
export function stairMotion(extension:number){
  const ease=(t:number)=>clamp(t)**2*(3-2*clamp(t));
  return {
    travel:1-ease(extension/.67),
    feet:1-ease((extension-.67)/.06),
    door:ease((extension-.73)/.22),
    guard:1-ease((extension-.95)/.05)
  };
}
export const foot=stair.platform+(stair.riseCount-1)*stair.tread;
export const rank={x:-276,z:-206.6};
export function alderAccess(door:Point,heading:number){
  const dx=-Math.sin(heading),dz=Math.cos(heading);
  const along=(t:number)=>({x:door.x+dx*t,z:door.z+dz*t});
  const distance=(x:number,z:number)=>(x-door.x)*dx+(z-door.z)*dz;
  const turn=along(foot+2);
  const path=[along(1.32),turn,{x:turn.x,z:-114.3},{x:entryX,z:-114.3},
    {x:entryX,z:claim.z},{x:entryX,z:-175},{x:rank.x,z:-175},rank];
  // Project onto the nearest leg. Both the walking bounds and the guide
  // use this same line, including when returning from a manual detour.
  function project(x:number,z:number){
    let best=Infinity,station=0;
    for(let i=0;i<path.length-1;i++){
      const a=path[i],b=path[i+1],u=b.x-a.x,v=b.z-a.z;
      const t=clamp(((x-a.x)*u+(z-a.z)*v)/(u*u+v*v));
      const d=(a.x+t*u-x)**2+(a.z+t*v-z)**2;
      if(d<best){station=i+t;best=d;}
    }
    return {station,d2:best};
  }
  function allows(x:number,z:number){
    // The two rows of columns flank the aisle at ±4.28 m. Only open
    // the wider western pocket between them alongside the carousel.
    if(z<apronZ-1.6 && z>streetZ+1.6){
      const left=Math.abs(z-claim.z)<6.9 ? claim.x+2.65:entryX-3.5;
      return x>=left && x<=entryX+3.5;
    }
    const {station,d2}=project(x,z);
    if(station<1 && distance(x,z)<foot+.3)return d2<=.55**2;
    return d2<=(station>=6 ? .69:1.03)**2;
  }
  function route(p:Point,target:"gate"|"exit"|"bags"){
    const {station}=project(p.x,p.z);
    const to=target==="bags" ? 4:target==="gate" ? 0:path.length-1;
    const nodes=station>to ? path.slice(to,Math.ceil(station)).reverse():path.slice(Math.floor(station)+1,to+1);
    // Rejoin the centreline inside the hall before passing the sliding doors.
    if(p.z<apronZ-1.6 && p.z>streetZ+1.6 && Math.abs(p.x-entryX)>1)
      nodes.unshift({x:entryX,z:p.z});
    if(!nodes.length)nodes.push(path[to]);
    if(target==="bags")nodes.push({x:claim.x+3.3,z:claim.z});
    return nodes;
  }
  function floor(x:number,z:number){
    if(z<=streetZ)return .06;
    if(z<=apronZ)return .1;
    // Smooth eye travel over the tread noses, without snapping the
    // player's head up and down a full riser at every step.
    if(z< -112)return .012;
    const descent=clamp((distance(x,z)-stair.platform+.5*stair.tread)/(stair.riseCount*stair.tread));
    return stair.height*(1-descent)+.012*descent;
  }
  return {door,heading,along,distance,path,allows,route,floor};
}
export type AlderAccess=ReturnType<typeof alderAccess>;
export const closestDoor=(z:number)=>z>claim.z ? apronZ:streetZ;
export const atSteps=(a:AlderAccess,x:number,z:number)=>z> -112 && a.distance(x,z)<foot+.52;
