import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {model} from "../../harbor/model";
import {seeded} from "../../plan";
import {brass,ink,walnut,type House} from "../houseKit";

// Paint as a single panorama, then crop each panel at its brass reveal.
function dusk(c:CanvasRenderingContext2D){
  const rand=seeded(7184);
  function sky(top:string,bottom:string,y:number,h:number){
    const g=c.createLinearGradient(0,y,0,y+h);
    g.addColorStop(0,top);g.addColorStop(1,bottom);
    c.fillStyle=g;c.fillRect(0,y,1536,h);
  }
  function mark(paint:string,x:number,y:number,w:number,h:number){
    c.fillStyle=paint;c.fillRect(x,y,w,h);
  }
  sky("#a1cfca","#ffe4ad",0,342);
  for(let j=0;j<64;j++){
    const x=rand()*1572,y=rand()*282;
    mark("#ffeccb66",x-118,y,rand()*298,2+rand()*5);
  }
  c.fillStyle="#df582c";c.beginPath();c.arc(892,154,96,0,Math.PI*2);c.fill();
  for(let j=0;j<23;j++){
    const y=99+rand()*148;
    mark("#ffe8bd66",778+rand()*105,y,132*rand(),4*rand());
  }
  for(let i=0;i<7;i++){
    const x=187+rand()*416,y=53+rand()*83;
    c.beginPath();c.moveTo(x-19,y-7);
    c.quadraticCurveTo(x-4,y-6,x,y+2);c.quadraticCurveTo(x+4,y-9,x+14,y-11);
    c.strokeStyle="#20383d";c.lineWidth=2;c.stroke();
  }
  sky("#76ab9e","#124452",342,258);
  for(const [j,tone] of ["#9bb6a0","#728f84","#42767a","#255666","#183b46"].entries()){
    let noise=0;
    for(let x=0;x<1536;x+=2){
      const t=x/142+j*3.766;
      noise=noise*.94+3.7*(rand()-.5);
      const n=Math.abs(x-892)/811;
      const y=156+39*j+44*Math.sin(t*.32)*n-122*n+
        41*Math.sin(t*1.54)+17*Math.sin(t*3.3)+4*Math.sin(t*7.3)+noise;
      const base=342+9*j;
      if(y<base)mark(tone,x,y,2,base-y);
      if(j>1 && rand()<.69 && y<base) {
        const l=9+rand()*4*j;
        for(let f=0;f<4;f++){
          c.fillStyle=tone;c.beginPath();
          c.moveTo(x,y-l+f*.22*l);c.lineTo(x-l*.13,y-l*.46+f*.22*l);
          c.lineTo(x+l*.13,y-l*.46+f*.22*l);c.fill();
        }
      }
      if(y<base)mark(tone+"63",x,base,2,(base-y)*(.28+rand()*.43));
    }
  }
  for(let i=0;i<3200;i++){
    const y=342+rand()*258,x=rand()*1555;
    const sun=Math.abs(x-892)<65+rand()*(20+(y-342)*.49);
    mark(sun ? i%2 ? "#ffc058a6":"#fff1aeaa":i%2 ? "#95e5d333":"#092b4433",x-21,y,rand()*49,rand()*3+.6);
  }
  for(const [x,y,r] of [[609,496,1],[785,429,.46],[1147,467,.716]]){
    c.save();c.translate(x,y);c.scale(r,r);
    mark("#2a4042",-2,-133,4,137);
    for(const s of [-1,1]){
      c.fillStyle=s>0 ? "#ffebbf":"#f58b49";
      c.beginPath();c.moveTo(s*5,-13);c.lineTo(s*5,s>0 ? -124:-96);
      c.quadraticCurveTo(38*s,-82,42*s,-22);c.fill();
    }
    mark("#142c38",-66,0,129,9);mark("#f8c36c",-54,9,104,3);
    for(let i=0;i<30;i++)mark(i%2 ? "#ffebbf66":"#f58b4944",-34+rand()*53,16+64*rand(),rand()*41,3);
    c.restore();
  }
  for(let j=0;j<19000;j++)mark(j%2 ? "#29122b11":"#fff4d517",rand()*1536,rand()*600,rand()*7,rand()*2);
}

export function triptych(h:House){
  const b=model();
  for(let j=-35;j<=35;j++){
    const x=18+j*.096;
    b.box(walnut,[x,2.41,5.219],.089,2.917,.047);
    if(Math.abs(j)>30)b.box(brass,[x,2.321,5.252],.016,2.503,.029);
  }
  const geometry=new T.BufferGeometry(),vertices:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let j=0;j<3;j++){
    const x=18+(j-1)*1.793,w=1.691;
    b.box(ink,[x,2.349,5.285],w+.079,2.092,.089);
    b.box(brass,[x,2.349,5.336],w+.044,2.056,.036);
    for(const dy of [-1,1])for(const dx of [-1,1]){
      vertices.push(x+dx*w/2,2.349+dy*1.007,5.356);
      uv.push(.5+(x-18+dx*w/2)/5.277,.5+.5*dy);
    }
    const i=j*4;
    indices.push(i,i+1,i+3,i,i+3,i+2);
    for(const d of [-1,1])b.box(brass,[x+d*.416,3.597,5.382],.037,.032,.321);
    b.box(brass,[x,3.597,5.567],1.106,.069,.098);
    h.glow.box("#ffda8c",[x,3.551,5.564],1.045,.029,.084);
    h.lighting.light(x,5.5,1.906);
  }
  geometry.setIndex(indices);
  geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const art=new T.Mesh(geometry,new T.MeshBasicMaterial({map:canvasMap(1536,600,dusk)}));
  art.name="Alder at dusk / lacquer triptych";
  h.room.add(art);
  h.decor(b,"Dining / brass picture rails");
}
