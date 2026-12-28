import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {seeded} from "../plan";
import type {Skyline} from "./bayBuildings";
import type {Lamp} from "./bayLights";
import {model} from "../harbor/model";
import {surface,type Batch} from "./bayPavement";

// Project the roads and paving in metres onto the level part of the shelf.
// Quay Street and its moving traffic keep their own full 3D road surface.
const start=992,west=-960,depth=150,pitch=160,rows=8,cols=32;
const ground=.84;
const office=["#588094","#7e989d","#3b5968","#64838e","#899a98"];
const homes=["#c09b82","#c6b99e","#afb9b5","#ba7659","#b6ada0","#8197a2"];

export function bayBlocks(root:T.Group,landmarks:Batch,{building}:Skyline,lamp:Lamp){
  const rand=seeded(73809);
  const pick=(colors:string[])=>colors[Math.floor(rand()*colors.length)];
  const axis=start+rows*depth,east=west+cols*pitch;
  const width=rows*depth+48,length=cols*pitch+48;
  // Organise rooftop hardware and park crowns in four bands. A 10 m
  // feature at 2 km occupies about two pixels on a landscape phone.
  const bands=Array.from({length:4},()=>model());
  let b=bands[0];
  const trees=new T.IcosahedronGeometry(6.4).scale(1.16,1.15,1);
  const park:[number,number,string][]=[];
  function plant(d:number,u:number){
    const color=pick(["#3a6043","#567a3e","#50704b"]);
    park.push([d,u,color]);
    b.add(trees,color,[-d,7.3,-u]);
  }
  // Paired, terraced crowns anchor the business district. The spires
  // have separate sites inland, clear of the road and of other towers.
  function spire(d:number,u:number,tall:boolean){
    let y=building(d,u,ground,93,114,16,"#c3c8be",6);
    for(let i=0;i<5;i++){
      const width=52-i*5;
      y=building(d,u,y,width,width,tall ? 39:31,i%2 ? "#468892":"#337886",6);
      landmarks.box("#c9ddcf",[-d,y+.72,-u],width+.6,1.44,width+.6);
      y+=1.44;
    }
    landmarks.box("#d6e1df",[-d,y+12,-u],1.85,24,1.85);
    lamp(u,-d,y+24,"#ff4628",2);
  }
  function tower(d:number,u:number,centre:number){
    const main=rand()<centre*.69;
    const w=main ? 40+rand()*14:26+rand()*6,l=main ? 46+rand()*14:28+rand()*6;
    const h=3.5*Math.round(7+centre*(8+rand()*31));
    const wall=pick(main ? office:homes);
    const base=building(d,u,ground,110,111,10.5+Math.floor(rand()*3)*3.5,pick(homes));
    const x=d+rand()*36-18,z=u+rand()*34-17;
    const roof=building(x,z,base,w,l,h,wall,main ? 4.7:0);
    const cap=building(x,z,roof,w*.71,l*.69,main ? 12:7,wall,main ? 3:0);
    b.box("#667379",[-x,cap+1.65,-z],w*.43,3.3,l*.47);
    if(cap>115)lamp(z,-x,cap+3.5,"#ff4826",1.3);
    if(!main && rand()<.72){
      const side=z>u ? -1:1;
      building(d,u+side*42,base,87,18,14,pick(homes));
    }
  }
  function courtyard(d:number,u:number){
    const color=pick(homes);
    const h=3.5*(3+Math.floor(rand()*6));
    const length=68+rand()*40;
    const edge=rand()>.5 ? 1:-1;
    for(const side of [-1,1]){
      const x=d+side*42,z=u+edge*9;
      const top=building(x,z,ground,24,length,h+(side===1 ? 3.5:0),color);
      b.box("#767d7c",[-x,top+1.5,-z],13,3,17);
    }
    building(d,u-edge*46,ground,53,22,h*.74,pick(homes));
    plant(d+13,u);plant(d-9,u+edge*33);
  }
  function freight(d:number,u:number){
    const h=9+rand()*6;
    building(d-18,u,ground,74,111,h,pick(["#d3ceb8","#818e9b","#ae7862"]));
    for(const offset of [-18,0,18])
      b.box("#62828a",[-d+18-offset,ground+h+.65,-u],6,1.3,91);
    for(let i=0;i<6;i++)
      b.box(pick(["#ba6041","#557c78","#3c5d76","#e2ba75"]),[-d-42,2.6,37-i*15-u],10,3.6,6);
  }
  const asphalt=canvasMap(512,2048,c=>{
    const sx=c.canvas.width/width,sy=c.canvas.height/length;
    c.setTransform(-sx,0,0,-sy,(axis+24)*sx,(east+24)*sy);
    c.fillStyle="#666e70";c.fillRect(start-24,west-24,width,length);
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      b=bands[Math.floor(i/8)];
      const u=west+(i+.5)*pitch,d=start+(j+.5)*depth;
      const centre=Math.exp(-(((u-1520)/920)**2+((d-1550)/635)**2));
      const high=j===4 && (i===14 || i===15);
      const port=i>=25 && j<4;
      const garden=!high && !port && (i===11 && j<5 || i===19 && j<4 || rand()<.079);
      c.fillStyle="#a8a699";c.fillRect(d-68,u-73,136,146);
      c.fillStyle=garden ? "#577e4d":port ? "#868580":centre>.44 ? "#96978e":"#748767";
      c.fillRect(d-62,u-67,124,134);
      if(garden){
        c.fillStyle="#c3b696";c.fillRect(d-62,u-2,124,4);c.fillRect(d-2,u-67,4,134);
        for(let k=0;k<15;k++)plant(d+rand()*94-47,u+rand()*106-53);
      }else if(high)spire(d,u,i===14);
      else if(port)freight(d,u);
      else if(centre>.22 && rand()<.22+centre*.75)tower(d,u,centre);
      else courtyard(d,u);
      lamp(u-72,-d+69,7,"#ffcd84",1.08);
      if(i%3===0 || j%3===0)lamp(u,-d-68,7,"#ffe2af",1.12);
    }
    // The same tree locations remain as overhead canopy cover at range.
    for(const [d,u,color] of park){
      c.fillStyle=color;
      c.beginPath();c.arc(d,u,6.8,0,Math.PI*2);c.fill();
    }
    c.fillStyle="#cebc8b";
    for(let j=0;j<=rows;j++)for(let u=west+12;u<east;u+=16)
      c.fillRect(start+depth*j-.85,u,1.7,6);
    for(let i=0;i<=cols;i++)for(let d=start+11;d<axis;d+=15)
      c.fillRect(d,west+pitch*i-.85,6,1.7);
  });
  const plane=new T.PlaneGeometry(width,length).rotateX(-Math.PI/2);
  const roads=new T.Mesh(plane,new T.MeshStandardMaterial({map:asphalt,roughness:1,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  roads.position.set(-(start+axis)/2,ground,-(west+east)/2);
  roads.name="Gannet Bay • north shore streets";
  root.add(roads);
  const trim=bands.map(parts=>surface(root,parts));
  return (x:number,z:number)=>{
    for(let k=0;k<trim.length;k++){
      const u=west+(8*k+4)*pitch;
      trim[k].visible=Math.hypot(x+1592,z+u)<2000;
    }
  };
}
