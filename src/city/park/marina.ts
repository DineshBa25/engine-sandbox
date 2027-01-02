import * as T from "three";
import {buildCanvasMap} from "../../aircraft/geometry";
import {lawnHeight} from "../paving";
import {trailGuide} from "../orchardEntry";
import type {City} from "../scenery";
import {board,promenade,shelters} from "./marinaWalk";
import {gardenBeds} from "./marinaBeds";
import {meadowChart,meadowFrame} from "./meadowGuide";
import {frameArt,guidePosts,sheetSize,strip} from "./guideFrame";

const iron="#1e403d",trim="#d59a52",wood="#a66136",dark="#673920",stone="#947d64";

// A painted camas stem, a pale sun and a border fine enough to stay
// separate from the timber surround when approached from the kerb.
function enamel(c:CanvasRenderingContext2D){
  c.fillStyle="#103e3c";c.fillRect(0,0,1024,320);
  c.lineWidth=3;c.strokeStyle="#e7bd70";c.strokeRect(12,12,1000,296);
  function circle(x:number,y:number,r:number,fill:string){
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  circle(164,160,117,"#e5bf7a");circle(164,160,111,"#1a5551");
  circle(210,115,44,"#ffd477");
  c.save();c.beginPath();c.arc(164,160,110,0,2*Math.PI);c.clip();
  for(let i=0;i<7;i++){
    c.save();c.translate(157,281);c.rotate((i-3)*.39);
    c.fillStyle=["#6faa86","#b7cf84","#87b891"][i%3];
    c.beginPath();c.moveTo(-10,0);c.quadraticCurveTo(-6,-90,14,-120);
    c.quadraticCurveTo(3,-87,10,0);c.fill();c.restore();
  }
  c.strokeStyle="#c3d497";c.lineWidth=5;
  c.beginPath();c.moveTo(159,269);c.quadraticCurveTo(148,190,134,81);c.stroke();
  for(const [x,y,r] of [[137,75,14],[118,103,24],[154,115,29],[106,149,33],[163,172,38]]){
    for(let i=0;i<6;i++){
      c.save();c.translate(x,y);c.rotate(i*Math.PI/3+.23);
      c.fillStyle=i%2 ? "#dbd6ff":"#9eaeff";
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-r*.44,-r*.53,0,-r);
      c.quadraticCurveTo(r*.42,-r*.53,0,0);c.fill();c.restore();
    }
    circle(x,y,r*.21,"#ffcd5a");
  }
  c.restore();
  c.fillStyle="#ffda85";c.textAlign="center";c.font="bold 28px sans-serif";
  c.fillText("P O R T    A L D E R",647,84);
  for(const x of [349,813])c.fillRect(x,73,135,2);
  c.fillStyle="#fff5db";c.font="bold 86px Georgia, serif";
  c.fillText("Marina Gardens",647,187,671);
  c.fillStyle="#c6e3b9";c.font="bold 30px sans-serif";
  c.fillText("P O L L I N A T O R     W A L K",647,256);
}

// The solid guide is an early depth occluder for the dozens of sprays
// behind it. The full-size lettering keeps its own 4x oblique filtering.
function* guide(city:City){
  // The garden and farm share a material and one draw. Leave a gutter
  // between the two illustrations to keep mip filtering off the trim.
  const map=yield* buildCanvasMap(sheetSize,sheetSize,function*(c){
    enamel(c);yield;
    c.save();c.translate(0,336);meadowChart(c);c.restore();yield;
    frameArt(c);
  });
  const geometry=new T.BufferGeometry();
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  const part={positions,uv,indices};
  function panel(x:number,y:number,z:number,w:number,h:number,s:number,top:number,height:number){
    const n=positions.length/3;
    for(const up of [0,1])for(const d of [-1,1]){
      positions.push(x+w*.5*d*s,y+(up-.5)*h,z);
      uv.push(d>0 ? .998:.002,1-(top+2+(1-up)*(height-4))/sheetSize);
    }
    indices.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  for(const s of [-1,1])panel(board.x,1.386,board.z+s*.113,3.12,.975,s,0,320);
  guidePosts(part,board.x,board.z,false);
  const gardenCount=indices.length,offset=positions.length;
  panel(trailGuide.x,1.544,trailGuide.z-.099,2.316,1.4475,-1,336,640);
  guidePosts(part,trailGuide.x,trailGuide.z,true);
  // The boards sit on opposite sides of the street. A single bounding
  // box would include empty road in both the windscreen and the mirror.
  const gardenBox=new T.Box3().setFromArray(positions.slice(0,offset));
  const meadowBox=new T.Box3().setFromArray(positions.slice(offset));
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const material=new T.MeshLambertMaterial({map});
  city.shade.receive(material,.77);
  const finish=material.onBeforeCompile;
  material.customProgramCacheKey=()=>"marina-enamel";
  material.onBeforeCompile=(shader,renderer)=>{
    finish.call(material,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      float pale=smoothstep(.13,.44,max(diffuseColor.r,diffuseColor.g));
      float enamel=step(${1-strip/sheetSize},vMapUv.y);
      float fill=mix(.12+.10*lamps,mix(.26*pale,.69,lamps),enamel);
      totalEmissiveRadiance=fill*diffuseColor.rgb;`);
  };
  const sign=new T.Mesh(geometry,material);
  sign.name="Marina Gardens • field guide";
  sign.renderOrder=-1;
  city.world.add(sign);
  function visible(box:T.Box3){
    const mask=city.view.streetMask(box);
    return mask && city.view.detailDistance(box,mask)<245 ? mask:0;
  }
  return ()=>{
    const garden=visible(gardenBox),meadow=visible(meadowBox);
    sign.layers.mask=garden|meadow;
    sign.visible=!!sign.layers.mask;
    const start=garden ? 0:gardenCount;
    geometry.setDrawRange(start,(meadow ? indices.length:gardenCount)-start);
  };
}

function entry(city:City){
  const {x,z}=board;
  const {box,part,solids}=city;
  for(const s of [-1,1]){
    const u=x+1.29*s;
    box("#d4bd98",u,.611,z,.448,.087,.468,true);
    box(iron,u,.697,z,.227,.124,.244,true);
    box(iron,u,2.041,z,.248,.082,.286,true);
    solids.add(u,z,.446,.467,2.08);
    city.turfContact(u,z,.388,.41,.49,.83);
  }
  box(dark,x,1.39,z,3.18,1.09,.19,true);
  city.view.solidBoard(x,1.39,z,3.18,1.09);
  box(trim,x,1.927,z,3.22,.044,.264,true);
  box(iron,x,1.992,z,3.31,.09,.325,true);
  box(iron,x,.844,z,3.22,.061,.244,true);
  part("light","#ffdf98",x,1.936,z-.148,2.99,.019,.026,true);
  solids.add(x,z,3.2,.214,1.94);
  city.shade.building(x,z,3.25,.24,1.97);
  city.shade.pool(x,z-.42,4.7,false,.62);
}

function arbor(city:City,{x,z,side}:typeof shelters[number]){
  const {box,part,solids}=city, floor=promenade.top;
  const centre=x-side*.84;
  // The forward posts are set back 450 mm from the through path.
  for(const end of [-1,1]){
    const v=z+end*1.58;
    for(const dir of [-1,1]){
      const u=centre+dir*1.25;
      box(stone,u,floor+.227,v,.364,.454,.364,true);
      box("#dec6a7",u,floor+.472,v,.416,.076,.416,true);
      box(wood,u,floor+1.482,v,.194,2.026,.194,true);
      box(iron,u,floor+.604,v,.218,.185,.219,true);
      box(trim,u,floor+.713,v,.222,.037,.222,true);
      box(iron,u,floor+2.394,v,.223,.19,.222,true);
      for(const a of [-1,1])box(trim,u+.113*a,floor+2.396,v,.016,.046,.046,true);
      solids.add(u,v,.41,.41,floor+.515);
      solids.add(u,v,.209,.209,floor+2.66);
      city.beam(dark,[u,2.09,v],[u-dir*.61,2.699,v],.107);
      city.beam(wood,[u,2.09,v],[u,2.699,v-end*.61],.118);
    }
    box(wood,centre,floor+2.548,v,3.24,.175,.149,true);
    box(dark,centre+end*1.25,floor+2.683,z,.153,.151,3.83,true);
    // Slats, bronze straps, curled arms and slender supports below the seat.
    const base=z+end*.883;
    box(iron,x,floor+.046,base,.51,.092,.154,true);
    box(iron,x,floor+.22,base,.344,.33,.092,true);
    box(iron,x,floor+.386,base,.524,.089,.14,true);
    box(iron,x+side*.274,floor+.663,base,.07,.59,.076,true);
    box(iron,x-side*.191,floor+.56,base,.051,.24,.05,true);
    box(trim,x,floor+.692,base,.528,.044,.075,true);
    for(let i=-2;i<=2;i++)
      box(trim,x+side*.202,floor+.727+i*.098,base,.012,.02,.021,true);
  }
  for(let i=-2;i<=2;i++){
    const cedar=i%2 ? "#b86a3f":"#98502a";
    box(cedar,x+.109*i,floor+.438,z,.096,.052,2.18,true);
    box(cedar,x+side*.227,floor+.727+i*.098,z,.042,.081,2.18,true);
  }
  for(let i=-6;i<=6;i++)
    box(i%3 ? wood:"#b37141",centre,floor+2.822,z+i*.318,3.45,.131,.109,true);
  solids.add(x,z,.626,2.18,floor+.98);
  box(iron,centre,2.721,z,.083,.35,.083,true);
  part("light","#ffe2a6",centre,2.471,z,.274,.22,.274,true);
  box(iron,centre,2.602,z,.441,.082,.441,true);
  box(iron,centre,2.349,z,.325,.058,.325,true);
  city.shade.pool(centre,z,7.8,false,.9);
}

function lantern(city:City,x:number,z:number){
  const {box,part}=city;
  box(stone,x,.265,z,.34,.282,.34,true);
  box(iron,x,.642,z,.188,.662,.188,true);
  box(trim,x,.971,z,.233,.052,.232,true);
  part("light","#ffdf99",x,1.119,z,.155,.249,.155,true);
  for(const s of [-1,1])for(const t of [-1,1])
    box(iron,x+s*.09,1.128,z+t*.09,.027,.298,.027,true);
  box(iron,x,1.273,z,.285,.07,.285,true);
  box(trim,x,1.331,z,.103,.045,.103,true);
  city.solids.add(x,z,.34,.34,1.355);
  city.turfContact(x,z,.329,.329,.416,.77);
  city.shade.building(x,z,.309,.313,1.26);
  city.shade.pool(x,z,6.8,false,.83);
}

export function* marinaGardens(city:City){
  const {axis,first}=promenade;
  entry(city);
  meadowFrame(city);
  // A narrow windbreak beyond the map. All four trunks stand on
  // the recessed farm ground, clear of the landing and road verge.
  for(const [x,z,h,fir,spread] of [[752.5,-1125.8,8.3,0,7.1],[751.2,-1119.3,11.2,1,7.6],
      [753.1,-1112.2,9.6,0,8.4],[752.2,-1102.4,10.6,0,8.6]])
    city.tree(x,z,h,!!fir,fir ? "#42684b":h<9 ? "#638642":"#658049",{ground:-.09,spread});
  for(const seat of shelters)arbor(city,seat);
  for(const d of [1.28,10.39,20.6,31.86,42.6,51.12])
    for(const side of [-1,1])lantern(city,axis+side*1.74,first+d);
  // Preserve the mountain sightline along the walk. Fixed colours leave
  // shops, signs and parked vehicles on the same city seed.
  for(const [x,d,h,fir] of [
    [705,4.3,9.7],[701,11.2,12.3,1],[696,6.6,8.8],[688,3.4,11.4],
    [682,9.1,15.7,1],[671,4.6,10.3],[666,8,8.4],[675,19,13.3],
    [695,24,13],[690,41,14.5,1],[672,42,11],[666,38,12.4],
    [720.4,10.5,8.7],[706.9,14.9,10.2],[722,19.8,13.6],[725,23.9,9.4,1],
    [704.5,25,11.2],[708.1,31,8.3],[721.7,33,11.7],[719.4,41,9.4],
    [726,46,13.4,1],[705.6,43.6,13],[707,49.6,7.8]
  ]){
    const tint=fir ? "#345c45":h>11 ? "#46784a":h>9 ? "#829749":"#b29544";
    city.tree(x,first+d,h,!!fir,tint,{ground:lawnHeight,spread:Math.min(10,h*.88)});
  }
  yield;
  const sign=yield* guide(city);
  yield;
  const beds=yield* gardenBeds(city);
  function show(){sign();beds();}
  return ()=>{if(!city.view.waitForCamera(show))show();};
}
