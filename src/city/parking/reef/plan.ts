import {reef} from "../sites";

export const length=reef.end-reef.entry-.44;
export const feeding={u:reef.entry+length-1.6,v:reef.centre};
export const rail=1.675;
export const galleryName="Alder Reef / acrylic passage";
export const feederName="Alder Reef / butterflyfish";
export const stations=[
  {x:length-.39,z:0,action:"Feed fish",title:"Butterflyfish",line:"Release a cloud of plankton.",label:"PLANKTON"},
  {x:2.038,z:-1.457,action:"Night dive",title:"Reef lights",line:"See the corals fluoresce.",label:"LIGHTS"},
];

export function reefBlocked(u:number,v:number,r:number) {
  const x=u-reef.entry,z=v-reef.centre;
  return x>length-r-.094 || Math.abs(z)>rail-.063-r ||
    stations.some(s=>Math.abs(s.x-x)<.255+r && Math.abs(s.z-z)<.392+r);
}
