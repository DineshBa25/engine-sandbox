import type {model} from "../../city/harbor/model";
import {axis,ellipse,navy,shadow,silver,type V} from "../jet/shape";
import {pivot} from "./taxiPath";

// Aircraft stations from the nose. The lens and the view share an optical
// axis. Positions and fields of view are estimates for this airframe.
const fin={x:65.31,y:23.25,down:21.16,fov:65};
const belly={x:13.8,y:2.13,down:13.25,fov:42};
function view({x,y,down,fov}:typeof fin){
  return [x-pivot,y,0,x-pivot-20,y-20*Math.tan(down*Math.PI/180),0,fov];
}
export const exteriorViews={"Tail cam":view(fin),"Taxi cam":view(belly)};

export function cameraPods(b:ReturnType<typeof model>){
  // The housings taper into the swept fin and the underside of the keel.
  // The forward rim stays behind the near plane of its own camera.
  for(const {x,y,down} of [fin,belly]){
    const position:V=[x,y,0];
    const part=(color:string,profile:[number,number][])=>{
      b.addOwned(axis(profile,12).rotateZ(down*Math.PI/180),color,position);
    };
    part("#18334a",[[0,0],[.006,.04]]);
    part(shadow,[[.006,.04],[-.004,.049],[-.004,.062]]);
    part(silver,[[-.004,.062],[.017,.075],[.147,.075]]);
  }
  b.addOwned(ellipse([[.056,.029,.046,.055],[.105,.043,.13,.102],
    [.43,.047,.162,.1],[.89,.05,.072,.015]],12),navy,[fin.x,fin.y,0]);
  b.addOwned(ellipse([[.056,.02,.046,.055],[.108,.098,.168,.094],
    [.274,.133,.176,.126],[.57,.21,.10,.1],[.84,.29,.041,.055]],12),silver,[belly.x,belly.y,0]);
}
