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
    // A single amber marker fits between the double yellow lines. On a
    // median each direction has its own set just inside the yellow border.
    function marker(x:number,y:number,lens:string) {
      c.fillStyle="#292927";
      c.fillRect(x-.074,y-.064,.148,.128);
      c.fillStyle=lens;
      c.fillRect(x-.052,y-.049,.104,.098);
    }
    for(const x of [4,12]) {
      if(divided || side>0)marker(x,divided ? inner-.22:0,"#ffdd83");
      marker(x,outer+.115,"#e9e7dc");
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
  paintReturn(asphalt.material);
  asphalt.receiveShadow=true;
  world.add(asphalt);
}

// Use the same cross sections as the asphalt atlas. A projected marker
// quickly becomes smaller than one pixel along the road. Integrate its
// footprint across the pixel to reduce shimmer through a moving windscreen.
function paintReturn(material:T.MeshStandardMaterial) {
  const wet=material.onBeforeCompile;
  material.onBeforeCompile=(shader,renderer)=>{
    wet.call(material,shader,renderer);
    shader.fragmentShader="#define STREET_RETROREFLECTION\n"+shader.fragmentShader.replace(
      "#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
      #if NUM_SPOT_LIGHT_MAPS > 0
        vec2 laneUv=vMapUv*vec2(${span.toFixed(1)},${height.toFixed(1)});
        vec2 footprint=max(fwidth(laneUv),vec2(.004));
        vec3 roadReturn=vec3(0.);
        if(laneUv.y>${plain.toFixed(1)} && footprint.x<5.) {
          float local=step(${(plain+span).toFixed(1)},laneUv.y);
          float lateral=abs(laneUv.y-(${(plain+halfRoad).toFixed(1)}+local*${span.toFixed(1)}));
          float offset=mix(${medianOffset.toFixed(2)},${localOffset.toFixed(2)},local);
          float innerEdge=offset-${(travelWidth/2).toFixed(3)};
          float outerEdge=offset+${(travelWidth/2).toFixed(3)};
          vec2 paint=abs(lateral-vec2(innerEdge-.055,outerEdge));
          vec2 line=1.-smoothstep(vec2(.0),vec2(.115+footprint.y*.52),paint);
          line*=min(1.,.13/footprint.y);
          float station=abs(mod(laneUv.x,8.)-4.);
          vec2 lens=abs(lateral-vec2((innerEdge-.22)*(1.-local),outerEdge+.115));
          vec2 glint=1.-smoothstep(vec2(0.),vec2(.072+footprint.y*1.22),lens);
          glint*=1.-smoothstep(.0,.075+footprint.x*1.22,station);
          glint*=min(1.,.12/footprint.y)*min(1.,.22/footprint.x);
          vec2 backscatter=line*(.060-.032*wet)+glint*1.85;
          roadReturn=backscatter.x*vec3(1.,.59,.069)+backscatter.y*vec3(1.,.99,.92);
        }
      #endif`);
  };
}
