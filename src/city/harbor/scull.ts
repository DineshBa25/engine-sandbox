import * as T from "three";
import { model } from "./model";

const carbon="#17293b",steel="#9cbbc2",white="#fff8e0";
export const spacing=1.85;
export const lock={x:.02,y:.419,z:.796};
export const grip=.635;
export const shoe={x:-.366,y:.204};
export const hip=.298;
export const shoulder=.434;

export function shell(seats:number) {
  const b=model(),mid=spacing*(seats-1)/2;
  const end=mid+2.49;
  const stations=[[-end,.007,.228],[-mid-1.18,.224,.199],[-mid,.263,.174],
    [mid,.263,.174],[mid+1,.218,.2],[end,.009,.247]];
  for(let j=1;j<stations.length;j++) {
    const [x,w,h]=stations[j-1],[u,d,k]=stations[j];
    b.faces(white,[[x,h,-w],[u,k,-d],[u,k,d],[x,h,-w],[u,k,d],[x,h,w]]);
    for(const s of [-1,1]) {
      b.faces("#69acb1",[[x,h,w*s],[u,k,d*s],[u,-.164,0],[x,h,w*s],[u,-.164,0],[x,-.164,0]]);
      b.span(carbon,[x,h,w*s],[u,k,d*s],.033);
    }
  }
  b.add(new T.SphereGeometry(.052,7,5),white,[end,.238,0]);
  for(let i=0;i<seats;i++) {
    const x=spacing*i-mid;
    b.box(carbon,[x+.09,.203,0],1.29,.027,.365);
    for(const s of [-1,1]) {
      b.box(steel,[x+.38,.22,s*.108],.764,.024,.023);
      b.span(steel,[x+.46,.192,s*.224],[x+lock.x,.36,s*lock.z],.046);
      b.span(steel,[x-.275,.192,s*.224],[x+lock.x,.36,s*lock.z],.036);
      b.box(carbon,[x+lock.x,.396,s*lock.z],.075,.136,.082);
      b.box(white,[x+shoe.x,.242,s*.108],.156,.081,.139);
    }
  }
  return b.finish();
}

// Local +Z points outboard. Mirror the entire pivot (including its feather)
// so the two blades catch together and both handles stay inside the boat.
export function oar() {
  const b=model();
  b.box(carbon,[0,0,.581],.046,.046,2.646);
  b.box(white,[0,0,-.595],.058,.058,.29);
  b.box("#fed435",[0,0,.006],.081,.081,.245);
  b.box(white,[0,0,2.031],.034,.181,.414);
  b.box("#df4533",[0,0,2.146],.037,.182,.061);
  b.box(carbon,[0,0,2.217],.035,.181,.04);
  return b.finish();
}

export function rower() {
  const b=model();
  b.box(carbon,[0,.029,0],.238,.159,.304);
  b.box(white,[0,.275,0],.252,.37,.357);
  b.box(carbon,[-.005,.165,0],.262,.046,.364);
  for(const s of [-1,1]) {
    b.box("#fff6cc",[-.128,.288,.108*s],.021,.286,.042);
    b.box(white,[0,shoulder-.015,s*.179],.17,.127,.088);
  }
  b.box(carbon,[0,.482,0],.124,.126,.117);
  return b.finish();
}

export function face() {
  const b=model();
  b.add(new T.DodecahedronGeometry(.124).scale(.93,1.16,.88),white,[0,.615,0]);
  b.box(white,[-.104,.596,0],.052,.048,.046);
  return b.finish();
}

export function cap() {
  const b=model();
  b.add(new T.SphereGeometry(.132,9,5,0,Math.PI*2,0,1.36),white,[0,.617,0]);
  b.box(white,[-.092,.657,0],.216,.024,.218);
  b.box(carbon,[-.096,.626,0],.065,.05,.175);
  b.box("#92caeb",[-.13,.632,0],.01,.017,.148);
  return b.finish();
}
