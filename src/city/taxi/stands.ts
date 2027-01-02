import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import type { City } from "../scenery";
import { curbHeight } from "../paving";
import { airportAxis, airportCurb, airportEdge, halfRoad } from "../plan";
import { bays, ranks } from "./routes";

export function taxiStands(city:City) {
  const {box,part,world}=city;
  // Share the destination plates across both curbs. Each checkerboard
  // faces the street, the waiting passenger and both walking approaches.
  const w=256,h=176,cols=4,rows=Math.ceil(ranks.length/cols);
  const atlas=canvasMap(cols*w,rows*h,c=>{
    c.textAlign="center";
    for(const [i,rank] of ranks.entries()){
      const x=i%cols*w,y=Math.floor(i/cols)*h;
      c.fillStyle="#172732";
      c.fillRect(x,y,w,h);
      c.fillStyle="#ffbd1a";
      c.fillRect(x,y+3,w,119);
      c.fillStyle="#162129";
      for(let k=0;k<16;k++)c.fillRect(x+k*16,y+3+k%2*16,16,16);
      c.font="900 94px sans-serif";
      c.fillText("TAXI",x+w/2,y+112,232);
      c.fillStyle="#fff8df";
      c.font="bold 28px sans-serif";
      c.fillText(rank.name.toUpperCase(),x+w/2,y+158,228);
    }
  });
  const vertices:number[]=[],uv:number[]=[],index:number[]=[];
  function plate(id:number,x:number,z:number,dx:number,dz:number){
    const i=vertices.length/3;
    for(const v of [0,1])for(const u of [0,1]){
      vertices.push(x+dx*(u-.5),2.31+.64*v,z+dz*(u-.5));
      uv.push((id%cols+.015+.97*u)/cols,1-(Math.floor(id/cols)+.985-.97*v)/rows);
    }
    index.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  const amber="#ffbd1a",iron="#1b2631";
  for(const rank of bays) {
    const d=rank.lane.dx;
    const id=ranks.findIndex(r=>r.name===rank.name);
    const inset=rank.lane.from.z===airportAxis;
    const x=rank.x+(inset ? 10.4:3.2)*d,z=rank.lane.from.z+(halfRoad+.31)*d;
    const depth=inset ? airportCurb-airportEdge-.12:2.56;
    part("column",iron,x,1.46,z,.097,2.92,.097);
    part("column",amber,x,.83,z,.107,.37,.107);
    part("column",iron,x,curbHeight+.17,z,.221,.34,.221);
    box(iron,x,2.63,z,.976,.698,.113);
    box(iron,x-.447*d,2.63,z+.448*d,.104,.698,.8);
    for(const side of [-1,1]) {
      plate(id,x-.447*d+side*.063,z+.448*d,0,-.749*side);
      plate(id,x,z+side*.067,.916*side,0);
      box(amber,rank.x+side*3.48,.007,rank.z,.12,.008,depth,true);
    }
    box(amber,rank.x,.008,rank.z-(depth/2-.06)*d,6.82,.008,.12,true);
    // The yellow return covers the 60 mm curb from the gutter up to
    // the walking surface. Extend 5 mm over each face to avoid flicker.
    const curb=inset ? rank.lane.from.z+d*(airportCurb+.09):z-.22*d;
    box(amber,rank.x,curbHeight/2,curb,7.04,curbHeight+.02,.19,true);
    city.solids.add(x,z,.19,.19,2.98);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(index);
  const signs=new T.Mesh(g,new T.MeshBasicMaterial({map:atlas,toneMapped:false}));
  signs.name="Taxi stand destinations";
  world.add(signs);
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
