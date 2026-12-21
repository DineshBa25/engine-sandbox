import * as T from "three";
import { cylinderAlongZ } from "../geometry";
import { cvt } from "../vehicles";
import { axle, sides, type Finishes } from "./surfaces";

// Approximate the belt's constant length by keeping the sum of running
// radii fixed. Both discs have the same linear speed at the contact patch.
export function beltRadii(ratio: number) {
  const input = .142 / (1 + T.MathUtils.clamp(ratio, cvt.high, cvt.low));
  return { input, output: .142 - input };
}

export function variator(crankX: number, crankY: number, m: Finishes) {
  const pulleys = new T.Group();
  const distance = -axle - crankX;
  pulleys.position.set(crankX, crankY, -.455);
  const discs = [0, distance].map(x => {
    const carrier = new T.Group();
    carrier.position.x = x;
    pulleys.add(carrier);
    const faces = sides.map(side => {
      const cone = new T.Mesh(new T.CylinderGeometry(.109, .027, .011, 56), m.rotor);
      cone.rotation.x = side * Math.PI / 2;
      carrier.add(cone);
      const hub = cylinderAlongZ(.036, .026, m.alloy);
      hub.position.z = .023 * side;
      carrier.add(hub);
      for (let i=0; i<6; i++) {
        const bolt = cylinderAlongZ(.004, .009, m.chrome, 8);
        const a = i * Math.PI / 3;
        bolt.position.set(.025*Math.cos(a), .025*Math.sin(a), .036*side);
        carrier.add(bolt);
      }
      return cone;
    });
    return { carrier, faces };
  });
  const count = 100;
  const belt = new T.InstancedMesh(new T.BoxGeometry(.009, .009, .029), m.black, count);
  pulleys.add(belt);
  const plate = new T.Matrix4();
  let travel = 0, lastRatio = -1;
  function spin(turbine: number, wheel: number, dt: number) {
    const secondary = wheel * cvt.final;
    const ratio = secondary > .001 ? turbine / secondary : cvt.low;
    if (ratio === lastRatio && !secondary && !turbine) return;
    lastRatio = ratio;
    const { input, output } = beltRadii(ratio);
    discs[0].carrier.rotation.z -= turbine * dt;
    discs[1].carrier.rotation.z -= secondary * dt;
    for (const [i,r] of [input,output].entries()) {
      discs[i].faces.forEach((face,j) => {
        face.position.z = sides[j] * (.02 - (r-.027)*.011/.082);
      });
    }
    const a = Math.acos((input-output)/distance);
    const straight = distance*Math.sin(a);
    const first = 2*(Math.PI-a)*input;
    const second = 2*a*output;
    const length = first + second + 2*straight;
    travel = (travel + turbine*input*dt) % length;
    for (let i=0; i<count; i++) {
      const t = (i*length/count+travel)%length;
      let x=0, y=0, normal=0;
      if (t<first) {
        normal = 2*Math.PI-a-t/input;
        x = input*Math.cos(normal);
        y = input*Math.sin(normal);
      } else if (t>=first+straight && t<first+straight+second) {
        normal = a-(t-first-straight)/output;
        x = distance+output*Math.cos(normal);
        y = output*Math.sin(normal);
      } else {
        const top = t<first+straight;
        normal = top ? a : -a;
        const span = top ? t-first : length-t;
        x = input*Math.cos(a)+span*Math.sin(a);
        y = (input*Math.sin(a)-span*Math.cos(a))*(top ? 1 : -1);
      }
      belt.setMatrixAt(i,plate.makeRotationZ(normal).setPosition(x,y,0));
    }
    belt.instanceMatrix.needsUpdate = true;
  }
  spin(0,0,0);
  return { pulleys, spin };
}
