// npm run export:cars -- exports standalone, metre-scale models, not the city or HUD.
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { AnimationMixer, Box3, DoubleSide, Group, Mesh, type AnimationClip } from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createIntegra } from "../src/components/powertrain/integra";
import { installBay } from "../src/components/powertrain/integra/bay";
import { hoodMotion, openHoodClip, hoodAngle } from "../src/components/powertrain/integra/hood";
import { doorMotion, openDoorsClip } from "../src/components/powertrain/integra/hinges";
import { hatchMotion, openHatchClip } from "../src/components/powertrain/integra/hatch";
import { roofMotion, openRoofClip } from "../src/components/powertrain/integra/moonroof";
import { completeSierra } from "../src/components/powertrain/pickup/complete";
import { unitsPerMetre, vehicleLayout } from "../src/components/powertrain/layout";
import { fleetModels } from "../src/city/fleet/catalog";
import { streetModels } from "../src/city/fleet/streetModels";
import { streetCatalogue } from "../src/city/fleet/street/designs";
import { trafficModel } from "./traffic-model";
import { exportBus } from "./export-bus";
import { wiperClip } from "../src/components/powertrain/wipers";

// The exporter uses FileReader to read a binary Blob even without textures.
Object.assign(globalThis,{FileReader: class {
  result?: ArrayBuffer;
  onloadend?: () => void;
  async readAsArrayBuffer(blob: Blob) {
    this.result=await blob.arrayBuffer();
    this.onloadend?.();
  }
}});

async function exportCar(root:Group, id:string, name:string, clips:AnimationClip[] = []) {
  root.name=name;
  root.traverse(part=>{
    if (part.name==="wheel") {
      part.name=(part.position.x<0 ? "Front":"Rear")+(part.position.z>0 ? "Left":"Right")+"Wheel";
    }
    if(part instanceof Mesh) part.material.side=DoubleSide;
  });
  const data=await new GLTFExporter().parseAsync(root,{binary:true,trs:true,animations:clips}) as ArrayBuffer;
  const {scene,animations}=await new GLTFLoader().parseAsync(data,"");
  assert.deepEqual(animations.map(a=>a.name),clips.map(a=>a.name));
  const doors=animations.find(a=>a.name==="OpenBusDoors");
  if(doors) {
    const mixer=new AnimationMixer(scene);
    mixer.clipAction(doors).play();
    mixer.setTime(doors.duration*.99);
    for(const name of ["FrontLeaf","RearLeaf"]) {
      const p=scene.getObjectByName(name)!.position;
      assert.ok(p.x<2.14 && p.z>1.26);
    }
    mixer.stopAllAction();
  }
  const sweep=animations.find(a=>a.name==="Wipers");
  if(sweep) {
    const mixer=new AnimationMixer(scene);
    mixer.clipAction(sweep).play();
    mixer.setTime(sweep.duration/2);
    for(const name of ["DriverWiper","PassengerWiper"]) {
      const blade=scene.getObjectByName(name) as Mesh;
      assert.ok(blade.morphTargetInfluences!.at(-1)!>.999);
    }
    mixer.stopAllAction();
  }
  if(animations.some(a=>a.name==="OpenHood")) {
    const move=hoodMotion(scene,animations[0])!;
    move(true,1);
    assert.ok(Math.abs(scene.getObjectByName("Hood")!.rotation.z-hoodAngle)<1e-5);
    move(false,1);
    const swing=doorMotion(scene,animations.find(a=>a.name==="OpenDoors"))!;
    swing(true,1);
    for(const side of ["Left","Right"]) for(const row of ["Front","Rear"]) {
      const door=scene.getObjectByName(row+side+"Door")!;
      assert.ok(door.rotation.y*(side==="Left" ? -1:1)>1);
    }
    swing(false,1);
    const lift=hatchMotion(scene,animations.find(a=>a.name==="OpenHatch"))!;
    lift(true,1);
    assert.ok(scene.getObjectByName("Hatch")!.rotation.z>1);
    assert.ok(scene.getObjectByName("LiftRods")!.scale.x>.7);
    lift(false,1);
    const slide=roofMotion(scene,animations.find(a=>a.name==="OpenRoof"))!;
    slide(true,2);
    assert.ok(scene.getObjectByName("Moonroof")!.position.x>.38);
    assert.ok(scene.getObjectByName("WindDeflector")!.rotation.z>.9);
    slide(false,2);
  }
  const original=new Box3().setFromObject(root,true);
  const bounds=new Box3().setFromObject(scene,true);
  assert.ok(bounds.min.distanceTo(original.min)<.001 && bounds.max.distanceTo(original.max)<.001);
  for (const end of ["Front","Rear"]) for (const side of ["Left","Right"]) {
    assert.ok(scene.getObjectByName(end+side+"Wheel"),"Missing wheel pivot in "+id);
  }
  const path="models/"+id+".glb";
  await writeFile(path,new Uint8Array(data));
  console.log(path, data.byteLength, "bytes, verified");
}

async function run() {
  await mkdir("models/traffic",{recursive:true});
  const truckOnly=process.argv.includes("--sierra-only");
  if(!truckOnly && !process.argv.includes("--bus-only")) {
    for(const [kind,root] of streetModels()) {
      const {id,name}=streetCatalogue[kind];
      await exportCar(root,id,name);
    }
  }
  if(process.argv.includes("--street-only")) return;
  if(!truckOnly) {
    const bus=exportBus();
    await exportCar(bus.root,"market-loop-7","Alder Transit / Market Loop 7",bus.clips);
  }
  if(process.argv.includes("--bus-only")) return;
  const truck=completeSierra();
  truck.position.x=-(vehicleLayout.frontAxleX+vehicleLayout.rearAxleX)/(2*unitsPerMetre);
  await exportCar(await trafficModel(truck),"traffic/sierra","Sierra");
  await exportCar(truck,"sierra-elevation","GMC Sierra 1500 Elevation",[openDoorsClip(),wiperClip()]);
  if(truckOnly) return;
  const liftback=createIntegra();
  const integra=liftback.root;
  await exportCar(await trafficModel(integra),"traffic/integra","Integra");
  installBay(liftback,true);
  await exportCar(integra,"integra-a-spec","2025 Acura Integra A-Spec",
    [openHoodClip(),openDoorsClip(),openHatchClip(),openRoofClip(),wiperClip()]);
  for (const {make,id,name} of Object.values(fleetModels)) await exportCar(make(),id,name);
}

run().catch(error=>{console.error(error);process.exitCode=1;});
