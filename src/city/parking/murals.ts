import {seeded} from "../plan";

const districts=[
  ["HARBOR", "#f38955","#ffdc9a","#1b7580","#102e42"],
  ["CANOPY", "#7db499","#ffeeaa","#428466","#143f37"],
  ["MIDTOWN", "#7d79a5","#f8b067","#5b4776","#202643"],
  ["HEADLAND", "#f6b54b","#fff4be","#c36c3e","#75392e"],
  ["SUMMIT", "#91bfd7","#f6d6bd","#45759c","#1c3b59"],
  ["OLD TOWN", "#e48883","#ffe3ae","#a34350","#442438"],
  ["INLET", "#73c8ca","#fff4bf","#167382","#15404b"],
  ["NORTH RIDGE", "#c2c273","#ffe59d","#678053","#2f493b"],
  ["AFTER DARK", "#52659a","#ff9766","#46527e","#121e3a"],
  ["TWILIGHT", "#433675","#f38c6d","#763462","#241838"],
  ["POLAR ICE", "#169cbb","#ffe7c7","#4666a2","#213458"],
  ["AURORA", "#103050","#89ffd8","#1e837b","#081c37"],
];

// Each basement gets a distinct screen print. The same tile also goes
// above both ramps so the floor can be recognized from either direction.
export const zone=(n:number)=>districts[n-1]??districts[0];

export function paintMural(c:CanvasRenderingContext2D,n:number,above=false){
  const [title,sky,glow,middle,ink]=zone(n);
  const random=seeded(500+n*3);
  const scene=n%3;
  c.beginPath();
  c.rect(0,0,384,96);
  c.clip();
  const wash=c.createLinearGradient(0,0,0,76);
  wash.addColorStop(0,sky);
  wash.addColorStop(1,glow);
  c.fillStyle=wash;c.fillRect(0,0,384,96);
  if(n===12){
    for(let x=104;x<384;x++){
      const h=17+Math.sin(x*.059)*9+3*Math.sin(x*.3);
      const curtain=c.createLinearGradient(0,h,0,h+23);
      curtain.addColorStop(0,"#67fbb800");
      curtain.addColorStop(.74,"#9bffe3aa");
      curtain.addColorStop(1,"#7af2b900");
      c.fillStyle=curtain;c.fillRect(x,h,1,23);
    }
  }
  const sun=236+random()*94;
  c.fillStyle=glow;c.beginPath();c.arc(sun,36,24,0,2*Math.PI);c.fill();
  for(let j=0;j<46;j++)c.fillRect(117+random()*258,6+random()*35,random()*(scene===0 ? 1.5:16)+1,1.1);
  for(const layer of [0,1]){
    c.fillStyle=layer ? ink:middle;
    c.beginPath();c.moveTo(92,97);
    for(let x=92;x<411;x+=scene===2 ? 24:35)c.lineTo(x,26+layer*21+random()*29);
    c.lineTo(411,98);c.fill();
  }
  if(scene===0){
    for(let i=0;i<22;i++){
      const x=116+i*12,y=25+random()*39;
      c.fillStyle=ink;
      c.fillRect(x,y,14,85-y);
      c.fillRect(x+2,y-3,9,5);
      c.fillStyle=glow;
      for(let j=0;j<5;j++)c.fillRect(x+2+Math.floor(random()*3)*3,y+3+random()*23,1.6,1.4);
    }
    c.fillStyle=ink;
    c.fillRect(276,12,3,51);
    c.fillRect(277,4,1,11);
    c.beginPath();c.ellipse(277,19,13,3.3,0,0,Math.PI*2);c.fill();
    c.fillStyle=glow;c.fillRect(267,18,21,1.2);
  } else if(scene===2){
    for(let i=0;i<30;i++){
      const x=106+random()*280,h=8+random()*49;
      c.fillStyle=ink;c.beginPath();c.moveTo(x,79-h);
      for(const d of [1,-1])for(const j of d>0 ? [1,2,3]:[3,2,1]) {
        const y=79-h+j*.32*h;
        c.lineTo(x+d*h*.139,y);
        c.lineTo(x+d*h*.055,y);
      }
      c.fill();
    }
  } else {
    c.fillStyle=ivory;
    c.beginPath();c.moveTo(316,58);c.lineTo(328,58);c.lineTo(325,22);c.lineTo(319,22);c.fill();
    c.fillStyle=ink;
    c.fillRect(316,18,12,8);c.fillRect(313,24,18,2);
    c.beginPath();c.moveTo(312,18);c.lineTo(322,10);c.lineTo(332,18);c.fill();
    c.fillStyle=sky;c.fillRect(318,36,8,6);
    c.fillStyle=glow;c.fillRect(318,20,8,3);
  }
  c.fillStyle=middle;c.fillRect(88,72,300,24);
  for(let j=0;j<81;j++){
    c.fillStyle=j%4===0 ? glow:ink;c.fillRect(123+259*random(),73+random()*22,random()*17+2,1.2);
  }
  c.fillStyle=ink;c.beginPath();c.moveTo(0,0);c.lineTo(168,0);c.lineTo(127,96);c.lineTo(0,96);c.fill();
  c.fillStyle=ivory;c.textAlign="left";c.font="900 56px sans-serif";c.fillText((above ? "L":"B")+n,16,59);
  c.fillStyle=glow;c.font="bold 13px sans-serif";c.fillText(title,19,79,109);
}
const ivory="#fff3d5";
