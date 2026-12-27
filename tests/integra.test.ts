// Run with: node_modules/.bin/esbuild tests/integra.test.ts --bundle --platform=node | node
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createIntegra } from "../src/components/powertrain/integra";
import { integraScreens } from "../src/components/powertrain/integra/cockpit";
import { rearView } from "../src/components/powertrain/integra/rearView";
import { indicatorState, updateLights } from "../src/components/powertrain/roadLights";
import { roadMotion } from "../src/components/powertrain/roadMotion";
import { archRadius, axle, radius } from "../src/components/powertrain/integra/surfaces";
import { transaxle } from "../src/components/powertrain/integra/transaxle";
import { beltRadii } from "../src/components/powertrain/integra/variator";
import { integraLayout, unitsPerMetre, vehicleLayout } from "../src/components/powertrain/layout";
import { cvt, integraTorque, pulleyRatio, vehicles } from "../src/components/powertrain/vehicles";
import { frameVehicle, viewpoints, type Viewpoint } from "../src/components/powertrain/studio";
import { hoodAngle, hoodMotion } from "../src/components/powertrain/integra/hood";
import { installBay } from "../src/components/powertrain/integra/bay";
import { doorMotion, frameDoors, positions } from "../src/components/powertrain/integra/hinges";
import { frameHatch } from "../src/components/powertrain/integra/hatch";
import { frameRoof } from "../src/components/powertrain/integra/moonroof";
import { inspection } from "../src/components/powertrain/integra/inspection";

const car = createIntegra();

test("the rear glass, spoiler and inner lamps lift together above a clear cargo opening",()=>{
  const rig=createIntegra();
  const lift=inspection(rig.body)!;
  const {skin}=rig.hatch,rods=rig.body.getObjectByName("LiftRods")!;
  const rear=(z:number,y:number)=>new T.Raycaster(new T.Vector3(3,y,z),new T.Vector3(-1,0,0),0,1.55)
    .intersectObject(rig.body)[0]?.object as T.Mesh|undefined;
  const shut=()=>{
    rig.root.updateMatrixWorld(true);
    for(const z of [-.41,0,.41]) {
      assert.equal(rear(z,.929)?.parent,skin);
      assert.equal(rear(z,1.167)?.material,rig.m.glass);
    }
    for(const [x,y] of [[2.178,.921],[2.125,.963],[1.867,.992]]) {
      const outside=new T.Raycaster(new T.Vector3(x,y,2),new T.Vector3(0,0,-1)).intersectObject(rig.body)[0];
      assert.equal((outside.object as T.Mesh).material,rig.m.paint,"cargo liner outside body");
    }
  };
  shut();
  const connection=skin.worldToLocal(new T.Vector3(1,.0,.641).applyMatrix4(rods.matrixWorld));
  for(let i=0;i<20;i++) {
    lift("Hatch",.05);
    rig.root.updateMatrixWorld(true);
    const tip=new T.Vector3(1,0,.641).applyMatrix4(rods.matrixWorld);
    assert.ok(tip.distanceTo(skin.localToWorld(connection.clone()))<.0001);
  }
  assert.ok(rods.scale.x>.7);
  assert.ok(skin.children.some(o=>o instanceof T.Mesh && o.material===rig.m.tail));
  assert.ok(skin.children.some(o=>o instanceof T.Mesh && o.material===rig.m.stopLamp));
  for(const z of [-.48,0,.48]) for(const y of [.733,.87,1.034,1.16]) assert.equal(rear(z,y),undefined);
  const floor=new T.Raycaster(new T.Vector3(1.777,1.36,0),new T.Vector3(0,-1,0)).intersectObject(rig.body)[0];
  assert.equal(floor.object.parent?.name,"Cargo");
  near(floor.point.y,.514,.001);
  for(const aspect of [.47,1.77,3]) {
    const camera=new T.PerspectiveCamera(29,aspect,.01,100);
    const v=new T.Vector3();
    frameHatch(camera,v);
    camera.lookAt(v);
    camera.updateMatrixWorld();
    rig.root.traverse(mesh=>{
      if(!(mesh instanceof T.Mesh)) return;
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<p.count;i+=23) {
        v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).project(camera);
        assert.ok(Math.abs(v.x)<.94 && Math.abs(v.y)<.86);
      }
    });
  }
  lift("Doors",.4);
  assert.ok(skin.rotation.z>0 && skin.rotation.z<1);
  lift("",1);
  near(skin.rotation.z,0);
  near(rig.body.getObjectByName("RearLeftDoor")!.rotation.y,0);
  shut();
});

test("all four doors carry their panes and trim and expose real openings",()=>{
  const rig=createIntegra();
  const swing=doorMotion(rig.body)!;
  const across=(s:number,x:number,y:number)=>new T.Raycaster(
    new T.Vector3(x,y,2*s),new T.Vector3(0,0,-s),0,1.28
  ).intersectObject(rig.body)[0]?.object as T.Mesh | undefined;
  const latched=()=>{
    rig.root.updateMatrixWorld(true);
    for(const s of [-1,1]) {
      for(const x of [0,.85]) {
        assert.equal(across(s,x,.68)?.material.name,"paint");
        assert.equal(across(s,x,1.1)?.material.name,"glass");
      }
      for(const {x} of positions) for(const y of [.41,.76]) {
        assert.equal(across(s,x+.01,y)?.material.name,"paint","hinge pokes through door");
      }
    }
  };
  latched();
  assert.ok(swing(true,.4));
  const driver=rig.root.getObjectByName("FrontLeftDoor")!;
  assert.ok(driver.rotation.y<0 && driver.rotation.y>-.9);
  assert.equal(swing(true,1),false);
  rig.root.updateMatrixWorld(true);
  for(const s of [-1,1]) {
    const side=s>0 ? "Left":"Right";
    for(const {row,angle} of positions) {
      const door=rig.root.getObjectByName(row+side+"Door")!;
      near(door.rotation.y,-angle*s);
      assert.ok(door.children.some(m=>m instanceof T.Mesh && m.material===rig.m.glass));
      assert.ok(door.getObjectByName(door.name+"Card"));
      if(row==="Front") assert.ok(door.getObjectByName(side+"Mirror"));
    }
    for(const x of [0,.88]) for(const y of [.68,1.1]) assert.equal(across(s,x,y),undefined);
  }
  for(const aspect of [.47,1.77,3]) {
    const camera=new T.PerspectiveCamera(29,aspect,.01,100);
    const target=new T.Vector3(),v=new T.Vector3();
    frameDoors(camera,target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    rig.root.traverse(mesh=>{
      if(!(mesh instanceof T.Mesh)) return;
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<p.count;i+=17) {
        v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).project(camera);
        assert.ok(Math.abs(v.x)<.94 && Math.abs(v.y)<.86);
      }
    });
  }
  swing(false,.29);
  assert.ok(swing(true,.1));
  assert.equal(swing(false,1),false);
  latched();
});

test("the hinged hood closes clear of the engine and opens to reveal the valve cover",()=>{
  const rig=createIntegra(), bay=installBay(rig,true);
  const move=hoodMotion(rig.body)!;
  rig.root.updateMatrixWorld(true);
  const down=(x:number,z:number)=>new T.Raycaster(new T.Vector3(x,2.5,z),new T.Vector3(0,-1,0));
  for(let i=0;i<14;i++) for(let j=-7;j<=7;j++) {
    const ray=down(-2.02+i*.065,j*.08);
    const underside=ray.intersectObject(rig.hood).at(-1);
    const top=ray.intersectObject(bay)[0];
    if(underside && top) assert.ok(underside.point.y>top.point.y+.005);
  }
  const first=()=>down(-1.61,.2).intersectObject(rig.root)[0].object.name;
  assert.equal(first(),"Hood_paint");
  assert.ok(move(true,.45));
  assert.ok(rig.hood.rotation.z<0 && rig.hood.rotation.z>hoodAngle);
  assert.equal(move(true,1),false);
  near(rig.hood.rotation.z,hoodAngle);
  rig.root.updateMatrixWorld(true);
  assert.match(first(),/^EngineBay_/);
  move(false,1);
  near(rig.hood.rotation.z,0);
  assert.equal(bay.visible,false);
});

test("the moonroof unseats, retracts below the steel, and reverses without jumping",()=>{
  const rig=createIntegra();
  const move=inspection(rig.body)!;
  const glass=rig.body.getObjectByName("RoofGlass") as T.Mesh;
  const flap=rig.body.getObjectByName("WindDeflector")!;
  const point=new T.Vector3();
  const at=(x:number,z:number)=>new T.Raycaster(new T.Vector3(x,1.281,z),new T.Vector3(0,1,0))
    .intersectObject(rig.body).map(h=>h.object);
  for(const v of glass.geometry.attributes.uv.array.filter((_,i)=>i%2===1)) assert.ok(v<0);
  move("Roof",.26);
  near(glass.parent!.position.x,.012);
  assert.ok(glass.parent!.position.y<1.37);
  near(flap.rotation.z,0);
  move("Roof",.7);
  const half=glass.parent!.position.x;
  move("",.05);
  assert.ok(glass.parent!.position.x<half && glass.parent!.position.x>half-.03);
  move("Roof",2);
  assert.ok(flap.rotation.z>.9);
  rig.root.updateMatrixWorld(true);
  for(const z of [-.35,.02,.35]) {
    for(const x of [.149,.289,.357]) assert.deepEqual(at(x,z),[]);
    assert.ok(at(.47,z).includes(glass));
    for(const x of [.64,.795,.89]) {
      const hits=at(x,z);
      // The shark fin is another painted surface above the center of the roof.
      assert.deepEqual(hits.slice(0,3).map(hit=>(hit as T.Mesh).material.name),["lining","glass","paint"]);
    }
  }
  for(const aspect of [.47,1.78,3]) {
    const camera=new T.PerspectiveCamera(29,aspect,.01,100),target=new T.Vector3();
    frameRoof(camera,target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    for(const x of [0,.936]) for(const z of [-.5,.5]) {
      point.set(x,1.383,z).project(camera);
      assert.ok(Math.abs(point.x)<.93 && Math.abs(point.y)<.85);
    }
  }
  move("Overview",2);
  rig.root.updateMatrixWorld(true);
  assert.ok(at(.215,.31).includes(glass));
  near(flap.rotation.z,0);
});

test("the A-Spec sunroof is a glazed aperture and both screens are visible from the driver seat",()=>{
  car.root.updateMatrixWorld(true);
  const up=new T.Vector3(0,1,0);
  for(const z of [-.34,0,.34]) {
    const hits=new T.Raycaster(new T.Vector3(.215,1.22,z),up).intersectObject(car.body);
    assert.ok(hits.length && hits.every(hit=>(hit.object as T.Mesh).material===car.m.glass));
  }
  const origin=new T.Vector3(.074,1.145,.409);
  for(const [x,y,z,w,h,angle] of Object.values(integraScreens)) {
    for(const u of [-.275,0,.275]) for(const v of [-.24,.24]) {
      const dir=new T.Vector3(x-h*v*Math.sin(angle),y+h*v*Math.cos(angle),z+w*u).sub(origin);
      const dist=dir.length();
      const hit=new T.Raycaster(origin,dir.normalize(),0,dist-.0001).intersectObject(car.body)[0];
      assert.ok(!hit,hit?.object.name+" obstructs the screen at "+[u,v]);
    }
  }
});
const near = (a: number, b: number, tolerance = 1e-6) => assert.ok(Math.abs(a-b)<tolerance, a+" != "+b);

test("the liftback is full-scale, has finite surfaces and sits on the same road as the Sierra", () => {
  const bounds = new T.Box3().setFromObject(car.root, true);
  near(bounds.min.y,0);
  near(bounds.max.y,1.41,.03);
  near(bounds.max.x-bounds.min.x,4.71,.055);
  near(2*axle,vehicles.integra.wheelbase);
  near(integraLayout.wheelCenterY-integraLayout.rollingRadius,vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius);
  car.root.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return;
    for (const key of ["position","normal"]) assert.ok(obj.geometry.attributes[key].array.every(Number.isFinite));
  });
});

test("removing the body leaves four rolling wheels and two steering pivots with fender clearance", () => {
  assert.equal(car.steering.length,2);
  assert.equal(car.wheels.length,4);
  for (const wheel of car.wheels) {
    const pivot=wheel.parent!;
    assert.equal(pivot.parent,car.root);
    assert.equal(car.steering.includes(pivot),pivot.position.x<0);
    near(Math.abs(pivot.position.x),axle);
    near(pivot.position.y,radius);
    near(radius*unitsPerMetre,integraLayout.rollingRadius);
    const tire = new T.Box3().setFromObject(wheel,true);
    near(tire.min.y,0);
    const section = (tire.max.z-tire.min.z)/2;
    assert.ok(Math.hypot(radius,section) < archRadius);
  }
});

test("the exportable rig keeps glazing, upholstery, lamps and all movable parts independent", () => {
  assert.equal(car.root.getObjectByName("SteeringWheel"),car.steeringWheel);
  assert.equal(new Set(car.wheels.map(w=>w.name)).size,4);
  assert.ok(car.root.getObjectByName("Interior"));
  let meshes=0,panes=0;
  const finishes=new Set<string>();
  car.root.traverse(o=>{
    if (!(o instanceof T.Mesh)) return;
    meshes++;
    finishes.add(o.material.name);
    if (o.material===car.m.glass) {
      panes++;
      assert.ok(o.material.transparent && o.material.opacity<.9);
    }
    const n=o.geometry.attributes.normal;
    for(let i=0;i<n.count;i++) near(Math.hypot(n.getX(i),n.getY(i),n.getZ(i)),1,.001);
  });
  assert.ok(car.root.getObjectByName("Gear lever"));
  assert.ok(car.root.getObjectByName("Clutch pedal"));
  assert.ok(panes>=8 && meshes<=100);
  for(const mat of ["tail","led","paint","leather","rubber","alloy"]) assert.ok(finishes.has(mat));
});

test("the engine is transverse and its output runs to the front wheels", () => {
  const engine = new T.Group(), converter = new T.Group();
  const { shaft, pulleys, update } = transaxle(new T.Group(),engine,converter,car.m);
  assert.equal(engine.parent,converter.parent);
  near(new T.Vector3(1,0,0).applyQuaternion(engine.parent!.quaternion).z,-1);
  near(shaft.position.x,-axle);
  near(shaft.position.y,radius);
  update(300,50,50,.01);
  near(pulleys.children[0].rotation.z,-3);
  near(pulleys.children[1].rotation.z,-.5*cvt.final);
});

test("wheel paths share a turning center and preserve driven axle RPM",()=>{
  for(const frontDrive of [true,false]) {
    const layout=frontDrive ? integraLayout:vehicleLayout;
    const wb=layout.rearAxleX-layout.frontAxleX;
    const motion=roadMotion(wb,layout.wheelCenterZ,frontDrive);
    for(const angle of [0,.25,-.4,.69,-.69]) {
      motion.turn(angle,1.4);
      const {left,right,curvature}=motion;
      near((left.rear+right.rear)/2,motion.travel);
      near(frontDrive ? left.front+right.front:left.rear+right.rear,2);
      if(!angle) {
        near(left.front,1); near(right.front,1); near(curvature,0);
        continue;
      }
      assert.ok((left.front-right.front)*angle>0);
      assert.ok((Math.abs(right.steer)-Math.abs(left.steer))*angle>0);
      for(const [side,sign] of [[left,1],[right,-1]] as const) {
        near(wb/Math.tan(-side.steer)-layout.wheelCenterZ*sign,1/curvature);
        near(Math.cos(side.steer)*side.front,side.rear);
        assert.ok(Math.abs(side.steer)<Math.PI/4);
      }
    }
  }
});

test("the signal stalk cancels after a turn, hazards persist, and reversing lights are independent",()=>{
  const s=indicatorState();
  s.select("left");
  updateLights(car.m,s,true);
  assert.ok(s.left && !s.right && car.m.leftSignal.emissiveIntensity>1 && car.m.reverseLamp.emissiveIntensity>1);
  s.tick(.4,.36);
  assert.equal(s.left,false);
  s.tick(.4,0);
  assert.equal(s.mode,null);
  s.select("hazards");
  s.tick(.1,-.57);
  s.tick(.1,0);
  updateLights(car.m,s,false);
  assert.ok(s.right && s.left && !car.m.reverseLamp.emissiveIntensity);
  s.select("hazards");
  updateLights(car.m,s,false);
  assert.ok(!s.right && !s.left);
});

test("live mirrors use opposite crops, skip self-rendering and restore the primary view",()=>{
  const mirrors=rearView(car);
  const feed=new T.WebGLRenderTarget(1,1);
  const rig=new T.Group();
  const renderer={
    shadowMap:{autoUpdate:true},target:feed,
    getRenderTarget(){return this.target;},
    setRenderTarget(t:T.WebGLRenderTarget){this.target=t;},
    render(_:T.Scene,rear:T.PerspectiveCamera){
      assert.ok(!rig.visible && !this.shadowMap.autoUpdate);
      assert.equal(this.target.texture,mirrors.texture);
      assert.equal(rear,camera);
      assert.ok(rear.getWorldDirection(new T.Vector3()).x>.91);
    }
  };
  mirrors.show(true);
  for(const side of ["Left","Right"]) {
    const mesh=car.detail.getObjectByName(side+"Mirror") as T.Mesh;
    const uv=mesh.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++) {
      assert.equal(uv.getX(i)>.5,side==="Left");
      assert.ok(uv.getX(i)>0 && uv.getX(i)<1);
    }
  }
  const camera=mirrors.pose(rig,true);
  assert.ok(camera);
  mirrors.render(rig,renderer as unknown as T.WebGLRenderer,new T.Scene());
  assert.ok(rig.visible && renderer.shadowMap.autoUpdate && renderer.target===feed);
  mirrors.dispose();
  feed.dispose();
  assert.equal((car.detail.getObjectByName("LeftMirror") as T.Mesh).material,car.m.reflector);
});

test("CVT limits and changing pulley radii give matching belt speeds", () => {
  near(pulleyRatio(0,1500,false),cvt.low);
  near(pulleyRatio(1200,1500,false),cvt.high);
  near(pulleyRatio(0,1500,true),1.859);
  near(pulleyRatio(500,1500,true),1.265);
  for(const rpm of [50,300,500,700,1100]) {
    const ratio = pulleyRatio(rpm,2100,false);
    const turbine = rpm*ratio*cvt.final;
    const {input,output} = beltRadii(ratio);
    near(turbine*input,rpm*cvt.final*output);
  }
  near(integraTorque(3500),260);
  near(integraTorque(6000)*6000/7121,200,1);
});

test("the body fits the orbit presets in portrait and landscape", () => {
  const rig = new T.Group();
  const p = new T.Vector3();
  for (const aspect of [375/758, 1, 1280/656]) {
    const camera = new T.PerspectiveCamera(29,aspect,.1,1000);
    const orbit = new OrbitControls(camera);
    for (const view of Object.keys(viewpoints) as Viewpoint[]) {
      frameVehicle(camera,orbit,rig,view,integraLayout);
      camera.updateMatrixWorld();
      car.root.traverse(obj=>{
        if (!(obj instanceof T.Mesh)) return;
        const attr = obj.geometry.attributes.position;
        for (let i=0; i<attr.count; i+=9) {
          p.fromBufferAttribute(attr,i).applyMatrix4(obj.matrixWorld).multiplyScalar(unitsPerMetre);
          p.y += integraLayout.wheelCenterY-integraLayout.rollingRadius;
          p.project(camera);
          assert.ok(Math.abs(p.x)<.97 && Math.abs(p.y)<.84,view+" "+aspect);
        }
      });
    }
  }
});
