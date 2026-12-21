import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import type { City } from "../scenery";
import { shopGlass } from "../weather/shopGlass";
import { books, cart, store } from "./plan";
import { furniture, type Furniture, cream, ink, walnut, oak, brass, ocean, red } from "./shelves";

function placard(title:string,subtitle:string,bg=ocean) {
  return canvasMap(896,240,c=>{
    c.fillStyle=bg;c.fillRect(0,0,896,240);
    c.strokeStyle="#edbf74";c.lineWidth=4;c.strokeRect(9,9,878,222);
    c.textAlign="center";c.fillStyle="#fff4d6";c.font="bold 96px Georgia,serif";c.fillText(title,448,115,832);
    c.fillStyle="#ffcf7a";c.font="bold 46px monospace";c.fillText(subtitle,448,189,793);
  });
}

function room(city:City,{box,solid,print}:Furniture,length:number,width:number) {
  const {half,back,front,ceiling,door}=store;
  const center=(front+back)/2;
  const depth=front-back;
  const beyond=(width+back);
  solid(0,back-beyond/2,length,beyond,ceiling);
  box("#983f30",0,ceiling/2,back-beyond/2,length,ceiling,beyond);
  box(cream,0,1.815,back,half*2,3.63,.118);
  box(cream,0,3.601,center,half*2,.105,depth);
  for(let i=0;i<44;i++) {
    const v=back+(i+.5)*depth/44;
    box(["#bb744e","#db9c61","#cb8649","#b96d3d","#d48954"][i%5],0,.13,v,2*half,.04,depth/44-.005);
  }
  const side=length/2-half;
  const glass=shopGlass(new T.MeshPhysicalMaterial({color:"#9ad3db",transparent:true,depthWrite:false,
    opacity:.122,roughness:.21,side:T.DoubleSide}),city.front);
  for(const s of [-1,1]) {
    const u=s*(half+side/2);
    box("#273e4c",u,ceiling/2,(back-1)/2,side,ceiling,-1-back);
    box(walnut,s*(length/2-.12),ceiling/2,-.35,.25,ceiling,1.3);
    solid(u,center,side,depth,ceiling);
    box(cream,s*half,1.82,center,.096,3.64,depth);
    box(ocean,s*(half-.046),.75,center,.089,1.5,depth);
    const mid=s*(door+half)/2,span=half-door;
    const pane=new T.Mesh(new T.PlaneGeometry(span,2.635),glass);
    pane.position.set(books.x+mid,1.672,books.z+front);
    city.world.add(pane);
    solid(mid,front,span,.15,3.14);
    box(red,mid,.268,front,span,.37,.195);
    for(const h of [.433,2.55,2.991]) box(ocean,mid,h,front,span,.087,.179);
    for(let i=0;i<=5;i++) box(ocean,s*(door+i*span/5),1.67,front,.102,2.72,.191);
    box(brass,s*(door-.065),1.34,front,.045,2.41,.191);
    for(let i=0;i<6;i++) {
      const u=s*(i+.5)*1.881;
      if(Math.abs(u)<half) box(walnut,u,3.464,center,.151,.218,depth);
    }
  }
  box(red,0,3.296,front,2*half,.678,.22);
  box(ocean,0,2.747,front,door*2,.524,.223);
  print(placard("Central Books","READING ROOM   /   OPEN"),0,2.74,front+.117,2.23,.494);
  print(placard("Market Street","EXIT    /    BUS 7"),0,2.74,front-.117,2.23,.494,Math.PI);
  box(red,0,.153,-2.6,2.161,.006,5.006);
  for(const s of [-1,1]) box(brass,s*.998,.158,-2.6,.028,.005,4.954);
  for(const u of [-7.52,-3.73,0,3.73,7.52]) for(const v of [-1.292,-5.21,-8.9]) {
    box(ink,u,3.111,v,.018,.972,.018);
    box(brass,u,2.862,v,.117,.138,.119);
    city.part("pine",u===0 ? red:ocean,books.x+u,2.741,books.z+v,.608,.289,.608,true);
    city.part("column",brass,books.x+u,2.601,books.z+v,.576,.049,.576,true);
    city.part("light","#fff7bd",books.x+u,2.564,books.z+v,.363,.031,.363,true);
    city.shade.pool(books.x+u,books.z+v,4.22);
  }
}

function readingRoom({box,shape,solid,casework,featured,print,row}:Furniture) {
  for(const s of [-1,1]) {
    for(let i=0;i<3;i++) casework(s*(3.649+2.554*i),-10.184,2.56,6);
    for(const u of [3.56,6.316,8.77]) {
      casework(s*u,-7.437,2.153,4);
      casework(s*u,-4.156,2.153,4);
    }
    const tag=s<0 ? "Fiction":"Travel";
    print(placard(tag,s<0 ? "MYSTERY   /   POETRY":"MAPS   /   HISTORY",red),s*6.19,2.97,-10.479,3.4,.897);
    const v=-1.612,u=s*6.354;
    box(ocean,u,.163,v,5.029,.02,2.485);
    shape("column",walnut,u,.535,v,.19,.74,.19);
    shape("column",oak,u,.92,v,1.449,.081,1.449);
    solid(u,v,1.29,1.29,.979);
    row(u, .965,v, .611);
    for (const t of [-1,1]) {
      const at=u+t*1.141;
      for(const a of [-1,1]) for(const b of [-1,1])
        box(walnut,at+a*.211,.39,v+b*.223,.062,.464,.062);
      box(walnut,at,.593,v,.565,.077,.57);
      box("#c5844d",at,.66,v,.572,.061,.571);
      box(walnut,at+t*.261,.851,v,.064,.563,.56);
      box(red,at+t*.264,1.136,v,.107,.253,.576);
      solid(at,v,.565,.58,1.25);
    }
    print(placard(s<0 ? "Local stories":"Take one",s<0 ? "SWAP   /   RETURN":"LIBRARY STREET",red),s*10.285,2.246,-4.386,3.27,.86,-s*Math.PI/2);
  }
  print(placard("Central Books","THE PORT ALDER EXCHANGE"),0,2.18,-10.485,4.68,1.247);
  box(ocean,0,.652,-5.719,4.078,.995,.884);
  solid(0,-5.719,4.151,1.01,1.215);
  box(oak,0,1.18,-5.719,4.185,.11,1.02);
  for(let i=-12;i<=12;i++) box(walnut,i*.156,.644,-5.255,.073,.919,.059);
  print(placard("Book exchange","BORROW  /  SWAP  /  SHARE"),0,.754,-5.213,2.405,.641);
  featured(-.957,-5.445,1.237,.914);
  box(ink,1.37,1.382,-5.831,.11,.343,.111);
  box(ink,1.37,1.592,-5.831,.575,.351,.07);
  box("#91b9b1",1.37,1.61,-5.785,.504,.275,.032);
  // Table lamp and a stack of wrapped editions.
  shape("column",brass,1.85,1.509,-5.478,.041,.549,.041);
  shape("column",ocean,1.85,1.78,-5.478,.32,.214,.32);
  shape("light","#fff6ba",1.85,1.666,-5.478,.213,.021,.213);
  for(let i=0;i<4;i++) box(i%2 ? ocean:red,.767,1.26+i*.047,-5.5,.257,.044,.343);
}

function exchange(city:City) {
  const {box,shape,print,solid,featured,row}=furniture(city,cart.x,cart.z,true);
  box(ocean,0,.621,0,3.6,.782,.95);
  for(const s of [-1,1]) {
    box(ocean,s*1.73,1.421,0,.091,2.51,.102);
    box(ink,s*1.437,.206,0,.301,.203,.684);
    box(oak,s*1.17,1.26,.05,.11,.483,.65);
  }
  box(oak,0,1.041,0,3.76,.085,1.113);
  box(oak,0,1.474,-.221,2.38,.071,.548);
  row(0,1.086,.172,2.195);
  featured(0,-.116,1.512);
  box(ocean,0,2.28,0,3.61,.534,.176);
  print(placard("Little Library","RETURN BOOKS HERE",red),0,2.28,.102,2.14,.528);
  print(placard("Library Street","MARKET LOOP    /    7"),0,.668,.48,2.741,.647);
  for(let i=-6;i<=6;i++) box(i%2 ? red:cream,i*.313,2.647,0,.313,.157,2.018);
  shape("light","#fff1c3",0,2.55,.667,3.1,.052,.13);
  solid(0,0,3.76,1.11,2.39);
  solid(0,0,4.071,2.02,2.78,2.52);
  city.shade.pool(cart.x,cart.z,5.1);
}

export function bookshop(city:City,length:number,width:number) {
  const kit=furniture(city,books.x,books.z);
  room(city,kit,length,width);
  readingRoom(kit);
  exchange(city);
}
