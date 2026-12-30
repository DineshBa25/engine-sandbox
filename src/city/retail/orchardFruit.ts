import * as T from "three";
import type {model} from "../harbor/model";

// Cross sections in millimetres. The shoulder rolls inwards at the stalk.
export function orchardFruit(kind:string){
  const pear=kind==="pear";
  const profile=pear ? [[0,-51],[37,-51],[55,-32],[58,-10],[51,19],[32,49],[24,79],[12,87],[0,84]]:
    kind==="peach" ? [[0,-58],[34,-45],[54,-26],[60,3],[54,32],[35,50],[20,53],[0,42]]:
    [[0,-41],[31,-53],[49,-39],[61,-4],[61,25],[48,46],[24,54],[0,40]];
  const shape=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*.001,y*.001)),10);
  const top=pear ? .084:.04;
  const leaf=new T.OctahedronGeometry(1).scale(.034,.005,.018).rotateZ(.34);
  return (b:ReturnType<typeof model>,x:number,y:number,z:number,color:string,tilt:number)=>{
    b.add(shape,color,[x,y,z]);
    b.span("#5a3923",[x,y+top-.005,z],[x+tilt*.014,y+top+.039,z],.007);
    if(tilt>0)b.add(leaf,"#5f892d",[x+.034,y+top+.04,z]);
  };
}
