import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {seeded} from "../../plan";
import {upper as y} from "../floors";
import {brass,ink,white,type House} from "../houseKit";
import type {Builder} from "../interiors/decor";

// A screen-printed souvenir of the climb from the lake to the summit.
function summit(c:CanvasRenderingContext2D){
  const cream="#ffeabd",orange="#d34420",pine="#143939",blue="#217577";
  const rng=seeded(312);
  function disc(x:number,y:number,r:number,col:string){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  }
  function shape(col:string,...p:number[]){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fillStyle=col;c.fill();
  }
  c.fillStyle=cream;c.fillRect(0,0,1408,704);
  c.save();c.beginPath();c.rect(24,24,1360,656);c.clip();
  disc(1050,245,162,orange);
  shape("#7caf9f",0,380,273,272,407,318,688,206,841,301,922,256,1233,368,1408,188,1408,740,0,740);
  shape(blue,0,476,414,343,548,377,844,188,1124,392,1242,331,1408,241,1408,740,0,740);
  shape(cream,692,285,844,188,1007,307,878,238,902,274,808,228,816,259,793,249);
  shape(pine,0,446,334,410,734,476,1192,411,1408,315,1408,710,0,710);
  for(let i=0;i<180;i++){
    const x=rng()*1420,base=x<940 ? 428+45*Math.sin((x-400)/220):455-.28*(x-926);
    const h=(x>1180 ? 250:66)*rng()+20;
    shape(pine,x-h*.22,base+25,x,base-h,x+h*.23,base+25);
  }
  c.beginPath();c.moveTo(113,700);c.bezierCurveTo(782,564,1468,432,641,402);
  c.bezierCurveTo(1251,403,1407,490,993,700);c.fillStyle="#c79561";c.fill();
  c.beginPath();c.moveTo(-14,700);c.bezierCurveTo(722,558,1484,439,628,402);
  c.bezierCurveTo(1205,421,1104,501,74,701);c.fillStyle=cream;c.fill();
  c.beginPath();c.moveTo(994,700);c.bezierCurveTo(1247,545,1187,473,1087,450);
  c.bezierCurveTo(1244,479,1313,545,1096,700);c.fillStyle=cream;c.fill();
  for(let j=0;j<7;j++){
    const u=1029+j*14,v=677-j*28;
    shape(orange,u-35,v,u+54,v,u+69,v-17,u-4,v-17);
  }
  c.save();c.translate(687,512);c.rotate(-.105);
  for(const u of [-214,214]){
    disc(u,40,67,pine);disc(u,40,44,cream);disc(u,40,34,pine);disc(u,40,16,"#af9e7f");
  }
  shape("#182c31",-342,10,-297,-28,204,-46,333,-11,340,31,16,62,-330,60);
  shape(orange,-351,21,-337,-7,-280,-49,-92,-56,-7,-107,134,-115,231,-64,327,-42,351,11,278,24,248,-11,192,-13,144,34,-136,46,-165,1,-215,-15,-257,3,-290,43,-342,43);
  shape(pine,-59,-56,10,-96,81,-97,41,-61);
  shape(blue,65,-61,98,-98,134,-100,213,-65);
  shape(cream,-309,-38,133,-48,309,-38,24,-36);
  for(const u of [-214,214]){
    disc(u,40,56,pine);disc(u,40,36,cream);disc(u,40,27,pine);disc(u,40,12,"#af9e7f");
  }
  disc(-68,3,39,cream);
  c.fillStyle=pine;c.font="italic 900 60px sans-serif";c.fillText("8",-88,26);
  disc(-304,-7,15,cream);
  c.restore();
  c.fillStyle=pine;c.font="italic 900 143px sans-serif";c.fillText("ALDER",65,161);
  c.fillStyle=orange;c.font="bold 48px monospace";c.fillText("H I L L C L I M B",78,223);
  c.fillStyle=pine;c.font="bold 27px monospace";c.fillText("SUMMIT  /  1968",703,89);
  for(let j=0;j<36000;j++){
    c.fillStyle=j%2 ? "#261c0e1c":"#fffac620";
    c.fillRect(rng()*1408,rng()*704,2,1.5);
  }
  c.restore();
}

export function poster(h:House,b:Builder){
  const x=5.164;
  b.box(ink,[x,y+2.293,5.256],3.52,1.871,.073);
  b.box(brass,[x,y+2.293,5.299],3.488,1.835,.032);
  b.box(white,[x,y+2.293,5.324],3.414,1.781,.029);
  const print=new T.Mesh(new T.PlaneGeometry(3.354,1.677),
    new T.MeshBasicMaterial({map:canvasMap(1408,704,summit)}));
  print.name="Alder Hillclimb / 1968";
  print.position.set(x,y+2.293,5.343);
  h.room.add(print);
  for(const s of [-1,1]){
    const u=x+s*.742;
    b.span(brass,[u,y+3.272,5.224],[u,y+3.472,5.548],.042);
    b.box(brass,[u,y+3.468,5.561],.936,.084,.097);
    h.glow.box("#ffda96",[u,y+3.423,5.561],.899,.018,.085);
    h.lighting.light(u,5.55,1.47,y);
  }
}
