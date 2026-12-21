import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { river } from "../plan";
import type { City } from "../scenery";
import { club } from "./course";

export function clubhouse({box,world,part,solids,shade}:City) {
  const x=river.south,z=club.z;
  const ink="#19354b",teal="#1f867e",gold="#f8b748";
  box("#c6c0ac",x+1.92,.006,z,4.11,.117,61);
  for(let k=-15;k<=15;k++) {
    box(ink,x+.06,.53,z+2*k,.095,1.08,.095);
    if(k%3===0) part("light","#fff1b9",x+.06,1.13,z+2*k,.12,.112,.12);
  }
  for(const h of [.35,.59,1.05]) box(ink,x+.06,h,z,.078,.081,60.08);
  solids.add(x+.06,z,.113,60.08,1.14);
  const map=canvasMap(768,210,c=>{
    c.fillStyle=ink;
    c.fillRect(0,0,768,210);
    c.fillStyle=gold;
    c.fillRect(0,193,768,17);
    c.font="bold 80px sans-serif";
    c.fillStyle="#fffcec";
    c.fillText(club.name,32,97,704);
    c.font="bold 39px monospace";
    c.fillStyle="#89ffe1";
    c.fillText("RIVER WALK   /   CREW PRACTICE",35,160,698);
  });
  const board=new T.PlaneGeometry(4.1,1.122);
  const face=new T.MeshBasicMaterial({map,toneMapped:false});
  for(const side of [-1,1]) {
    const u=z+10*side;
    box(ink,x+.06,1.68,u,.12,1.17,4.15);
    solids.add(x+.06,u,.14,4.15,2.28);
    const sign=new T.Mesh(board,face);
    sign.position.set(x+.135,1.68,u);
    sign.rotation.y=Math.PI/2;
    world.add(sign);
    shade.pool(x+1,u,7,true);
    // Two sets of lane buoys leave a clear corridor around every blade.
    for(let j=-7;j<=4;j++) {
      const b=(river.north+river.south)/2+side*29;
      part("column",j%2 ? gold:teal,b,-1.91,z+j*22,.46,.4,.46);
      part("light","#fff2b4",b,-1.66,z+j*22,.156,.18,.156,true);
    }
  }
  // Floating launch and its low rubber fenders, below pedestrian level.
  const dock=z-23;
  box(ink,x-2.17,-1.935,dock,3.21,.51,19);
  for(let i=-37;i<=37;i++) box(i%3 ? "#b88957":"#bf9563",x-2.17,-1.631,dock+i*.25,3.22,.11,.234,true);
  for(let i=-4;i<=4;i++) {
    part("column",ink,x-3.94,-1.934,dock+i*2.27,.34,.63,.34);
    part("column",gold,x-3.94,-1.67,dock+i*2.27,.35,.063,.35);
  }
}
