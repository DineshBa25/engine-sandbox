import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {seeded} from "../plan";
import type {Address} from "./addresses";
import type {Layout} from "./layout";
import type {Kit} from "./kit";
import {slabs} from "./stairs";

// Independent of the repeating parquet UVs. Bake the window light, pendant
// pools and contact shadows once at arrival rather than adding shadow lights.
function floorLight({w,d,floor,bays,walls,seed}:Layout){
  const size=768,u=size/(2*w),v=size/(2*d);
  return canvasMap(size,size,c=>{
    c.fillStyle=floor.roof ? "#faf4ed":"#c9c7ca";
    c.fillRect(0,0,size,size);
    c.translate(size/2,size/2);
    c.scale(u,v);
    if(!floor.roof){
      const n=Math.max(1,Math.round(d/1.95));
      for(let i=0;i<n;i++){
        const z=(2*i+1-n)*d/n,r=Math.min(w,3.45);
        const light=c.createRadialGradient(0,z,0,0,z,r);
        light.addColorStop(0,"#fff8dbe5");light.addColorStop(1,"#ffe2b900");
        c.fillStyle=light;c.fillRect(-r,z-r,2*r,2*r);
      }
      if(!floor.attic && ["house","studio","loft","library","hotel","gallery"].includes(floor.use)){
        c.save();
        if(seed%2)c.scale(-1,1);
        c.transform(1,-.38,0,1,0,-.38*w);
        const reach=Math.min(w*.84,4.2);
        const light=c.createLinearGradient(-w,0,-w+reach,0);
        light.addColorStop(0,"#fff7dfed");light.addColorStop(1,"#ffe2b91f");
        c.fillStyle=light;
        const span=d/Math.ceil(d/(1.44+seed%4*.22));
        for(let z=-d;z<d-.01;z+=span)c.fillRect(-w+.02,z+.091,reach,span-.182);
        c.restore();
      }
    }
    c.shadowColor="#150f09b5";
    c.shadowBlur=Math.min(34,.45*u);
    c.fillStyle="#2019095c";
    for(const b of [...bays,...walls]){
      const s="kind" in b ? .83:1.12;
      c.fillRect(b.x-b.w*s/2,b.z-b.d*s/2,b.w*s,b.d*s);
    }
    c.strokeStyle="#1a1310ab";c.lineWidth=.16;
    c.strokeRect(-w,-d,2*w,2*d);
  });
}

export function flooring(k:Kit,l:Layout){
  const {seed,w,d,floor:{use,roof},palette:{wood}}=l;
  const modern=use==="house" && l.style===3 && !l.stair?.upper;
  const timber=roof||!modern && ["house","villa","loft","library","cabin","books","coffee","hotel","gallery"].includes(use);
  const stain=use==="house" ? ["#875339","#b28558","#a56e44","#654b38","#774839"][l.style??0]:wood;
  const rand=seeded(1+seed%2147483645);
  const map=canvasMap(768,768,c=>{
    c.fillStyle=timber ? "#30201c":"#535454";c.fillRect(0,0,768,768);
    const span=timber ? 48:192;
    for(let j=0;j<768;j+=span){
      for(let i=timber ? -(j/48%3)*128:0;i<768;i+=timber ? 384:192){
        c.fillStyle=timber ? stain:modern ? "#a09b92":"#aaab9f";
        const width=timber ? 382:190;
        c.fillRect(i,j,width,span-2);
        c.fillStyle="rgba(255,222,169,"+rand()*.28+")";
        c.fillRect(i,j,width,span-2);
        for(let n=0;n<(timber ? 70:640);n++){
          const a=i+rand()*width,b=j+rand()*span;
          c.fillStyle=rand()<.5 ? "#120a0014":"#fff1c718";
          c.fillRect(a,b,Math.min(i+width-a,rand()*(timber ? 155:4)),rand()*2);
        }
      }
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  if(use==="house" && (l.style===1 || l.style===4))map.rotation=Math.PI/2;
  map.repeat.set(w/1.9,d/1.9);
  const material=new T.MeshBasicMaterial({map,lightMap:floorLight(l),lightMapIntensity:Math.PI});
  const panels=l.stair?.upper ? slabs(l):[{x:0,z:0,w:2*w,d:2*d}];
  for(const panel of panels){
    const g=new T.PlaneGeometry(panel.w,panel.d).rotateX(-Math.PI/2);
    const {uv,position}=g.attributes;
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+(position.getX(i)+panel.x)/(2*w),.5-(position.getZ(i)+panel.z)/(2*d));
    const slab=new T.Mesh(g,material);
    slab.name="Interior / flooring";
    k.attach(slab,panel.x,.004,panel.z);
  }
}

export function artwork(k:Kit,l:Layout,a:Address){
  const {seed,w,d,palette:{ink,gold,rust,stone,wood},floor}=l;
  const random=seeded(1+seed%2147483645);
  const width=Math.min(w*1.17,Math.max(2.64,floor.height*1.02),6.4);
  const y=Math.min(2.75,floor.height*.58);
  const map=canvasMap(1024,512,c=>{
    const skyline=seed%3;
    c.fillStyle=stone;c.fillRect(0,0,1024,512);
    c.fillStyle=rust;
    c.beginPath();c.arc(177+random()*664,123+random()*112,65+random()*57,0,Math.PI*2);c.fill();
    if(skyline===1){
      // A different cut-paper composition for each collection.
      for(let j=0;j<8;j++){
        const x=89+j*122,h=70+random()*240;
        c.fillStyle=[ink,wood,gold,rust][j%4];
        c.beginPath();c.arc(x,434-h,70,Math.PI,2*Math.PI);c.fill();
        c.fillRect(x-70,434-h,140,h);
        c.fillStyle=stone;
        for(let i=0;i<4;i++)c.fillRect(x-42+i*23,437-h,3,h-26);
      }
      c.fillStyle=ink;c.fillRect(0,426,1024,86);
    }else for(let j=0;j<4;j++){
      c.fillStyle=[gold,rust,wood,ink][j];
      c.beginPath();c.moveTo(0,512);
      for(let x=0;x<=1056;x+=32){
        const h=186+j*72+Math.sin(x/128+j*1.93)*54+random()*41;
        if(skyline===2){c.lineTo(x,h);c.lineTo(x+32,h);}
        else c.lineTo(x,h);
      }
      c.lineTo(1024,512);c.fill();
      if(skyline===2 && j===2){
        c.fillStyle=stone;
        for(let i=0;i<160;i++)c.fillRect(8+Math.floor(random()*64)*16,372+Math.floor(random()*5)*12,5,7);
      }
    }
    c.fillStyle=stone;
    c.font="bold 28px monospace";
    c.fillText(a.name.toUpperCase(),48,479,654);
    c.fillStyle=gold;
    c.textAlign="right";
    c.fillText(String(seed%100000).padStart(5,"0")+"  /  ALDER",985,479);
  });
  k.box(ink,0,y,-d+.047,width+.14,width/2+.14,.108);
  k.box(gold,0,y,-d+.111,width+.048,width/2+.048,.022);
  k.attach(new T.Mesh(new T.PlaneGeometry(width,width/2),new T.MeshBasicMaterial({map})),0,y,-d+.125);
  k.box(wood,0,y+width*.25+.155,-d+.141,width*.64,.054,.223);
  k.lit("#ffebbf",0,y+width*.25+.122,-d+.181,width*.61,.02,.108);
}

export function floorPlate(k:Kit,l:Layout,a:Address,x:number){
  const {d,floor,palette:{ink,gold,stone}}=l;
  const i=a.levels.indexOf(floor);
  const level=floor.attic ? "A":i ? String(i).padStart(2,"0"):"G";
  const map=canvasMap(256,384,c=>{
    c.fillStyle=ink;c.fillRect(0,0,256,384);
    c.textAlign="center";c.fillStyle=gold;
    c.font="bold 29px monospace";c.fillText("LEVEL",128,54);
    c.fillStyle=stone;c.font="bold 133px monospace";c.fillText(level,128,199);
    c.font="bold 23px monospace";c.fillText(floor.title.toUpperCase(),128,250,218);
    c.fillStyle=gold;c.fillRect(26,279,204,3);
    c.font="bold 24px monospace";c.fillText(a.number.toUpperCase(),128,340,215);
  });
  k.box(gold,x,1.55,d-.093,.489,.715,.098);
  k.attach(new T.Mesh(new T.PlaneGeometry(.432,.648),new T.MeshBasicMaterial({map})),x,1.55,d-.146,Math.PI);
}
