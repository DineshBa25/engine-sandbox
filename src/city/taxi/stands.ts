import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import type { City } from "../scenery";
import { curbHeight } from "../paving";
import { pineAvenue } from "../junctions";
import { bays } from "./routes";

export function taxiStands(city:City) {
  const {box,part,world}=city;
  const sign=new T.MeshBasicMaterial({map:canvasMap(512,320,c=>{
    c.fillStyle="#f9bf25";
    c.fillRect(0,0,512,320);
    c.fillStyle="#162129";
    for(let i=0;i<16;i++) for(const j of [0,1]) c.fillRect(i*32,((i+j)%2)*32+j*256,32,32);
    c.font="900 153px sans-serif";
    c.textAlign="center";
    c.fillText("TAXI",256,213,468);
  })});
  const plane=new T.PlaneGeometry(.92,.575);
  const amber="#ffbd1a",iron="#1b2631";
  for(const rank of bays) {
    const d=rank.lane.dx;
    const x=rank.x+3.2*d,z=rank.lane.from.z+8.31*d;
    part("column",iron,x,1.46,z,.097,2.92,.097);
    part("column",amber,x,.83,z,.107,.37,.107);
    part("column",iron,x,.24,z,.221,.34,.221);
    box(iron,x,2.65,z,.976,.63,.113);
    for(const side of [-1,1]) {
      const face=new T.Mesh(plane,sign);
      face.position.set(x,2.65,z+side*.058);
      if(side<0) face.rotation.y=Math.PI;
      world.add(face);
      box(amber,rank.x+side*3.48,.007,rank.z,.12,.008,2.56,true);
    }
    box(amber,rank.x,.008,rank.z-1.22*d,6.96,.008,.12,true);
    if(rank.lane.from.z===pineAvenue) {
      // Wrap the paint just over the vertical face of the 60 mm curb.
      box(amber,rank.x,curbHeight/2,z-.22*d,7.04,curbHeight+.008,.19,true);
    } else box(amber,rank.x,.163,z-.32*d,7.04,.04,.19,true);
    city.solids.add(x,z,.19,.19,2.96);
  }
}

// Build one small coloured mesh for all roof beacons. The glyphs face both
// directions and share the same draw call as the checker band and plinth.
export function cabBeacon() {
  const positions:number[]=[],colors:number[]=[];
  const black=new T.Color("#10181b"),gold=new T.Color("#ffbf1c"),face=new T.Color("#fff6cc");
  function block(x:number,y:number,z:number,l:number,h:number,w:number,color:T.Color) {
    const geo=new T.BoxGeometry(l,h,w).translate(x,y,z).toNonIndexed();
    positions.push(...geo.attributes.position.array);
    for(let i=0;i<geo.attributes.position.count;i++) colors.push(color.r,color.g,color.b);
  }
  block(.21,1.471,0,.253,.075,.72,black);
  block(.21,1.588,0,.189,.161,.65,face);
  const glyphs=["111 010 101 111","010 101 101 010","010 111 010 010","010 101 101 010","010 101 101 111"];
  for(const side of [-1,1]) {
    for(let i=0;i<glyphs.length;i++) {
      for(let j=0;j<glyphs[i].length;j++) if(glyphs[i][j]==="1")
        block(.21+.097*side,1.591+(2-i)*.023,(7-j)*.03*side,.008,.023,.03,black);
    }
    for(let i=0;i<12;i++) if(i%2) block(.21+.13*side,1.483,(i-5.5)*.058,.009,.036,.058,gold);
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  mesh.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  return mesh;
}
