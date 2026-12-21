import {stops} from "./highlands/route";
import {arrivals} from "./parking/hotels";
import {garageStops,garages,terraceStops,terraces} from "./parking/sites";
import type {Point} from "./plan";

export const sections=["All","City","Estate","Parking","Hotels"] as const;
export type Section=typeof sections[number];
export type Stop=Point & {name:string;heading:number;description:string};
export type Entry=Stop & {symbol:"hotel"|"garage"|"roof"|"estate";note?:string};
type Group={title:string;label:string;rows:Entry[]};

const ridge:Entry[]=stops.map(d=>({...d,symbol:"estate"}));
const underground:Entry[]=garageStops.map((d,i)=>{
  const g=garages[i];
  return {...d,symbol:"garage",note:g.private ? "Wine cellar and workshop":undefined};
});
const roof:Entry[]=terraceStops.map((d,i)=>({...d,symbol:"roof",
  note:terraces[i].panorama}));
const hotels:Entry[]=arrivals.map(d=>({...d,symbol:"hotel",note:d.tip}));
const hills={title:"Alder Heights",label:"Ridge Highway",rows:ridge};
const parking=[
  {title:"Underground",label:"Ticket at entry",rows:underground.slice(1)},
  {title:"Open air",label:"Sky decks",rows:roof},
];
const house={title:"Alder Heights",label:"Private estate",rows:[ridge[1],underground[0]]};
const podium={title:"Hotels",label:"Drive-through valet",rows:hotels};
export const groups:Record<Section,Group[]>={
  All:[hills,{title:"Private parking",label:"Alder Heights",rows:[underground[0]]},...parking,podium],
  City:[],
  Estate:[house,{title:"Highlands",label:"Scenic drive",rows:ridge.filter(d=>d!==ridge[1])}],
  Parking:[...parking,{title:"Private parking",label:"Alder Heights",rows:[underground[0]]}],
  Hotels:[podium],
};

export function distance(p:Point,d:Point) {
  const metres=Math.hypot(d.x-p.x,d.z-p.z);
  return metres<1000 ? Math.round(metres)+" m":(metres/1000).toFixed(1)+" km";
}
