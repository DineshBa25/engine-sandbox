import * as T from "three";
import {model} from "../../city/harbor/model";
import type {Jet} from "./flight";
import {finish,shadow,silver,steel} from "./shape";

type Builder=ReturnType<typeof model>;
const floor=2.971,bar=floor+.009+.135+.018,neutral=-15.621;
const boot="#19232e",rubber="#101821",frame="#394654";
const stations=[.673,-.673];

function footwells(b:Builder){
  // Join the lower instrument panel to the floor behind both carriages.
  b.box(shadow,[-15.866,3.105,0],.069,.306,2.39);
  for(const seat of stations){
    const sideWall=Math.sign(seat)*1.012;
    // Drop the captain's return below the sweep of the steering hoop.
    const top=seat>0 ? 3.394:3.505;
    b.box(shadow,[-15.536,(top+2.965)/2,sideWall],.714,top-2.965,.048);
    b.box(frame,[-15.536,3.033,sideWall*.964],.694,.118,.03);
    b.box(frame,[-15.758,3.035,seat],.145,.128,.15);
    for(const side of [-1,1]){
      const z=seat+side*.16;
      b.box(boot,[-15.744,3.11,seat+side*.27],.19,.28,.017);
      b.box(frame,[-15.613,floor+.004,z],.426,.008,.187);
      b.box("#697781",[-15.59,floor+.008,z],.351,.002,.13);
      for(let j=-2;j<=2;j++){
        b.box("#414e57",[-15.59,floor+.009,z+j*.022],.321,.001,.003);
      }
      for(const dx of [-.16,.16])for(const dz of [-.055,.055]){
        b.addOwned(new T.CylinderGeometry(.0045,.0045,.002,6),silver,[-15.59+dx,floor+.009,z+dz]);
      }
      const guide=seat+side*.068;
      // Open longitudinal slot for each pedal axle.
      b.box(frame,[neutral,bar-.051,guide],.308,.05,.024);
      b.box(boot,[neutral,bar-.027,guide],.28,.006,.016);
      b.box(frame,[neutral,bar+.035,guide],.308,.018,.024);
      for(const stop of [-1,1]){
        b.box(frame,[neutral+stop*.144,bar,guide],.02,.059,.024);
      }
    }
  }
}

function pedal(b:Builder,z:number,side:number){
  const shaft=new T.CylinderGeometry(.018,.018,.19,14).rotateX(Math.PI/2);
  b.addOwned(shaft,steel,[0,0,z-.02*side]);
  b.addOwned(new T.CylinderGeometry(.019,.019,.116,14).rotateX(Math.PI/2),boot,[0,0,z]);
  for(const d of [-1,1]){
    const edge=z+d*.067;
    b.box(steel,[-.005,.095,edge],.025,.19,.012);
    b.box(silver,[.007,.091,edge],.004,.153,.006);
    b.addOwned(new T.CylinderGeometry(.01,.01,.005,8).rotateX(Math.PI/2),silver,[0,0,z+d*.074]);
  }
  // Recessed toe plate above the round rudder bar.
  b.box(steel,[-.004,.153,z],.023,.114,.15);
  b.box(boot,[.008,.154,z],.006,.094,.132);
  for(let i=0;i<6;i++){
    b.box("#707d89",[.012,.116+.015*i,z],.004,.006,.12);
  }
  b.box(rubber,[.013,.205,z],.014,.014,.15);
  b.box(silver,[.013,.103,z],.011,.009,.14);
}

export function rudderPedals(root:T.Group,b:Builder,mat:T.Material){
  footwells(b);
  // Left pedals at both seats share one transform, as do the right.
  const pedals=[1,-1].map(side=>{
    const assembly=model();
    for(const seat of stations)pedal(assembly,seat+.16*side,side);
    const mesh=finish(root,assembly.finish(),mat,side>0 ? "Left rudder pedals":"Right rudder pedals");
    mesh.position.set(neutral,bar,0);
    return {mesh,side};
  });
  return (s:Jet)=>{
    for(const {mesh,side} of pedals){
      mesh.position.x=neutral+side*.1*s.rudder;
      // The model has one brake channel. Park holds both toes forward.
      mesh.rotation.z=-.2+.38*(s.brake ? 1:s.pedal);
    }
  };
}
