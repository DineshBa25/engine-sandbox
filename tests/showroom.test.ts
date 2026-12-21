import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {AnimationMixer, Box3, Mesh, Vector3} from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {inspection} from "../src/components/powertrain/integra/inspection";
import {handles} from "../src/components/powertrain/integra/latches";
import {roadBodies} from "../src/city/fleet/specs";
import {fleetModels} from "../src/city/fleet/catalog";

const files={...fleetModels,sierra:{id:"sierra-elevation"},integra:{id:"integra-a-spec"}};

test("all downloadable cars are metre-scale GLBs, grounded and articulated at the four hubs",async()=>{
  const loader=new GLTFLoader();
  for(const kind of Object.keys(files) as (keyof typeof files)[]) {
    const bytes=await readFile("models/"+files[kind].id+".glb");
    const {scene,animations}=await loader.parseAsync(Uint8Array.from(bytes).buffer,"");
    const box=new Box3().setFromObject(scene,true);
    const size=box.getSize(new Vector3());
    const spec=roadBodies[kind];
    assert.ok(Math.abs(size.x-spec.length)<.075,kind+" length "+size.x);
    assert.ok(Math.abs(size.y-spec.height)<.075,kind+" height "+size.y);
    assert.ok(Math.abs(box.min.y)<.02,kind+" ground "+box.min.y);
    for(const side of ["Right","Left"]) for(const axle of ["Front","Rear"]) {
      const hub=scene.getObjectByName(axle+side+"Wheel")!;
      const p=hub.getWorldPosition(new Vector3());
      assert.equal(p.x<0,axle==="Front",kind);
      assert.equal(p.z>0,side==="Left",kind);
    }
    if(kind!=="integra" && kind!=="sierra") continue;
    const wipe=animations.find(c=>c.name==="Wipers")!;
    const mixer=new AnimationMixer(scene);
    mixer.clipAction(wipe).play();
    const weights=(name:string)=>(scene.getObjectByName(name) as Mesh).morphTargetInfluences!;
    for(const t of [0,.25,.5,.75,1]) {
      mixer.setTime(t*wipe.duration);
      const driver=weights("DriverWiper");
      assert.deepEqual(driver,weights("PassengerWiper"));
      const sweep=driver.reduce((sum,value,i)=>sum+value*(i+1),0)/driver.length;
      assert.ok(Math.abs(sweep-Math.sin(t*Math.PI)**2)<.001);
    }
    assert.deepEqual(animations.map(c=>c.name).sort(),kind==="sierra" ? ["OpenDoors","Wipers"]:
      ["OpenDoors","OpenHatch","OpenHood","OpenRoof","Wipers"]);
    const move=inspection(scene,animations)!;
    for(const h of handles) {
      move(h.name,1);
      for(const d of handles) {
        assert.equal(Math.abs(scene.getObjectByName(d.name)!.rotation.y)>1,d===h);
      }
    }
    move("Doors",1);
    assert.ok(handles.every(d=>Math.abs(scene.getObjectByName(d.name)!.rotation.y)>1));
    if(kind==="sierra") continue;
    move("Hood",1);
    assert.ok(scene.getObjectByName("EngineBay")!.visible);
    move("Hatch",1);
    assert.ok(!scene.getObjectByName("EngineBay")!.visible);
    assert.ok(scene.getObjectByName("LiftRods")!.scale.x>.7);
    move("Roof",2);
    assert.ok(Math.abs(scene.getObjectByName("Hatch")!.rotation.z)<1e-6);
    assert.ok(scene.getObjectByName("Moonroof")!.position.x>.38);
    assert.ok(scene.getObjectByName("WindDeflector")!.rotation.z>.9);
    move("Overview",2);
    assert.ok(scene.getObjectByName("Moonroof")!.position.x<.02);
    assert.ok(Math.abs(scene.getObjectByName("WindDeflector")!.rotation.z)<1e-6);
  }
});
