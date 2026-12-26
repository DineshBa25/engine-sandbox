import * as T from "three";
import type {LobbyPrints} from "../salonArt";
import {seeded} from "../../plan";

type Brush=CanvasRenderingContext2D;
type XY=[number,number];
const w=3200,h=448;
const gold="#e9b66d";
function sky(c:Brush,top:string,light:string,bottom:string){
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,top);
  g.addColorStop(.71,light);
  g.addColorStop(1,bottom);
  c.fillStyle=g;
  c.fillRect(0,0,w,h);
}
function path(c:Brush,points:XY[],color:string,weight=0) {
  c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  if(weight){
    c.strokeStyle=color;
    c.lineWidth=weight;
    c.stroke();
  } else {
    c.fillStyle=color;
    c.fill();
  }
}
function ellipse(c:Brush,x:number,y:number,a:number,b:number,paint:string,stroke=0,tilt=0){
  c.beginPath();
  c.ellipse(x,y,a,b,tilt,0,Math.PI*2);
  if(stroke){c.strokeStyle=paint;c.lineWidth=stroke;c.stroke();}
  else {c.fillStyle=paint;c.fill();}
}

function metropolis(c:Brush) {
  const random=seeded(328),ink="#251e29";
  sky(c,"#231e2c","#b45638","#854635");
  for(let i=0;i<42;i++){
    const a=i*.276;
    path(c,[[1600,264],[1600+6400*Math.cos(a),264+6400*Math.sin(a)],
      [1600+6400*Math.cos(a+.121),264+6400*Math.sin(a+.121)]],"#ffb96227");
  }
  for(const r of [229,216,202,173,166,154])ellipse(c,1600,263,r,r,"#ffdc85",r===154 ? 0:3);
  for(let row=0;row<3;row++) {
    const tone=["#a05839","#713731",ink][row];
    for(let x=0;x<w;){
      const l=32+random()*103,y=65+random()*138+row*69;
      c.fillStyle=tone;
      c.fillRect(x,y,l,h-y);
      const ledge=x+l*.19;
      if(random()>.51) {
        c.fillRect(ledge,y-18,.62*l,21);
        c.fillRect(x+l*.46,y-42,l*.08,31);
      }
      c.fillStyle="#f8bf695e";c.fillRect(x,y,4,h-y);
      c.fillStyle="#ffda7f";
      for(let k=x+12;k<x+l-5;k+=13)
        for(let j=y+8;j<366;j+=15)if(random()<.32)c.fillRect(k,j,4,8);
      x+=l;
    }
  }
  for(const x of [319,924,1600,2280,2900]) {
    const top=x===1600 ? 19:56;
    path(c,[[x,top],[x,215]],ink,6);
    for(let j=0;j<6;j++){
      const r=13+j*14,y=top+26+j*26;
      c.fillStyle=ink;c.fillRect(x-r,y,r*2,h-y);
      path(c,[[x-r,y],[x,y-15],[x+r,y]],ink);
      path(c,[[x-r,y],[x,y-15],[x+r,y]],gold,3);
      for(const sign of [-1,1])path(c,[[x+sign*(r-3),y],[x+sign*(r-3),381]],gold,4);
    }
    for(let j=-3;j<=3;j++)path(c,[[x+j*13,top+58+Math.abs(j)*23],[x+j*13,354]],"#f4ce78",5);
  }
  c.fillStyle="#362229";c.fillRect(0,366,w,89);
  for(let i=0;i<680;i++){
    c.fillStyle=i%3 ? "#e7994c":"#ffdc8b";
    c.fillRect(random()*w,370+random()*74,random()*69,1+2*random());
  }
}

function starChart(c:Brush) {
  const random=seeded(92);
  sky(c,"#07152d","#265372","#0c203d");
  for(let i=0;i<1820;i++){
    const x=w*random(),y=random()*h,r=.38+1.94*random();
    if(i%17===0) {
      path(c,[[x-11,y],[x+11,y]],"#bbffff",1.7);
      path(c,[[x,y-9],[x,y+9]],"#bbffff",1.7);
    }
    ellipse(c,x,y,r,r,"#cbf7ff");
  }
  for(let i=0;i<5;i++){
    const x=320+640*i,y=219,r=[71,114,87,116,79][i];
    for(let j=0;j<7;j++){
      const a=92+j*39;
      ellipse(c,x,y,a,a*.72,"#93d4f88c",1.27,i*.91);
    }
    for(let j=0;j<80;j++){
      const angle=j*Math.PI/40;
      const at=(d:number):XY=>[x+d*Math.cos(angle),y+d*Math.sin(angle)];
      path(c,[at(191),at(j%5 ? 199:208)],"#ffc582",2);
    }
    const tint=["#57b2c8","#e3a584","#73adc9","#bf94c2","#e4b16b"][i];
    const grad=c.createRadialGradient(x-r*.44,y-r*.65,1,x,y,1.12*r);
    grad.addColorStop(0,"#fff1d4");grad.addColorStop(.5,tint);grad.addColorStop(1,"#0a132b");
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=grad;c.fill();
    c.save();c.clip();
    for(let j=0;j<84;j++){
      const t=y-r+random()*2*r;
      ellipse(c,x,t,r*1.426,21,j%2 ? "#10111d26":"#ffefde28",random()*5+.19,-.24);
    }
    c.restore();
    if(i%2)for(let j=0;j<13;j++)ellipse(c,x,y,r*1.3+j*4,18+j*1.2,"#f4dca7bb",2,-.243);
    else ellipse(c,x+124,y-101,18,18,"#f7d6a9");
    const at=(j:number):XY=>[x-261+j*42,y+115*Math.sin(i+j*2.62)];
    for(let j=0;j<13;j++){
      const a=at(j);
      if(Math.abs(a[0]-x)<176)continue;
      ellipse(c,...a,6,6,"#fcd68e");
      if(Math.abs(at(j+1)[0]-x)>175)path(c,[a,at(j+1)],"#e4be7c",2);
    }
  }
}

function orchard(c:Brush) {
  const random=seeded(379);
  sky(c,"#e28d71","#ffe4aa","#d39d69");
  ellipse(c,1690,155,99,99,"#ad3425");
  for(let j=0;j<3;j++){
    const ridge:XY[]=[[0,h]];
    for(let i=0;i<=320;i++) {
      const y=201+64*j+32*Math.sin(.13*i+j*2.25)+59*Math.cos(i*.047+j*4)+12*random();
      ridge.push([10*i,y]);
    }
    ridge.push([w,h]);
    path(c,ridge,["#a4725e","#64585a","#2c434a"][j]);
  }
  for(let i=0;i<60;i++)ellipse(c,random()*w,132+random()*282,25+random()*231,random()*8,"#ffffd338");
  for(const x of [954,2249]) {
    path(c,[[x,57],[x,313]],"#332934",7);
    for(let j=0;j<4;j++){
      const y=79+j*52,r=47+j*16;
      c.fillStyle="#4a292d";c.fillRect(x-r*.59,y+27,r*1.18,54);
      for(let k=-2;k<3;k++){c.fillStyle="#f5c888";c.fillRect(x+k*13-3,y+39,6,17);}
      path(c,[[x-r,y+26],[x-r*.58,y+19],[x,y],[x+r*.58,y+19],[x+r,y+26],[x+r*.66,y+33],[x-r*.66,y+33]],"#211e27");
    }
  }
  for(const x of [0,750,1320,1855,2450,3199]) {
    const s=x<1600 ? 1:-1;
    for(let i=0;i<12;i++) {
      const end:XY=[x+s*(29+random()*455),random()*137-21];
      path(c,[[x,395],[x+s*55,160],end],"#47222b",16-i);
      for(let j=0;j<63;j++){
        const a=random()*6.283,r=random()*83;
        ellipse(c,end[0]+Math.sin(a)*r*1.65,end[1]+Math.cos(a)*r,3+random()*14,4+random()*9,
          ["#ffddd1","#c64251","#f4807d","#ffeee3","#962f44"][j%5],0,a);
      }
    }
  }
  for(let i=0;i<490;i++)ellipse(c,w*random(),h*random(),6,2.67,"#ffcdcaaa",0,random()*6);
}

function sound(c:Brush) {
  const rand=seeded(477),navy="#092437",sea="#175163";
  sky(c,"#255170","#ffc688","#ce635b");
  for(let i=0;i<80;i++) {
    const x=w*rand(),y=172*rand();
    path(c,[[x-113,y+15],[x+16,y-15],[x+146,y-21],[x+5,y-5]],"#ffdbad33");
  }
  ellipse(c,2244,165,118,118,"#ffeab5");
  for(let j=0;j<3;j++){
    const p:XY[]=[[0,h]];
    for(let x=0;x<=w;x+=16){
      const y=168+51*j+(67-14*j)*Math.sin(x*.008+4*j)+24*Math.sin(x*.02)+rand()*14;
      p.push([x,y]);
    }
    path(c,[...p,[w,h]],["#b57a74","#715b68","#254159"][j]);
  }
  for(let i=0;i<31;i++){
    const x=rand()*w,y=28+rand()*78;
    path(c,[[x-16,y-2],[x-8,y],[x,y+6],[x+7,y-1],[x+17,y-5]],navy,3);
  }
  c.fillStyle=sea;c.fillRect(0,296,w,h);
  for(let i=0;i<1080;i++){
    const x=w*rand(),y=296+154*rand();
    c.fillStyle=Math.abs(x-2244)<(y-244)*rand()+55 ? "#ffbf82":"#5498a4";
    c.fillRect(x,y,8+rand()*68,1+rand()*3);
  }
  for(const [x,y,s] of [[125,365,.77],[368,389,1],[570,328,.39],[798,353,.55],[1166,399,1.19],
    [1919,348,.48],[2181,403,.82],[2442,345,.47],[2678,323,.3],[2896,395,1.25],[3100,351,.66]]){
    c.save();c.translate(x,y);c.scale(s,s);
    path(c,[[-113,0],[83,0],[61,23],[-66,23]],navy);
    path(c,[[-99,5],[79,5]],gold,5);
    path(c,[[5,0],[5,-233]],navy,5);
    path(c,[[2,-226],[55,-211],[2,-204]],"#f76547");
    path(c,[[0,-214],[-10,-114],[-43,-47],[-100,-15],[0,-15]],"#ffeaba");
    path(c,[[14,-199],[82,-107],[126,-18],[14,-18]],"#fff7d6");
    path(c,[[15,-123],[78,-103],[105,-60],[15,-77]],"#ef825c");
    c.restore();
  }
  path(c,[[1304,372],[1450,320],[1513,256],[1701,240],[1889,368]],navy);
  for(let i=0;i<36;i++) {
    const x=1415+385*rand(),y=319+(rand()-.3)*69;
    path(c,[[x-47,y],[x+6,y-47],[x+30,y]],"#123443");
  }
  path(c,[[1547,277],[1580,98],[1620,98],[1651,277]],"#fceacc");
  for(const y of [123,201]) {
    const r=19+(y-98)*.18;
    path(c,[[1600-r,y],[1600+r,y],[1606+r,y+38],[1594-r,y+38]],"#d04d3d");
  }
  c.fillStyle=navy;
  c.fillRect(1590,228,20,51);c.fillRect(1560,94,80,11);c.fillRect(1572,51,56,45);
  path(c,[[1558,54],[1600,20],[1642,54]],navy);
  for(const s of [-1,1])path(c,[[1600,72],[1600+s*684,23],[1600+s*718,159]],"#ffe79451");
  ellipse(c,1600,74,19,19,"#fff3c6");
  for(let i=0;i<8;i++){
    const p:XY[]=[];
    for(let x=0;x<=w;x+=13)p.push([x,383+i*11+Math.sin(x*.039+i*.6)*9+13*Math.sin(x*.019)]);
    path(c,p,i===2 ? gold:i%3 ? navy:"#4d99a2",7);
  }
}

// Continuous painted frieze cut into five panels. One texture and one
// draw for the entire wall, shared between both halves of a hotel.
export function panorama(style:number,print:LobbyPrints) {
  const map=print("panorama/"+style,w,h,[metropolis,sound,orchard,starChart][style]);
  const points:number[]=[],uv:number[]=[],idx:number[]=[];
  for(let j=0;j<5;j++){
    const z=3.35+j*5.58;
    for(const dy of [-1,1])for(const dz of [-1,1]) {
      points.push(19.246,2.195+dy*1.38,z+dz*2.174);
      uv.push((j+(dz+1)*.496+.004)/5,(dy+1)*.494+.006);
    }
    const a=j*4;
    idx.push(a,a+1,a+3,a,a+3,a+2);
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(idx);
  geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const wall=new T.Mesh(geo,new T.MeshBasicMaterial({map}));
  wall.name="Arrival frieze";
  return wall;
}
