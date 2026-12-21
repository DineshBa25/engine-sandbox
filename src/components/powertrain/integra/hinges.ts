import * as T from "three";
import { assemble, upholstery } from "./assembly";
import { panelMotion } from "./panelMotion";
import { sides, type Body, type Finishes } from "./surfaces";
import { positions, doorName } from "./latches";
export { positions } from "./latches";

// Build in vehicle coordinates, then put each door's local origin on its pins.
export function hingedDoors(trim:T.Group,m:Finishes) {
  const panels=new Map<number,Body[]>();
  for(const s of sides) {
    panels.set(s,positions.map(({row})=>{
      const pivot=new T.Group(), detail=new T.Group();
      pivot.name=doorName(row,s);
      detail.name=pivot.name+"Card";
      pivot.add(detail);
      trim.add(pivot);
      return {skin:pivot,detail,m};
    }));
  }
  function finish() {
    const cards:T.Group[]=[];
    for(const [s,doors] of panels) doors.forEach(({skin:pivot,detail},i)=>{
      for(const part of detail.children.slice()) {
        if(part instanceof T.Mesh && part.material===m.paint) pivot.add(part);
      }
      upholstery(detail);
      assemble(pivot);
      const {x,z}=positions[i];
      pivot.position.set(x,0,z*s);
      for(const child of pivot.children) child.position.sub(pivot.position);
      cards.push(detail);
    });
    return cards;
  }
  return {panels,finish};
}
export type DoorSet=ReturnType<typeof hingedDoors>["panels"];

export function openDoorsClip() {
  const tracks=sides.flatMap(s=>positions.map(({row,angle})=>{
    const rotations=[0,.062,.394,.872,.985,1].flatMap(t=>{
      const half=-s*t*angle*.5;
      return [0,Math.sin(half),0,Math.cos(half)];
    });
    return new T.QuaternionKeyframeTrack(doorName(row,s)+".quaternion",[0,.132,.34,.62,.79,.92],rotations);
  }));
  return new T.AnimationClip("OpenDoors",.92,tracks);
}

export function doorMotion(body:T.Object3D,clip=openDoorsClip()) {
  if(!body.getObjectByName("FrontLeftDoor")) return;
  // Scrub each track independently, also when the GLB supplies one
  // combined OpenDoors animation. Never reset the other three hinges.
  const hinges=clip.tracks.map(track=>({
    name:track.name.split(".")[0],
    move:panelMotion(body,new T.AnimationClip(track.name,clip.duration,[track])),
  }));
  return (open:boolean|string,dt:number)=>{
    let moving=false;
    for(const hinge of hinges) {
      if(hinge.move(open===true || open===hinge.name,dt)) moving=true;
    }
    return moving;
  };
}

export function frameDoors(camera:T.PerspectiveCamera,target:T.Vector3,scale=1,ground=0) {
  target.set(.202*scale,ground+.57*scale,0);
  const distance=Math.max(6.56,11.65/camera.aspect)*scale;
  camera.position.set(.946,.387,1).setLength(distance).add(target);
}
