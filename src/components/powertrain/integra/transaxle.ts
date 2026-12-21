import * as T from "three";
import { box } from "../bodyGeometry";
import { cylinderAlongZ } from "../geometry";
import { variator } from "./variator";
import { axle, line, radius, sides, type Finishes } from "./surfaces";

export const engineScale = .129;
const crankX = -1.61;
const offsetZ = -.415;
const height = .515;
export const exhaustRoute = [
  new T.Vector3(-2.2,-1.86,3.43),
  new T.Vector3(offsetZ/engineScale,-2.36,6.5),
  new T.Vector3(offsetZ/engineScale,-2.36,15.5),
  new T.Vector3(offsetZ/engineScale,-2.36,(1.735-crankX)/engineScale),
];

export function transaxle(parent: T.Group, engine: T.Group, converter: T.Group, m: Finishes) {
  const transverse = new T.Group();
  transverse.position.set(crankX,height,offsetZ);
  transverse.rotation.y = Math.PI/2;
  transverse.scale.setScalar(engineScale);
  transverse.add(engine,converter);
  parent.add(transverse);

  const shafts = new T.Group(), frame = new T.Group();
  const { pulleys, spin } = variator(crankX, height-.98*engineScale, m);
  parent.add(shafts,pulleys,frame);
  const shaft=cylinderAlongZ(.032,1.56,m.rotor);
  shaft.position.set(-axle,radius,0);
  shafts.add(shaft);
  const diff=cylinderAlongZ(.102,.159,m.alloy);
  diff.position.set(-axle,radius,-.352);
  shafts.add(diff);
  const muffler=box(frame,m.rotor,[1.728,.24,0],[.258,.148,.76],.07);
  for (const x of [-axle,axle]) box(frame,m.black,[x,.244,0],[.101,.079,1.02],.021);
  for (const side of sides) {
    box(frame,m.alloy,[0,.211,side*.481],[3.26,.08,.072],.018);
    for(const x of [-axle,axle]) {
      line(frame,m.rotor,[[x-.17,.244,side*.45],[x,.277,side*.723],[x+.17,.244,side*.45]],.026);
    }
    line(frame,m.rotor,[[muffler.position.x,.221,.32*side],[1.793,.218,.632*side],[2.22,.203,.651*side]],.038);
  }
  function update(turbine: number, output: number, angularSpeed: number, dt: number) {
    shaft.rotateY(angularSpeed * dt);
    if(pulleys.visible) spin(turbine, output, dt);
  }
  return { pulleys,shaft,frame,update };
}
