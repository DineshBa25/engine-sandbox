import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { halfRoad, localOffset, medianOffset, seeded, travelWidth } from "./plan";
import { junctions, lanes, minorApproach, stopBar } from "./junctions";
import type { City } from "./scenery";
import { wetPavement } from "./weather/pavement";

const span=2*halfRoad, pixels=512, density=pixels/span;
const plain=4, height=span*2+plain;

// Paint in metres, with u along the street and v towards the right curb.
// Both cross sections and an unmarked junction swatch share one material.
function markings(c:CanvasRenderingContext2D,offset:number) {
  const divided=offset===medianOffset;
  const inner=offset-travelWidth/2,outer=offset+travelWidth/2;
  const yellow="#f2b342", white="#e5e3d7";
  const rng=seeded(divided ? 183:415);
  c.save();
  c.setTransform(density,0,0,-density,0,(divided ? 1.5:.5)*pixels);
  function strip(y:number,width:number,color:string) {
    c.fillStyle=color;
    c.fillRect(0,y-width/2,span,width);
  }
  function stripe(x:number,y:number,u:number,v:number,width:number,color:string) {
    c.beginPath();
    c.moveTo(x,y);
    c.lineTo(u,v);
    c.lineWidth=width;
    c.strokeStyle=color;
    c.stroke();
  }
  if(divided) {
    strip(0,2*inner,"#171b212e");
    for(let x=2;x<span;x+=4) stripe(x-inner,inner,x+inner,-inner,.24,"#dba244");
  }
  for(const side of [-1,1]) {
    c.save();
    if(side<0) {
      c.translate(span,0);
      c.rotate(Math.PI);
    }
    // Street grime at the curb and two gently polished wheel tracks.
    const shadow=c.createLinearGradient(0,5.4,0,halfRoad);
    shadow.addColorStop(0,"#0d141b00");
    shadow.addColorStop(1,"#0d141b80");
    c.fillStyle=shadow;
    c.fillRect(0,5.4,span,halfRoad-5.4);
    for(const wheel of [offset-.79,offset+.79]) {
      const path=c.createLinearGradient(0,wheel-.47,0,wheel+.47);
      path.addColorStop(0,"#070c1100");
      path.addColorStop(.5,"#070c113a");
      path.addColorStop(1,"#070c1100");
      c.fillStyle=path;
      c.fillRect(0,wheel-.47,span,.94);
    }
    // Bitumen seams in the shoulder, kept out of the lane paint.
    let y=5.62+rng()*.51;
    for(let x=2;x<6;x+=.25) {
      const next=y+(rng()-.5)*.26;
      stripe(x,y,x+.25,next,.032,"#16171ac4");
      y=next;
    }
    strip(inner-.055,.11,yellow);
    strip(outer,.12,white);
    // Short parking guides leave an unmarked shoulder on local streets.
    if(!divided) for(const x of [1,9]) {
      c.fillStyle=white;
      c.fillRect(x-.56,5.31,1.12,.1);
      c.fillRect(x-.05,5.41,.1,.46);
    }
    // Flush reflectors, recessed iron grate and jointed concrete gutter.
    for(const x of [1,9]) {
      c.fillStyle="#292927";
      c.fillRect(x-.07,inner-.13,.16,.15);
      c.fillStyle="#ffdd83";
      c.fillRect(x-.058,inner-.11,.115,.11);
    }
    strip(7.78,.44,"#828483");
    strip(7.56,.035,"#222b30");
    for(let x=1;x<span;x+=2) stripe(x,7.56,x,8,.024,"#41424a");
    c.fillStyle="#1e262a";
    c.fillRect(3.12,7.44,.88,.53);
    c.fillStyle="#65707a";
    for(let i=0;i<10;i++) c.fillRect(3.17+i*.083,7.47,.04,.46);
    c.fillRect(3.12,7.69,.88,.045);
    c.restore();
  }
  c.restore();
}

function asphaltMap(random:City["random"]) {
  const map=canvasMap(pixels,height*density,c=>{
    c.fillStyle="#4a5056";
    c.fillRect(0,0,pixels,pixels);
    // Preserve the shared seeded sequence used to place scenery downstream.
    for(let i=0;i<30000;i++) {
      c.fillStyle=i%2 ? "#fff1":"#0001";
      c.fillRect(random()*pixels,random()*pixels,2,2);
    }
    c.drawImage(c.canvas,0,0,pixels,pixels,0,pixels,pixels,pixels);
    c.drawImage(c.canvas,0,0,pixels,plain*density,0,2*pixels,pixels,plain*density);
    markings(c,localOffset);
    markings(c,medianOffset);
  });
  map.wrapS=T.RepeatWrapping;
  return map;
}

export function roadSurface() {
  const positions:number[]=[],uvs:number[]=[],indices:number[]=[];
  // All boundaries meet edge to edge. End the strip at the stop line on
  // signal approaches so no parking guides or centerlines cross the zebra.
  function quad(x:number,z:number,dx:number,dz:number,start:number,end:number,offset=0) {
    const base=positions.length/3;
    const center=offset ? height-(offset===medianOffset ? 1.5:.5)*span : plain/2;
    const half=offset ? halfRoad : plain/2-.5;
    for(const u of [start,end]) for(const side of [-1,1]) {
      positions.push(x+dx*u-dz*side*halfRoad,0,z+dz*u+dx*side*halfRoad);
      uvs.push((u-start)/span,(center+side*half)/height);
    }
    indices.push(base,base+1,base+3,base,base+3,base+2);
  }
  for(const node of junctions) quad(node.x,node.z,1,0,-halfRoad,halfRoad);
  for(const {from,to,dx,dz,length,offset} of lanes) {
    if(dx<0 || dz<0) continue;
    const start=from.signal || minorApproach(from,!!dx) ? stopBar:halfRoad;
    const end=length-(to.signal || minorApproach(to,!!dx) ? stopBar:halfRoad);
    if(start>halfRoad) quad(from.x,from.z,dx,dz,halfRoad,start);
    quad(from.x,from.z,dx,dz,start,end,offset);
    if(end<length-halfRoad) quad(from.x,from.z,dx,dz,end,length-halfRoad);
  }
  const surface=new T.BufferGeometry();
  surface.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  surface.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  return surface;
}

export function pavement({world,random,shade,front}:City) {
  const asphalt=new T.Mesh(roadSurface(),new T.MeshStandardMaterial({map:asphaltMap(random),roughness:.98}));
  shade.receive(asphalt.material,1,true);
  wetPavement(asphalt.material,front);
  asphalt.receiveShadow=true;
  world.add(asphalt);
}
