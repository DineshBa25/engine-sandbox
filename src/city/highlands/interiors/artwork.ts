import * as T from "three";
import {buildCanvasMap} from "../../../aircraft/geometry";

export type Picture = T.Mesh<T.BufferGeometry,T.MeshBasicMaterial | T.MeshStandardMaterial>;
type Paint = (ctx:CanvasRenderingContext2D)=>Generator<void>;

/** Keep each canvas private until complete. The city loader can yield between
 * layers, including during a large print, without changing the scene order. */
export function roomArtwork(room:T.Group) {
  const pictures:{mesh:Picture; width:number; height:number; draw:Paint}[]=[];

  function add(mesh:Picture,width:number,height:number,draw:Paint) {
    room.add(mesh);
    pictures.push({mesh,width,height,draw});
  }

  function* paint() {
    for(const {mesh,width,height,draw} of pictures) {
      mesh.material.map=yield* buildCanvasMap(width,height,draw);
      yield;
    }
    pictures.length=0;
  }

  return {add,paint};
}
