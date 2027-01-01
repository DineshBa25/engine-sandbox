import {leaves} from "./vineLeaves";
import {buildCanvasMap} from "../../aircraft/geometry";
import {seeded} from "../plan";

type Brush=CanvasRenderingContext2D;

// Fit both edges and the ten enamel digits below the second row of leaves.
export const numberStrip={x:64,y:445,w:36,h:56};
function rowNumbers(c:Brush){
  const {x,y,w,h}=numberStrip;
  c.save();c.translate(x,y);
  c.fillStyle="#f3ebc8";c.fillRect(-2,-2,w*12+4,h+4);
  c.fillStyle="#254a43";
  for(const v of [2,h-5])c.fillRect(3,v,w*12-6,3);
  for(const u of [3,w*12-6]){
    c.fillRect(u,2,3,h-4);
    c.fillRect(u===3 ? 11:u-10,26,5,5);
  }
  c.textAlign="center";c.textBaseline="middle";c.font="bold 45px sans-serif";
  for(let i=0;i<10;i++)c.fillText(String(i),(i+1.5)*w,h*.54,32);
  c.fillStyle="#61354e";
  for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
    c.beginPath();c.arc(11*w+5+6*i+j*3,23+j*6,2.9,0,Math.PI*2);c.fill();
  }
  c.fillStyle="#56793a";c.beginPath();c.ellipse(11*w+14,17,6,2.7,-.45,0,Math.PI*2);c.fill();
  c.restore();
}

// Two 12 ft stretches of trained table grapes. Leave gaps below the
// fruiting wire and between shoots so that the next row shows through.
function* vine(c:Brush,rng:()=>number,leaf:ReturnType<typeof leaves>){
  function stroke(color:string,w:number,x:number,y:number,u:number,v:number){
    c.strokeStyle=color;c.lineWidth=w;
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  for(const h of [59,98,148])stroke("#585a44",1.45,0,h,512,h);
  c.lineCap="round";
  for(let j=0;j<3;j++){
    for(let i=0;i<26;i++){
      const x=20*i+rng()*11,tip=17+25*rng()+13*Math.sin(x/26);
      const bend=40*rng()-20;
      stroke("#877536",2.7,x,144,x+bend,tip);
      for(let n=0;n<8;n++){
        const f=(n+rng())/8;
        const shade=j===0 ? 0:2;
        const colour=shade+Math.floor((j===0 ? 2:6)*rng());
        leaf(c,colour,x+bend*f+rng()*18-9,144+(tip-144)*f,23+14*rng(),
          (n%2 ? -1:1)*(.18+1.57*rng()));
      }
    }
    yield;
  }
}

function mustard(c:Brush,rng:()=>number){
  for(let i=0;i<49;i++){
    const x=21+rng()*214,y=17+rng()*61+Math.pow(Math.abs(x-128)/107,3)*58,lean=rng()*31-16;
    c.strokeStyle=i%3 ? "#738533":"#455e2c";c.lineWidth=1.9;
    c.beginPath();c.moveTo(128+(x-128)*.72,257);c.quadraticCurveTo(x,y+44,x+lean,y);c.stroke();
    for(let k=0;k<5;k++){
      c.fillStyle=k%2 ? "#536523":"#829638";
      c.beginPath();c.ellipse(x+lean*.53,y+39+21*k,4.6,18,(k%2 ? .56:-.46),0,6.29);c.fill();
    }
    for(let k=0;k<12;k++){
      const u=x+lean+rng()*23-12,v=y+k*2.6;
      c.fillStyle=k%4 ? "#ffcc21":"#fff093";
      c.beginPath();c.arc(u,v,2.43+rng()*3,0,6.29);c.fill();
    }
  }
}

function board(c:Brush){
  c.fillStyle="#47263d";c.fillRect(0,0,512,256);
  c.strokeStyle="#e6c689";c.lineWidth=5;c.strokeRect(12,12,488,232);
  c.textAlign="center";c.fillStyle="#f4d58a";c.font="bold 29px sans-serif";
  c.fillText("A L D E R   R I D G E",303,62);
  c.fillStyle="#fff2cf";c.font="bold 77px serif";c.fillText("Vineyard",301,145,368);
  c.fillStyle="#f2dba8";c.fillRect(25,170,462,58);
  c.fillStyle="#381d36";c.font="bold 31px sans-serif";c.fillText("U-PICK    •    PARK HERE",256,210,440);
  c.fillStyle="#91b14d";
  c.beginPath();c.moveTo(85,72);c.quadraticCurveTo(36,71,36,32);c.quadraticCurveTo(72,32,85,72);
  c.moveTo(85,72);c.quadraticCurveTo(98,32,128,39);c.quadraticCurveTo(117,74,85,72);c.fill();
  for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
    const x=52+i*32+j*16,y=87+j*26;
    c.fillStyle="#ad94c4";c.beginPath();c.arc(x,y,14,0,6.29);c.fill();
    c.fillStyle="#eee1e8";c.beginPath();c.arc(x-4,y-5,4,0,6.29);c.fill();
  }
}

function warning(c:Brush){
  c.save();c.translate(128,128);c.rotate(Math.PI/4);
  c.fillStyle="#ffbb17";c.fillRect(-88,-88,176,176);
  c.lineWidth=5;c.strokeStyle="#211d15";c.strokeRect(-81,-81,162,162);c.restore();
  c.fillStyle="#151413";c.textAlign="center";c.font="bold 36px sans-serif";
  c.fillText("10%",136,174);
  c.translate(126,109);c.rotate(.286);
  c.fillRect(-57,-34,69,36);c.fillRect(-57,5,122,5);
  c.fillRect(17,-24,21,26);c.fillRect(37,-13,17,15);
  c.fillStyle="#ffbb17";c.fillRect(26,-21,9,8);
  c.fillStyle="#151413";
  for(const x of [-45,-28,23,45]){
    c.beginPath();c.arc(x,2,7,0,6.29);c.fill();
  }
}

export function* vineyardPaint(){
  const rng=seeded(9157);
  return yield* buildCanvasMap(2048,1024,function*(c){
    c.scale(2,2);
    const leaf=leaves(c);
    yield;
    for(let i=0;i<2;i++){
      c.save();c.translate(0,i*256);c.beginPath();c.rect(4,4,504,177);c.clip();
      yield* vine(c,rng,leaf);c.restore();
    }
    c.save();c.translate(512,0);c.beginPath();c.rect(4,4,248,248);c.clip();
    mustard(c,seeded(304119687));c.restore();yield;
    c.save();c.translate(768,0);warning(c);c.restore();
    c.save();c.translate(512,256);board(c);c.restore();
    rowNumbers(c);
  });
}
