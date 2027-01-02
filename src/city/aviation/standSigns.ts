import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {canvasMap} from "../../aircraft/geometry";
import {badge,board} from "./standJoinery";

// One painted emblem repeats on the valance and the two enamel end caps.
function emblem(c:CanvasRenderingContext2D,x:number,y:number,scale:number){
  c.save();
  c.translate(x,y);c.scale(scale,scale);
  c.beginPath();c.moveTo(0,-14);
  c.quadraticCurveTo(-3,-34,9,-44);
  c.strokeStyle="#e3a547";c.lineWidth=5;c.stroke();
  for(const sign of [-1,1]){
    c.fillStyle=sign>0 ? "#d1de60":"#8fbc58";
    c.beginPath();c.ellipse(sign*16,-31,17,7,-sign*.36,0,Math.PI*2);c.fill();
  }
  c.fillStyle="#ee4426";c.lineWidth=2;c.strokeStyle="#ffcc69";
  c.beginPath();c.moveTo(0,-18);
  c.bezierCurveTo(-35,-36,-48,6,-22,35);
  c.bezierCurveTo(-13,45,-8,36,0,38);
  c.bezierCurveTo(9,36,13,45,22,35);
  c.bezierCurveTo(48,6,35,-36,0,-18);c.fill();c.stroke();
  c.fillStyle="#bd271c";
  c.beginPath();c.moveTo(5,34);
  c.quadraticCurveTo(27,17,26,-10);c.quadraticCurveTo(40,14,17,36);c.fill();
  c.fillStyle="#ffdc87";
  c.beginPath();c.ellipse(-20,-5,4,9,.59,0,Math.PI*2);c.fill();
  c.restore();
}

// The painted name boards, the tap plate and both side signs share
// a single atlas and draw. Leave a bleed around each face for mipmaps.
export function fascia(){
  const map=canvasMap(1536,768,c=>{
    c.scale(1.5,1.5);
    const green="#153f32",gold="#ffcf6b",cream="#fff1c9";
    c.fillStyle=green;c.fillRect(0,0,1024,512);
    c.strokeStyle=gold;c.lineWidth=4;c.strokeRect(10,10,1004,140);
    c.textAlign="center";
    c.font="bold 84px Georgia, serif";c.fillStyle=cream;c.fillText("ORCHARD FARM",512,91,740);
    c.font="bold 34px sans-serif";c.fillStyle=gold;
    c.fillText("FRESH  APPLES    •    PRESSED  CIDER",512,132,669);
    for(const x of [85,939])emblem(c,x,79,1.27);
    for(const [x,name,tint] of [[192,"Orin","#e6f48c"],[832,"Honeycrisp","#ffb183"]] as const){
      c.strokeStyle="#e5dfb3";c.strokeRect(x-178,174,356,84);
      c.font="italic bold 63px Georgia, serif";
      c.fillStyle=tint;c.fillText(name,x,236,324);
    }
    c.fillStyle="#822d1e";c.fillRect(384,160,256,112);
    c.strokeStyle="#ffe5a2";c.strokeRect(398,174,228,84);
    c.fillStyle=cream;c.font="bold 61px Georgia, serif";c.fillText("CIDER",512,237,207);

    c.strokeStyle=gold;c.lineWidth=5;c.strokeRect(16,288,440,194);
    c.lineWidth=1.5;c.strokeRect(23,295,426,180);
    c.fillStyle=gold;c.font="bold 36px Georgia, serif";
    c.fillText("FRESH PRESSED",236,347,351);
    c.fillRect(64,361,344,2);
    c.fillStyle=cream;c.font="bold 115px Georgia, serif";c.fillText("CIDER",236,453,378);
    for(const [r,tint] of [[112,green],[104,cream],[99,green],[91,gold],[86,green]] as const){
      c.fillStyle=tint;c.beginPath();c.arc(615,392,r,0,Math.PI*2);c.fill();
    }
    emblem(c,615,393,1.55);
    for(const x of [544,686]){
      c.fillStyle=cream;
      c.beginPath();c.moveTo(x,382);c.lineTo(x+6,392);c.lineTo(x,402);c.lineTo(x-6,392);c.fill();
    }
  });
  map.anisotropy=8;
  const plates:T.BufferGeometry[]=[];
  function plate(g:T.BufferGeometry,l:number,t:number,r:number,d:number){
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(l+(r-l)*uv.getX(i))/1024,1-(d+(t-d)*uv.getY(i))/512);
    plates.push(g);
  }
  const front=(w:number,h:number,x:number,y:number,z:number)=>
    new T.PlaneGeometry(w,h).rotateY(Math.PI).translate(x,y,z);
  plate(front(3.6,.5625,0,2.449,-1.205),0,0,1024,160);
  plate(front(.568,.132,.998,1.063,-.86),5,165,379,267);
  plate(front(.568,.132,-.998,1.063,-.86),645,165,1019,267);
  plate(front(.342,.135,0,1.589,-.719),391,166,633,266);
  for(const s of [-1,1]){
    const angle=s*Math.PI/2;
    plate(new T.PlaneGeometry(board.w,board.h).rotateY(angle).translate(board.x*s,board.y,board.z),8,280,464,490);
    plate(new T.CircleGeometry(badge.r,32).rotateY(angle).translate(badge.x*s,badge.y,badge.z),505,282,725,502);
  }
  return new T.Mesh(mergeGeometries(plates),new T.MeshBasicMaterial({map,toneMapped:false}));
}
