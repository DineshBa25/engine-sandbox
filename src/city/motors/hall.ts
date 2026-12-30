import * as T from "three";
import { downtownWalk } from "../curbRamps";
import type { Block } from "../plan";
import type { City } from "../scenery";
import { bar, depth, delivery, entrance, exhibits, forecourt, placard } from "./lot";
import { signage } from "./signs";
import { shopGlass } from "../weather/shopGlass";

const {x,z}=entrance;
const ink="#152935",steel="#35525e",silver="#adbcc0",stone="#e5e0cd",amber="#f55a29",oak="#bd7146";

// Preserve the park's seeded planting, moving the canopy around the forecourt.
export function garden(i:number) {
  if(i<8) return {x:x+(i%2 ? 26:-49),z:z-12*Math.floor(i/2)};
  const j=(i-8)%8;
  return {x:x-48+j*10+(j===1 ? -3:0),z:z-49-Math.floor((i-8)/8)*17};
}

function shell({world,box,solids,part,shade,front}:City) {
  const center=z-depth/2;
  const glass=shopGlass(new T.MeshPhysicalMaterial({color:"#91cbdf",roughness:.12,metalness:.24,
    transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}),front);
  const pane=new T.PlaneGeometry();
  function window(u:number,v:number,w:number,side=false) {
    const plane=new T.Mesh(pane,glass);
    plane.scale.set(w,4.13,1);
    plane.position.set(u,2.23,v);
    plane.rotation.y=side ? Math.PI/2:0;
    world.add(plane);
    solids.add(u,v,side ? .14:w,side ? w:.14,4.3);
  }
  box("#aeb7b6",x,.114,center,24,.052,depth+.6);
  box(ink,x,2.53,z-depth-.45,24.2,5,.48);
  solids.add(x,z-depth-.45,24.2,.48,5.03);
  shade.building(x,center,24,depth,5);
  for(const side of [-1,1]) {
    const a=x+side*12,u=x+side*7.5;
    window(a,center,depth,true);
    window(u,z,9);
    box(ink,u,.27,z,9,.25,.24);
    for(const h of [.36,2.88,4.13]) {
      box(steel,u,h,z,9,.065,.133);
      box(steel,a,h,center,.133,.065,depth);
    }
    for(let i=0;i<=3;i++) box(ink,x+side*(3+3*i),2.23,z,.114,4.4,.17);
    for(let i=0;i<=depth/3;i++) box(ink,a,2.28,z-i*3,.18,4.52,.12);
    box(ink,x+side*7.47,4.56,center,9.4,.52,depth+.88);
    box(silver,x+side*7.47,4.93,center,9.4,.23,depth+.88);
    for(const u of [4.1,9.55]) part("light","#fff6de",x+side*u,4.26,center,.148,.08,depth-.1,true);
    for(const offset of [-depth/2+4,0,depth/2-4]) shade.pool(x+side*6.5,center+offset,14,true,.83);
    for(let i=0;i<19;i++) box(oak,x+side*(3.37+.445*i),4.185,center,.106,.24,depth,true);
    const post=x+side*2.98;
    box(amber,post,2.21,z+.12,.19,4.27,.32);
    solids.add(post,z+.12,.19,.32,4.4);
    for(let i=0;i<16;i++) box(oak,x+side*(2.82+.163*i),2.23,z-depth-.16,.086,4.2,.17,true);
  }
  // Continuous central skylight lets players spot aircraft from the aisle.
  const roof=new T.Mesh(pane,glass);
  roof.scale.set(5.6,depth+1,1);
  roof.rotation.x=-Math.PI/2;
  roof.position.set(x,4.89,center);
  world.add(roof);
  for(let i=0;i<=depth/3;i++) box(steel,x,4.64,z-3*i,5.7,.42,.19);
  box(ink,x,5.06,z+.635,24.9,1.78,1.58);
  part("light",amber,x,4.189,z+1.45,24.95,.084,.09);
  solids.add(x,center+.5,24.9,depth+2,6,4.06);
  for(const car of exhibits) {
    const pose=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-car.heading);
    part("box","#334550",car.x,.152,car.z,6.52,.026,2.86,true,pose);
    for(const s of [-1,1]) {
      part("light","#e7fbff",car.x-s*1.39*Math.sin(car.heading),.169,car.z+s*1.39*Math.cos(car.heading),
        6.52,.009,.033,true,pose);
    }
    const px=x+car.side*3.64, pz=car.z+2.74;
    box(ink,px,1.04,pz,1.27,.34,.085,true);
    box(steel,px,.526,pz,.111,.79,.11,true);
    box(steel,px,.16,pz,.46,.05,.34,true);
    solids.add(px,pz,1.24,.1,1.21);
    box(ink,x+car.side*11.95,3.62,car.z,.162,1.103,4.28);
  }
  signage(world);
}

function lounge({box,part,solids}:City) {
  const v=bar.z;
  box(ink,bar.x,2.76,z-depth-.15,3.5,1.18,.08);
  box(oak,bar.x,.583,v,5.8,.89,.86);
  box(stone,bar.x,1.078,v,5.94,.105,1);
  solids.add(bar.x,v,5.9,.99,1.16);
  for(let j=-13;j<=13;j++) box("#935237",bar.x+j*.206,.59,v+.441,.075,.85,.024,true);
  box(steel,bar.x-1.51,1.397,v,1.17,.527,.62,true);
  box(ink,bar.x-1.51,1.348,v+.24,.99,.224,.16,true);
  for(let j=1;j<=5;j++) {
    const u=bar.x+j*.44;
    part("column",stone,u,1.226,v,.114,.19,.114,true);
    part("column","#196859",u,1.224,v,.118,.087,.118,true);
    part("column",ink,u,1.328,v,.13,.025,.13,true);
  }
  for(const s of [-1,1]) {
    const a=x-7+s*1.84;
    box("#a5512e",a,.345,v,1.04,.42,3.18);
    box(oak,a,.589,v,.95,.133,3.19);
    box("#a5512e",a+s*.452,.755,v,.23,.75,3.19);
    solids.add(a,v,1.04,3.18,1.13);
  }
  part("column",ink,x-7,.365,v,.33,.45,.33);
  part("column",stone,x-7,.618,v,1.21,.077,1.21);
  solids.add(x-7,v,1.21,1.21,.67);
}

export function motorHall(city:City,b:Block) {
  const {part,box,solids,beam}=city;
  // Split the sidewalk around a flush driveway so the wheels stay on the road surface.
  const lane=delivery.x;
  for(const [l,r] of [[b.x-b.length/2,lane-4],[lane+4,b.x+b.length/2]]) {
    downtownWalk(city,l,r,b.z-b.width/2,b.z+b.width/2);
    box("#729050",(l+r)/2,.067,b.z,r-l-5,.12,b.width-5);
  }
  box("#465059",lane,-.064,b.z,8,.128,b.width);
  for(const s of [-1,1]) {
    box(stone,lane+s*3.82,.007,b.z,.11,.014,b.width);
    for(const v of [-229,-245,-258]) beam(stone,[lane,.018,v],[lane+s*.94,.018,v-1.27],.099);
    for(const v of [-228,-234,-243,-251,-260]) {
      const a=lane+s*3.54;
      part("column",ink,a,.48,v,.135,.96,.135);
      part("column",amber,a,.74,v,.145,.171,.145);
      solids.add(a,v,.145,.145,.96);
    }
    box("#bbbfbd",x+s*7,.13,z+5.56,14,.024,11.12);
    box(amber,x+s*2.86,.149,z+5.56,.105,.014,11.12);
    for(const v of [z+2.6,z+7.27]) {
      const a=x+s*12.94;
      part("column",stone,a,.551,v,1.89,.865,1.89);
      solids.add(a,v,1.89,1.89,1.55);
      for(let i=0;i<6;i++) {
        const angle=i*Math.PI/3;
        part("leaf",i%2 ? "#357665":"#759a48",a+.45*Math.cos(angle),1.114,v+.45*Math.sin(angle),.99,.841,.94);
      }
    }
    const u=x+s*12.94;
    for(let i=-2;i<=2;i++) box(oak,u+i*.118,.59,z+4.96,.1,.108,2.3,true);
    for(const k of [-1,1]) box(ink,u,.35,z+4.96+k*.95,.5,.43,.13,true);
    solids.add(u,z+4.96,.6,2.3,.65);
  }
  for(const car of forecourt) {
    const pose=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-car.heading);
    const length=car.display==="sierra" ? 6.55:5.24;
    part("box",ink,car.x,.179,car.z,length,.1,3.05,false,pose);
    for(const side of [-1,1]) {
      const u=car.x-side*1.504*Math.sin(car.heading);
      const v=car.z+side*1.504*Math.cos(car.heading);
      part("light",amber,u,.232,v,length,.012,.05,true,pose);
    }
    const p=placard(car);
    box(ink,p.x,.71,p.z,.77,1.14,.18);
    box(ink,p.x,1.158,p.z,1.58,.44,.19);
    box(amber,p.x,.932,p.z,1.58,.026,.197);
    solids.add(p.x,p.z,1.58,.19,1.38);
  }
  shell(city);
  lounge(city);
}
