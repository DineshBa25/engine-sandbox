import type {Model} from "../fleet/specs";
import {floorY,villa,worldPoint} from "./sites";

export type KeyFob={display:Model;paint:string;pickup?:typeof galleryPickup};
export const galleryPickup={...worldPoint(villa,33.5,-1.62),height:floorY(villa,1),heading:0};
export const roadster:KeyFob={display:"miata",paint:"#f6efde"};
export const carriesKeys=(fob:KeyFob,kind:string,paint:string)=>
  fob.display===kind && fob.paint.slice(1)===paint;
