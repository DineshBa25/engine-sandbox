import * as T from "three";
import { doorName, positions } from "../integra/latches";
import { assemble } from "../integra/assembly";
import { unitsPerMetre as scale } from "../layout";
import { sides, box, line, surface, type Body, type Point } from "./parts";
import { badge } from "./badges";

// Body stations in Sierra model units; the walk-up targets use metres.
export const seams=[-3.14,2.03,6.79];
// Each door carries a separate return and weatherstrip at the B-pillar.
export const halfGap=.0023*scale;
const pins=4.52;
const pulls=[1.26,5.99];
export const truckHandles=positions.flatMap(({row,angle},i)=>sides.map(side=>({
  row,angle,side,name:doorName(row,side),x:seams[i]/scale,z:pins/scale,
  span:(seams[i+1]-seams[i])/scale,handle:pulls[i]/scale,
})));

// The doors overlap the rockers. The steps up to the carpet stay on the cab,
// inset behind the closed cards so an open door never exposes the frame.
function threshold({skin,m}:Body,side:number) {
  const profile=(x:number):Point[]=>[
    [x,-1.4,side*4.47],[x,-1.31,side*4.19],[x,.37,side*4.19],
    [x,.45,side*4.16],[x,.57,side*4.04],[x,.73,side*4.04],
  ];
  surface(skin,m.paint,seams.map(profile));
  for(const x of [seams[0],seams[2]]) {
    surface(skin,m.paint,profile(x).slice(1).map(p=>[p,[x,p[1],side*4.49]]));
    box(skin,m.paint,[x,1.47,side*4.008],[.18,2.09,.37],.052);
  }
  for(const [i,x] of seams.slice(0,2).entries()) {
    const span=seams[i+1]-x;
    const z=side*4.13;
    line(skin,m.rubber,[[x+.12,2.45,z],[x+.12,.83,z],[x+.22,.74,z],
      [x+span-.22,.74,z],[x+span-.12,.83,z],[x+span-.12,2.45,z]],.046);
    box(skin,m.black,[x+span/2,.75,side*4.021],[span-.45,.074,.35],.035);
    box(skin,m.steel,[x+span/2,.792,side*4.021],[span-.86,.018,.17],.009);
  }
}

export function crewDoors(body:Body) {
  const {skin,m}=body;
  const pivots=new Map<number,T.Group[]>();
  const cards:T.Group[]=[];
  for(const side of sides) {
    threshold(body,side);
    const pair=positions.map(({row},i)=>{
      const pivot=new T.Group(),card=new T.Group();
      pivot.name=doorName(row,side);
      card.name=pivot.name+"Card";
      skin.add(pivot);
      pivot.add(card);
      cards.push(card);
      const x=pulls[i];
      box(pivot,m.ruby,[x,1.55,side*4.55],[.93,.24,.09],.045);
      box(pivot,m.paint,[x,1.59,side*4.65],[.83,.136,.23],.063);
      box(pivot,m.chrome,[x-.28,1.59,side*4.77],[.064,.052,.012]);
      if(!i) badge(pivot,"E L E V A T I O N",side>0 ? "left":"right",[-1.78,-.92,side*4.56],1.91);
      const width=seams[i+1]-seams[i],mid=seams[i]+width/2;
      box(card,m.paint,[mid,.51,side*4.366],[width-.043,3.78,.243],.085);
      box(card,m.lining,[mid,1.69,side*4.146],[width-.38,1.73,.31],.105);
      box(card,m.rubber,[mid,.988,side*3.956],[width-.56,.34,.147],.058);
      box(card,m.steel,[mid-.127,2.24,side*3.973],[2.825,.065,.095]);
      box(card,m.black,[mid-.45,2.083,side*3.981],[.93,.268,.118],.053);
      box(card,m.chrome,[mid-.516,2.113,side*3.901],[.642,.084,.1],.039);
      box(card,m.black,[mid,1.785,side*3.933],[2.66,.283,.416],.108);
      box(card,m.ruby,[seams[i+1]-.39,1.06,side*3.868],[.26,.101,.04],.02);
      return pivot;
    });
    pivots.set(side,pair);
    box(skin,m.paint,[seams[1],1.55,side*3.903],[.26,2.01,.16],.052);
    for(const x of [seams[0],seams[1]]) for(const y of [1.134,2.126]) {
      box(skin,m.steel,[x,y,side*4.248],[.108,.214,.26],.038);
    }
  }
  function finish() {
    for(const [side,pair] of pivots) pair.forEach((pivot,i)=>{
      assemble(pivot);
      pivot.position.set(seams[i],0,pins*side);
      for(const child of pivot.children) child.position.sub(pivot.position);
    });
    for(const card of cards)assemble(card);
    return cards;
  }
  return {pair:(side:number)=>pivots.get(side)!,finish};
}

export type CrewDoors=ReturnType<typeof crewDoors>;
