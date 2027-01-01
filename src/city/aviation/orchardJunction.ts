import {canvasMap} from "../../aircraft/geometry";
import type {obstacles} from "../plan";
import {doubleArrow,reflectiveSigns} from "../routeSigns";
import type {City} from "../scenery";
import type {Batch} from "./bayPavement";
import {fieldRise,fork,orchardLane,yards} from "./farmGround";

// Both junctions share a sign sheet. Leave transparent gutters between
// the panels to keep the lettering and the cut corners clean at a distance.
const size=512;
function panels(){
  return canvasMap(size,size,c=>{
    const white="#fffcf4",ink="#141718";
    c.textAlign="center";
    c.textBaseline="middle";
    c.lineJoin="round";
    for(const [i,name] of ["Port Alder","Orchard Farm"].entries()){
      c.save();
      c.translate(6,6+i*112);
      c.fillStyle="#086047";
      c.beginPath();c.roundRect(0,0,500,100,12);c.fill();
      c.strokeStyle=c.fillStyle=white;
      c.lineWidth=4;
      c.beginPath();c.roundRect(7,7,486,86,7);c.stroke();
      c.font="bold 60px sans-serif";
      c.fillText(name,i ? 211:285,54,373);
      c.translate(i ? 444:56,50);
      if(!i)c.scale(-1,1);
      c.beginPath();c.moveTo(-34,-8);c.lineTo(1,-8);c.lineTo(-6,-29);
      c.lineTo(36,0);c.lineTo(-6,29);c.lineTo(1,8);c.lineTo(-34,8);
      c.closePath();c.fill();
      c.restore();
    }
    c.save();c.translate(8,229);doubleArrow(c);c.restore();
    c.save();c.translate(128,431);
    c.fillStyle="#c5241b";
    c.beginPath();
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4;
      c.lineTo(80*Math.cos(a),80*Math.sin(a));
    }
    c.closePath();c.fill();
    c.lineWidth=6;c.strokeStyle=c.fillStyle=white;c.stroke();
    c.font="bold 52px sans-serif";c.fillText("STOP",0,3,126);
    c.restore();
    c.translate(384,366);
    c.save();
    c.rotate(Math.PI/4);
    c.fillStyle="#ffbf08";
    c.beginPath();c.roundRect(-87,-87,174,174,10);c.fill();
    c.strokeStyle=ink;c.lineWidth=5;
    c.beginPath();c.roundRect(-79,-79,158,158,5);c.stroke();
    c.restore();
    c.fillStyle=ink;
    c.fillRect(-13,-75,26,150);c.fillRect(0,-13,65,26);
  });
}

export function orchardJunction(b:Batch,solids:ReturnType<typeof obstacles>,city?:City){
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  function post(x:number,z:number,top:number){
    const foot=fieldRise(x,z)-.21;
    b.box("#87918e",[x,(top+foot)/2,z],.082,top-foot,.082);
    b.box("#555f5e",[x,foot+.23,z],.124,.46,.124);
    solids.add(x,z,.13,.13,top,foot);
  }
  function face(x:number,y:number,z:number,nx:number,nz:number,w:number,
    left:number,top:number,width:number,height:number,reverse=false){
    const start=positions.length/3;
    for(const t of [0,1])for(const u of [0,1]){
      const d=(u-.5)*w;
      positions.push(x+nz*d+nx*.069,y+(t-.5)*w*height/width,z-nx*d+nz*.069);
      uv.push((left+(reverse ? 1-u:u)*width)/size,1-(top+(1-t)*height)/size);
    }
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  for(const x of [fork,yards[0].x]){
    // The outbound farm lane approaches on +X. Keep the double arrow
    // in that sight line and the backs of both panels out of the view
    // over a pickup entering from the middle of the junction.
    const guide=x===fork ? x:x+2.22;
    const z=orchardLane(guide)-4.93,y=fieldRise(guide,z);
    for(const side of [-1,1])post(guide+.54*side,z,y+(x===fork ? 2.86:2.29));
    face(guide,y+1.49,z,0,1,1.524,8,229,240,120);
    face(guide,y+2.17,z,0,1,2.56,6,6,500,100);
    if(x===fork)face(guide,y+2.73,z,0,1,2.56,6,118,500,100);
    // Arriving on either side road, the driver's right is increasing X.
    const u=x+4.52,v=orchardLane(x)+9.16,h=fieldRise(u,v);
    post(u,v,h+1.98);
    face(u,h+1.76,v,0,1,.93,48,351,160,160);
  }
  for(const side of [-1,1]){
    const x=fork+side*29,z=orchardLane(x)-side*4.53,y=fieldRise(x,z);
    const angle=Math.atan((orchardLane(x+1)-orchardLane(x-1))/2);
    post(x,z,y+2.03);
    face(x,y+1.82,z,side*Math.cos(angle),side*Math.sin(angle),1.35,260,242,248,248,side>0);
  }
  const signs=reflectiveSigns(city,panels(),positions,uv,indices);
  signs.name="Orchard Walk / junction guides";
  return signs;
}
