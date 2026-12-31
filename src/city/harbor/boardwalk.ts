import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { pier, harbor, seeded } from "../plan";
import type { City } from "../scenery";
import { boarding } from "./ride";
import { pierCounters } from "./counters";
import { coffeeStand, fishStand, ticketStand, stallRoof } from "./booths";
export { coffeeStand, fishStand, ticketStand } from "./booths";
import { entrance, ports } from "../ferry/line";
import {approach,level} from "../inside/addresses";
import { pierLamps, railOffset, railZ } from "./glints";

const teal="#135663",cream="#fff1cd",wood="#af6336",navy="#173843",red="#c3452c";

function deck() {
  const random=seeded(317);
  const map=canvasMap(1024,1024,c=>{
    c.fillStyle="#4d382d";
    c.fillRect(0,0,1024,1024);
    for(let j=0;j<32;j++) {
      const y=j*32;
      for(let i=-1;i<2;i++) {
        const x=i*512+(j%4)*128;
        c.fillStyle=["#b68966","#bd9371","#bc8f6d","#b78861","#b48565"][Math.floor(5*random())];
        c.fillRect(x+1,y+1,510,30);
        c.fillStyle="#fbe5caaa"; c.fillRect(x+1,y+1,510,1);
        for(let k=0;k<55;k++) {
          c.fillStyle=k%3 ? "#683a1a19":"#f8ebc935";
          const u=500*random();
          c.fillRect(x+u,y+2+28*random(),Math.min(510-u,95*random()),.4+random());
        }
        c.fillStyle="#502c1c";
        for(const dx of [7,504]) for(const dy of [7,24]) c.fillRect(x+dx,y+dy,2.4,2.4);
      }
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(pier.width/8,pier.length/8);
  return map;
}

export function sign(city:City,title:string,sub:string,paint:string,x:number,y:number,z:number,width:number,height:number) {
  const map=canvasMap(1024,256,c=>{
    c.fillStyle=paint; c.fillRect(0,0,1024,256);
    c.strokeStyle=cream; c.lineWidth=5; c.strokeRect(13,13,998,230);
    c.fillStyle=cream; c.textAlign="center";
    c.font="900 119px Georgia,serif"; c.fillText(title,512,144,914);
    c.fillStyle="#ffe0a0"; c.font="bold 42px sans-serif"; c.fillText(sub,512,211,920);
  });
  const plate=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}));
  plate.position.set(x,y,z);
  city.world.add(plate);
  city.box(paint,x,y,z-.14,width+.12,height+.12,.24);
}

export function lights(city:City,x:number,z:number,span:number,h:number) {
  const count=32;
  const point=(i:number):[number,number,number]=>[x+span*(i/count-.5),h-1.25*Math.sin(i*Math.PI/count),z];
  for(let i=0;i<count;i++) {
    city.beam(navy,point(i),point(i+1),.034);
    const [u,v]=point(i+.5);
    city.box(navy,u,v-.07,z,.065,.16,.065,true);
    city.part("light",i%3 ? "#fff6ce":"#ffb446",u,v-.2,z,.132,.18,.132,true);
  }
}

export function stall(city:City,x:number,z:number,name:string,sub:string,color:string,counter:"jars"|"custom"="jars") {
  const {box,part,solids}=city;
  const y=pier.deck;
  box(color,x,y+1.5,z-1.8,6.55,3,2.72,true);
  box(cream,x,y+1.62,z-.37,6.46,2.93,.15,true);
  box(navy,x,y+2,z-.24,5.93,1.55,.12,true);
  const half=(stallRoof.stripes-1)/2;
  for(let i=-half;i<=half;i++) {
    const u=x+i*stallRoof.pitch,c=i%2 ? cream:color;
    box(c,u,stallRoof.top-.09,z+stallRoof.offset,stallRoof.pitch+.001,.18,stallRoof.depth,true);
    box(c,u,y+2.93,z+1.96,.533,.36,.11,true);
    box(i%2 ? wood:"#b87645",x+i*.48,y+.47,z+.84,.481,.94,.81,true);
    if(counter==="jars" && Math.abs(i)>2) {
      part("column",cream,x+i*.435,y+1.18,z+.79,.22,.32,.22,true);
      part("column",color,x+i*.435,y+1.35,z+.79,.24,.06,.24,true);
    }
  }
  box(cream,x,y+.95,z+.84,6.5,.14,.94,true);
  for(const s of [-1,1]) box(color,x+s*3.08,y+1.58,z+1.26,.15,3,.15,true);
  sign(city,name,sub,color,x,y+3.84,z+1.59,6,1.27);
  solids.add(x,z-1.05,6.58,4.88,y+4.7);
  box(wood,x,y+1.13,z-3.19,1.15,2.26,.114,true);
  box(cream,x+.38,y+1.1,z-3.26,.082,.27,.104,true);
  city.addresses.add({x,z:z-1.78,yaw:Math.PI,name,entry:approach(x,z-4.4,Math.PI),accent:color,
    levels:[level("booth",y+.04,2.81,6.5,2.68,sub)]});
  city.shade.building(x,z-.74,6.7,5.46,3.4);
}

export function platform(city:City,x:number) {
  const {box,part}=city;
  const { length,width,deck:y }=pier;
  const mid=harbor-length/2;
  const material=new T.MeshStandardMaterial({map:deck(),roughness:.89});
  city.shade.receive(material);
  const planks=new T.Mesh(new T.PlaneGeometry(width,length).rotateX(-Math.PI/2).translate(x,y,mid),material);
  planks.receiveShadow=true;
  city.world.add(planks);
  box("#755442",x,y-.68,mid,width,1.3,length);
  // Harbor Pier has a continuous sloping approach in the promenade.
  if(x!==pier.x)box("#bcb3a3",x,.032,harbor+3,width,.176,6);
  // Leave exactly the sliding gate opening clear at the ferry landing.
  const rail=railOffset;
  const end=harbor-length+.42;
  const opening=ports[x===pier.x ? 0:1].x;
  for(const side of [-1,1]) {
    for(const offset of [0,1,2,3]) {
      const r=offset===3 ? .158:.055,level=y+.24+.3*offset;
      box(offset===3 ? wood:teal,x+rail*side,level,mid,r,r,length,offset!==3);
      const edge=x+side*rail, gate=opening+side*entrance;
      box(offset===3 ? wood:teal,(edge+gate)/2,level,end,Math.abs(edge-gate),r,r,offset!==3);
    }
    for(let i=0;i<=33;i++) {
      const z=railZ(i);
      const u=x+side*rail;
      if(i%3===0) {
        part("column","#594136",u,-1,z,.67,3.65,.67);
        part("column",cream,u,.843,z,.68,.09,.68,true);
      }
      box(navy,u,y+.61,z,.14,1.22,.14,true);
    }
  }
  for(const {x:u,y:height,z} of pierLamps(x)){
    part("column",navy,u,2.32,z,.16,4.2,.16,true);
    part("light","#fff2bf",u,height,z,.58,.54,.58,true);
    city.shade.pool(u,z,10);
    part("pine",teal,u,5,z,.82,.48,.82,true);
  }
  // The side rails already have a post at each end of the landing.
  for(let i=-10;i<=10;i++) {
    const post=x+i*rail/11;
    if(Math.abs(post-opening)>entrance) box(navy,post,y+.61,end,.14,1.22,.14,true);
  }
}

export function boardwalk(city:City) {
  const {box,solids,part}=city;
  const { x,deck:y }=pier;
  platform(city,x);
  for(const side of [-1,1]) {
    for(const dz of [5,34,46]) {
      const u=x+side*(dz===5 ? 6:24);
      box(teal,u,3.45,harbor-dz,.36,6.86,.36);
      box(cream,u,.83,harbor-dz,.61,1.32,.61,true);
      part("light","#ffe29b",u,6.99,harbor-dz,.4,.32,.4,true);
      city.shade.pool(u,harbor-dz,13);
      solids.add(u,harbor-dz,.6,.6,7);
    }
    for(let i=0;i<5;i++) {
      const z=harbor-11-i*18,u=x+side*26;
      for(const dx of [-.2,0,.2]) box(wood,u+dx,y+.47,z,.18,.086,2.97,true);
      for(const h of [.66,.82,.98]) box(wood,u+side*.28,y+h,z,.088,.136,2.97,true);
      for(const dz of [-1.09,1.09]) {
        box(navy,u,y+.23,z+dz,.53,.46,.116,true);
        box(teal,u+side*.29,y+.66,z+dz,.069,.89,.086,true);
      }
      solids.add(u,z,.68,3,1.36);
    }
    const u=x+side*3.44;
    box(red,u,.85,boarding.z-2.32,.175,1.45,4.12,true);
    solids.add(u,boarding.z-2.32,.175,4.12,1.75);
  }
  for (const dz of [34,46]) lights(city,x,harbor-dz,48,6.72);
  sign(city,"HARBOR PIER","P O R T   A L D E R    /    E S T.   1 9 2 8",teal,x,5.19,harbor-4.72,12.39,2.79);
  for (let i=-13;i<=13;i++) for(const dy of [-1.47,1.47])
    part("light","#ffdb7a",x+i*.46,5.19+dy,harbor-4.67,.13,.13,.13,true);
  stall(city,coffeeStand.x,coffeeStand.z,"ALDER COFFEE","FRESH ROAST   /   BAY BLEND",teal,"custom");
  stall(city,fishStand.x,fishStand.z,"SALT & FIN","CHOWDER   /   FISH TACOS",red,"custom");
  stall(city,ticketStand.x,ticketStand.z,"ALDER EYE","BOARDING   /   TO THE RIGHT",teal,"custom");
  pierCounters(city,{coffee:coffeeStand,fish:fishStand,wheel:ticketStand});
  // Keep visitors clear of the loading envelope, even between gondolas.
  box(teal,x,.74,pier.wheelZ+3.74,13,1.04,.18,true);
  for(let i=-2;i<=2;i++) box(cream,x+i*2.3,.72,pier.wheelZ+3.849,.95,.23,.061,true);
  solids.add(x,pier.wheelZ,26,7.8,5);
  // People can walk around the loading area to the far side of the pier.
  // Reserve the space above them for the wheel, not an invisible ground wall.
  solids.add(x,pier.wheelZ,82,5.4,85,3.2);
}
