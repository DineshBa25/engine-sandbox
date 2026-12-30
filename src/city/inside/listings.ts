import {door as cafeDoor, isFlagship} from "../cafe/plan";
import {entrance as bookDoor, isBooks} from "../books/plan";
import {identity} from "../retail/identity";
import {landing, studios} from "../offices/plan";
import {hotelLift,type Hotel} from "../parking/hotels";
import {entranceAt} from "../parking/sites";
import type {City} from "../scenery";
import type {Shop} from "../market";
import {approach,faceYaw,hash,level,type Level,type Use} from "./addresses";

const uses:Use[]=["coffee","books","produce","bank","hotel","bikes"];
const buildings=["Tern","Harbor","Larch","Mica","Cove","Signal","Oriole","Tamarack","Lantern","Maple","Cedar","Eider"];
const suffix=["Court","Works","House","Hall","Lofts","Place","Exchange","Square","Studios","Point"];
export function blockName(x:number,z:number) {
  const seed=hash(x+":"+z);
  return buildings[seed%buildings.length]+" "+suffix[(seed>>>8)%suffix.length];
}
const floors:Use[]=["hall","gallery","studio","library","garden","restaurant","coffee","books","hotel"];

// A single use mix per address. Retail and public amenities belong at
// street level; long-stay rooms, private flats and offices stack above.
function tenancy(first:Use,seed:number,n:number,count:number,office:boolean):Use{
  if(first==="hotel")return n===count-1 && n>=4 ? "restaurant":"hotel";
  if(first==="gallery" || first==="library" || first==="books")
    return n===1 ? "library":n%4===0 ? "gallery":"studio";
  if(office || first==="studio" || first==="bank")
    return n===count-1 && n>6 ? "garden":"studio";
  if(first==="hall" && seed%3===0)return n===1 ? "restaurant":"hotel";
  if(first==="hall" && seed%3===1)return n===count-1 && n>=5 ? "restaurant":"studio";
  return "loft";
}
export type Roof={y:number;obstacles:{x:number;z:number;w:number;d:number}[]};
type BlockFront={
  x:number;z:number;side:number;face:number;width:number;depth:number;
  base:number;h:number;top:number;roof:Roof;accent:string;shop?:Shop;hall:boolean;drive?:Hotel;office?:number;
};

export function registerBlock(city:City,b:BlockFront){
  const {x,z,side,face,width,depth,base,h,top,shop,hall,drive,office}=b;
  const seed=hash(x+":"+z);
  const garage=entranceAt(x,face);
  const style=Math.floor(Math.abs(Math.sin(x*12.26+face)*713))%4;
  const tenant=shop && identity(shop);
  const name=tenant?.name??garage?.name??drive?.name??(office ? studios[style]:
    blockName(x,z));
  const yaw=faceYaw(side),mid=drive||garage ? -6:0;
  const cafe=shop && isFlagship(shop),books=shop && isBooks(shop);
  const u=cafe ? cafeDoor.x:books ? bookDoor.x:x+mid;
  const entry=approach(u,face+side*1.15,yaw);
  const doors=[entry];
  const levels:Level[]=[];
  const first=shop ? uses[shop.kind]:hall ? "hall":floors[seed%floors.length];
  if(base){
    const ground=level(first,.15,base-.22,width,depth);
    if(hall || cafe || books){
      ground.landing=approach(u,face-side*1.57,yaw);
      doors.push(ground.landing);
      if(hall){
        doors.push(approach(u,face-side*9.6,yaw),approach(u,face-side*(depth-.9),yaw));
      }
    }
    levels.push(ground);
  }

  const suite=side<0 ? drive:undefined;
  const shaft=suite?.floor??office??h;
  // Match the facade shader's window rows, including each setback tower.
  function stack(low:number,high:number,scale:number){
    const count=office && low===base ? Math.round((h-base)/3.65)-1:Math.max(1,Math.round((high-low)/3.65));
    const rise=(high-low)/count;
    for(let i=0;i<count;i++){
      const n=levels.length;
      const use=!n ? first:tenancy(drive ? "hotel":first,seed,n,levels.length-i+count,!!office);
      const y=low+i*rise+(i===0 && low===h ? .44:.16);
      const f=level(use,y,low+(i+1)*rise-y-.13,width*scale,depth*scale);
      if(!n && use==="hotel")f.title="Concierge & lounge";
      if(n && use==="studio")f.title=["Design studio","Project suites","Atelier & drafting","Conference rooms"][(seed+n)%4];
      levels.push(f);
    }
  }
  if(shaft>base)stack(base,shaft,1);
  if(suite || office){
    const p={pitch:0,bank:0,...(suite ? hotelLift(suite,0):landing({x,face,side,floor:shaft,style,half:width/2},true))};
    levels.push({...level(suite ? "hotel":"studio",shaft,h-shaft,width,depth,suite?.suite??studios[style]),landing:p});
    doors.push(p);
  }
  if(top>h)stack(h,top,.78);
  const k=top>h ? .78:1;
  const roof={...level("garden",b.roof.y,0,width*k,depth*k,"Roof terrace"),roof:true,obstacles:b.roof.obstacles};
  levels.push(roof);
  return city.addresses.add({name,x,z,yaw,entry,doors,levels,accent:tenant?.ink??b.accent});
}
