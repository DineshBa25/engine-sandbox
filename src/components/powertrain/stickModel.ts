import * as T from "three";
import type { DrivetrainTelemetry } from "../../engine";
import { sticks } from "./manual";
import type { VehicleModel } from "./vehicles";
import { assemble } from "./integra/assembly";
import { cylinder } from "./geometry";

// Local X is the input shaft. Every pair stays in mesh; the selector locks
// just one free-running wheel to the parallel output shaft.
export function stickModel(model:VehicleModel) {
  const spec=sticks[model]!;
  const root=new T.Group(),flywheel=new T.Group(),disc=new T.Group(),input=new T.Group(),output=new T.Group();
  root.name="Manual transmission";
  root.visible=false;
  const steel=new T.MeshStandardMaterial({color:0xb2bfca,metalness:.64,roughness:.32});
  const dark=new T.MeshStandardMaterial({color:0x394450,metalness:.54,roughness:.46});
  const brass=new T.MeshStandardMaterial({color:0xe3ab50,metalness:.58,roughness:.31});
  const hot=new T.MeshStandardMaterial({color:0xde4d36,metalness:.3,roughness:.41});
  root.add(flywheel,disc,input,output);
  output.position.y=-.122;
  function drum(group:T.Group,x:number,r:number,w:number,m:T.Material) {
    const part=cylinder(r,w,m,36);
    part.position.x=x;
    group.add(part);
  }
  function gear(group:T.Group,x:number,teeth:number) {
    const r=teeth*.002;
    drum(group,x,r-.0027,.023,steel);
    drum(group,x,r*.49,.029,dark);
    for(let i=0;i<teeth;i++) {
      const a=i*Math.PI*2/teeth;
      const tooth=new T.Mesh(new T.BoxGeometry(.023,.006,.0056),steel);
      tooth.position.set(x,r*Math.cos(a),r*Math.sin(a));
      tooth.rotation.x=a;
      group.add(tooth);
    }
  }
  drum(flywheel,.022,.125,.044,dark);
  drum(flywheel,.048,.123,.008,steel);
  drum(disc,0,.104,.012,hot);
  drum(disc,.01,.095,.008,brass);
  for(let i=0;i<12;i++) {
    const bolt=cylinder(.005,.015,brass,8);
    bolt.position.set(.05,.114*Math.cos(i*Math.PI/6),.114*Math.sin(i*Math.PI/6));
    flywheel.add(bolt);
  }
  drum(input,.217,.014,.347,steel);
  drum(output,.252,.014,.302,dark);
  drum(output,.391,.064,.023,brass);
  const positions=spec.gears.map((_,i)=>.119+i*.246/(spec.gears.length-1));
  const wheels=spec.gears.map((ratio,i)=>{
    const wheel=new T.Group();
    const teeth=Math.round(61/(1+ratio));
    gear(input,positions[i],teeth);
    gear(wheel,positions[i],61-teeth);
    wheel.position.y=output.position.y;
    root.add(wheel);
    return wheel;
  });
  const selector=cylinder(.038,.01,brass);
  selector.position.y=output.position.y;
  root.add(selector);
  for(const part of [flywheel,disc,input,output,...wheels]) assemble(part);
  function update(state:DrivetrainTelemetry,angular:number,dt:number) {
    root.visible=!!state.manual;
    if(!root.visible) return;
    flywheel.rotation.x=state.crankAngle;
    disc.position.x=.059+.019*(1-state.lockup);
    input.rotation.x+=state.turbineRpm*Math.PI/30*dt;
    disc.rotation.x=input.rotation.x;
    output.rotation.x-=angular*spec.final*dt;
    const engaged=state.transmission==="D";
    selector.visible=engaged;
    selector.position.x=(positions[state.gear-1]??positions[0])+.017;
    wheels.forEach((wheel,i)=>{
      wheel.rotation.x=-input.rotation.x/spec.gears[i];
      const material=engaged && i+1===state.gear ? hot:steel;
      for(const part of wheel.children) if(part instanceof T.Mesh && part.material!==dark) part.material=material;
    });
  }
  return {root,disc,update};
}
