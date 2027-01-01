import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {seeded,type obstacles} from "../plan";
import type {Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";

export function orchardApple(c:CanvasRenderingContext2D){
  c.strokeStyle="#634530";c.lineWidth=10;c.beginPath();c.moveTo(3,-24);
  c.quadraticCurveTo(-2,-60,-25,-79);c.stroke();
  c.fillStyle="#337044";c.beginPath();c.ellipse(29,-66,41,15,-.52,0,Math.PI*2);c.fill();
  for(const s of [-1,1]){
    c.fillStyle=s<0 ? "#bb3728":"#d85433";
    c.beginPath();c.ellipse(23*s,15,47,65,.38*s,0,Math.PI*2);c.fill();
  }
  c.fillStyle="#ffae72";c.beginPath();c.ellipse(44,-17,6,15,-.62,0,Math.PI*2);c.fill();
}

// Two enamel faces on one cedar frame. The road changes name at
// Southport. A driver coming back sees the continuation into town.
export function paintBoard(c:CanvasRenderingContext2D,city:boolean,caption?:string,arrow?:"left"|"right"|"ahead"){
  const rng=seeded(81702);
  c.fillStyle=city ? "#173851":"#153f36";
  c.fillRect(0,0,1024,320);
  for(let i=0;i<206;i++){
    c.fillStyle=i%2 ? "#ddd29909":"#031c2311";
    c.fillRect(rng()*1024,rng()*320,rng()*720,1+rng()*3);
  }
  c.lineWidth=7;c.strokeStyle="#e1bb75";
  c.strokeRect(12,12,1000,296);
  c.save();
  c.translate(159,160);
  c.beginPath();c.arc(0,0,112,0,Math.PI*2);c.clip();
  c.fillStyle=city ? "#97cbd1":"#f2d291";c.fillRect(-114,-114,228,228);
  if(city){
    c.fillStyle="#ffde95";c.beginPath();c.arc(37,-51,36,0,2*Math.PI);c.fill();
    c.fillStyle="#26425a";
    for(const [x,h,w] of [[-116,76,43],[-71,96,26],[-39,139,39],[6,73,19],[32,56,21],[59,65,44],[106,77,14]]){
      c.fillRect(x,33-h,w,h);
    }
    c.fillRect(-123,31,246,88);
    c.fillStyle="#ffdfa3";
    for(let i=0;i<4;i++)for(let j=0;j<8;j++)c.fillRect(-34+8*i,12-14*j,4,7);
    c.strokeStyle="#81d1cb";c.lineWidth=9;
    for(const y of [44,68,92]){
      c.beginPath();c.moveTo(-110,y);
      for(let k=-110;k<110;k+=56)c.bezierCurveTo(k+22,y-23,k+25,y+23,k+56,y);
      c.stroke();
    }
  }else{
    orchardApple(c);
  }
  c.restore();
  c.fillStyle="#fffae4";c.textAlign="center";c.font="bold 120px serif";
  c.fillText(city ? "Port Alder":"Orchard Farm",630,159,665);
  c.fillStyle="#f8cd79";c.fillRect(313,186,635,4);
  c.font=caption ? "bold 65px sans-serif":"bold 58px sans-serif";
  const right=arrow==="right";
  c.fillText(caption??(city ? "↑   MARINA WAY":"SOUTH INLET    ·    0.5 km"),
    arrow ? (right ? 559:694):630,264,arrow ? 496:628);
  if(arrow){
    c.save();
    c.translate(right ? 895:367,241);
    c.rotate(right ? 0:arrow==="left" ? Math.PI:-Math.PI/2);
    if(arrow==="ahead")c.scale(.77,1.15);
    c.beginPath();c.moveTo(-52,-12);c.lineTo(2,-12);c.lineTo(-9,-38);
    c.lineTo(52,0);c.lineTo(-9,38);c.lineTo(2,12);c.lineTo(-52,12);
    c.closePath();c.fill();c.restore();
  }
}

export function orchardBoard(root:T.Group,b:Batch,lamp:Lamp,solids:ReturnType<typeof obstacles>,x:number,start:number){
  const z=start+2.26,y=1.885;
  const ink=canvasMap(1024,640,c=>{
    paintBoard(c,false);c.translate(0,320);paintBoard(c,true);
  });
  ink.anisotropy=4;
  const points:number[]=[],uv:number[]=[],triangles:number[]=[];
  for(const s of [-1,1]){
    const i=points.length/3;
    for(const v of [0,1])for(const u of [0,1]){
      points.push(x+s*.098,y+(v-.5)*1.318,z-(u-.5)*s*4.22);
      uv.push(u,(s<0 ? .5:0)+.003+.494*v);
    }
    triangles.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  const board=new T.BufferGeometry().setIndex(triangles);
  board.setAttribute("position",new T.Float32BufferAttribute(points,3));
  board.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const panel=new T.Mesh(board,new T.MeshBasicMaterial({map:ink,toneMapped:false}));
  panel.name="South Inlet / Orchard Walk";
  root.add(panel);
  const wood="#794929",iron="#283737";
  b.box("#1c3332",[x,y,z],.18,1.37,4.35);
  for(const s of [-1,1]){
    const post=z+s*2.26;
    b.box(wood,[x,1.414,post],.276,3.118,.276);
    b.box("#a59579",[x,.13,post],.49,.51,.49);
    for(const height of [.48,1.15,2.63,2.93])b.box(iron,[x,height,post],.315,.11,.315);
    b.box("#b89759",[x,3.008,post],.36,.058,.36);
    b.span("#99613b",[x,.56,post],[x,1.155,post-s*.66],.14);
    for(const h of [1.144,2.623]){
      b.box("#a37043",[x,h,z+s*1.07],.25,.154,2.14);
      for(const face of [-1,1])b.box(iron,[x+face*.13,h,z+s*1.91],.029,.081,.32);
    }
    b.box(iron,[x+s*.15,2.794,z],.3,.115,4.23);
    lamp(-z,x+s*.214,2.719,"#ffe9b0",.43);
  }
  solids.add(x,z,.32,4.82,3.08);
}
