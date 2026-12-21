import {groundAt,lodge} from "../highlands/route";
import type {Point} from "../plan";

// Local u runs down the entry aisle; v is the cross-aisle direction.
// Every second descent runs back the other way, one turning circle over.
export const rise=4.6,run=26,lane=4,turn=16,apron=17;
export const near=-19,far=35;
export const kiosk={u:11.94,v:far-5.16,width:1.104,depth:.839};
export const villa={
  name:"Glasshouse Collection",x:lodge.x-17,z:lodge.z-34,
  base:groundAt(lodge.x,lodge.z),levels:1,accent:"#c99856",private:true,above:false,
};
// Pedestrian annexes off the east wall of the private motor gallery.
export const cellar={entry:run+apron,end:54,centre:26.36,half:5.44,door:1.65};
export const circuit={entry:run+apron,end:55.8,centre:10.6,half:5.56,door:1.91};
export const privateWings=[circuit,cellar];
function publicSite(name:string,building:number,avenue:number,levels:number,accent:string) {
  return {name,x:building+9,z:avenue+18,levels,base:0,accent,private:false,above:false};
}
export const garages=[
  villa,
  publicSite("Exchange Vaults",-1298.5,-708,9,"#de7736"),
  publicSite("Regent Grand",-1431,-804,5,"#209a98"),
  publicSite("Beacon Square",-1031.5,-804,4,"#4679be"),
  publicSite("Orchard House",-1571,-612,3,"#a74c57"),
  publicSite("Alder Quay",-1188.5,-900,6,"#558b63"),
  publicSite("Studio East",-389,-708,2,"#cd8939"),
  publicSite("Aurora Center",-1431,-1020,12,"#279b9a"),
  publicSite("Rialto Plaza",-591,-708,8,"#a83c52"),
  publicSite("Tidewater",-113.5,-900,6,"#4287b4"),
  publicSite("Ember Court",-1431,-516,4,"#c06d38"),
];
export type Garage=typeof villa;
export const exchange=garages[1];
export const regent=garages[2];
export const beacon=garages[3];
export const orchard=garages[4];
export const quay=garages[5];
export const studio=garages[6];
export const aurora=garages[7];
export const rialto=garages[8];
export const tidewater=garages[9];
export const ember=garages[10];
export const hasWash=(g:Garage,n:number)=>g===studio && n===studio.levels;
// The directories, lift buttons, pedestrian routes and door openings
// describe the same spaces. Add a bottom-floor destination here once.
const wing={entry:run+apron,centre:turn/2,heading:Math.PI/2};
export const vault={...wing,half:6.82,end:58,door:2.21,stop:"Vault",label:"Gem vault",
  color:"#355e57",guide:"Alder Reserve / Exit through the round door"} as const;
export const reef={...wing,half:2.05,end:56,door:2.05,stop:"Reef",label:"Alder Reef",
  color:"#1a8a98",guide:"Alder Reef / Return through the arch"} as const;
export const club={...wing,half:6.63,end:58,door:1.86,stop:"Jazz",label:"Jazz lounge",
  color:"#732e44",guide:"Blue Note Room / Jukebox by door"} as const;
export const atelier={...wing,half:6.9,end:58,door:2.54,stop:"Paint",label:"Paint studio",
  color:"#1f53ac",guide:"Beacon Paint Studio / Choose a finish",heading:-Math.PI/2} as const;
export const verger={...wing,half:7.42,end:58,door:2.126,stop:"Tea",label:"Orchard tea room",
  color:"#995145",guide:"Le Verger / Pastry counter and garden tables",heading:-Math.PI/2} as const;
export const dome={...wing,half:7.47,end:58,door:2.16,stop:"Stars",label:"Planetarium",
  color:"#357597",guide:"Aurora Center / Sit to choose a show",heading:-Math.PI/2} as const;
export const alley={...wing,half:7.5,end:58,door:2.19,stop:"Bowl",label:"Duckpin bowling",
  color:"#a04268",guide:"Rialto Lanes / Choose one of three lanes",heading:-Math.PI/2} as const;
export const hearth={...wing,half:7.45,end:58,door:2.13,stop:"Grill",label:"Chef's counter",
  color:"#de653d",guide:"Ember Court / Take a seat at the grill",heading:-Math.PI/2} as const;
export const abyss={...wing,half:7.5,end:58,door:2.23,stop:"Dive",label:"Orca lounge",
  color:"#087d97",guide:"Tidewater / Listen to the orcas",heading:-Math.PI/2} as const;
export type Venue=typeof vault|typeof reef|typeof club|typeof atelier|typeof verger|typeof dome|typeof alley|typeof hearth|typeof abyss;
const wings=new Map<Garage,Venue>([[exchange,vault],[quay,reef],[regent,club],[beacon,atelier],
  [orchard,verger],[aurora,dome],[rialto,alley],[ember,hearth],[tidewater,abyss]]);
export const annex=(g:Garage,n:number)=>n===g.levels ? wings.get(g):undefined;
export const attraction=(g:Garage,n:number)=>g.above && g.levels===n ?
  (g===founders ? "Field view":"Roof lookout"):hasWash(g,n) ? "Auto wash":annex(g,n)?.label;
export const terraces=[
  {name:"Seaport Terrace",x:-937,z:-1410,base:0,levels:4,accent:"#238c96",private:false,above:true,marine:true,
    panorama:"Harbor panorama",heading:-1.19,pitch:.06},
  {name:"Exchange Parkade",x:-1672,z:-678,base:0,levels:6,accent:"#cf673e",private:false,above:true,marine:false,
    panorama:"Downtown panorama",heading:-2.75,pitch:.06},
  {name:"Founders Field",x:-2027,z:-870,base:0,levels:9,accent:"#b92935",private:false,above:true,marine:false,
    panorama:"Alder FC / Stadium view",heading:-.847,pitch:-.184},
];
export const founders=terraces[2];
export const structures=garages.concat(terraces);
export const lookout={u:42.46,v:8};
export const scopeStop={u:lookout.u-1.43,v:lookout.v};
export const overlooks=terraces.map(g=>({
  ...worldPoint(g,lookout.u,lookout.v),height:floorY(g,g.levels),
  heading:g.heading,pitch:g.pitch,name:g.name+" / City viewer",line:g.panorama,
}));
export const terraceBlock=(x:number,z:number)=>terraces.find(t=>Math.abs(t.x-x)<10 && Math.abs(t.z-z)<48);
export const endWall=(g:Garage)=>g.private ? 39:far;
// B2 at the estate is pedestrian-only. It must never acquire a vehicle
// ramp, numbered parking spaces or a connection to the cellar above.
export const spaLevel=2;
export const liftLevels=(g:Garage)=>g.private ? spaLevel:g.levels;
export const spaCentre=worldPoint(villa,27.52,24.5);
export const spaY=floorY(villa,spaLevel);
export function inSpa(x:number,z:number,y:number) {
  return Math.abs(y-spaY)<.35 && Math.abs(x-spaCentre.x)<14 && Math.abs(z-spaCentre.z)<13;
}

export function worldPoint(g:Garage,u:number,v:number) {
  return g.private ? {x:g.x+u,z:g.z+v}:{x:g.x-v,z:g.z+u};
}
export const garageStops=garages.map(g=>{
  const title=attraction(g,g.levels);
  return {
    name:g.name,...worldPoint(g,g.private ? -7:-6,0),heading:g.private ? Math.PI:-Math.PI/2,
    description:g.private ? "B1 Motor gallery / B2 Spa":"B1 to B"+g.levels+" / "+(title??"Ticketed parking"),
  };
});
export const terraceStops=terraces.map(g=>({
  name:g.name,...worldPoint(g,-8,0),heading:-Math.PI/2,description:"L1 to L"+g.levels+" / "+attraction(g,g.levels),
}));
export function entranceAt(x:number,face:number) {
  return garages.find(g=>!g.private && Math.abs(g.x-x-9)<.01 && Math.abs(g.z-face-2)<.01);
}
export function local(g:Garage,x:number,z:number) {
  return g.private ? {u:x-g.x,v:z-g.z}:{u:z-g.z,v:g.x-x};
}
export function siteAt(x:number,z:number) {
  for(const [g,a] of wings){
    if(z>g.z+a.entry && z<=g.z+a.end && Math.abs(x-g.x+a.centre)<=a.half)return g;
  }
  for(const room of privateWings){
    if(x>villa.x+room.entry && x<=villa.x+room.end && Math.abs(z-villa.z-room.centre)<=room.half)return villa;
  }
  for(const g of structures) {
    if(Math.abs(x-g.x)>45 || Math.abs(z-g.z)>45)continue;
    const {u,v}=local(g,x,z);
    if(u>=-apron && u<=run+apron && v>=near && v<=endWall(g))return g;
  }
}
export function onDeck(g:Garage,p:Point & {height:number}) {
  const {u,v}=local(g,p.x,p.z);
  const h=progress(g,p.height);
  return h>.05 && h<g.levels*rise+.75 || (Math.abs(v)<=lane && u>=0 && u<=run && Math.abs(h)<.38);
}
// At B1 the only view outdoors is up the straight entrance ramp. Keep
// enough space for an orbit camera on the apron and a view up either lane.
export function enclosed(g:Garage|undefined,p:Point & {height:number}) {
  if(g?.private && inSpa(p.x,p.z,p.height))return true;
  if(!g || g.above || !onDeck(g,p))return false;
  const depth=progress(g,p.height);
  if(depth<rise-.37)return false;
  if(depth>rise+1.75)return true;
  const {u,v}=local(g,p.x,p.z);
  return u<run-10 || u>run+apron || Math.abs(v)>lane+10;
}
// Distance along the vertical progression, positive inside either structure.
export const progress=(g:Garage,height:number)=>g.above ? height-g.base:g.base-height;
export function floorY(g:Garage,level:number){return g.base+(g.above ? 1:-1)*level*rise;}
export const floorName=(g:Garage,level:number)=>(g.above ? "L":"B")+level;
export function rampFall(u:number) {
  // A 3 m vertical curve at both ends keeps long-wheelbase trucks clear.
  const a=Math.max(0,Math.min(run,u)),slope=rise/(run-3);
  if(a<3)return slope*a*a/6;
  if(a>run-3)return rise-slope*(run-a)**2/6;
  return slope*(a-1.5);
}
export function rampY(g:Garage,level:number,u:number) {
  return floorY(g,level-1)+(g.above ? 1:-1)*rampFall(level%2 ? u:run-u);
}

// Select from actual surfaces under this point, not just a rounded storey.
// The wheels, walking camera and collision samples use the same reference
// height so a tire at the crest cannot jump to the floor beneath the car.
export function parkingY(x:number,z:number,previous:number):number|undefined {
  if(inSpa(x,z,previous))return spaY;
  const g=siteAt(x,z);
  if(!g)return;
  const depth=progress(g,previous);
  if(depth<-.85 || depth>rise*g.levels+1)return;
  const {u,v}=local(g,x,z);
  if(u>run+apron && !g.private && Math.abs(floorY(g,g.levels)-previous)>.32)return;
  if(u>=0 && u<=run && (Math.abs(v)<=lane || Math.abs(v-turn)<=lane)) {
    const first=v<turn/2 ? 1:2;
    if(first===2 && depth<rise*.5)return;
    if(first%2!==g.levels%2 && depth>(g.levels-.5)*rise)return floorY(g,g.levels);
    const level=first+2*Math.max(0,Math.round((depth-progress(g,rampY(g,first,u)))/(2*rise)));
    if(level<=g.levels)return rampY(g,level,u);
    return floorY(g,g.levels);
  }
  const level=Math.round(depth/rise);
  if(level>0 && level<=g.levels)return floorY(g,level);
}
