import {cabinFrame} from "./cabinFrame";
import {stationZ,wheelSide,type WheelDetail} from "./controlWheel";
import type {Pilot} from "./ranges";
import type {V} from "./shape";

export const wheelEyeX=-14.833,wheelEyeY=3.802;

// The overview stays level with the airframe so roll remains visible.
// The three closer inspections ride the selected part as the wheel moves.
export function wheelView(seat:Pilot,detail:WheelDetail|undefined,aspect:number,h:number,hangar:boolean,narrow:boolean){
  const side=wheelSide(seat);
  const top=hangar ? 6:narrow ? 92:54;
  const bottom=hangar ? 6:100;
  const room=Math.max(.21,Math.min(1,(h-72)/(top+bottom)));
  function frame(eye:V,high:number,low:number,minHalf:number){
    const {pitch,fov}=cabinFrame(h,top*room,bottom*room,high,low,minHalf/aspect);
    const angles:V=[0,pitch,fov];
    return {eye,angles};
  }
  switch(detail){
    case "switches":return frame([.143,.051,.122*side],.259,-.461,.535);
    case "memory":return frame([.121,.052,-.142*side],.218,-.432,.403);
    case "checklist":return frame([.235,0,0],.326,-.695,.31);
    default:return frame([wheelEyeX,wheelEyeY,stationZ*side],.15,-.599,.438);
  }
}
