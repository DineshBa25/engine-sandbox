import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import type {ParkingSpace} from "../fleet";
import {model} from "../harbor/model";
import type {Pose} from "../plan";
import {apron,far,local,near,rise,run,turn,worldPoint,type Garage} from "./sites";
import {perimeter} from "./terrace";
import {roadBodies} from "../fleet/specs";

// Keep the real entrance and open top. Below it, the street and aircraft
// see only the columns, edge lighting and parked cars behind the louvers.
export function skyline(g:Garage,rows:ParkingSpace[][]) {
  const root=new T.Group();
  root.name="Skyline / "+g.name;
  root.position.set(g.x,g.base,g.z);
  root.rotation.y=-Math.PI/2;
  const stone:T.BufferGeometry[]=[],lights:T.BufferGeometry[]=[];
  for(let level=1;level<g.levels;level++){
    const b=model(),lit=model();
    perimeter({b,lit,g,level});
    b.box("#59636b",[run/2,-.107,turn/2],run+2*apron,.214,far-near);
    // Recess the shaded core to preserve the visible depth at a glancing angle.
    // Stay clear of the last real switchback, visible from above.
    if(level<g.levels-1)b.box("#1c252b",[run/2,rise/2,turn/2],run+2*apron-14,rise,far-near-16);
    for(const car of rows[level-1]){
      if(!car.display || !car.paint)continue;
      const {width,length,height}=roadBodies[car.display];
      const {u,v}=local(g,car.x,car.z);
      b.box(car.paint,[u,height*.4,v],width,height*.64,length);
      b.box("#23313f",[u,height*.832,v],width*.89,height*.32,length*.61);
    }
    stone.push(b.finish().translate(0,level*rise,0));
    lights.push(lit.finish().translate(0,level*rise,0));
  }
  const shell=new T.Mesh(mergeGeometries(stone),new T.MeshStandardMaterial({vertexColors:true,roughness:.67,side:T.DoubleSide}));
  shell.receiveShadow=true;
  root.add(shell,new T.Mesh(mergeGeometries(lights),new T.MeshBasicMaterial({vertexColors:true})));
  root.visible=false;
  const centre=worldPoint(g,run/2,turn/2);
  let distant=false;
  function update(p:Pose) {
    const height=Math.max(0,p.height-g.base-g.levels*rise);
    const distance=Math.hypot(p.x-centre.x,p.z-centre.z,height);
    // Hysteresis prevents repeated swaps while orbiting near the boundary.
    root.visible=distant=distance>(distant ? 119:138);
  }
  return {root,update};
}
