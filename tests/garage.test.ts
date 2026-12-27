import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { fleetModels, type Model } from "../src/city/fleet/catalog";
import { vehicleLayout, stoppedTelemetry, unitsPerMetre as scale } from "../src/components/powertrain/layout";
import { createTestCar } from "../src/components/powertrain/testCar";
import { roadTorque, testDrives } from "../src/components/powertrain/testDrives";
import { indicatorState } from "../src/components/powertrain/roadLights";
import { roadMotion } from "../src/components/powertrain/roadMotion";
import { frameVehicle, viewpoints, type Viewpoint } from "../src/components/powertrain/studio";
import { rearView } from "../src/components/powertrain/integra/rearView";
import { createPickup } from "../src/components/powertrain/pickup";
import { createIntegra } from "../src/components/powertrain/integra";
import { cupHolder, takeaway } from "../src/components/powertrain/takeaway";
import { consoles, cupDepth, cupSeat } from "../src/components/powertrain/consoleWells";
import { streetSession } from "../src/city/walk";

const kinds=Object.keys(fleetModels) as Model[];
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<.0001,a+" != "+b);

test("a takeaway sits on the console of each car, stays put in motion and can be finished when stopped",()=>{
  const camera=new T.PerspectiveCamera();
  for(const kind of [...kinds,"sierra","integra"] as const) {
    const root=kind==="sierra" ? createPickup().truck:kind==="integra" ? createIntegra().body:createTestCar(kind,"").root;
    root.scale.setScalar(1);
    root.position.y=0;
    root.updateMatrixWorld(true);
    const center=cupHolder(kind),unit=kind==="sierra" ? scale:1;
    const deck=kind==="integra" || kind==="sierra" ? consoles[kind]:undefined;
    const hit=(at:T.Vector3,r:number,angle:number)=>{
      const from=new T.Vector3(r*Math.sin(angle),.19,r*Math.cos(angle)).multiplyScalar(unit).add(at);
      const top=new T.Raycaster(from,new T.Vector3(0,-1,0),0,.25*unit).intersectObject(root)[0];
      assert.ok(top,kind);
      return (top.point.y-at.y)/unit;
    };
    for(const seat of deck ? [center,cupSeat(deck,1)]:[center]) {
      for(let i=0;i<8;i++) {
        const angle=i*Math.PI/4;
        if(deck) {
          // A 66 mm can must clear all four fins down to the rubber pad.
          near(hit(seat,.033,angle),0);
          near(hit(seat,0,angle),0);
          assert.ok(hit(seat,.044,angle)>cupDepth,kind);
        } else assert.ok(Math.abs(hit(seat,.05,angle))<.015,kind);
      }
    }
    const session=streetSession();
    session.drink="bay";
    session.carrying=true;
    const display=takeaway(root,kind,session);
    session.action=true;
    display(0,camera,true,true,10);
    const cup=root.getObjectByName("Takeaway")!;
    assert.ok(cup.visible && session.carrying);
    near(new T.Box3().setFromObject(cup,true).min.y,center.y);
    display(100,camera,true,true,0);
    assert.ok(session.carrying);
    session.action=true;
    display(200,camera,true,true,0);
    assert.ok(!session.carrying && cup.visible);
    if(deck) {
      display(370,camera,true,true,0);
      near(cup.position.x,center.x);
      near(cup.position.z,center.z);
      assert.ok(new T.Box3().setFromObject(cup,true).min.y>deck.top+.01*unit,kind);
    }
    display(1500,camera,true,true,0);
    assert.equal(cup.visible,false);
  }
});

test("the market can sits in the Integra and Sierra holders and stays there while moving",t=>{
  const document=globalThis.document;
  t.after(()=>Object.assign(globalThis,{document}));
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const camera=new T.PerspectiveCamera();
  for(const kind of ["integra","sierra"] as const) {
    const body=new T.Group(),session=streetSession();
    const update=takeaway(body,kind,session);
    session.drink="orange";
    session.carrying=session.action=true;
    update(100,camera,true,true,9);
    const holder=cupHolder(kind),can=body.getObjectByName("Alder 355 ml")!;
    assert.ok(can.visible && session.carrying);
    body.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(can,true);
    near(bounds.min.y,holder.y);
    near(bounds.getCenter(new T.Vector3()).x,holder.x);
    near(bounds.getSize(new T.Vector3()).x,.066*(kind==="sierra" ? scale:1));
    session.action=true;
    update(200,camera,true,true,0);
    assert.ok(!session.carrying);
    session.drink="house";
    session.carrying=true;
    update(1600,camera,true,true,0);
    assert.ok(!can.visible);
  }
});

test("all garage cars drive on the same ground as the Sierra using their modeled wheelbase",()=>{
  for(const kind of kinds) {
    const {root,layout,preset,animate}=createTestCar(kind,"");
    const wb=layout.rearAxleX-layout.frontAxleX;
    near(wb/scale,preset.wheelbase);
    near(layout.wheelCenterY-layout.rollingRadius,vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius);
    const motion=roadMotion(wb,layout.wheelCenterZ,preset.frontDrive,preset.lock);
    const hubs=root.children.filter(c=>c.name==="wheel");
    const steering=root.getObjectByName("SteeringWheel")!;
    const signals=indicatorState();
    for(const hub of hubs) near(hub.position.y,preset.radius);
    animate(motion,stoppedTelemetry,.1,0,signals);
    for(const hub of hubs) near(hub.rotation.z,0);
    const angular=6/preset.radius;
    animate(motion,stoppedTelemetry,.1,angular,signals);
    for(const hub of hubs) near(hub.rotation.z*preset.radius,.6);
    animate(motion,stoppedTelemetry,.1,-angular,signals);
    for(const hub of hubs) near(hub.rotation.z,0);
    motion.turn(-.77,1.4);
    animate(motion,stoppedTelemetry,.1,angular,signals);
    const driven=hubs.filter(h=>(h.position.x<0)===preset.frontDrive);
    near((driven[0].rotation.z+driven[1].rotation.z)*.5,angular*.1);
    near(motion.left.steer,preset.lock);
    assert.ok(steering.rotation.x!==0);
    for(const hub of hubs) {
      if(hub.position.x>0) near(hub.rotation.y,0);
      else near(hub.rotation.y,hub.position.z>0 ? motion.left.steer:motion.right.steer);
    }
  }
});

test("test drive finishes, brake lamps and side indicators are independent of parked and stock cars",()=>{
  for(const kind of kinds) {
    const {root,animate}=createTestCar(kind,"123456");
    const signals=indicatorState();
    signals.select("left");
    animate(roadMotion(3,.8,true),{...stoppedTelemetry,brake:100},.1,0,signals);
    root.updateMatrixWorld(true);
    let left=0,right=0;
    root.traverse(part=>{
      if(!(part instanceof T.Mesh)) return;
      const {name,color}=part.material;
      if(name==="paint") assert.equal(color.getHex(),0x123456);
      const attrs=part.geometry.attributes;
      if(name==="brake") assert.ok(attrs.color.getX(0)>1);
      if(name==="signal") {
        for(let i=0;i<attrs.position.count;i++){
          const side=new T.Vector3().fromBufferAttribute(attrs.position,i).applyMatrix4(part.matrixWorld).z;
          if(side>0) { left++;assert.ok(attrs.color.getX(i)>1,kind); }
          else { right++;assert.ok(attrs.color.getX(i)<1,kind); }
        }
      }
    });
    assert.ok(left && right,kind);
    const stock=fleetModels[kind].make();
    stock.traverse(obj=>{
      if(obj instanceof T.Mesh && obj.material.name==="paint") assert.notEqual(obj.material.color.getHex(),0x123456);
    });
  }
});

test("test drive profiles have ordered ratios, road torque and independent reverse reduction",()=>{
  for(const preset of Object.values(testDrives)) {
    assert.ok(preset.gears.every((r,i)=>r>0 && (!i || preset.gears[i-1]>r)));
    assert.ok(preset.reverse>1 && preset.final>2);
    near(roadTorque(preset,preset.peak),preset.torque);
    assert.ok(roadTorque(preset,preset.redline)<preset.torque);
    assert.ok(roadTorque(preset,750)>0);
  }
});

test("every garage vehicle fits all inspection views on phones and desktop",()=>{
  const rig=new T.Group(), p=new T.Vector3();
  for(const kind of kinds) {
    const {root,layout}=createTestCar(kind,"");
    root.updateMatrixWorld(true);
    for(const aspect of [390/844,1,1.9]) {
      const camera=new T.PerspectiveCamera(29,aspect,.1,1000);
      const orbit=new OrbitControls(camera);
      for(const view of Object.keys(viewpoints) as Viewpoint[]) {
        frameVehicle(camera,orbit,rig,view,layout);
        camera.updateMatrixWorld();
        root.traverse(obj=>{
          if(!(obj instanceof T.Mesh)) return;
          const a=obj.geometry.attributes.position;
          for(let i=0;i<a.count;i+=5) {
            p.fromBufferAttribute(a,i).applyMatrix4(obj.matrixWorld).project(camera);
            assert.ok(Math.abs(p.x)<.97 && Math.abs(p.y)<.85,kind+" "+view+" "+aspect+" "+p.toArray());
          }
        });
      }
    }
  }
});

test("garage rear cameras clear the tailgate in reverse and release their mirror on exit",()=>{
  for(const kind of kinds) {
    const {root,layout}=createTestCar(kind,"");
    const count=root.children.length;
    const rear=rearView({kind,root});
    const sides=new Set<number>();
    root.updateMatrixWorld(true);
    root.traverse(part=>{
      if(!(part instanceof T.Mesh) || part.material.name!=="SideMirror") return;
      const {uv,position}=part.geometry.attributes;
      for(let i=0;i<position.count;i++) {
        const sign=Math.sign(new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(part.matrixWorld).z);
        assert.equal(Math.sign(uv.getX(i)-.5),sign);
        assert.ok(uv.getX(i)>0 && uv.getX(i)<1);
        sides.add(sign);
      }
    });
    assert.equal(sides.size,2,kind);
    rear.show(true);
    const renderer={shadowMap:{autoUpdate:true},getRenderTarget:()=>null,setRenderTarget(){},
      render(_:T.Scene,camera:T.PerspectiveCamera){
        assert.ok(!root.visible);
        near(camera.position.x,layout.dimensions!.length*.5*scale);
        assert.ok(camera.getWorldDirection(new T.Vector3()).x>.9);
      }};
    assert.ok(rear.pose(root,true));
    rear.render(root,renderer as unknown as T.WebGLRenderer,new T.Scene());
    rear.dispose();
    assert.equal(root.children.length,count);
    assert.ok(root.visible && renderer.shadowMap.autoUpdate);
  }
});
