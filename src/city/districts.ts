import { buildNow } from "./entry";
import { stationBlock } from "./fuel";
import { greenTree } from "./park/marketWalks";
import { storefronts } from "./retail/identity";
import { crownMarket } from "./retail/library";
import {blockName,registerBlock} from "./inside/listings";
import { rooftops } from "./architecture/roofs";
import { streetGardens } from "./architecture/gardenTrees";
import { isBooks } from "./books/plan";
import { bookshop } from "./books/interior";
import { airportAxis, blocks, district, halfRoad, motors, paws, type Block } from "./plan";
import { bayZ, parkedX } from "./airportBays";
import { dogPark, planting } from "./park/grounds";
import { motorHall, garden } from "./motors/hall";
import type { City } from "./scenery";
import { bays } from "./taxi/routes";
import { pitch } from "./ballpark/shootout";
import { buildStadium } from "./ballpark/grounds";
import { crown } from "./crown/visit";
import { tower as crownCenter } from "./crown/tower";
import { bodies, modelFor, parkedId } from "./fleet/specs";
import { isFlagship, room } from "./cafe/plan";
import { coffeeHouse } from "./cafe/interior";
import { fillingStation } from "./fillingStation";
import { greens, greenSigns } from "./park/crownGreen";
import { marinaGardens } from "./park/marina";
import { greenBlock, residential, parkNearHomes } from "./neighborhood";
import { hydrantMarkers } from "./architecture/frontage";
import { centralAvenue } from "./central";
import { trailSigns, type TrailGate } from "./architecture/greenway";
import { drinkingWater } from "./architecture/drinkingWater";
import {square} from "./commons";
import { terraceBlock } from "./parking/sites";
import { parkApron } from "./parking/terrace";
import { lobbies, lobbyHeight, paving } from "./parking/lobbies";
import { entranceAt } from "./parking/sites";
import { hotels } from "./parking/hotels";
import {headroom,depth} from "./offices/plan";
import {streetFronts,onPromenade,storey} from "./inside/streetFronts";

const brick = ["#b66a51","#cda278","#925548","#e0cdb2","#d4aa91","#bfb6aa"];
const tower = ["#52809b","#7498ae","#536477","#aac2cc","#669699","#ede2cd"];
function* skyline(city: City, b: Block, sign: ReturnType<typeof storefronts>["sign"],roof: ReturnType<typeof rooftops>["build"],
  lobby:ReturnType<typeof lobbies>["build"],fronts:ReturnType<typeof streetFronts>) {
  const { x,z,length:l,width:w } = b;
  const { random, choose, part, box, solids, tree } = city;
  const core = Math.max(0,1-Math.hypot(x+1200,z+615)/526);
  const shopfront = z > -600 && z < -300 && x > -1320 && x < 150;
  const count = Math.max(2,Math.floor(l/42));
  for (const side of [-1,1]) {
    const curb = z+side*w/2;
    for(let i=0;i<count;i++) {
      const cx = x-l/2 + (i+.5)*l/count;
      const len = l/count-10-random()*4;
      const wid = w*.5-11;
      const cz = curb-side*(8+wid/2);
      if (random() < (shopfront ? .05 : .17)) {
        square(city,{x:cx,z:cz,length:len,width:wid});
        continue;
      }
      const high = core > .16 && random()<.7;
      const floors = 3.65 * Math.round(2+random()*4 + (high ? (9+random()*45)*core : 0));
      const wall = choose(high ? tower : brick);
      const trim = choose(["#dedbcc","#6d757c","#e5d6bc","#3f525d"]);
      const face=curb-side*8;
      const cafe=shopfront && isFlagship({x:cx,z:face});
      const library=shopfront && isBooks({x:cx,z:face});
      const hall=!shopfront && z<=-300 && z>=-1150 && x>=-1750 && x<150;
      const garage=entranceAt(cx,face);
      const drive=hall && !garage ? hotels.find(h=>h.x===cx+9 && h.z===z):undefined;
      const suite=side<0 ? drive:undefined;
      const office=hall && !drive && !garage && wid===depth && floors>=36;
      const shaft=suite?.floor??(office ? floors-headroom:floors);
      const h=suite ? shaft+headroom:hall ? Math.max(lobbyHeight+3.65,floors):floors;
      const walkIn=cafe || library || hall;
      const base=shopfront ? room.ceiling:hall ? lobbyHeight:0;
      // The facade is front-sided. The office behind it looks out through
      // the back faces, preserving the full window grid in flight.
      const skin=suite ? shaft:h;
      const pier=side===-1 && onPromenade(cx,curb);
      // Keep the existing tenants, floor heights and solid driving envelope.
      // Only the exterior skin starts above the furnished first storey.
      const bottom=pier ? storey:base;
      part("wall",wall,cx,(skin+bottom)/2,cz,len,skin-bottom,wid);
      box(trim,cx,h,cz,len+.7,.78,wid+.7);
      let top = h;
      if (high && random()<.55) {
        const step = 3.65*(3+Math.round(random()*5));
        part("wall",wall,cx,h+step/2,cz,len*.78,step,wid*.78);
        top += step;
        box(trim,cx,top,cz,len*.79,1.4,wid*.79);
      }
      if(suite||office)solids.add(cx,cz,len,wid,shaft,base-.1).overhang=side;
      const facade=solids.add(cx,cz,len,wid,h+(top===h ? 1.12:.39),suite||office ? h-.39:walkIn ? base-.1:-Infinity);
      if(!garage)facade.overhang=side;
      const deck=roof(cx,cz,len,wid,h,top);
      let shop;
      const canopy=choose(["#c45c38","#304652","#316961","#c28d3f"]);
      if(hall) {
        // Open only the wall facing a public street. Keep garage ramps
        // and hotel porte-cochères on their own plans.
        const end=i===0 ? -1:i===count-1 ? 1:0;
        const road=x+end*(l/2+halfRoad);
        const street=road===-1000 && wid===depth ? "Library Street":
          road===-1110 && wid>=depth ? "Union Square":undefined;
        const corner=street && end && !drive && !garage ? {street,end,name:blockName(cx,cz)} as const:undefined;
        yield* lobby(cx,face,side,len,wid,canopy,drive,office ? shaft:undefined,corner);
        yield;
      } else if (shopfront) {
        if(cafe) coffeeHouse(city,len,wid);
        else if(library) bookshop(city,len,wid);
        shop=sign(cx,face,side,len,wid,h,i===0 ? -1:i===count-1 ? 1:0);
        if(!cafe && !library && !crownMarket(shop)) {
          // Recess the ground storey behind the display cases. The upper
          // building and the collision envelope still reach the street.
          box(wall,cx,base/2,cz-side*.55,len,base,wid-1.1);
          box("#24383c",cx,base/2,face-side*1.045,len,base,.12,true);
          for(const s of [-1,1]) box(trim,cx+s*(len/2-.12),base/2,face-side*.463,.24,base,1.3,true);
        }
      } else if(!pier) {
        for(let post=-len/2;post<=len/2;post+=4) {
          if(Math.abs(post)>1.95) box(trim,cx+post,1.75,face,.32,3.5,.46,true);
        }
        box(canopy,cx,3.3,face+side*.76,len,.38,1.75,true);
        // Pair of deep-set glazed lobby doors with a transom, brass pulls
        // and a projecting entry canopy rather than a solid ground-floor strip.
        const entry=(color:string,u:number,y:number,d:number,l:number,h:number,w:number)=>
          box(color,cx+u,y,face+side*d,l,h,w,true);
        entry("#233542",0,1.59,.1,3.6,3.18,.29);
        entry("#345263",0,2.79,.29,3.18,.48,.11);
        entry(trim,0,3.16,1.43,4.73,.26,2.84);
        entry("#ffe7b4",0,3,2.48,3.63,.07,.09);
        entry("#364744",0,.135,1.11,3.84,.025,1.9);
        for (const s of [-1,1]) {
          entry("#415e6c",s*.79,1.36,.29,1.44,2.17,.11);
          entry("#c49c61",s*.19,1.34,.406,.068,.81,.106);
          entry(trim,s*1.73,1.56,.35,.14,3.11,.26);
        }
      }
      const address=registerBlock(city,{x:cx,z:cz,face,side,width:len,depth:wid,h,top,base,hall,shop,roof:deck,
        drive,office:office ? shaft:undefined,accent:canopy});
      if(pier || shop && crownMarket(shop)){
        fronts.add(address,wall);
        yield;
      }
      // Legacy crossing paths reach 2.95 m into the block. Keep a
      // pedestrian radius and clearance outside the full planting rim.
      const tx=cx-len*.35;
      const setback=streetGardens(tx,curb-side*3.8) ? 4.12:3.8;
      const tz=curb-side*setback;
      tree(tx,tz,6.7+random()*3.2);
      if(!city.planting.surround(tx,tz)){
        box("#584538",tx,.129,tz,1.65,.017,1.65,true);
        for(let i=-4;i<=4;i++) box("#3d4846",tx+i*.186,.15,tz,.086,.04,1.64,true);
      }
      // Roadside lamps and parked cars sit clear of the travel lanes.
      const pole=cx+(garage || drive ? .8:4);
      box("#384653",pole,3.8,curb-side*.38,.18,7.6,.18,true);
      solids.add(pole,curb-side*.38,.2,.2,7.6);
      box("#384653",pole,7.5,curb+side*.75,.16,.15,2.5,true);
      part("light","#fff3cf",pole,7.36,curb+side*1.59,.45,.13,1,true);
      city.shade.streetlight(pole,7.36,curb+side*1.59,side);
      city.shade.pool(cx,face+side*2,9,!shopfront,.73);
      if (random()<.55) {
        const terminal=side===1 && curb===airportAxis-halfRoad;
        const carZ=terminal ? bayZ(-1):curb+side*1.4;
        random(); // Preserve the seeded lot sequence when changing vehicle finishes.
        if (bays.some(r=>Math.abs(r.x-cx)<15 && Math.abs(r.z-carZ)<1)) continue;
        const carX=terminal ? parkedX(cx):cx;
        const body=bodies[modelFor(parkedId(city.parking.length),false,false)];
        city.parking.push({x:carX,z:carZ,heading:side===1 ? Math.PI:0});
        city.shade.building(carX,carZ,body.length,body.width,body.height);
        solids.add(carX,carZ,body.length,body.width,body.height);
      }
    }
  }
}

export const districts=buildNow(buildDistricts);

export function* buildDistricts(city: City) {
  const { box,tree,random } = city;
  const { sign, update } = storefronts(city);
  const roofs=rooftops(city);
  const halls=lobbies(city);
  const fronts=streetFronts(city,halls.roofs);
  const driveways:City["parking"]=[];
  const gates:TrailGate[]=[];
  for(const b of blocks) {
    const { x,z,length:l,width:w } = b;
    const name = district(x,z);
    const houses = name === "Pine Hills" || (x>150 && z > -1150);
    const port = name === "Container Port";
    const park = !port && (random()<.115 || (z>-324 && z<-216 && x < -630));
    const green=park || Math.abs(z)<108;
    const terrace=terraceBlock(x,z);
    const fuel=b===stationBlock;
    if(fuel) fillingStation(city,b);
    else if(name===motors.name) motorHall(city,b);
    else if(houses || green) greenBlock(city,b,green && !terrace,houses && !green);
    else paving(city,b);
    if (x === crown.x && z === crown.z) {
      crownCenter(city);
    } else if (x === pitch.x && z === pitch.z) {
      yield* buildStadium(city);
    } else if (port) {
      for(let i=-2;i<=2;i++) for(let j=-3;j<=3;j++) {
        const h = 2.9*(1+Math.floor(random()*4));
        box(city.choose(["#ab442f","#325d72","#cc9945","#53857a"]),x+14*i,h/2,z+11*j,12,h,6);
        city.solids.add(x+14*i,z+11*j,12,6,h).overhang=0;
      }
    } else if (green) {
      if(terrace)parkApron(city,b,terrace);
      if(name===paws.name) dogPark(city);
      const alongGreen=greens.includes(b);
      let planted=0;
      for(let i=0;i<23;i++) {
        const dx = (random()-.5)*(l-15), dz = (random()-.5)*(w-15);
        if (Math.abs(dx)>4 && Math.abs(dz)>4 && Math.abs(z+dz)>48) {
          const p=name===motors.name ? garden(planted++):name===paws.name ? planting(planted++):{x:x+dx,z:z+dz};
          const h=7+random()*10,fir=random()<.4;
          // Consume the tree's palette roll even when the parkade replaces it.
          if(terrace && Math.abs(p.x-x)<35 && p.z<terrace.z+51)random();
          else if(fuel) {
            const site=greenTree(planted++);
            tree(site.x,site.z,h,fir);
          }
          // Compress the airport-facing half of the grove to clear
          // the new seats. Keep every original tree and its seed.
          else tree(p.x,alongGreen && dz>0 ? z+dz*.81:p.z,h,fir,undefined,
            terrace ? {ground:.045,spread:Math.min(10,h)}:undefined);
        }
      }
    } else if (houses) residential(city,b,driveways,gates);
    else yield* skyline(city,b,sign,roofs.build,halls.build,fronts);
    yield;
  }
  // Preserve established curbside model IDs before assigning home parking.
  parkNearHomes(city,driveways);
  const gardenView=yield* marinaGardens(city);
  greenSigns(city);
  const library=gates.filter(g=>g.street!==centralAvenue);
  trailSigns(city,library);
  const central=gates.filter(g=>g.street===centralAvenue);
  trailSigns(city,central);
  const water=drinkingWater(city,central);
  hydrantMarkers(city,library);
  const fittings=roofs.finish();
  return Object.assign((x:number,z:number,y=0,time=0)=>{
    update(x,z);
    fittings(x,z,y,time);
    halls.update(x,z,y,time);
    fronts.update(x,z,y);
    gardenView();
  },{hotel:halls.encounter,officeAt:halls.officeAt,lobbyRoofs:halls.roofs,water});
}
