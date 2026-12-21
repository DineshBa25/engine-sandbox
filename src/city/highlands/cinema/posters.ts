import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {seeded} from "../../plan";
import type {House} from "../houseKit";
import type {Builder} from "../interiors/decor";

type Brush=CanvasRenderingContext2D;
const gold="#efbf75",ink="#141322";
const lineup=[
  ["ALDER","RIDGE","#493e73","#f68e62","#ffe9a4"],
  ["MIDNIGHT","PASSAGE","#15224e","#41bda7","#dafff0"],
  ["RINGS","OF DAWN","#1f173d","#aa435d","#ffba7b"],
];

function poster(c:Brush,index:number){
  const random=seeded(833+index),[name,subtitle,top,sky,paper]=lineup[index];
  const gradient=c.createLinearGradient(0,0,0,537);
  gradient.addColorStop(0,top);gradient.addColorStop(1,sky);
  c.fillStyle=gradient;c.fillRect(0,0,448,684);
  function disc(x:number,y:number,r:number,color:string){
    c.fillStyle=color;
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function ellipse(){
    c.beginPath();c.ellipse(224,342,201,32,-.29,0,Math.PI*2);
    c.strokeStyle=paper;c.lineWidth=13;c.stroke();
  }
  if(index){
    for(let i=0;i<166;i++)disc(447*random(),random()*615,.32+1.36*random(),paper);
  }
  if(index===2){
    disc(224,342,123,paper);
    for(let i=0;i<8;i++){
      c.strokeStyle=sky;c.lineWidth=4+random()*13;
      c.beginPath();c.arc(193,-76,347+20*i,1.35,1.85);c.stroke();
    }
    c.strokeStyle=paper;c.lineWidth=4;
    c.beginPath();c.arc(224,342,146,0,2*Math.PI);c.stroke();
    disc(367,227,17,paper);
    ellipse();
  }else{
    if(index===1){
      for(let i=0;i<180;i++){
        c.fillStyle="rgba(120,255,208,"+(.12+random()*.44)+")";
        const v=255+46*Math.sin(i*.048)+16*Math.cos(i*.137);
        c.fillRect(2.52*i,v-67*random(),2.76,107*random());
      }
    }
    disc(index===1 ? 136:226,315,index ? 40:103,paper);
    for(let layer=0;layer<4;layer++){
      c.fillStyle=[top,"#2a2738","#201927",ink][layer];
      c.beginPath();c.moveTo(0,684);
      for(let i=0;i<=72;i++){
        const y=342+43*layer+32*Math.sin(i*.18+layer*4)+13*Math.sin(i*.4)+11*random();
        c.lineTo(i*6.25,y);
        if(layer>1)c.lineTo(i*6.25+2,y-42*random());
      }
      c.lineTo(448,684);c.closePath();c.fill();
    }
    for(let i=0;i<81;i++){
      c.fillStyle=i%6 ? sky:paper;
      c.fillRect(224+(random()-.5)*192,503+random()*55,4+random()*31,1.6);
    }
  }
  c.fillStyle=paper;
  c.textAlign="center";
  c.font="bold 17px monospace";c.fillText("G L A S S H O U S E   /   0"+(index+1),224,49);
  c.font="bold 66px Georgia,serif";c.fillText(name,224,133,391);
  c.font="bold 41px Georgia,serif";c.fillText(subtitle,224,182);
  c.fillStyle=ink;c.fillRect(0,580,448,104);
  c.fillStyle=gold;c.fillRect(31,594,386,2);
  c.font="bold 24px monospace";c.fillText("L A K E    A L D E R",224,636);
  c.font="bold 15px monospace";c.fillText("PRIVATE  SCREENINGS    /    2.35:1",224,663);
}

// A single texture atlas for all three backlit one-sheets.
export function posters(h:House,b:Builder) {
  const map=canvasMap(1344,684,c=>{
    for(let i=0;i<3;i++){
      c.save();c.translate(448*i,0);
      c.beginPath();c.rect(0,0,448,684);c.clip();
      poster(c,i);
      c.restore();
    }
  });
  b.box("#311b23",[5,1.988,-5.236],9.96,3.872,.071);
  for(let j=0;j<80;j++){
    b.box(j%6===0 ? "#ad7541":"#583431",[.062+j*.125,1.969,-5.306],.071,3.727,.078);
  }
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  for(const [i,x] of [1.912,6.119,8.426].entries()){
    b.box(ink,[x,1.966,-5.388],1.641,2.432,.126);
    b.box(gold,[x,1.966,-5.46],1.546,2.327,.027);
    const n=i*4;
    for(const j of [0,1])for(const k of [0,1]){
      positions.push(x+(.5-k)*1.47,1.966+(j-.5)*2.245,-5.482);
      uv.push((i+k*.998+.001)/3,j);
    }
    indices.push(n,n+1,n+2,n+2,n+1,n+3);
    b.box(ink,[x,3.379,-5.49],1.081,.103,.326);
    h.glow.box(gold,[x,3.32,-5.547],.991,.023,.148);
  }
  b.box(ink,[4,1.421,-5.371],.608,.469,.082);
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  const panels=new T.Mesh(g,new T.MeshBasicMaterial({map}));
  panels.name="Screening room / evening programme";
  h.room.add(panels);
  h.solid(5,-5.316,10,.331,3.94);
  for(const y of [.264,3.736]){
    b.box(ink,[5,y,-5.372],9.98,.224,.108);
    h.glow.box(gold,[5,y,-5.433],9.97,.026,.016);
  }
}
