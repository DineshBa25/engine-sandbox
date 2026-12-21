import {groundAt,lodge} from "../route";
import {flight,rooftop,skyFlight,upper} from "../floors";
import {arch} from "../lotus/plan";
import {lawn} from "../balloons/flight";
import {chair} from "../terrace/plan";
import {steps} from "../watercourt/plan";
import {stair,pier,platform,onLanding} from "../landing/plan";
import {inSpa,villa,rise,cellar,spaCentre} from "../../parking/sites";
import {liftAt} from "../../parking/access";
import {raceStop} from "../../parking/circuit/plan";
import type {Point,Pose} from "../../plan";

export const floors=[
  {name:"House",code:"G",height:0},
  {name:"Gardens",code:"G",height:0},
  {name:"Sky lounge",code:"01",height:upper},
  {name:"Rooftop",code:"02",height:rooftop},
  {name:"Gallery",code:"B1",height:-rise},
  {name:"Spa",code:"B2",height:-rise*2},
];
export const base=groundAt(lodge.x,lodge.z);
export function estateFloor(p:Pose){
  const x=p.x-lodge.x,z=p.z-lodge.z,y=p.height-base;
  if(inSpa(p.x,p.z,p.height))return 5;
  if(onLanding(x,z))return 1;
  if(y< -1.83 && x>=-34 && x<39 && z>=-53 && z<5)return 4;
  if(x>=-25.78 && x<=-6 && z>26.42 && z<46)return 1;
  if(x< -25 || x>45 || Math.abs(z)>26.42)return;
  if(y>(upper+rooftop)/2)return 3;
  if(y>upper*.5)return 2;
  return Math.abs(z)>15 || x< -5.63 && Math.abs(z)>4.5 ? 1:0;
}

export type Waypoint=Point & {floor:number;h:number;name?:string;hint?:string};
function at(floor:number) {
  return (x:number,z:number,name?:string,hint?:string,h=floors[floor].height):Waypoint=>({x,z,floor,h,name,hint});
}
const g=at(0),garden=at(1),sky=at(2),roof=at(3);
const motor=at(4),bath=at(5);
function lift(level:number){
  const p=liftAt(villa,level);
  return (level===0 ? g:level===1 ? motor:bath)(p.x-lodge.x,p.z-lodge.z);
}

export const hall=g(1,0,"Foyer","Turn on the house lights beside the front door.");
export const foyer=lift(0),gallery=lift(1),spa=lift(2);
const foyerTurn=g(foyer.x,0);
const first=g(1,flight.z),landing=sky(12,flight.z),second=sky(13,skyFlight.z),summit=roof(22.4,skyFlight.z);
const galleryPoint=(u:number,v:number,name?:string,hint?:string)=>motor(u+villa.x-lodge.x,v+villa.z-lodge.z,name,hint);
const spaPoint=(u:number,v:number,name?:string,hint?:string)=>bath(u+spaCentre.x-lodge.x,v+spaCentre.z-lodge.z,name,hint);
const vestibule=g(-5,0),passage=g(12,0),north=g(12,-7.56),south=g(12,7.8),kitchen=g(9.7,12.8);
const dining=g(12,6.716),suite=g(19,-7.56),deck=g(28,0);
const bed=g(19,-11,"Master suite","Lower the shades beside the bed.");
const skyHall=sky(13,0),music=sky(13,-7),poolRoom=sky(13,7);
const view=sky(chair.x,0);
const roofHall=roof(17.22,0),pavilion=roof(11.57,0,"Pavilion","Extend the sail shade or stow it for stargazing.");
const eyepiece=roof(9.66,4.45,"Observatory","Aim the brass telescope at Saturn, Jupiter or the Moon. Drag to pan and tap the magnification to zoom.");
const gate=garden(-9,0),orchids=garden(-9,stair.z),court=garden(2,stair.z);
const road=garden(-9,17.78),bridge=garden(arch.x,arch.z,"Lotus bridge","Launch silk lanterns over the pond. Visit at night for fireflies.",arch.rise);
const cross=galleryPoint(27.52,26.36),cars=galleryPoint(27.52,21);
const aisle=galleryPoint(32,21),club=galleryPoint(32,raceStop.v);
const bathHall=spaPoint(0,8.7);
const supper=g(31.67,12.18,"Supper terrace","Sit facing the lake. Serve skewers when the grill is ready, then try the lemon tart.");
const fork=garden(platform.x,stair.z,undefined,undefined,pier.level);

export const walks:Waypoint[][]=[
  [vestibule,hall,foyerTurn,g(6.61,.94,"Grand piano","Play the nocturne in the entrance gallery."),passage,g(22,0),deck,
    g(33.3,0),g(33.749,-1.24,"Infinity pool","Use the ladder to enter the water.")],
  [foyerTurn,foyer,gallery,spa],[foyer,spa],
  [passage,g(18,2.32,"Hearth","Light the fire beside the lake windows.")],
  [passage,north,g(4,-7.56,"Cinema","Start the projector, then step closer to a recliner to pick a film.")],
  [north,suite,bed,g(21.41,-11.62,"Watch collection","Sit at the dressing table. Inspect all three watches by the window.")],
  [north,g(12.83,-7.56),g(12.83,-11,"Dressing room","Slide the wardrobe panels open.")],
  [suite,g(21.02,-7.24,"Soaking bath","Fill the stone tub.")],
  [passage,dining,g(17.39,6.716,"Dining room","Sit at any place setting and serve dinner.")],
  [dining,south,g(9.7,7.8),kitchen,g(8.5,12.8,"Kitchen","Pull an espresso or try the oven and hob.")],
  [deck,g(28,6.87),g(31.67,6.87),g(steps.x,steps.z,"Whirlpool","Enter at the cedar steps. Start the jets from your seat."),
    supper,g(28,12.18,"Cabana","Open the grill and wait for the green light. The supper terrace is by the infinity pool.")],
  [hall,first,g(flight.start,flight.z),sky(flight.end,flight.z),landing,sky(12,0),skyHall,
    view,sky(26.66,0),sky(26.66,-2.84,"Telescope","Survey Lake Alder from the upper terrace.")],
  [view,sky(chair.x,chair.z-1.27,"Breakfast terrace","Take a seat by the lake and scatter seed to call the songbirds.")],
  [skyHall,sky(1.5,0),sky(-1.72,0),sky(-1.72,-1.39,"Garden balcony","Walk through the glass doors above the entrance. Sit down for fresh lemonade.")],
  [landing,sky(12,-7),music,sky(16.46,-7.3,"Listening room","Play a record on the turntable.")],
  [music,sky(9.28,-7),sky(9.28,-9.87),sky(7.642,-9.87,"Library desk","Sit at the computer to see and operate the house, pool and gardens.")],
  [skyHall,poolRoom,sky(10,7,"Billiards","Play pool at the walnut table. Tap the cloth to aim, then set power and shoot.")],
  [poolRoom,second,sky(skyFlight.start,skyFlight.z),roof(skyFlight.end,skyFlight.z),summit,
    roof(22.4,0),roofHall,roof(17.22,-1.91,"Koi pond","Feed the fish from the near edge.")],
  [roofHall,pavilion,roof(9.66,1.44),eyepiece,
    roof(9.73,5.637),roof(6.47,5.637),roof(6.181,6.146,"Lake lights","Sit by the orange pillows and start the drone show. Best at night.")],
  [vestibule,gate,garden(-9,-9.01,"Orchid house","Mist the blooms, then follow the butterflies."),orchids,court,garden(2,-22.9),
    garden(6.12,-22.9,"Sculpture court","Start the jets around the bronze sun.")],
  [gate,garden(-18.9,0),garden(-24.39,0),garden(-24.39,35.416),garden(lawn.x,35.416),
    garden(lawn.x,lawn.z-2.23,"Balloon flight","Outside the front gate, take the path past the waterfall. Board Solstice for a flight over the house and lake.")],
  [court,garden(stair.start,stair.z),garden(pier.start,stair.z,undefined,undefined,pier.level),fork,
    garden(121.3,stair.z,"Lake launch","Board Vesper at the end of the pier.",pier.level)],
  [fork,garden(platform.x,platform.z-5.42,"Alpine gondola","Cross the lake and step out at the summit for the terrace and telescope.",pier.level)],
  [vestibule,garden(-5,4.19),garden(-9,4.19),road,garden(19.718,17.78),garden(19.718,arch.z),bridge,
    garden(32.253,arch.z),garden(32.253,17.78)],
  [gallery,cross,galleryPoint(cellar.entry-1.38,cellar.centre,"Wine cellar","Open the sliding doors to the tasting room.")],
  [cross,cars,galleryPoint(21,21,"Mustang","Turn the display or borrow the keys."),
    galleryPoint(8,21,"911 Carrera","Turn the display or borrow the keys."),
    galleryPoint(-5,21,"Bronco","Turn the display or borrow the keys.")],
  [cars,aisle,club,galleryPoint(raceStop.u,raceStop.v,"Hillclimb Club",
    "Take the racing seat. Brake once in each amber zone to beat the blue car.")],
  [club,galleryPoint(32,-9),galleryPoint(14.42,-9),
    galleryPoint(14.42,-11.92,"Workshop","Raise the MX-5 on the workshop lift.")],
  [spa,bathHall,spaPoint(0,7.615,"Mineral bath","Enter the indoor pool from the brass rail.")],
  [bathHall,spaPoint(-4.33,8.7),spaPoint(-4.33,5.58),spaPoint(-9.83,5.58),
    spaPoint(-9.83,-4.58,"Cedar sauna","Start the steam at the stone heater.")],
  [bathHall,spaPoint(4.33,8.7),spaPoint(4.33,5.641),spaPoint(8.501,5.641),
    spaPoint(8.501,1.82,"Fitness room","Switch on the treadmills.")],
];

export const places=[...new Set(walks.flat())].filter(p=>p.name!==undefined);
export const byFloor=floors.map((_,i)=>places.filter(p=>p.floor===i));
export function locateWalk(p:Pose):Waypoint{
  const floor=estateFloor(p)??0;
  return {x:p.x-lodge.x,z:p.z-lodge.z,h:p.height-base,floor};
}
