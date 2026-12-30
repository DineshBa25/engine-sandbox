import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { birchJunction, stopLanes, type Lane } from "./junctions";
import { halfRoad } from "./plan";
import type { City } from "./scenery";
import { postedMph, signDistance, speedSigns } from "./speedZones";

// R2-1 speed limits and W1-7 arrows share a texture and a single mesh.
// The direction of travel determines the normal, including on the return trip.
function routePanels() {
  return canvasMap(256,256,c=>{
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
    c.translate(8,132);
    c.fillStyle="#ffbf08";
    c.beginPath();c.roundRect(0,0,240,120,8);c.fill();
    c.strokeStyle=c.fillStyle=black;
    c.lineWidth=4;
    c.beginPath();c.roundRect(6,6,228,108,5);c.stroke();
    c.beginPath();
    c.moveTo(16,60);c.lineTo(70,16);c.lineTo(70,44);c.lineTo(170,44);c.lineTo(170,16);
    c.lineTo(224,60);c.lineTo(170,104);c.lineTo(170,76);c.lineTo(70,76);c.lineTo(70,104);
    c.closePath();c.fill();
  });
}

export function routeSigns(city:City) {
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  function install(lane:Lane,arrow:boolean) {
    const {from,dx,dz}=lane;
    // A 2.2 m public sidewalk runs continuously along the airfield.
    // The support belongs in the strip behind it.
    const setback=lane.to===birchJunction ? 2.68:.55;
    const along=arrow ? lane.length+halfRoad+setback:signDistance;
    const across=arrow ? lane.offset:halfRoad+.55;
    const x=from.x+dx*along-dz*across,z=from.z+dz*along+dx*across;
    const width=arrow ? 1.524:.6096,height=.762;
    const top=2.3+height;
    city.box("#818e94",x,top/2,z,.073,top,.073,true);
    city.box("#545e68",x,.21,z,.129,.42,.129,true);
    city.solids.add(x,z,.13,.13,top);
    const start=positions.length/3;
    const u=arrow ? 8:postedMph(lane)===20 ? 16:144;
    const v=arrow ? 132:4;
    for(const t of [0,1])for(const s of [0,1]) {
      const side=(s-.5)*width;
      positions.push(x-.052*dx-dz*side,2.3+height*t,z-.052*dz+dx*side);
      uv.push((u+s*(arrow ? 240:96))/256,1-(v+(1-t)*120)/256);
    }
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  for(const lane of speedSigns)install(lane,false);
  for(const lane of stopLanes)if(lane.to===birchJunction || (lane.to.z===-1440 && lane.dz===-1))install(lane,true);
  const mesh=reflectiveSigns(city,routePanels(),positions,uv,indices);
  mesh.name="Speed limits and T-junction arrows";
  city.world.add(mesh);
}

export function reflectiveSigns(city:City,map:T.Texture,positions:number[],uv:number[],indices:number[]) {
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const metal=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.4});
  metal.onBeforeCompile=shader=>{
    city.shade.blockers.apply(shader);
    shader.fragmentShader="#define STREET_RETROREFLECTION\n"+shader.fragmentShader.replace(
      "#include <map_fragment>",`#include <map_fragment>
        vec3 roadReturn=gl_FrontFacing ? .32*diffuseColor.rgb*diffuseColor.rgb : vec3(0.);
        if(!gl_FrontFacing)diffuseColor.rgb=vec3(.28,.32,.34);
        else totalEmissiveRadiance+=.24*diffuseColor.rgb;`).replace(
      "#include <opaque_fragment>",`if(gl_FrontFacing)outgoingLight=min(outgoingLight,1.45*diffuseColor.rgb);
        #include <opaque_fragment>`);
  };
  return new T.Mesh(geo,metal);
}
