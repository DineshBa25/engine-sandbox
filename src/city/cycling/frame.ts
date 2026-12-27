import * as T from "three";
import { turnCurvature, type Motorist } from "../mobility";
import { wheelbase } from "./dispatch";

// The white lens is on the bars. The red one is fixed to the luggage rack.
export const headlamp=new T.Vector3(.458,1.011,0);
export const tailLamp=new T.Vector3(-.739,.695,0);

// Reuse these transforms across riders. Render the front wheel, grips and
// wet-road light sources with the same steering angle and frame lean.
export function bicycleFrame() {
  const frame=new T.Matrix4(),turn=new T.Matrix4(),work=new T.Matrix4();
  function align(b:Motorist) {
    const k=turnCurvature(b),stop=Math.max(0,1-b.speed/.95);
    const lean=Math.atan(k*b.speed*b.speed/9.81)-.065*stop;
    frame.makeRotationY(-b.heading).setPosition(b.x,.004,b.z).multiply(work.makeRotationX(lean));
    const half=wheelbase/2;
    turn.makeTranslation(half,0,0).multiply(work.makeRotationY(-Math.atan(wheelbase*k)))
      .multiply(work.makeTranslation(-half,0,0));
    return stop;
  }
  return {frame,turn,align};
}
