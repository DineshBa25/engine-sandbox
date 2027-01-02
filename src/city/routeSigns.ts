import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { birchJunction, curbLaneEnds, lanes, stopLanes, type Lane } from "./junctions";
import { stationExits } from "./fuel";
import { streetAt } from "./streetNames";
import { halfRoad } from "./plan";
import type { City } from "./scenery";
import { postedMph, signDistance, speedSigns } from "./speedZones";
import { visitorRows } from "./architecture/pineLayout";
import { landing } from "./architecture/pineStop";

// Each guide faces one driveway. From the northbound pump lane
// the pier is on the right. From the southbound lane it is on the left.
const guideHeight=192,atlasWidth=384,turnRow=256+stationExits.length*guideHeight,atlasHeight=turnRow+128;
function directions(c:CanvasRenderingContext2D){
  c.textAlign="center";
  c.textBaseline="middle";
  c.lineJoin="round";
  for(const [i,{x,side}] of stationExits.entries()){
    c.save();
    c.translate(0,256+i*guideHeight);
    c.fillStyle="#006047";
    c.strokeStyle="#fffef3";
    c.lineWidth=4;
    c.beginPath();c.roundRect(4,4,376,184,11);c.fill();c.stroke();
    c.fillStyle="#fffef3";
    c.fillRect(6,61,372,3);
    c.font="bold 43px sans-serif";
    c.fillText(streetAt(x),192,34,340);
    for(const dir of [-1,1]){
      const y=dir<0 ? 94:152;
      c.font="bold 45px sans-serif";
      c.fillText(dir===side ? "Airport Rd":"Harbor Pier",192-dir*33,y+1,282);
      c.save();
      c.translate(192+dir*147,y);
      c.scale(dir,1);
      c.beginPath();
      c.moveTo(-30,-6);c.lineTo(5,-6);c.lineTo(0,-21);c.lineTo(32,0);
      c.lineTo(0,21);c.lineTo(5,6);c.lineTo(-30,6);c.closePath();c.fill();
      c.restore();
    }
    c.restore();
  }
}

// R2-1 speed limits, R3-7 lane controls, W1-7 arrows and destination boards share one mesh.
// The direction of travel determines the normal, including on the return trip.
function routePanels() {
  return canvasMap(atlasWidth,atlasHeight,c=>{
    c.save();
    directions(c);
    c.restore();
    // Share the unused right margin of the road atlas with Pine Avenue.
    c.save();
    c.translate(260,4);
    c.textAlign="center";
    c.fillStyle="#fffef5";
    c.beginPath();c.roundRect(0,0,120,150,8);c.fill();
    c.lineWidth=4;
    c.fillStyle=c.strokeStyle="#006245";
    c.beginPath();c.roundRect(5,5,110,140,5);c.stroke();
    c.font="bold 129px sans-serif";
    c.fillText("P",60,104,96);
    c.font="bold 23px sans-serif";
    c.fillText("VISITOR",60,133,102);
    c.translate(0,160);
    c.fillStyle="#11413b";
    c.fillRect(0,0,120,84);
    c.fillStyle="#ffca76";
    for(const [x,w] of [[36,12],[84,12],[60,19]]){
      c.beginPath();c.moveTo(x-w,32);c.lineTo(x,36-w*1.62);c.lineTo(x+w,32);c.fill();
      c.fillRect(x-1.5,32,3,5);
    }
    c.fillStyle="#fff8e2";
    c.font="bold 25px sans-serif";
    c.fillText("PINE",60,56);
    c.fillText("HILLS",60,79);
    c.restore();
    const black="#101319";
    for(const [column,limit] of [20,25].entries()) {
      c.save();
      c.translate(16+128*column,4);
      c.fillStyle="#fafaf3";
      c.beginPath();c.roundRect(0,0,96,120,7);c.fill();
      c.lineWidth=3;
      c.strokeStyle=c.fillStyle=black;
      c.beginPath();c.roundRect(4,4,88,112,4);c.stroke();
      c.textAlign="center";
      c.font="bold 21px sans-serif";
      c.fillText("SPEED",48,26,74);
      c.fillText("LIMIT",48,47,62);
      c.font="bold 76px sans-serif";
      c.fillText(String(limit),48,108,76);
      c.restore();
    }
    c.save();
    c.translate(4,turnRow+4);
    c.fillStyle="#fafaf3";
    c.beginPath();c.roundRect(0,0,120,120,7);c.fill();
    c.lineWidth=3;
    c.strokeStyle=c.fillStyle=black;
    c.beginPath();c.roundRect(4,4,112,112,4);c.stroke();
    c.font="bold 23px sans-serif";c.textAlign="center";
    c.fillText("RIGHT LANE",60,35,97);
    c.fillText("MUST",60,68,97);
    c.fillText("TURN RIGHT",60,100,97);
    c.restore();
    c.translate(8,132);
    doubleArrow(c);
  });
}

export function doubleArrow(c:CanvasRenderingContext2D){
  c.fillStyle="#ffbf08";
  c.beginPath();c.roundRect(0,0,240,120,8);c.fill();
  c.strokeStyle=c.fillStyle="#101319";
  c.lineWidth=4;
  c.beginPath();c.roundRect(6,6,228,108,5);c.stroke();
  c.beginPath();
  c.moveTo(16,60);c.lineTo(70,16);c.lineTo(70,44);c.lineTo(170,44);c.lineTo(170,16);
  c.lineTo(224,60);c.lineTo(170,104);c.lineTo(170,76);c.lineTo(70,76);c.lineTo(70,104);
  c.closePath();c.fill();
}

export function routeSigns(city:City) {
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  function install(lane:Lane,kind:"arrow"|"limit"|"right") {
    const {from,dx,dz}=lane;
    const arrow=kind==="arrow",right=kind==="right";
    // A 2.2 m public sidewalk runs continuously along the airfield.
    // The support belongs in the strip behind it.
    const setback=lane.to===birchJunction ? 2.68:.55;
    const along=arrow ? lane.length+halfRoad+setback:right ? lane.length-62:signDistance;
    const across=arrow ? lane.offset:halfRoad+.55;
    const x=from.x+dx*along-dz*across,z=from.z+dz*along+dx*across;
    const width=arrow ? 1.524:right ? .9144:.6096,height=right ? .9144:.762;
    const top=2.3+height;
    city.box("#818e94",x,top/2,z,.073,top,.073,true);
    city.box("#545e68",x,.21,z,.129,.42,.129,true);
    city.solids.add(x,z,.13,.13,top);
    const start=positions.length/3;
    const u=arrow ? 8:right ? 4:postedMph(lane)===20 ? 16:144;
    const v=arrow ? 132:right ? turnRow+4:4;
    const pixels=arrow ? 240:right ? 120:96;
    for(const t of [0,1])for(const s of [0,1]) {
      const side=(s-.5)*width;
      positions.push(x-.052*dx-dz*side,2.3+height*t,z-.052*dz+dx*side);
      uv.push((u+s*pixels)/atlasWidth,1-(v+(1-t)*120)/atlasHeight);
    }
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  for(const lane of speedSigns)install(lane,"limit");
  for(const lane of stopLanes)if(lane.to===birchJunction || (lane.to.z===-1440 && lane.dz===-1))install(lane,"arrow");
  for(const lane of lanes)if(curbLaneEnds(lane))install(lane,"right");
  function plate(x:number,y:number,z:number,dz:number,row:number,h:number){
    const start=positions.length/3;
    for(const t of [0,1])for(const s of [0,1]){
      positions.push(x,y+(t-.5)*Math.abs(dz)*h/120,z+(s-.5)*dz);
      uv.push((260+s*120)/atlasWidth,1-(row+(1-t)*h)/atlasHeight);
    }
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  for(const {signX:x,side,lane} of visitorRows){
    const z=lane.from.z+side*(halfRoad+.45);
    city.box("#869291",x,1.57,z,.075,3.14,.075,true);
    city.box("#455854",x,.258,z,.155,.396,.155,true);
    city.box("#105b44",x,.915,z,.083,.209,.083,true);
    city.solids.add(x,z,.155,.155,3.14);
    plate(x-side*.047,2.713,z,side*.754,4,150);
  }
  for(const s of [-1,1]){
    const {x,z}=landing;
    city.box("#efe0bd",x+s*2.066,2.288,z,.071,.756,1.036,true);
    city.solids.add(x+s*2.066,z,.071,1.036,2.666,1.91);
    plate(x+s*2.11,2.288,z,-s*.975,164,84);
  }
  // The far verge keeps both public sidewalks and the sight triangle
  // at each driveway clear. The panels sit above walking head height.
  for(const [i,gate] of stationExits.entries()){
    const {side,z}=gate,x=gate.x+side*(halfRoad+3.08);
    for(const d of [-1,1]){
      const v=z+d*1.26;
      city.box("#8f999d",x,2.09,v,.099,4.18,.099);
      city.box("#aaa9a1",x,.217,v,.312,.4,.312,true);
      city.solids.add(x,v,.31,.31,.42);
      city.solids.add(x,v,.1,.1,4.18);
    }
    for(const y of [2.44,3.99])city.box("#788382",x-side*.074,y,z,.044,.084,3.89,true);
    const start=positions.length/3;
    for(const t of [0,1])for(const u of [0,1]){
      positions.push(x-side*.105,2.15+t*2.12,z+side*(u-.5)*4.24);
      uv.push(u,1-(256+(i+1-t)*guideHeight)/atlasHeight);
    }
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  const mesh=reflectiveSigns(city,routePanels(),positions,uv,indices);
  mesh.name="Speed limits, T-junction arrows, forecourt directions and Pine Avenue parking";
  city.world.add(mesh);
}

export function reflectiveSigns(city:City|undefined,map:T.Texture,positions:number[],uv:number[],indices:number[]) {
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new T.Mesh(geo,reflectiveFace(city,map));
}

export function reflectiveFace(city:City|undefined,map:T.Texture) {
  const metal=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.4});
  metal.onBeforeCompile=shader=>{
    city?.shade.blockers.apply(shader);
    shader.fragmentShader="#define STREET_RETROREFLECTION\n"+shader.fragmentShader.replace(
      "#include <map_fragment>",`#include <map_fragment>
        vec3 roadReturn=gl_FrontFacing ? .32*diffuseColor.rgb*diffuseColor.rgb : vec3(0.);
        if(!gl_FrontFacing)diffuseColor.rgb=vec3(.28,.32,.34);
        else totalEmissiveRadiance+=.24*diffuseColor.rgb;`).replace(
      "#include <opaque_fragment>",`if(gl_FrontFacing)outgoingLight=min(outgoingLight,1.45*diffuseColor.rgb);
        #include <opaque_fragment>`);
  };
  return metal;
}
