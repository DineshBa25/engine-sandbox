import {apron,attraction,floorName,run,turn,type Garage} from "./sites";
import {availability,type Occupant} from "./locator";
import {zone} from "./murals";
import {charcoal,ivory,type Kit} from "./kit";

const mint="#71ffd2",amber="#ffcc76",cyan="#82d7ff";

export function directoryFloors(g:Garage,n:number) {
  // Keep the current storey, the next stop and the destination visible
  // even at the start of the twelve-storey descent.
  return [...new Set([n,Math.min(n+1,g.levels),g.levels,n-1,n-2])]
    .filter(i=>i>0).slice(0,3).sort((a,b)=>a-b);
}

export function rampHeading(g:Garage,n:number,side:number,v:number) {
  const d=n%2 ? 1:-1;
  const right=(v===0)===(side===1);
  if(side===d && right && n<g.levels)
    return {arrow:1,main:(g.above ? "UP  ":"DOWN  ")+floorName(g,n+1),sub:"NEXT LEVEL"};
  if(side===d && !right)
    return {arrow:-1,main:n===1 ? "EXIT":(g.above ? "DOWN  ":"UP  ")+floorName(g,n-1),sub:"TO STREET"};
  return {arrow:side,main:"LIFT  /  PAY",sub:"PARKING"};
}

function row(g:Garage,n:number,here:boolean,state:number) {
  const {open,ev}=availability(g,n);
  const floor=floorName(g,n);
  const venue=attraction(g,n);
  const name=(venue??zone(n)[0]).toUpperCase();
  return {title:floor,line:name+state,tone:here ? mint:ivory,paint(c:CanvasRenderingContext2D) {
    c.fillStyle=here ? "#175148":"#0d2028";c.fillRect(0,0,384,96);
    c.fillStyle=here ? mint:"#35484e";c.fillRect(4,4,4,88);
    c.scale(1,g.levels===2 ? 1.76:2.14);
    if(g.levels===2)c.translate(0,5);
    c.textAlign="left";c.font="bold 27px sans-serif";c.fillStyle=here ? mint:ivory;
    c.fillText(floor,14,32,48);
    c.fillStyle=venue ? amber:ivory;c.font="bold 17px sans-serif";
    c.fillText(name,73,29,139);
    c.textAlign="right";c.fillStyle=mint;c.font="bold 22px monospace";
    c.fillText((open-Number(state>0))+" OPEN",308,30,82);
    c.fillStyle=cyan;c.fillText((ev-Number(state===2))+" EV",371,30,52);
  }};
}

// The same printed tiles serve every approach. No additional textures,
// scene nodes or per-frame canvas redraws for the live counts.
export function wayfinding(k:Kit) {
  const {g,b,lit,level}=k;
  if(g.private || (g.above && level===g.levels))return;
  const d=level%2 ? 1:-1;
  const rows=directoryFloors(g,level).map(n=>({n,states:[0,1,2].map(i=>row(g,n,n===level,i)),
    set:[] as ((i:number)=>void)[]}));
  for(const side of [-1,1])for(const v of [0,turn]){
    if(g.above && side!==d)continue;
    const {arrow,main,sub}=rampHeading(g,level,side,v);
    const tone=sub==="TO STREET" ? amber:mint;
    const u=side>0 ? run+apron:-apron;
    const z=v+(v===0 ? -.94:.94),face=u-side*.49;
    const at=(x:number)=>z+side*x;
    const a=-side*Math.PI/2;
    b.box(charcoal,[u-side*.323,2.04,z],.301,3.501,6.906);
    b.box("#0d1821",[face,2.047,z],.035,3.339,6.742);
    lit.box(tone,[face-side*.024,3.725,z],.051,.042,6.684);
    lit.box(ivory,[face-side*.042,.358,z],.05,.027,6.481);
    const title=at(-arrow*.73);
    k.sign(face-side*.036,2.938,title,5.011,1.34,a,main,sub,tone);
    // In local coordinates, the viewer's right is +v on the east wall
    // and -v on the west. Each return lane needs the opposite chevron.
    const x=face-side*.065;
    for(const off of [1.971,2.612]){
      for(const s of [-1,1])lit.span(tone,[x,2.949+s*.45,at(arrow*off)],[x,2.949,at(arrow*(off+.384))],.127);
    }
    for(const s of [-1,1]){
      const end=at(s*3.389);
      b.box("#61737a",[face,2.041,end],.096,3.424,.086);
      for(const y of [.462,.689,.916])b.box("#e8ae4d",[face-side*.06,y,end],.081,.113,.138);
    }
    const top=2.222,dy=(top-.44)/rows.length;
    rows.forEach(({states,set},i)=>{
      set.push(k.board(face-side*.047,top-(i+.5)*dy,z,6.53,dy-.014,a,states));
    });
  }
  let previous=0;
  return (parked?:Occupant)=>{
    const key=parked ? parked.n*(parked.bay.charging ? -1:1):0;
    if(previous===key)return;
    previous=key;
    for(const {n,set} of rows) {
      const state=parked?.n===n ? parked.bay.charging ? 2:1:0;
      for(const change of set)change(state);
    }
  };
}
