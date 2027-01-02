import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { apronEdge, halfRoad, localOffset, medianOffset, seeded, terminalGate, travelWidth } from "./plan";
import { airfieldJunction, carHold, junctions, lanes, orchardJunction, reverseLane, standardBay, stopBar, turnShift } from "./junctions";
import { orchardApron } from "./orchardEntry";
import type { City } from "./scenery";
import { wetPavement } from "./weather/pavement";
import { drainage, inlet, type Edge } from "./drainage";
import { pineFinish } from "./architecture/pine";
import { approachPaint, onlyStencil, stopStencil, streetPaint } from "./architecture/streetPaint";
import { gutterFinish } from "./architecture/gutter";

const span=2*halfRoad, pixels=512, density=pixels/span;
// Both lengths use the same swatch. Keep 32 pixels per metre across
// the paint and compress only the longitudinal spacing on short blocks.
const {length:bayLength,taper:bayTaper}=standardBay;
const plain=4, bayRows=bayLength/2, height=span*2+plain+bayRows;
const guideRow=bayRows+plain/2;
const yellow="#f2b342", white="#e5e3d7";

function turnBay(c:CanvasRenderingContext2D,edge:number) {
  // u increases towards the stop bar, positive v is the through lane.
  // Double yellow on the opposing side, a tapered neutral area and a
  // dotted white opening leading to the solid lane line.
  const far=-edge+.28;
  c.save();
  c.beginPath();
  c.moveTo(0,edge);
  c.lineTo(bayTaper,far);
  c.lineTo(0,far);
  c.closePath();
  c.save();
  c.clip();
  c.fillStyle="#171b212e";
  c.fillRect(0,-edge,bayTaper,edge*2);
  c.beginPath();
  for(let u=2;u<bayTaper;u+=4) {
    c.moveTo(u-edge,edge);
    c.lineTo(u+edge,-edge);
  }
  c.strokeStyle="#dba244";
  c.lineWidth=.24;
  c.stroke();
  c.restore();
  c.strokeStyle=c.fillStyle=yellow;
  c.lineWidth=.11;
  c.beginPath();
  c.moveTo(0,edge-.055);
  c.lineTo(bayTaper,far);
  c.lineTo(bayLength,far);
  c.moveTo(0,far);
  c.lineTo(bayTaper,far);
  c.stroke();
  c.fillStyle=white;
  for(let u=.65;u<bayTaper;u+=3.2) c.fillRect(u,edge-.09,.91,.18);
  c.fillRect(bayTaper,edge-.1,bayLength-bayTaper,.2);

  // The shaft bends to the driver's left. Stretch the word longitudinally
  // to keep it legible from a seated eye height.
  for(const u of [bayTaper+1.2,bayLength-8]) {
    c.beginPath();
    c.moveTo(u,.21);
    c.lineTo(u+3.18,.21);
    c.quadraticCurveTo(u+4.37,.21,u+4.37,-.42);
    c.lineTo(u+6.05,-.42);
    c.lineTo(u+4.04,-1.35);
    c.lineTo(u+2.03,-.42);
    c.lineTo(u+3.7,-.42);
    c.quadraticCurveTo(u+3.7,-.17,u+3.01,-.17);
    c.lineTo(u,-.17);
    c.closePath();
    c.fill();
  }
  c.translate(onlyStencil.along,onlyStencil.side);
  c.rotate(Math.PI/2);
  c.scale(.023,.083);
  c.font="900 40px sans-serif";
  c.textAlign="center";
  c.textBaseline="middle";
  c.fillText("ONLY",0,0,93);
  c.restore();
}

// Paint in metres, with u along the street and v towards the right curb.
// Both cross sections and an unmarked junction swatch share one material.
function markings(c:CanvasRenderingContext2D,offset:number,bay=false) {
  const divided=offset===medianOffset;
  const inner=offset-travelWidth/2,outer=offset+travelWidth/2;
  const length=bay ? bayLength:span;
  const rng=seeded(divided ? 183:415);
  c.save();
  if(bay)c.setTransform(0,-density/2,density,0,pixels/2,height*density);
  else c.setTransform(density,0,0,-density,0,(divided ? 1.5:.5)*pixels);
  function strip(y:number,width:number,color:string) {
    c.fillStyle=color;
    c.fillRect(0,y-width/2,length,width);
  }
  function stripe(x:number,y:number,u:number,v:number,width:number,color:string) {
    c.beginPath();
    c.moveTo(x,y);
    c.lineTo(u,v);
    c.lineWidth=width;
    c.strokeStyle=color;
    c.stroke();
  }
  if(bay) turnBay(c,inner);
  else if(divided) {
    strip(0,2*inner,"#171b212e");
    for(let x=2;x<span;x+=4) stripe(x-inner,inner,x+inner,-inner,.24,"#dba244");
  }
  for(const side of [-1,1]) {
    c.save();
    if(side<0) {
      c.translate(length,0);
      c.rotate(Math.PI);
    }
    // Street grime at the curb and two gently polished wheel tracks.
    const shadow=c.createLinearGradient(0,5.4,0,halfRoad);
    shadow.addColorStop(0,"#0d141b00");
    shadow.addColorStop(1,"#0d141b80");
    c.fillStyle=shadow;
    c.fillRect(0,5.4,length,halfRoad-5.4);
    for(const wheel of [offset-.79,offset+.79]) {
      const path=c.createLinearGradient(0,wheel-.47,0,wheel+.47);
      path.addColorStop(0,"#070c1100");
      path.addColorStop(.5,"#070c113a");
      path.addColorStop(1,"#070c1100");
      c.fillStyle=path;
      c.fillRect(0,wheel-.47,length,.94);
    }
    // Bitumen seams in the shoulder, kept out of the lane paint.
    let y=5.62+rng()*.51;
    for(let x=2;x<6;x+=.25) {
      const next=y+(rng()-.5)*.26;
      stripe(x,y,x+.25,next,.032,"#16171ac4");
      y=next;
    }
    // The local double yellow, edge lines and their lenses share
    // the same pixel coverage for daylight and headlights.
    if(divided){
      if(!bay || side<0)strip(inner-.055,.11,yellow);
      strip(outer,.12,white);
    }
    // A single amber marker fits between the double yellow lines. On a
    // median each direction has its own set just inside the yellow border.
    function marker(x:number,y:number,lens:string) {
      c.fillStyle="#292927";
      c.fillRect(x-.074,y-.064,.148,.128);
      c.fillStyle=lens;
      c.fillRect(x-.052,y-.049,.104,.098);
    }
    if(divided)for(let x=4;x<length;x+=8) {
      if(!bay || side<0)marker(x,inner-.22,"#ffdd83");
      marker(x,outer+.115,"#e9e7dc");
    }
    c.restore();
  }
  c.restore();
}

// Three junction patches share the row with unmarked asphalt. Grand
// and Library need guides on both axes, each exiting into a divided road.
const guideScale=(plain*density-4)/span;
const localGuide=.125, dividedGuide=.375, bothGuides=.625;
function turnGuides(c:CanvasRenderingContext2D,patch:number) {
  const x=patch*pixels;
  c.save();
  c.setTransform(guideScale,0,0,-guideScale,x,2*pixels+plain*density/2);
  const radius=carHold+(patch===localGuide ? localOffset:medianOffset);
  const center=-radius-turnShift;
  const edge=-halfRoad+.45;
  function sweep(r:number,width:number,color:string) {
    c.beginPath();
    c.moveTo(edge,center+r);
    c.arc(-carHold,center,r,Math.PI/2,Math.asin(Math.max(0,(edge-center)/r)),true);
    c.strokeStyle=color;
    c.lineWidth=width;
    c.stroke();
  }
  const turns=patch===bothGuides ? 4:2;
  for(let side=0;side<turns;side++) {
    c.setLineDash([]);
    for(const wheel of [radius-.79,radius+.79]) {
      sweep(wheel,.74,"#070c1117");
      sweep(wheel,.34,"#070c111d");
    }
    c.setLineDash([.61,1.22]);
    sweep(radius+travelWidth/2,.2,white);
    c.rotate(2*Math.PI/turns);
  }
  c.restore();
}

function asphaltMap(random:City["random"]) {
  const map=canvasMap(pixels,height*density,c=>{
    c.fillStyle="#4a5056";
    c.fillRect(0,0,pixels,height*density);
    // The old stone texture consumed two samples per fleck. Keep trees,
    // homes and traffic in place now that stone uses world coordinates.
    for(let i=0;i<60000;i++)random();
    turnGuides(c,localGuide);
    turnGuides(c,dividedGuide);
    turnGuides(c,bothGuides);
    // Use the free space to the right of the three guide patches.
    // Shorten the word along the street in the atlas only.
    c.save();
    c.font="900 123px sans-serif";
    c.textAlign="center";
    c.textBaseline="middle";
    c.fillStyle="#fff";
    c.fillText("STOP",stopStencil.center*density,(height-guideRow)*density+4,stopStencil.width*density-7);
    c.restore();
    markings(c,localOffset);
    markings(c,medianOffset);
    markings(c,medianOffset,true);
  });
  map.wrapS=T.RepeatWrapping;
  return map;
}

export function roadSurface() {
  const positions:number[]=[],uvs:number[]=[],indices:number[]=[],gutters:number[]=[];
  const {profiles}=drainage();
  let edge:Edge|undefined;
  const approaches:number[]=[];
  let near=0,far=0,blockLength=0,tracks=0;
  // All boundaries meet edge to edge. End the strip at the stop line on
  // marked approaches so no parking guides or centerlines cross the zebra.
  function quad(x:number,z:number,dx:number,dz:number,start:number,end:number,offset=0,bay=false,guide=0,
    startWidth=halfRoad,endWidth=halfRoad) {
    const base=positions.length/3;
    const center=offset ? height-(offset===medianOffset ? 1.5:.5)*span : guideRow;
    for(const u of [start,end]) for(const side of [-1,1]) {
      const lateral=side*(u===start ? startWidth:endWidth);
      positions.push(x+dx*u-dz*lateral,0,z+dz*u+dx*lateral);
      // Keep station and side in block coordinates, even where the far
      // lane's turn arrow needs the atlas to run in the opposite direction.
      const direction=dx+dz;
      approaches.push(near,far,blockLength,tracks);
      if(edge)gutters.push(u*direction-halfRoad-inlet.setback,lateral*direction,
        edge.pitch,Number(side*direction<0 ? edge.left:edge.right));
      else gutters.push(0,0,0,0);
      if(bay)uvs.push((side+1)/2,u===start ? 0:bayRows/height);
      else if(guide)uvs.push(guide+u*guideScale/pixels,
        (center+side*halfRoad*guideScale/density)/height);
      else if(offset)uvs.push((u-start)/span,(center+side*halfRoad)/height);
      // Use an 8 by 8 texel patch between the turn guides and STOP.
      // A single point gives the anisotropic sampler a zero-area footprint
      // and leaves black streaks across the junction on some drivers.
      else uvs.push((392+8*(u-start)/(end-start))/pixels,(guideRow+side*4/density)/height);
    }
    indices.push(base,base+1,base+3,base,base+3,base+2);
  }
  for(const node of junctions) {
    const through=node.signal && node.exits.find(l=>reverseLane(l).pairedBay);
    if(through) {
      const exit=node.exits.find(l=>!!l.dx!==!!through.dx)!;
      const patch=reverseLane(exit).pairedBay ? bothGuides:exit.offset===localOffset ? localGuide:dividedGuide;
      quad(node.x,node.z,through.dx,through.dz,-halfRoad,halfRoad,0,false,patch);
    } else quad(node.x,node.z,1,0,-halfRoad,halfRoad);
  }
  for(const lane of lanes) {
    const {from,dx,dz,length,offset}=lane;
    if(dx<0 || dz<0) continue;
    edge=profiles.get(lane);
    const reverse=reverseLane(lane);
    near=approachPaint(reverse);
    far=approachPaint(lane);
    blockLength=length;
    tracks=lane.outer ? 2:1;
    const start=near ? stopBar:halfRoad;
    const end=length-(far ? stopBar:halfRoad);
    if(start>halfRoad) quad(from.x,from.z,dx,dz,halfRoad,start);
    // Point each swatch toward its own junction. The regular strip fills
    // the space between them without a decal or a second layer of asphalt.
    const first=start+(reverse.leftBay?.length ?? 0),last=end-(lane.leftBay?.length ?? 0);
    if(reverse.leftBay)quad(from.x,from.z,-dx,-dz,-first,-start,offset,true);
    if(lane.leftBay)quad(from.x,from.z,dx,dz,last,end,offset,true);
    quad(from.x,from.z,dx,dz,first,last,offset);
    if(end<length-halfRoad) quad(from.x,from.z,dx,dz,end,length-halfRoad);
  }
  // The private drive has the same stop control as the opposite arm
  // but is not a route for through traffic. Paint it in the road batch
  // so the words and stripes receive the same headlights and rain.
  const {x,z,exits}=orchardJunction;
  near=approachPaint(reverseLane(exits.find(l=>l.dx===-1)!));
  tracks=1;
  far=0;
  blockLength=2*(orchardApron[orchardApron.length-1].x-x)+1;
  edge={left:false,right:false,pitch:0};
  for(let i=1;i<orchardApron.length;i++){
    const a=orchardApron[i-1],b=orchardApron[i];
    quad(x,z,1,0,a.x-x,b.x-x,0,false,0,a.r,b.r);
  }
  // Continue across Airport Road with one lane each way. The return
  // lane stops before the public sidewalk. No second road under the apron.
  near=approachPaint(reverseLane(airfieldJunction.exits.find(l=>l.dz===-1)!));
  const length=apronEdge-terminalGate.z;
  tracks=0; // No curb parking on the gate approach.
  blockLength=length*2;
  quad(terminalGate.x,terminalGate.z,0,1,halfRoad,stopBar);
  quad(terminalGate.x,terminalGate.z,0,1,stopBar,length,localOffset);
  const surface=new T.BufferGeometry();
  surface.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  surface.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
  surface.setAttribute("gutter",new T.Float32BufferAttribute(gutters,4));
  surface.setAttribute("approaches",new T.Uint16BufferAttribute(approaches,4));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  return surface;
}

export function pavement({world,random,shade,front,pine}:City) {
  const asphalt=new T.Mesh(roadSurface(),new T.MeshStandardMaterial({map:asphaltMap(random),roughness:.98}));
  shade.receive(asphalt.material,1,true);
  wetPavement(asphalt.material,front);
  paintReturn(asphalt.material);
  streetPaint(asphalt.material,span,height,guideRow);
  pineFinish(asphalt.material,pine.texture);
  gutterFinish(asphalt.material);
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
    shader.fragmentShader="#define STREET_RETROREFLECTION\n#define ROAD_AGGREGATE\n"+shader.fragmentShader.replace(
      "#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
      #if NUM_SPOT_LIGHT_MAPS > 0
        vec3 roadReturn=vec3(0.);
        bool bay=laneUv.y<${bayRows.toFixed(1)};
        if(bay) {
          laneUv=vec2(laneUv.y*2.,laneUv.x-${halfRoad.toFixed(1)});
          footprint=footprint.yx*vec2(2.,1.);
        } else laneUv.y-=${bayRows.toFixed(1)};
        if(twoWay){
          vec2 backscatter=lines*(.060-.032*wet)+lenses*1.85;
          roadReturn=backscatter.x*vec3(1.,.59,.069)+backscatter.y*vec3(1.,.99,.92);
        }else if(!bay && laneUv.y<=${plain.toFixed(1)} && laneUv.x<${(span*.75).toFixed(1)}) {
          roadReturn=vec3(1.,.99,.92)*smoothstep(.11,.54,diffuseColor.r)*(.060-.032*wet);
        } else if((bay || laneUv.y>${plain.toFixed(1)}) && footprint.x<5.) {
          float lateral=abs(bay ? laneUv.y:laneUv.y-${(plain+halfRoad).toFixed(1)});
          float offset=${medianOffset.toFixed(2)};
          float innerEdge=offset-${(travelWidth/2).toFixed(3)};
          float outerEdge=offset+${(travelWidth/2).toFixed(3)};
          vec2 paint=abs(lateral-vec2(innerEdge-.055,outerEdge));
          vec2 line=1.-smoothstep(vec2(.0),vec2(.115+footprint.y*.52),paint);
          line*=min(1.,.13/footprint.y);
          float station=abs(mod(laneUv.x,8.)-4.);
          vec2 lens=abs(lateral-vec2(innerEdge-.22,outerEdge+.115));
          vec2 glint=1.-smoothstep(vec2(0.),vec2(.072+footprint.y*1.22),lens);
          glint*=1.-smoothstep(.0,.075+footprint.x*1.22,station);
          glint*=min(1.,.12/footprint.y)*min(1.,.22/footprint.x);
          vec2 backscatter=line*(.060-.032*wet)+glint*1.85;
          roadReturn=backscatter.x*vec3(1.,.59,.069)+backscatter.y*vec3(1.,.99,.92);
          if(bay && lateral<innerEdge+.21) {
            // Sample paint coverage for the taper, arrows and dotted opening.
            // Only the opposing yellow edge retains a row of raised lenses.
            float ink=smoothstep(.11,.54,diffuseColor.r);
            vec3 tint=mix(vec3(1.,.59,.069),vec3(1.,.99,.92),smoothstep(.08,.41,diffuseColor.b));
            roadReturn=ink*tint*(.060-.032*wet);
            if(laneUv.y<0.)roadReturn+=glint.x*1.85*vec3(1.,.59,.069);
          }
        }
        // The airfield shoulder has its own unbroken row of studs.
        // Suppress the local-road row wherever the new finish covers it.
        roadReturn=roadReturn*(1.-fieldMask)+max(streetInk,pinePaint)*vec3(1.,.99,.92)*(.060-.032*wet);
        vec3 aggregate=min(diffuseColor.rgb,vec3(.10))*(.034*(1.-fieldMask));
      #endif`);
  };
}
