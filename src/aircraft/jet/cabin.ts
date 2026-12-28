import * as T from "three";
import {canvasMap,loft} from "../geometry";
import {model,instances} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {chairs,displays,seatHardware} from "./seatback";
import {atWindow,type Seat} from "./views";
import {passengerUnits} from "./passengerUnit";
import {cabinLighting} from "./cabinLighting";
import {aftGalley} from "./galley";
import type {Jet} from "./flight";
import {fitLiner,shell} from "./body";
import {entryCut} from "./doorway";
import {skinMap} from "./livery";
import {alloy,cabinRows,seatRows,coat,finish,navy,paint,place,silver,steel,teal,windowY,type V} from "./shape";

const liner="#e1dfd5",cloth="#162844",piping="#6884a5",tray="#778595";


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
  return b.finish();
}
const shadow="#303949";
function reveal(b:ReturnType<typeof model>,x:number,s:number){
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

// Share one moulding until the fuselage begins to taper. Only the last
// windows need the varying loft, which is applied to the fixed cabin batch.
function windowFrames(root:T.Group,b:ReturnType<typeof model>,fabric:T.Material){
  const part=model();
  reveal(part,0,1);
  const frame=fitLiner(part.finish());
  frame.computeBoundingBox();
  const list:{matrix:T.Matrix4;box:T.Box3}[]=[];
  for(const x of cabinRows)for(const s of [1,-1]){
    if(x+frame.boundingBox!.max.x>10.7){
      reveal(b,x,s);
      continue;
    }
    const matrix=new T.Matrix4().makeRotationY(s===1 ? 0:Math.PI).setPosition(x,0,0);
    list.push({matrix,box:frame.boundingBox!.clone().applyMatrix4(matrix)});
  }
  const frames=instances(root,frame,list.length,fabric);
  frames.name="Window trim";
  frames.frustumCulled=false;
  return (frustum:T.Frustum)=>{
    let count=0;
    for(const p of list)if(frustum.intersectsBox(p.box))frames.setMatrixAt(count++,p.matrix);
    frames.count=count;
    frames.visible=count>0;
    frames.instanceMatrix.needsUpdate=count>0;
  };
}

function bins(b:ReturnType<typeof model>,s:number){
  for(let j=0;2*j<seatRows.length;j++){
    const x=seatRows[2*j]+.4;
    soft(b,liner,[x,4.844,s*1.016],1.604,.439,.742,.102,s*.168);
    soft(b,"#adafa9",[x,4.769,s*.659],1.581,.052,.082,.019);
    b.box(shadow,[x,4.747,s*.617],.247,.046,.043);
    b.box(silver,[x,4.769,s*.598],.185,.031,.019);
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
// The solid seat shell centred at (.337, 3.834) contains this smaller
// rectangle even after recline and corner rounding. Project a whole box
// onto it. The nearest face gives the largest projection provided the
// eye itself is within the rectangle in Y and Z.
export function behindSeat(eye:T.Vector3,x:number,z:number,box:T.Box3){
  const depth=x+.35,low=3.68,high=4.176,half=.18;
  if(eye.x<=depth || box.max.x>=depth || eye.y<low || eye.y>high || Math.abs(eye.z-z)>half)return false;
  const t=(eye.x-depth)/(eye.x-box.max.x);
  return eye.y+(box.min.y-eye.y)*t>low && eye.y+(box.max.y-eye.y)*t<high &&
    eye.z+(box.min.z-eye.z)*t>z-half && eye.z+(box.max.z-eye.z)*t<z+half;
}

// The rounded headrest still contains this flat rectangle at x=.288.
// From the front of the seat, test both depth extremes of the entire
// display housing. A grazing view keeps the full hardware, even at range.
export function behindHeadrest(eye:T.Vector3,x:number,z:number,box:T.Box3){
  const depth=x+.288-eye.x;
  if(depth<=0 || box.min.x<=x+.288)return false;
  const across=eye.z-z;
  const a=depth/(box.min.x-eye.x),b=depth/(box.max.x-eye.x);
  const inside=(t:number)=>eye.y+(box.min.y-eye.y)*t>3.987 && eye.y+(box.max.y-eye.y)*t<4.259 &&
    across+(box.min.z-eye.z)*t>-.174 && across+(box.max.z-eye.z)*t<.174;
  return inside(a) && inside(b);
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
    bins(b,side);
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
  b.box("#394557",[-.751,3.045,0],25.359,.014,.587);
  b.box(liner,[.281,5.129,0],27.93,.109,1.38);
  b.addOwned(new T.BoxGeometry(.102,2.23,3.59,1,32,1),navy,[-13.566,4.062,0]);
  bulkhead(root,-13.507,1);
  const galley=aftGalley(root);
  const fabric=alloy(.847,.062);
  fabric.emissive.set("#141315");
  const illuminate=cabinLighting(fabric);
  const windows=windowFrames(root,b,fabric);
  const overhead=passengerUnits(root,b);
  const upholstery=passengerSeat();
  upholstery.computeBoundingBox();
  const parts=model();
  seatHardware(parts);
  const fascia=parts.finish();
  fascia.computeBoundingBox();
  const whole=upholstery.boundingBox!.clone().union(fascia.boundingBox!);
  const placements=seatRows.flatMap((x,row)=>chairs.flatMap(z=>[z,-z].map(across=>{
    const coord=new T.Vector3(x,0,across);
    return {row,across,matrix:new T.Matrix4().makeTranslation(x,0,across),
      box:whole.clone().translate(coord),display:fascia.boundingBox!.clone().translate(coord)};
  })));
  const seats=instances(root,upholstery,placements.length,fabric);
  seats.name="Economy seats";
  seats.frustumCulled=false;
  const panels=instances(root,fascia,placements.length,fabric);
  panels.name="Seatback hardware";
  panels.frustumCulled=false;
  const screens=displays(root,placements.length);
  const frustum=new T.Frustum(),matrix=new T.Matrix4(),eye=new T.Vector3();
  finish(root,fitLiner(b.finish()),fabric);
  const strips=new T.MeshBasicMaterial({vertexColors:true});
  finish(root,fitLiner(lit.finish()),strips);
  root.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});
  function update(s:Jet,seat:Seat|undefined,atEntry:boolean,camera:T.Camera,night:number){
    root.visible=!!seat || atEntry;
    if(!root.visible)return;
    // One local frustum for the whole aircraft. Compact the existing full
    // seats instead of drawing four complete rows for each overlapping box.
    camera.updateMatrixWorld();
    root.updateWorldMatrix(true,false);
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld);
    frustum.setFromProjectionMatrix(matrix);
    galley.update(frustum,s.cart.progress,night);
    const target=seat && atWindow(seat) ? parseInt(seat)-2:-1;
    const windowSeat=seat?.endsWith("A") ? chairs[2]:-chairs[2];
    eye.copy(camera.position).applyMatrix4(matrix.copy(root.matrixWorld).invert());
    illuminate(s.reading,night);
    windows(frustum);
    overhead(frustum,eye,s.reading,night);
    strips.color.setRGB(1-.77*night,1-.52*night,1-.09*night);
    let count=0,visible=0,idle=0,show=false;
    for(const p of placements){
      if((!seat && p.row>=4) || !frustum.intersectsBox(p.box))continue;
      if(p.row<target && behindSeat(eye,cabinRows[target],windowSeat,p.box))continue;
      seats.setMatrixAt(count++,p.matrix);
      if(!frustum.intersectsBox(p.display) || behindHeadrest(eye,seatRows[p.row],p.across,p.display))continue;
      panels.setMatrixAt(visible++,p.matrix);
      if(p.row===target && p.across===windowSeat)show=true;
      else screens.inactive.setMatrixAt(idle++,p.matrix);
    }
    seats.count=count;
    seats.visible=count>0;
    seats.instanceMatrix.needsUpdate=count>0;
    panels.count=visible;
    panels.visible=visible>0;
    panels.instanceMatrix.needsUpdate=visible>0;
    screens.inactive.count=idle;
    screens.inactive.visible=idle>0;
    screens.inactive.instanceMatrix.needsUpdate=idle>0;
    screens.update(s,seat??"Aisle",show,night);
  }
  return {update,cartHit:galley.hit,screen:screens.active,flip:screens.flip};
}
