import * as T from "three";
import { createAirframe } from "../aircraft/airframe";
import { engineDisplay, newInspection } from "../aircraft/engineCycle";
import { newFlight } from "../aircraft/flight";
import { rollingSierra } from "../components/powertrain/pickup/complete";
import { createIntegra } from "../components/powertrain/integra";
import { installBay } from "../components/powertrain/integra/bay";
import { inspection } from "../components/powertrain/integra/inspection";
import { optics, updateLights } from "../components/powertrain/roadLights";
import { isTestDrive, selectedModel, type VehicleModel } from "../components/powertrain/vehicles";
import { fleetModels } from "./fleet/catalog";
import { paintwork } from "./fleet/controls";
import { seatedDriver } from "./fleet/driver";
import { corner, type RoadFrame } from "./roadFrame";
import { automaticWipers } from "../components/powertrain/wipers";
import type { WeatherFront } from "./weather/conditions";

export function parkedPlane() {
  const craft = createAirframe();
  craft.update(newFlight(),engineDisplay("chase",newInspection()),false);
  const model = new T.Group();
  model.add(craft.plane,craft.engine);
  return model;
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
    function apply(s:RoadFrame) {
      steeringWheel.rotation.z=s.steer*11.5;
      tailLightMaterial.emissiveIntensity=s.brake ? 4.8:.44;
      updateLights(lamps,s,s.reverse);
    }
    return {root,wheels,calipers,apply,panels:inspection(root)};
  }
  const car=createIntegra();
  installBay(car,true);
  const panels=inspection(car.body);
  function apply(s:RoadFrame) {
    car.steeringWheel.rotation.z=s.steer*11.5;
    car.m.tail.emissiveIntensity=s.brake ? 4.8:.44;
    updateLights(car.m,s,s.reverse);
  }
  return {root:car.root,wheels:car.wheels,panels,apply};
}

function companion(kind:VehicleModel) {
  const {root,wheels,panels,calipers,apply}=rollingCar(kind);
  const wipers=automaticWipers(root);
  const driver=seatedDriver(kind);
  root.add(driver);
  const hubs=wheels.map((wheel,i)=>{
    const hub=kind==="integra" ? wheel.parent!:wheel;
    return {wheel,hub,index:corner(hub.position),caliper:calipers?.[i]};
  });
  const parked:RoadFrame={kind,paint:"",seated:false,velocity:0,spin:[0,0,0,0],steer:0,leftSteer:0,rightSteer:0,
    brake:false,reverse:false,left:false,right:false,phase:0};
  let previous:RoadFrame|undefined;
  function update(s=parked,dt=0,front?:WeatherFront) {
    panels?.(s.open??"",dt,s.roofOpen);
    wipers?.update(front?.rain.value??0,front?.clock.value??0,dt,s.seated,s.wipe);
    if(previous===s) return;
    previous=s;
    driver.visible=s.seated;
    apply(s);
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
    let hex="";
    try { hex=localStorage.getItem("sim.paint") ?? ""; }
    catch { /* Stock finish without storage. */ }
    show(selectedModel(),hex);
  }
  function update(s:RoadFrame|undefined,dt:number,front?:WeatherFront) {
    if(s) show(s.kind,s.paint);
    else if(live) saved();
    live=!!s;
    models.get(selected!)!.update(s,dt,front);
  }
  function change(event:StorageEvent) {
    if(!live && (event.key==="sim.model" || event.key==="sim.paint")) saved();
  }
  saved();
  window.addEventListener("storage",change);
  return {root,update,dispose:()=>window.removeEventListener("storage",change)};
}
