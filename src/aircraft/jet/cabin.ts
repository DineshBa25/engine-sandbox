import * as T from "three";
import {canvasMap,loft} from "../geometry";
import {model,instances} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {fitLiner,shell} from "./body";
import {entryCut} from "./doorway";
import {skinMap} from "./livery";
import {alloy,cabinRows,coat,finish,navy,paint,place,silver,steel,teal,windowY,type V} from "./shape";

const liner="#e1dfd5",cloth="#162844",piping="#6884a5",tray="#778595";
const chairs=[.524,1.005,1.486];

function passengerSeat(){
  const b=model();
  soft(b,cloth,[0,3.371,0],.517,.156,.44,.052);
  soft(b,navy,[.275,3.783,0],.13,.953,.443,.047,0,0,-.134);
  soft(b,"#182337",[.337,3.834,0],.092,.781,.435,.033,0,0,-.132);
  soft(b,"#23416a",[.288,4.123,0],.156,.324,.428,.061,0,0,-.113);
  soft(b,"#deebdf",[.251,4.226,0],.134,.136,.336,.018,0,0,-.113);
  b.box(teal,[.184,4.205,0],.018,.025,.319);
  for(const s of [-1,1]){
    b.span(piping,[.13,3.478,.181*s],[.212,4.031,.181*s],.021);
    soft(b,"#17395b",[.194,4.119,s*.196],.165,.229,.054,.026,0,-s*.198);
    b.span(steel,[.034,3.09,.149*s],[.236,3.414,.149*s],.043);
    b.span(steel,[-.198,3.073,.148*s],[.04,3.354,.148*s],.043);
  }
  b.box(shadow,[0,3.226,0],.316,.121,.386);
  soft(b,navy,[.086,3.627,.239],.438,.07,.068,.026);
  b.box(steel,[.199,3.562,.237],.074,.119,.052);
  b.box(silver,[-.073,3.633,.239],.074,.075,.071);
  // Tray latch, literature pocket, recline button and safety card.
  soft(b,tray,[.38,3.741,0],.043,.295,.389,.018,0,0,-.123);
  soft(b,"#afb9bf",[.401,3.751,0],.028,.253,.352,.014,0,0,-.123);
  b.box(steel,[.412,3.908,0],.041,.06,.044);
  b.box(shadow,[.437,3.922,0],.028,.032,.09);
  b.box("#e89e3d",[.366,3.501,-.036],.01,.108,.224);
  b.box(paint,[.374,3.487,.081],.014,.106,.119);
  soft(b,"#29364c",[.366,3.45,0],.053,.157,.383,.019,0,0,-.122);
  b.box(piping,[.401,3.512,0],.011,.011,.369);
  for(let i=0;i<3;i++)b.box(paint,[.424,3.983,(i-1)*.036],.013,.013,.02);
  return b.finish();
}
const shadow="#303949";
function wall(b:ReturnType<typeof model>,s:number){
  for(const x of cabinRows){
    // Moulded reveal, tapering back to the exterior aperture.
    const sections=[[.225,.316,.069],[.215,.304,.109],[.194,.286,.117],[.155,.227,.062],[.139,.208,.029]];
    const g=loft(sections.map(([rx,ry,inset])=>Array.from({length:41},(_,j):V=>{
      const angle=2*Math.PI*j/40;
      const round=(a:number)=>Math.sign(a)*Math.abs(a)**.745;
      const y=windowY+ry*round(Math.cos(angle));
      const z=1.88*Math.sqrt(1-((y-3.46)/2.03)**2)-inset;
      return [x+rx*round(Math.sin(angle)),y,s*z];
    })));
    b.add(g,liner,[0,0,0]);
    b.add(loft([[.04,.142,.211],[-.001,.135,.208]].map(([d,rx,ry])=>Array.from({length:61},(_,j):V=>{
      const angle=2*Math.PI*j/60;
      const smooth=(a:number)=>Math.sign(a)*Math.abs(a)**.745;
      const y=windowY+ry*smooth(Math.cos(angle));
      return [x+rx*smooth(Math.sin(angle)),y,s*(1.88*Math.sqrt(1-((y-3.46)/2.03)**2)-d)];
    }))),shadow,[0,0,0]);
    b.box("#b4af9e",[x,4.336,s*1.584],.201,.043,.041);
  }
  for(let j=0;j<16;j++){
    const x=cabinRows[2*j]+.4;
    soft(b,liner,[x,4.844,s*1.016],1.604,.439,.742,.102,s*.168);
    soft(b,"#adafa9",[x,4.769,s*.659],1.581,.052,.082,.019);
    b.box(shadow,[x,4.747,s*.617],.247,.046,.043);
    b.box(silver,[x,4.769,s*.598],.185,.031,.019);
    b.box("#818788",[x,4.591,s*1.111],.532,.039,.263);
    for(let i=0;i<3;i++) {
      const x1=x+(i-1)*.141;
      b.add(new T.CylinderGeometry(.044,.043,.029,12),steel,[x1,4.564,s*1.102]);
      b.add(new T.CylinderGeometry(.023,.026,.019,10),shadow,[x1,4.547,s*1.102]);
    }
  }
}
function bulkhead(parent:T.Group,x:number,s:number){
  const map=canvasMap(768,448,c=>{
    c.fillStyle="#132841";c.fillRect(0,0,768,448);
    c.lineWidth=4;
    for(let i=0;i<36;i++){
      c.beginPath();c.moveTo(-10,275+i*6);
      c.bezierCurveTo(430,540-i*9,300,i*9-96,860,229-i*5);
      c.strokeStyle=i%4===0 ? "#58e2ca":"#1b6982";c.stroke();
    }
    c.fillStyle="#eff5ff";c.textAlign="center";
    c.font="bold 47px sans-serif";c.fillText("A L D E R    A I R",384,218);
    c.font="24px monospace";c.fillText("WELCOME ABOARD",384,266);
    c.fillStyle="#e5eee8";c.fillRect(323,24,122,41);
    c.fillStyle="#d5321d";c.font="bold 34px sans-serif";c.fillText("EXIT",384,57);
  });
  const face=new T.PlaneGeometry(3.58,2.011,1,32).rotateY(s*Math.PI/2).translate(x,4.063,0);
  finish(parent,fitLiner(face),new T.MeshBasicMaterial({map}));
}
export function cabin(parent:T.Group,entry={value:0}){
  const root=place(parent,[0,0,0],"Cabin / 3 + 3");
  const b=model(),lit=model();
  for(const side of [-1,1]){
    const linerMaterial=coat("#fffaf0",.735,.046);
    linerMaterial.map=skinMap(side,true);
    linerMaterial.alphaTest=.47;
    if(side===1)entryCut(linerMaterial,entry);
    linerMaterial.emissive.set("#352f2b");
    finish(root,shell(side,.067),linerMaterial);
    wall(b,side);
    lit.box("#ffedc6",[.366,5.02,side*.591],27.385,.043,.098);
    lit.box("#fff1da",[.366,4.541,side*1.366],26.546,.037,.044);
    b.box("#566277",[.366,3.041,side*.31],26.69,.02,.02);
    const inset=side===1 ? .52:0;
    b.box("#acb8c2",[.366+inset/2,3.574,side*1.786],26.97-inset,.06,.059);
    for(let i=0;i<30;i++){
      lit.box("#ffc55d",[i*.81-11.84,3.053,side*.311],.053,.018,.021);
    }
  }
  b.box("#24324a",[.281,2.994,0],27.419,.106,3.59);
  b.box("#394557",[.281,3.045,0],27.423,.014,.587);
  b.box(liner,[.281,5.129,0],27.93,.109,1.38);
  for(const s of [-1,1]){
    const x=s<0 ? -13.566:14.119;
    b.addOwned(new T.BoxGeometry(.102,2.23,3.59,1,32,1),navy,[x,4.062,0]);
    bulkhead(root,x-.059*s,-s);
  }
  const fabric=alloy(.847,.062);
  fabric.emissive.set("#141315");
  const upholstery=passengerSeat(),aftRows=new T.Group();
  root.add(aftRows);
  for(let block=0;block<8;block++){
    const seat=instances(block ? aftRows:root,upholstery,24,fabric);
    for(let row=0;row<4;row++)for(const [i,z] of chairs.entries()){
      const x=cabinRows[block*4+row];
      seat.setMatrixAt(row*6+i,new T.Matrix4().makeTranslation(x,0,z));
      seat.setMatrixAt(row*6+3+i,new T.Matrix4().makeTranslation(x,0,-z));
    }
    seat.name="Economy seats";
  }
  finish(root,fitLiner(b.finish()),fabric);
  finish(root,fitLiner(lit.finish()),new T.MeshBasicMaterial({vertexColors:true}));
  root.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});
  return (onBoard:boolean,atEntry:boolean)=>{
    root.visible=onBoard || atEntry;
    // From the bridge only the first block is visible through L1.
    aftRows.visible=onBoard;
  };
}
