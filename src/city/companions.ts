import * as T from "three";
import { buildAirframe } from "../aircraft/airframe";
import { engineDisplay, newInspection } from "../aircraft/engineCycle";
import { newFlight } from "../aircraft/flight";
import { rollingSierra } from "../components/powertrain/pickup/complete";
import { createIntegra } from "../components/powertrain/integra";
import { installBay } from "../components/powertrain/integra/bay";
import { inspection } from "../components/powertrain/integra/inspection";
import { optics, rearLights, updateLights } from "../components/powertrain/roadLights";
import { isTestDrive, selectedVehicle, type VehicleModel } from "../components/powertrain/vehicles";
import { fleetModels } from "./fleet/catalog";
import { paintwork } from "./fleet/controls";
import { seatedDriver } from "./fleet/driver";
import { mergeParts } from "./fleet/geometry";
import { corner, type RoadFrame } from "./roadFrame";
import { automaticWipers } from "../components/powertrain/wipers";
import type { WeatherFront } from "./weather/conditions";

// From Marina Way the runway can occupy a few pixels, but the road view
// still submitted over 400 pieces of the companion. Its pose changes as
// one unit. Bake only opaque fixed parts, keeping the exact material,
// normals, upholstery UVs and shadow flags. Leave glass sorted separately.
function* groupParkedParts(root:T.Group){
  root.updateMatrixWorld(true);
  const inverse=root.matrixWorld.clone().invert();
  const groups=new Map<string,T.Mesh[]>();
  root.traverseVisible(part=>{
    if(!(part instanceof T.Mesh) || part.children.length || part instanceof T.InstancedMesh ||
       part instanceof T.SkinnedMesh || part.morphTargetInfluences || part.matrixWorld.determinant()<=0)return;
    const {material,geometry}=part;
    if(Array.isArray(material) || material.transparent || !material.depthWrite ||
       geometry.drawRange.start || geometry.drawRange.count!==Infinity)return;
    const key=[material.id,part.castShadow,part.receiveShadow,part.layers.mask,part.renderOrder,
      Object.keys(geometry.attributes).sort().join(",")].join("/");
    let parts=groups.get(key);
    if(!parts)groups.set(key,parts=[]);
    parts.push(part);
  });
  const transform=new T.Matrix4();
  let work=0;
  for(const parts of groups.values()){
    if(parts.length<2)continue;
    const first=parts[0];
    const geometry=mergeParts(parts.map(part=>part.geometry.clone()
      .applyMatrix4(transform.multiplyMatrices(inverse,part.matrixWorld))));
    const mesh=new T.Mesh(geometry,first.material);
    mesh.name="Port Alder / parked companion";
    mesh.castShadow=first.castShadow;
    mesh.receiveShadow=first.receiveShadow;
    mesh.layers.mask=first.layers.mask;
    mesh.renderOrder=first.renderOrder;
    for(const part of parts)part.removeFromParent();
    root.add(mesh);
    work+=geometry.attributes.position.count;
    if(work>=12000){work=0;yield;}
  }
}

export function* buildParkedPlane(parts:"separate"|"grouped"="separate") {
  const craft = yield* buildAirframe("parked");
  craft.update(newFlight(),engineDisplay("chase",newInspection()),false);
  if(parts==="grouped")yield* groupParkedParts(craft.plane);
  return craft.plane;
}

function rollingCar(kind:VehicleModel) {
  if(isTestDrive(kind)) {
    const root=fleetModels[kind].make();
    const lamps=optics(root);
    const rim=root.getObjectByName("SteeringWheel")!;
    const axis=new T.Vector3(1,rim.userData.slope,0).normalize();
    const wheels=root.children.filter(c=>c.name==="wheel");
    function apply(s:RoadFrame) {
      lamps(s.brake,s.left,s.right,s.phase);
      rim.quaternion.setFromAxisAngle(axis,s.steer*11.5);
    }
    return {root,wheels,apply};
  }
  if(kind==="sierra") {
    const {truck:root,steeringWheel,wheels,calipers,tailLightMaterial,lamps}=rollingSierra();
    function apply(s:RoadFrame,ambient:number) {
      steeringWheel.rotation.z=s.steer*11.5;
      rearLights(tailLightMaterial,lamps.stopLamp,s.brake,s.beam,ambient);
      updateLights(lamps,s,s.reverse,s.beam,ambient);
    }
    return {root,wheels,calipers,apply,panels:inspection(root)};
  }
  const car=createIntegra();
  installBay(car,true);
  const panels=inspection(car.body);
  function apply(s:RoadFrame,ambient:number) {
    car.steeringWheel.rotation.z=s.steer*11.5;
    rearLights(car.m.tail,car.m.stopLamp,s.brake,s.beam,ambient);
    updateLights(car.m,s,s.reverse,s.beam,ambient);
    car.showLights();
  }
  return {root:car.root,wheels:car.wheels,panels,apply};
}

function companion(kind:VehicleModel) {
  const {root,wheels,panels,calipers,apply}=rollingCar(kind);
  const wipers=automaticWipers(root,kind==="sierra");
  const driver=seatedDriver(kind);
  root.add(driver);
  const hubs=wheels.map((wheel,i)=>{
    const hub=kind==="integra" ? wheel.parent!:wheel;
    return {wheel,hub,index:corner(hub.position),caliper:calipers?.[i]};
  });
  const parked:RoadFrame={kind,paint:"",seated:false,velocity:0,spin:[0,0,0,0],steer:0,leftSteer:0,rightSteer:0,
    brake:false,reverse:false,left:false,right:false,phase:0};
  let previous:RoadFrame|undefined,previousLight=-1;
  function update(s=parked,dt=0,front?:WeatherFront,ambient=0) {
    panels?.(s.open??"",dt,s.roofOpen);
    wipers?.update(s.glassWater??front?.rain.value??0,front?.clock.value??0,dt,s.seated,s.wipe);
    if(previous===s && previousLight===ambient) return;
    previous=s;
    previousLight=ambient;
    driver.visible=s.seated;
    apply(s,ambient);
    for(const {hub,wheel,index,caliper} of hubs) {
      const yaw=index===0 ? s.leftSteer:index===1 ? s.rightSteer:0;
      if(hub===wheel) wheel.rotation.set(0,yaw,s.spin[index],"YXZ");
      else {
        hub.rotation.y=yaw;
        wheel.rotation.z=s.spin[index];
      }
      if(caliper) caliper.rotation.y=yaw;
    }
  }
  update();
  return {root,update};
}

// A second simulator tab can change vehicles during flight. Keep at most
// one copy of each model, owned and disposed by the aircraft scene.
export function roadCompanion() {
  const root=new T.Group();
  const models=new Map<VehicleModel,ReturnType<typeof companion>>();
  let selected:VehicleModel|undefined;
  let paint="";
  let live=false;
  function show(kind:VehicleModel,hex:string) {
    if(selected===kind && paint===hex) return;
    if(selected && selected!==kind) {
      const old=models.get(selected)!;
      old.update(undefined,2);
      old.root.visible=false;
    }
    let car=models.get(kind);
    if(!car) {
      car=companion(kind);
      models.set(kind,car);
      root.add(car.root);
    }
    selected=kind;
    paint=hex;
    car.root.visible=true;
    paintwork(car.root,paint);
  }
  function saved() {
    const {model,paint}=selectedVehicle();
    show(model,paint);
  }
  function update(s:RoadFrame|undefined,dt:number,front?:WeatherFront,ambient=0) {
    if(s) show(s.kind,s.paint);
    else if(live) saved();
    live=!!s;
    models.get(selected!)!.update(s,dt,front,ambient);
  }
  function change(event:StorageEvent) {
    if(!live && (event.key==="sim.model" || event.key==="sim.paint")) saved();
  }
  saved();
  window.addEventListener("storage",change);
  return {root,update,dispose:()=>window.removeEventListener("storage",change)};
}
