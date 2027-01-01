import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {seeded,type obstacles,type Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {Lamp} from "./bayLights";
import {surface,type Batch} from "./bayPavement";
import type {FarmDetail} from "./farmDetail";
import {farmFinishes} from "./farmFinishes";
import {fieldRise} from "./farmGround";
import {sprays,type Tree} from "./foliage";
import {dryingShed,flowerBench,lamps,plotPoint} from "./lavenderLayout";

const iron="#323e3c",cedar="#945934",oak="#a87141",honey="#c18b54";
const tray={x:flowerBench.x+.065,y:flowerBench.y+.686,z:flowerBench.z-.996};
const sign=plotPoint(-7.82,9.96);
type Solids=ReturnType<typeof obstacles>;

export function flowerTrees(trees:Tree[],solids:Solids){
  for(const [u,v,h] of [[0,26,7.6],[-71.32,22.74,8.5],[-12,39.34,6.5],[13.5,13.7,8.2],
      [-110,12.4,11.8],[-110,20,9.4],[-110,32.7,12.5],[-110,40.1,9.6],[-110,47.6,10.4]]){
    const p=plotPoint(u,v);
    trees.push({...p,r:h*.41,h,turn:u+v,tint:u< -90 ? "#a5c983":"#ded481",alder:true});
    solids.add(p.x,p.z,.46,.46,p.y+h*.5,p.y-.15);
  }
  // Leave a window down the meadow to the mountain. Taller alders sit
  // behind the hives, with younger trees on the two near shoulders.
  for(const [x,z,h] of [[766,-1120,5.2],[770,-1118,6.6],[773,-1114,4.3],
      [781,-1112,7.9],[784,-1107,6.1],[788,-1109,4.8],[794,-1102,8.6],
      [797,-1105,6.4],[804,-1090,9.1],[807,-1082,7.2],[797,-1085,8.4],
      [785,-1094,6.5],[785,-1089,8.1],[789,-1087,5.9],[811,-1089,5.6]]){
    const y=fieldRise(x,z);
    trees.push({x,y,z,r:h*.411,h,turn:x*.64,tint:h>7 ? "#a7c395":"#d2d079",alder:true});
    solids.add(x,z,.38,.38,y+h*.5,y-.15);
  }
}

// The same painted sign faces both lanes. The longer board on the fascia
// faces the turning loop. Keep all three faces in a single texture draw.
function lettering(area:T.Group,b:Batch,light:Lighting,solids:Solids){
  const map=canvasMap(1024,256,c=>{
    c.fillStyle="#352946";
    c.fillRect(0,0,1024,256);
    c.strokeStyle="#e4c489";c.lineWidth=6;
    c.strokeRect(14,14,996,228);
    for(const s of [-1,1]){
      c.save();c.translate(512+s*422,214);
      for(let i=-1;i<=1;i++){
        c.save();c.rotate(i*.3);
        const h=i ? 136:185;
        c.strokeStyle="#acc693";c.lineWidth=5;c.beginPath();c.moveTo(0,0);c.lineTo(0,-h);c.stroke();
        for(let j=0;j<6;j++){
          c.fillStyle=j<3 ? "#e2c2ff":"#b095dc";
          c.beginPath();c.ellipse(j%2 ? -7:7,-h+11*j,7,15,j%2 ? -.65:.65,0,Math.PI*2);c.fill();
        }
        c.restore();
      }
      c.restore();
    }
    c.fillStyle=c.strokeStyle="#fff6d8";
    c.textAlign="center";c.font="bold 144px Georgia, serif";
    c.lineJoin="round";c.lineWidth=2.6;
    c.strokeText("Lavender Hill",512,174,727);
    c.fillText("Lavender Hill",512,174,727);
  });
  map.anisotropy=8;
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  function board(x:number,y:number,z:number,w:number,h:number,side:number){
    const a=pos.length/3;
    for(const j of [-1,1])for(const k of [-1,1]){
      pos.push(x,y+j*h*.5,z-side*k*w*.5);
      uv.push(.5+k*.5,.5+j*.5);
    }
    idx.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  const {x,y,z}=sign;
  b.box(iron,[x,y+2.056,z],.103,1.48,4.37);
  for(const s of [-1,1]){
    board(x+s*.065,y+2.056,z,4.28,1.412,s);
    b.box(cedar,[x,y+1.415,z+s*2.269],.198,3.05,.198);
    b.box(iron,[x,y+2.931,z+s*2.269],.237,.083,.237);
  }
  for(const h of [1.294,2.818])b.box(honey,[x,y+h,z],.16,.097,4.438);
  solids.add(x,z,.238,4.742,y+2.98);
  board(dryingShed.x+2.672,dryingShed.y+2.844,dryingShed.z,3.01,.725,1);
  const g=new T.BufferGeometry().setIndex(idx);
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false}));
  mesh.name="Lavender Hill / painted signs";
  area.add(mesh);
  mesh.material.onBeforeCompile=s=>{
    s.uniforms.dusk=light.lamps;
    s.fragmentShader="uniform float dusk;\n"+s.fragmentShader.replace("#include <map_fragment>",
      `#include <map_fragment>
        diffuseColor.rgb*=mix(vec3(.96),vec3(.78,.571,.385)*(.62+.31*vMapUv.y),dusk);`);
  };
  return mesh;
}

export function flowerSeat(p?:Pose):Encounter|undefined{
  const {x,y,z}=flowerBench,name="Lavender Hill";
  if(!p || p.x<x || p.x-x>1.92 || Math.abs(p.z-z)>1.24 || Math.abs(p.height-y-.09)>.25)return;
  return {x,z,name,line:"Hilltop",action:"Sit on bench",reply:"",
    place:{name,stool:flowerBench,heading:Math.PI,pitch:.036,picnic:true,cup:tray}};
}

export function flowerWalk(area:T.Group,light:Lighting,solids:Solids,leaves:T.Material,lamp:Lamp,detail?:FarmDetail){
  const b=model(),border=sprays(),random=seeded(43060);
  const signs=lettering(area,b,light,solids);
  for(const {x,y,z,h} of lamps){
    const a=y+h;
    if(h>2){
      b.box(iron,[x,a+.416,z],.026,.523,.026);
      b.box(iron,[x-.293,a+.619,z],.63,.048,.049);
    }else{
      b.box(cedar,[x,y+h/2-.136,z],.158,h-.038,.158);
      b.box(iron,[x,a-.182,z],.183,.064,.183);
      solids.add(x,z,.222,.222,a+.224);
    }
    b.box(iron,[x,a-.138,z],.272,.056,.272);
    b.box("#ffd688",[x,a,z],.194,.222,.194);
    b.box(iron,[x,a+.109,z],.248,.022,.248);
    for(const i of [-1,1])for(const j of [-1,1])
      b.box(iron,[x+i*.099,a,z+j*.099],.016,.23,.016);
    b.addOwned(new T.CylinderGeometry(.047,.246,.136,4).rotateY(Math.PI/4),iron,[x,a+.176,z]);
    lamp(-z,x+.099,a,"#ffdb90",.58);
  }
  const {x,y,z}=flowerBench;
  for(let i=0;i<6;i++){
    b.box(i%3 ? honey:oak,[x+(i-2.5)*.092,y+.438,z],.085,.048,2.17);
    b.box(i%3 ? oak:honey,[x-.226-i*.014,y+.535+i*.087,z],.052,.078,2.17);
  }
  for(const s of [-1,1]){
    const v=z+s*.85;
    for(const d of [-1,1]){
      const u=x+d*.203,base=fieldRise(u,v)-.171;
      b.box(iron,[u,(base+y+.38)/2,v],.088,y+.38-base,.094);
      b.box("#95816b",[u,base+.07,v],.195,.14,.205);
    }
    b.box(iron,[x,y+.375,v],.58,.075,.095);
    b.span(iron,[x-.252,y+.326,v],[x-.376,y+.992,v],.085);
    b.box(iron,[x+.188,y+.544,v],.047,.285,.05);
    b.box(iron,[x-.043,y+.651,v],.556,.049,.06);
  }
  b.box(honey,[tray.x,tray.y-.021,tray.z],.482,.042,.402);
  solids.add(x-.038,z,.668,2.18,y+.994);
  // Plant out the tree wells and edging while leaving the gate and turning path clear.
  for(const [u,v,r] of [[0,26,2.42],[-71.32,22.74,.84],[-7.82,9.96,1.97],[13.5,13.7,1.77]]){
    for(let j=0;j<89;j++){
      const a=2.4*j,d=r*Math.sqrt(random()),p=plotPoint(u+d*Math.sin(a),v+d*Math.cos(a));
      border.tuft(j%3 ? 4:5,p.x,p.y-.038,p.z,.72,.37+random()*.37,a,j%3 ? "#e8efc1":"#fff4cf",2);
    }
  }
  // Clover and fine grass trace the gravel. Leave the compacted middle
  // bare, with short breaks where feet turn into the planting aisles.
  for(const s of [-1,1]){
    for(let i=0;i<217;i++){
      const u=-19.36-i*.218;
      if(Math.sin(u*.735+s)+random()*.76<-.51)continue;
      const v=22+s*(1.12+.53*random());
      const p=plotPoint(u,v),bloom=random()<.18;
      border.tuft(bloom ? 5:4,p.x,p.y-.031,p.z,.33+.22*random(),
        (bloom ? .23:.138)+random()*.132,random()*3.14,bloom ? "#faeece":"#eae7af",2);
    }
  }
  for(let i=0;i<72;i++){
    const p=plotPoint(-22.43+.27*random(),24.87+i*.467);
    border.tuft(i%5 ? 4:5,p.x,p.y-.034,p.z,.59,.15+.19*random(),random()*3.14,"#f8f4d9",2);
  }
  const wood=surface(area,b);
  wood.name="Lavender Hill / path lanterns and bench";
  farmFinishes(wood,light);
  detail?.(wood,area,0,4);
  const plants=new T.Mesh(border.finish(),leaves);
  plants.name="Lavender Hill / island flowers";
  area.add(plants);
  detail?.(plants,area,.15,4);
  return (a:number,d:number)=>{
    signs.visible=(a-sign.x)**2+(d-sign.z)**2<260**2;
  };
}
