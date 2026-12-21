import { bridges, harbor, river, type Point } from "../plan";

export const club={name:"Alder Rowing Club",x:river.south+8,z:-562,heading:-Math.PI/2};
export function atClub(p:Point) {
  return p.x>=river.south && p.x<river.south+3.7 && Math.abs(p.z-club.z)<6;
}

const teams=[
  ["Ospreys","#f34c35"],["Kingfishers","#36bcf5"],["Hornets","#ffba22"],
  ["Herons","#f5eee1"],["Comets","#d557b1"],["Darters","#20caae"],
];
const reachEnds=[harbor,...bridges,river.end];
const radius=17;
const turn=radius*Math.PI;

// Two separated training circuits per reach. Equal spacing and a common
// average speed per circuit keep crews from overtaking in the hairpins.
export const crews=reachEnds.slice(1).flatMap((end,i)=>{
  const start=reachEnds[i]+39;
  const run=end-39-start;
  const lap=2*(run+turn);
  return [-1,1].flatMap((side,lane)=>{
    const cx=(river.north+river.south)/2+side*29;
    const count=Math.ceil(lap/124);
    const speed=(lane ? 4.42:3.66)+.13*i;
    return Array.from({length:count},(_,j)=>{
      const [name,color]=teams[(i*5+j+lane)%teams.length];
      const seats=(i+j+lane)%2 ? 4:2;
      const rate=(lane ? 29:24)+(i+j)%4;
      return {cx,start,run,lap,speed,phase:i+2*j,offset:(j+.11+i*.17+lane*.23)*lap/count,
        name,color,seats,rate,byClub:start<club.z && end>club.z};
    });
  });
});
export type Crew=typeof crews[number];

export function row(crew:Crew,t:number) {
  const {start,run,lap,cx}=crew;
  const phase=t*crew.rate*Math.PI/30+crew.phase;
  // Modulate glide within the stroke without accumulating position error.
  const dist=t*crew.speed+crew.offset-.173*Math.sin(phase);
  const u=((dist%lap)+lap)%lap;
  const sign=u<run+turn ? 1:-1;
  const d=sign>0 ? u:u-(run+turn);
  const angle=Math.max(0,d-run)/radius;
  const x=cx+sign*radius*Math.cos(angle);
  const z=start+(sign>0 ? 0:run)+sign*(Math.min(run,d)+radius*Math.sin(angle));
  return {x,z,heading:sign*Math.PI/2+angle,phase};
}

export function stroke(phase:number) {
  const reach=Math.cos(phase);
  const pull=Math.max(-1,Math.min(1,Math.sin(phase)*3.8));
  return {sweep:.793*reach,dip:.16+.072*pull,feather:.72*(1-pull),
    seat:.39-.19*reach,lean:.32*reach};
}
