import {seeded,type Point} from "../plan";
import {hash,local,type Level,type Address,type Use} from "./addresses";
import {flight} from "./stairs";
import {panelBlocks,residence,switches} from "./residence";
import {suites,workspace} from "./programs";

export type Feature="bath"|"atelier"|"media"|"hearth"|"island"|"wardrobe"|"aquarium"|
  "sofa"|"kitchen"|"table"|"bed"|"stacks"|"art"|"desk"|"counter"|"nursery"|"market"|
  "bike"|"tools"|"bank"|"flight"|"plane"|"piano"|"fern"|"armchair"|"oven"|"tickets"|"bench"|"map"|"cases";
export type Rect=Point & {w:number;d:number};
export type Bay=Rect & {kind:Feature;turn:number;id:number};
export type Partition=Rect & {glass:boolean};
export type Layout=ReturnType<typeof layout>;
const rooms:Record<Use,Feature[]>={
  house:["sofa","kitchen","table","bed","stacks","fern"],villa:["piano","sofa","art","table","kitchen","nursery"],
  garage:["tools","bike","cases"],shed:["nursery","tools","bench"],cabin:["oven","bed","sofa","kitchen"],
  winter:["nursery","bench","fern"],loft:["sofa","bed","table","kitchen","stacks","desk"],
  gallery:["art","bench","art","map","art","fern"],library:["stacks","table","stacks","armchair","stacks","map"],
  studio:["desk","map","desk","stacks","table","art"],hall:["counter","art","sofa","nursery"],
  hotel:["bed","sofa","desk","bed","armchair","table"],coffee:["counter","table","oven","armchair","table","fern"],
  books:["stacks","counter","table","stacks","armchair"],produce:["market","market","counter","market","bench","nursery"],
  bank:["bank","desk","counter","sofa","bank","map"],bikes:["bike","tools","bike","counter","cases"],
  garden:["nursery","bench","fern","nursery","art"],restaurant:["table","table","piano","counter","kitchen","oven"],
  hangar:["tools","flight","cases","map","bench"],terminal:["tickets","bench","cases","map","bench","counter"],
  control:["flight","map","desk","flight"],warehouse:["cases","map","tools","cases","bike"],
  booth:["counter","tickets"],
};
const themes=[
  ["#203d3d","#995738","#e4b365","#f2e2ca","#bb5636"],["#202b46","#614034","#d99a64","#e6ddd3","#338181"],
  ["#743930","#674132","#eebe7c","#fff0d3","#2e5955"],["#28425c","#964e2e","#d2b18a","#dfded4","#d67243"],
  ["#3c4933","#7c4a33","#cd8653","#eee5cc","#a54c3a"],["#573956","#573635","#e7b97e","#ecddd4","#2b7174"],
  ["#214555","#714f39","#d6985b","#d9d8ca","#d39042"],["#133d34","#614032","#cf9259","#f1d0ab","#8f3331"],
];
export const radius=.29;
export function layout(address:Address,index:number){
  const floor=address.levels[index],{width,depth,use}=floor;
  const seed=hash(address.seed+"/"+index);
  const rand=seeded(1+seed%2147483645);
  const market=use==="produce" && floor.frontage ? address.name:undefined;
  const [ink,wood,gold,stone,rust]=market==="Bay Produce" ? ["#204937","#885132","#eeb965","#f7e8c8","#557452"]:
    market==="Lemon Grove" ? ["#703521","#b56d35","#ffcf60","#fff2d4","#c68036"]:themes[address.seed%themes.length];
  const palette={ink,wood,gold,stone,rust,accent:address.accent};
  const margin=use==="coffee"||use==="books"||use==="produce"||use==="bank"||use==="bikes"||use==="hotel" ? 1.32:
    use==="house" ? .56:use==="booth"||use==="shed" ? .16:floor.roof ? .39:.44;
  const w=width/2-margin,d=depth/2-margin;
  const bays:Bay[]=[],walls:Partition[]=[],blocks:Rect[]=[];
  const stair=flight(address,index);
  const controls=floor.roof || floor.landing ? undefined:switches(address,index);
  if(stair)blocks.push({x:stair.x,z:(stair.foot+stair.top)/2,w:2*stair.half,d:stair.foot-stair.top});
  const add=(kind:Feature,x:number,z:number,b:number,t:number,turn=0)=>{
    const bay={kind,x,z,w:b,d:t,turn,id:Math.floor(rand()*1e7)};
    bays.push(bay);blocks.push(bay);
  };
  const wall=(x:number,z:number,b:number,t:number,glass:boolean)=>{
    const shape={x,z,w:b,d:t,glass};
    walls.push(shape);blocks.push(shape);
  };
  const spawn={x:0,z:d-(d<2.3 ? .55:1.29)};
  if(floor.roof){
    for(const r of floor.obstacles??[])blocks.push({...r,...local(address,floor,r)});
    // Keep the stair head, HVAC units and the central beacon clear.
    for(const s of [-1,1]){
      const a=s*(w-.8);
      for(let z=-d+2;z<=d-1.8;z+=4.7){
        if(!blocks.some(q=>Math.abs(a-q.x)<q.w/2+1.7 && Math.abs(z-q.z)<q.d/2+2.3))
          add(rand()<.52 ? "bench":"nursery",a,z,1.16,3.1,s);
      }
    }
  }else if(use==="house"){
    residence(address,index,{add,wall,w,d,seed,stair});
  }else if(use==="villa" && !index){
    const side=rand()<.5 ? 1:-1;
    for(const s of [-1,1]){
      const x=s*w*.545;
      add(s===side ? "kitchen":"piano",x,(-d-2.1)/2,4.4,4.3,s);
      add(s===side ? "table":"sofa",x,(d-2.1)/2,4.4,4.3,s);
      add(s===side ? "art":"nursery",s*(w-1.65),d-2.23,2.54,2.84,s);
      add("bench",s*(w-1.44),-d+2.53,1.72,3.86,s);
    }
  }else if(floor.attic && use==="loft"){
    // The roof ridge runs along the long axis. Keep it free of furniture.
    const across=w>d, long=Math.max(w,d),short=Math.min(w,d);
    const count=Math.max(2,Math.floor(2*long/3.3)),span=2*long/count;
    const depth=Math.min(2.6,short-1.04);
    const pieces:Feature[]=["desk","art","stacks","armchair","map","sofa"];
    for(const side of [-1,1])for(let i=0;i<count;i++){
      // Leave the door and its approach clear on a broad gable.
      if(across && side===1 && Math.abs(i+.5-count*.5)<.5)continue;
      const u=-long+(i+.5)*span,v=side*(short-depth/2-.09);
      const piece=pieces[(i+(side===1 ? count:0)+seed)%pieces.length];
      if(across)add(piece,u,v,span-.48,depth,side===1 ? 2:0);
      else add(piece,v,u,depth,span-.48,side);
    }
  }else if(use==="hangar"){
    const mirror=rand()<.5 ? 1:-1;
    for(const s of [-1,1]){
      const x=mirror*s*9;
      add("plane",x,-s*4,12,12,mirror*s);
      for(let i=-2;i<=2;i++)add(rooms.hangar[(i+2+(s>0?2:0))%5],s*(w-2.32),i*7.3,3.75,5.4,s);
      add("cases",s*7.7,-d+2,5.9,2.65);
      add("tools",s*7.7,d-2,6.2,2.8,2);
    }
  }else if(use==="booth" || use==="shed" || use==="garage" || use==="cabin" || Math.min(w,d)<3 || use==="winter"){
    const items=rooms[use],first=seed%items.length;
    if(d<2.3){
      add(items[first],0,-d+.33,2*w-.42,.62);
      for(const s of [-1,1])add(items[(first+(s>0 ? 1:2))%items.length],s*(w-.455),.28,.78,Math.max(.66,2*d-1.36),s);
    }else{
      const count=d>=4 ? 3:2;
      const span=2*d/count;
      for(const s of [-1,1])for(let j=0;j<count;j++){
        const width=Math.min(w-1.04,1.7+rand()*1.1);
        add(items[(first+j+(s>0 ? count:0))%items.length],s*(w-width/2-.06),-d+(j+.5)*span,width,span-.32,s);
      }
    }
  }else if(use==="loft" || use==="hotel" && index>0 || use==="villa" && index===1){
    suites(address,index,{add,wall,w,d,seed});
  }else{
    workspace(address,index,{add,wall,w,d,seed},rooms[use]);
  }
  function clear(x:number,z:number,r=radius){
    if(Math.abs(x)>w-r || Math.abs(z)>d-r)return false;
    if(controls?.panels.some(door=>panelBlocks(door,x,z,r)))return false;
    return !blocks.some(b=>Math.abs(b.x-x)<b.w/2+r && Math.abs(b.z-z)<b.d/2+r);
  }
  return {floor,w,d,seed,palette,spawn,clear,bays,walls,blocks,stair,controls,market,style:address.style};
}
export function landingPoint(a:Address,f:Level,point:Point) {
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw),u=point.x+(f.lateral??0),v=point.z+(f.offset??0);
  return {x:a.x+u*c+v*s,z:a.z-u*s+v*c,height:f.y,heading:Math.PI/2-a.yaw,pitch:-.06,bank:0};
}
