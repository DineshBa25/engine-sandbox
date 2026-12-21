import * as T from "three";
import { fleetModels, type Model } from "../../city/fleet/catalog";
import { bodies } from "../../city/fleet/specs";
import { paintwork } from "../../city/fleet/controls";
import { seatedDriver } from "../../city/fleet/driver";
import type { DrivetrainTelemetry } from "../../engine";
import { unitsPerMetre as scale, vehicleLayout, type RoadLayout } from "./layout";
import { driverCamera } from "./driverCamera";
import type { RoadMotion } from "./roadMotion";
import { optics, type Indicators } from "./roadLights";
import { testDrives } from "./testDrives";
import { selectedPaint } from "./vehicles";
import { fleetPowertrain } from "./fleetPowertrain";

export function createTestCar(kind:Model,paint=selectedPaint()) {
  const preset=testDrives[kind];
  const root=fleetModels[kind].make();
  paintwork(root,paint);
  const lights=optics(root);
  lights(false,false,false,0);
  const steering=root.getObjectByName("SteeringWheel")!;
  const axis=new T.Vector3(1,steering.userData.slope,0).normalize();
  const wheels=root.children.filter(child=>child.name==="wheel").map(hub=>({
    hub,front:hub.position.x<0,left:hub.position.z>0,angle:0,
  }));
  const front=wheels.find(w=>w.front)!.hub.position;
  const rear=wheels.find(w=>!w.front)!.hub.position;
  root.scale.setScalar(scale);
  root.position.y=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
  const layout:RoadLayout={
    frontAxleX:front.x*scale,rearAxleX:rear.x*scale,wheelCenterZ:Math.abs(front.z)*scale,
    wheelCenterY:root.position.y+front.y*scale,rollingRadius:preset.radius*scale,
    rearTrackHalf:Math.abs(rear.z)*scale,
    chassisFrameCenterX:0,dimensions:bodies[kind],
  };
  function animate(motion:RoadMotion,state:DrivetrainTelemetry,dt:number,angular:number,signals:Indicators) {
    for(const wheel of wheels) {
      const side=wheel.left ? motion.left:motion.right;
      wheel.angle=(wheel.angle+angular*dt*(wheel.front ? side.front:side.rear))%(2*Math.PI);
      wheel.hub.rotation.set(0,wheel.front ? side.steer:0,wheel.angle,"YXZ");
    }
    steering.quaternion.setFromAxisAngle(axis,motion.steer*11.5);
    lights(state.brake>2,signals.left,signals.right,signals.phase);
  }
  function install(assembly:T.Group,motion:RoadMotion,camera:T.PerspectiveCamera,canvas:HTMLCanvasElement,
    label:Parameters<typeof fleetPowertrain>[3]) {
    assembly.add(root);
    const body=new T.Group();
    body.name="Body";
    for(const child of root.children.slice()) if(child.name!=="wheel") body.add(child);
    root.add(body);
    const cockpit=driverCamera({root,kind},camera,canvas);
    const driver=seatedDriver(kind);
    body.add(driver);
    const shell=new Map<T.Mesh,T.Material|T.Material[]>();
    const ghost=new T.MeshBasicMaterial({color:0x8fcfff,transparent:true,opacity:.047,depthWrite:false});
    body.traverse(part=>{
      if(part instanceof T.Mesh) shell.set(part,part.material);
    });
    const engine=fleetPowertrain(kind,root,layout,label);
    let opened=false;
    function cutaway(open:boolean) {
      if(opened===open) return;
      opened=open;
      shell.forEach((original,part)=>part.material=open ? ghost:original);
      if(!open) ghost.dispose();
    }
    function update(state:DrivetrainTelemetry,dt:number,angular:number,signals:Indicators) {
      animate(motion,state,dt,angular,signals);
      engine(state,dt,angular,opened || !body.visible);
    }
    return {body,cockpit,driver,wheels:wheels.map(w=>w.hub),cutaway,update};
  }
  return {layout,preset,root,install,animate};
}
