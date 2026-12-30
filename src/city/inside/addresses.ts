import type {Point,Pose} from "../plan";
import {avenues,pier,soundPier} from "../plan";
import {streetNames} from "../streetNames";
import type {Entrance} from "../architecture/homeAccess";

export type Use="house"|"villa"|"garage"|"shed"|"cabin"|"winter"|"loft"|"gallery"|"library"|"studio"|"hall"|"hotel"|
  "coffee"|"books"|"produce"|"bank"|"bikes"|"garden"|"restaurant"|"hangar"|"terminal"|"control"|"warehouse"|"booth";
export type Level={
  y:number; height:number; width:number; depth:number; use:Use; title:string;
  // A street entrance can share the front wall with a separate lift.
  frontage?:{liftX:number;occupied:boolean};
  // Native rooms have their own collision and interaction logic.
  landing?:Pose;
  offset?:number; lateral?:number;
  roof?:boolean;
  attic?:boolean;
  obstacles?:{x:number;z:number;w:number;d:number}[];
};
export type Address=Point & {
  yaw:number; name:string; number:string; accent:string; levels:Level[]; seed:number;
  entry:Pose; doors:Pose[];
  entrance?:Entrance;patio?:Entrance;gate?:Entrance;
  style?:number;
};
export type Listing=Omit<Address,"number"|"seed"|"doors">&{doors?:Pose[]};
export const names:Record<Use,string>={
  house:"Living & dining",villa:"Grand salon",garage:"Motor workshop",shed:"Garden studio",cabin:"Lakeside retreat",
  winter:"Winter garden",loft:"Loft apartments",gallery:"Exhibition hall",library:"Reading room",studio:"Design studio",
  hall:"Reception",hotel:"Guest suites",coffee:"Roastery",books:"Bookshop",produce:"Produce hall",bank:"Banking hall",
  bikes:"Cycle works",garden:"Botanical court",restaurant:"Dining room",hangar:"Flight hangar",terminal:"Departures",
  control:"Control room",warehouse:"Maritime exchange",booth:"Behind the counter",
};
export function level(use:Use,y:number,height:number,width:number,depth:number,title=names[use]):Level{
  return {use,y,height,width,depth,title};
}
export const faceYaw=(side:number)=>side>0 ? 0:Math.PI;
export function approach(x:number,z:number,yaw:number,height=0):Pose{
  return {x,z,height,heading:Math.PI/2-yaw,pitch:0,bank:0};
}
export function worldPoint(a:Point & {yaw:number},u:number,v:number){
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
  return {x:a.x+c*u+s*v,z:a.z-s*u+c*v};
}
export function center(a:Address,f:Level){
  return {...worldPoint(a,f.lateral??0,f.offset??0),yaw:a.yaw};
}
export function local(a:Address,f:Level,p:Point){
  const dx=p.x-a.x,dz=p.z-a.z,c=Math.cos(a.yaw),s=Math.sin(a.yaw);
  return {x:dx*c-dz*s-(f.lateral??0),z:dx*s+dz*c-(f.offset??0)};
}
export function hash(key:string){
  let h=2166136261;
  for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);
  return h>>>0;
}
function street({entry:p,levels}:Listing){
  switch(levels[0].use){
    case "villa":return Math.round(p.z)+" Alder Heights";
    case "cabin":return Math.round(p.z-1550)+" Lake Alder";
    case "warehouse":return "Wharf "+Math.round(p.x+2700);
    case "booth":{
      const sound=Math.abs(p.x-soundPier.x)<pier.width/2;
      return (sound ? "Sound":"Harbor")+" Pier "+Math.round(p.z+1580)+" / "+(p.x>(sound ? soundPier.x:pier.x) ? "East":"West");
    }
    case "terminal":case "hangar":return Math.round(-p.x)+" Aviation Way";
  }
  const j=avenues.reduce((n,v,i)=>Math.abs(v-p.z)<Math.abs(avenues[n]-p.z) ? i:n,0);
  return (2*Math.round((p.x+2730)/2)+Number(p.z>avenues[j]))+" "+streetNames[j];
}

// Register at the point of construction, not in a second replay of the
// random city. A door can serve both a native lobby and streamed floors.
export function addresses(){
  const all:Address[]=[];
  type Door={address:Address;pose:Pose};
  const cells=new Map<string,Door[]>();
  const key=(x:number,z:number)=>Math.floor(x/32)+":"+Math.floor(z/32);
  function add(spec:Listing){
    const {entry}=spec;
    const doors=spec.doors??[entry];
    const number=street(spec);
    const seed=hash([spec.x,spec.z,spec.name].join("/"));
    const address={...spec,doors,number,seed};
    all.push(address);
    for(const pose of doors){
      const k=key(pose.x,pose.z);
      if(!cells.has(k))cells.set(k,[]);
      cells.get(k)!.push({address,pose});
    }
    return address;
  }
  function near(p:Pose,range=4.8){
    let best:Door|undefined;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const entries=cells.get(key(p.x+i*32,p.z+j*32));
      if(!entries)continue;
      for(const d of entries){
        const q=d.pose;
        if(Math.abs(q.height-p.height)>.55)continue;
        const dist=Math.hypot(q.x-p.x,q.z-p.z);
        if(dist>range)continue;
        range=dist;
        best=d;
      }
    }
    return best;
  }
  return {all,near,add};
}
export type Registry=ReturnType<typeof addresses>;
