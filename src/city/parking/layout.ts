import {bodies,type Model} from "../fleet/specs";
import type {ParkingSpace} from "../fleet";
import {obstacles,seeded} from "../plan";
import {inExhibit} from "./exhibits";
import {inWorkshop} from "./service";
import {cabWallBlocked} from "./cabPlan";
import {structures,siteAt,turn,apron,near,endWall,run,lane,local,worldPoint,floorY,parkingY,kiosk,progress,rise,lookout,cellar,type Garage} from "./sites";
import {cellarBlocked} from "./cellar/plan";
import {circuitBlocked} from "./circuit/plan";
import {annex,hasWash} from "./sites";
import {reserveBlocked} from "./reserve/plan";
import {gardenBlocked} from "./verger/plan";
import {washBlocked} from "./wash/plan";
import {reefBlocked} from "./reef/plan";
import {atelierBlocked} from "./atelier/plan";
import {clubBlocked} from "./jazz/plan";

import {domeBlocked} from "./aurora/plan";
import {alleyBlocked} from "./rialto/plan";
import {grillBlocked} from "./ember/plan";
import {diveBlocked} from "./tidewater/plan";
const barriers={Tea:gardenBlocked,Paint:atelierBlocked,Jazz:clubBlocked,Reef:reefBlocked,Vault:reserveBlocked,
  Stars:domeBlocked,Bowl:alleyBlocked,Grill:grillBlocked,Dive:diveBlocked};
const models:Model[]=["carrera","bronco","miata","mustang","mini","runner","camry","prius","pickup","sienna"];
export type Stall={id:number;u:number;v:number;side:number;model?:Model;paint:string;charging:boolean};
const paints=["#b12825","#21435d","#d6dce1","#518370","#efad39","#354452","#f2efe6","#792e3c","#556643","#20262c"];
export function stalls(g:Garage,level:number) {
  const rand=seeded(807+level*13-g.x*2),slots:Stall[]=[];
  for(const side of [-1,1]){
    const v=side<0 ? near+3.66:endWall(g)-3.66;
    for(let i=0;i<15;i++){
      const u=run/2+(i-7)*3.63;
      // The lift core and lounge replace bays, not empty parking spaces.
      if(g.private && side<0 && Math.abs(i-7)<=1)continue;
      if(side>0 && (g.private ? i>=10 && i<=12:i===7))continue;
      const open=g.private ? i%5===3:i===3 || i===12 || rand()<.16;
      const model=open ? undefined : models[(i+level*3+(side<0 ? 4:0)+Math.floor(rand()*3))%models.length];
      const charging=!g.private && side<0 && (i===3 || i===12);
      slots.push({id:slots.length+1,u,v,side,model,charging,paint:paints[Math.floor(rand()*paints.length)]});
    }
  }
  return slots;
}

export function parked(g:Garage,level:number):ParkingSpace[] {
  const cars:ParkingSpace[]=[];
  for(const {u,v,side,model,paint} of stalls(g,level)) {
    if(model)cars.push({...worldPoint(g,u,v),floor:floorY(g,level),heading:g.private ? -side*Math.PI/2:side>0 ? 0:Math.PI,
      display:model,paint});
  }
  return cars;
}

const decks=obstacles();
for(const g of structures) {
  for(let level=1;level<=g.levels;level++) {
    const y=floorY(g,level);
    for(const {u,v,model,charging} of stalls(g,level)){
      if(charging) {
        const p=worldPoint(g,u,near+.893);
        decks.add(p.x,p.z,.822,2.211,y+2.12,y-.2);
      }
      if(!model)continue;
      const car=bodies[model];
      const p=worldPoint(g,u,v);
      decks.add(p.x,p.z,g.private ? car.width:car.length,g.private ? car.length:car.width,y+car.height,y-.5);
    }
  }
}
export function perimeter(g:Garage,u:number,v:number,r:number) {
  if(g.private && u>cellar.entry-.37-r && r<.65)
    return v<cellar.centre-cellar.half ? circuitBlocked(u,v,r):cellarBlocked(u,v,r);
  return u< -apron+r+.2 || u>run+apron-r-.2 || v<near+r+.2 || v>endWall(g)-r-.2;
}
export function parkingBlocked(x:number,z:number,y:number,r:number) {
  const g=siteAt(x,z);
  if(!g || progress(g,y)<-.45)return;
  const {u,v}=local(g,x,z);
  const below=progress(g,y)>.008;
  // Protect the descending lane even where it is flush with the sidewalk.
  const inRun=u> -r-.12 && u<run+r+.12;
  const bottom=progress(g,y)>rise*g.levels-.34;
  if(inRun && (!bottom || g.levels%2===1) && Math.abs(Math.abs(v)-lane)<r+.23)return true;
  if(!below)return;
  const floor=parkingY(x,z,y);
  const room=bottom ? annex(g,g.levels):undefined;
  if(room && u>room.entry-.78-r && Math.abs(v-room.centre)<room.half)
    return r>.61 || floor===undefined || barriers[room.stop](u,v,r);
  if(floor===undefined || Math.abs(floor-y)>.35 || perimeter(g,u,v,r))return true;
  if(bottom && hasWash(g,g.levels) && washBlocked(u,v,r))return true;
  if(g.levels>1 && inRun && (!bottom || g.levels%2===0) && Math.abs(Math.abs(v-turn)-lane)<r+.23)return true;
  if(g.private && (inExhibit(u,v,r) || inWorkshop(u,v,r)))return true;
  if(!g.private && !g.above && Math.abs(u-run/2)>run/2+apron-.71-r && Math.abs(v-turn/2)<5.19+r)return true;
  if(g.above && bottom && u>39.34-r && Math.abs(v-lookout.v)<7.05+r) {
    const offset=Math.abs(v-lookout.v);
    if(r>.6 || Math.hypot(u-lookout.u,offset)<.23+r)return true;
    if(offset>5.76-r && u>39.56-r || Math.abs(offset-4)<.39+r && u>41.82-r)return true;
  }
  if(!g.private && Math.abs(kiosk.u-u)<kiosk.width/2+r && Math.abs(kiosk.v-v)<kiosk.depth/2+r)return true;
  if(cabWallBlocked(g,u,v,r))return true;
  return decks.blocked(x,z,y,r);
}
