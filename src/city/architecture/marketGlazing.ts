import * as T from "three";
import { marketFront,station } from "../fuel";
import { instances,model } from "../harbor/model";
import { shopGlass } from "../weather/shopGlass";
import type { City } from "../scenery";
import { doorTrack } from "./marketDoor";

const alloy="#425357",edge="#94a4a4",rubber="#132425",gold="#ffbf44",green="#08695e";

// Both faces of the leaf carry the safety marking. Rotating the other
// leaf through half a turn makes the two chevrons point outwards.
function doorFrame() {
  const {box,span,finish}=model();
  for(const s of [-1,1]) {
    box(alloy,[s*.458,1.376,0],.076,2.608,.078);
    box(rubber,[s*.415,1.382,0],.012,2.49,.031);
    box(edge,[s*.458,1.376,.039*s],.053,2.6,.004);
  }
  box(rubber,[-.497,1.376,0],.006,2.608,.05);
  box(alloy,[0,2.631,0],.866,.098,.076);
  box(alloy,[0,.159,0],.866,.174,.076);
  box(alloy,[0,1.01,0],.86,.081,.055);
  for(const s of [-1,1]) {
    box(edge,[0,.15,s*.04],.816,.122,.008);
    box(green,[0,1.01,s*.03],.816,.055,.007);
    box(gold,[0,1.39,s*.008],.834,.041,.005);
    box(green,[0,1.39,s*.012],.221,.179,.005);
    for(const dy of [-.047,.047])
      span("#fff8dd",[-.026,1.39+dy,s*.018],[.033,1.39,s*.018],.019);
  }
  return finish();
}

export function marketGlazing(city:City) {
  const {box,solids,shopDoor,world}=city;
  const x=station.x,z=marketFront;
  // Fixed operator cover, track, presence sensors and flush threshold.
  box(alloy,x,3.508,z,19.04,.554,.157,true);
  box(alloy,x,2.797,doorTrack,4.264,.222,.212,true);
  box(rubber,x,2.686,doorTrack,4.158,.016,.093,true);
  box(edge,x,.058,doorTrack,3.984,.014,.142,true);
  for(const s of [-1,1]) {
    box(rubber,x,.066,doorTrack+s*.041,3.986,.004,.009,true);
    box(rubber,x,2.809,doorTrack+s*.199,.354,.128,.194,true);
    city.part("light","#9adbb6",x,2.786,doorTrack+s*.298,.066,.016,.006,true);
    // Sidelight plinths keep feet away from the two sliding pockets.
    box(alloy,x+s*1.53,.122,doorTrack+.082,1.061,.131,.041,true);
    solids.add(x+s*1.53,doorTrack,1.061,.218,2.691);
  }
  solids.add(x,doorTrack,2,.079,2.69,0,(px,_pz,r)=>Math.abs(px-x)+r>shopDoor.gap);

  const panels=instances(world,doorFrame(),2,new T.MeshStandardMaterial({
    vertexColors:true,metalness:.22,roughness:.38,emissive:"#111919",
  }));
  panels.name="Alder Market sliding entrance";
  panels.position.set(x,0,doorTrack);
  const glass=shopGlass(new T.MeshPhysicalMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.15,opacity:.183,
    color:"#a5d7e1",metalness:.18,
  }),city.front);
  glass.forceSinglePass=true;
  const panes=instances(world,new T.PlaneGeometry(),18,glass);
  panes.name="Alder Market display glass and doors";
  panes.position.set(x,0,z);
  const matrix=new T.Matrix4();
  let index=2;
  for(const s of [-1,1])for(let i=0;i<4;i++) {
    const u=s*(2.06+2.12*i);
    panes.setMatrixAt(index++,matrix.makeScale(2.015,2.006,1).setPosition(u,1.696,0));
    panes.setMatrixAt(index++,matrix.makeScale(2.015,.481,1).setPosition(u,3.023,0));
  }
  shopDoor.connect(gap=>{
    for(let i=0;i<2;i++) {
      const u=(i ? 1:-1)*(.5+gap);
      panels.setMatrixAt(i,matrix.makeRotationY(i ? 0:Math.PI).setPosition(u,0,0));
      panes.setMatrixAt(i,matrix.makeScale(.834,2.355,1).setPosition(u,1.412,doorTrack-z));
    }
    panels.instanceMatrix.needsUpdate=true;
    panes.instanceMatrix.needsUpdate=true;
    panels.computeBoundingSphere();
    // The eight fixed windows on either side of the central opening
    // already bound the full travel of the moving glass.
  });
}
