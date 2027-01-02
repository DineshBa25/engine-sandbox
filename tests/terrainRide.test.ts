import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {center,edge,groundAt,roadWidth,trailStart,summit} from "../src/city/highlands/route";
import {grooveContact,grooveStart,grooveEnd,highwayEdges,highwaySlope,normalScale,taperEnd} from "../src/city/highlands/highway";
import {medianOffset,travelWidth} from "../src/city/plan";
import {chassisFor} from "../src/components/powertrain/dynamics";
import {terrainRide} from "../src/components/powertrain/terrainRide";
import {vehicleContact} from "../src/components/powertrain/vehicleContact";
import {suspension} from "../src/components/powertrain/suspension";
import {createTestCar} from "../src/components/powertrain/testCar";
import {pickupDriveline} from "../src/components/powertrain/pickup/driveline";
import {roadMotion} from "../src/components/powertrain/roadMotion";
import {vehicleLayout,stoppedTelemetry,unitsPerMetre as scale} from "../src/components/powertrain/layout";
import {fleetPowertrain} from "../src/components/powertrain/fleetPowertrain";

function pickup(assembly:T.Group) {
  const paint=new T.MeshStandardMaterial();
  const {wheels}=pickupDriveline(assembly,new T.Group(),
    {metal:paint,darkMetal:paint,statorMetal:paint,headMaterial:paint},
    {revealWhenOpen:[],hideWhenOpen:[]},()=>{},()=>{},roadMotion(3.804,4/scale,false));
  return {hubs:wheels.map(w=>w.parent!),layout:vehicleLayout};
}

test("Sierra wheel hardware rotates in three batches while tread, cutaway rubber and calipers stay independent",()=>{
  const steel=new T.MeshStandardMaterial(),motion=roadMotion(3.804,4/scale,false);
  const transparent=new Set<T.Material>();
  const {wheels,update}=pickupDriveline(new T.Group(),new T.Group(),
    {metal:steel,darkMetal:steel,statorMetal:steel,headMaterial:steel},
    {revealWhenOpen:[],hideWhenOpen:[]},m=>transparent.add(m),()=>{},motion);
  motion.turn(.31,1);
  update(12,5,6,.1,3.42);
  assert.equal(wheels.length,4);
  for(const wheel of wheels){
    const hub=wheel.parent!,front=hub.position.x===vehicleLayout.frontAxleX;
    const side=hub.position.z>0 ? motion.left:motion.right;
    const caliper=hub.children.find(part=>part!==wheel)!;
    assert.equal(caliper.rotation.z,0);
    assert.ok(Math.abs(hub.rotation.y-(front ? side.steer:0))<1e-6);
    assert.ok(Math.abs(wheel.rotation.z-.6*(front ? side.front:side.rear))<1e-6);
    const parts=wheel.children.filter((p):p is T.Mesh=>p instanceof T.Mesh);
    const tread=parts.find(p=>p instanceof T.InstancedMesh) as T.InstancedMesh;
    assert.equal(tread.count,72*4);
    assert.ok(transparent.has(tread.material));
    assert.equal(parts.filter(p=>p.material===tread.material && p!==tread).length,5);
    const rigid=parts.filter(p=>p.material!==tread.material);
    assert.equal(rigid.length,3);
    assert.equal(new Set(rigid.map(p=>p.material)).size,3);
  }
});

test("contact follows the paving through suspension bounce and fades off a single-wheel step",()=>{
  const rig=new T.Group(),body=new T.Group(),panel=new T.Group();
  panel.name="FrontLeftDoor";
  body.add(panel);
  const shadow=vehicleContact(rig,body,"sierra",vehicleLayout);
  const surface=rig.getObjectByName("Vehicle contact") as T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  let bump=0;
  const ride=terrainRide(vehicleLayout,chassisFor("sierra"),(x,z)=>.22+.05*(x+375)+.02*(z+424)+(x<-375 && z>-424 ? bump:0));
  const {groundPlane}=ride(-375,-424,0,0,true);
  assert.ok(Math.abs(groundPlane.dx-.05)<1e-6 && Math.abs(groundPlane.dz-.02)<1e-6);
  const y=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
  for(const bounce of [-.05,.08]) {
    rig.position.y=(groundPlane.height+bounce)*scale;
    shadow.place(groundPlane);
    assert.ok(Math.abs((rig.position.y+surface.position.y-y)/scale-groundPlane.height-.006)<1e-6);
  }
  shadow.update(true,1);
  assert.ok(surface.visible);
  assert.equal(surface.material.uniforms.door.value.w,0);
  panel.rotation.y=-1;
  shadow.update(true,1);
  assert.ok(surface.material.uniforms.door.value.w>.8);
  shadow.update(false,1);
  assert.ok(!surface.visible);
  bump=.27;
  shadow.place(ride(-375,-424,0,1/30).groundPlane);
  shadow.update(true,1);
  assert.ok(!surface.visible);
});

test("Ridge Highway tapers out of the city and keeps the shoulder outside both travel lanes",()=>{
  const {inner,outer}=highwayEdges(edge);
  assert.equal((inner+outer)/2,medianOffset);
  assert.ok(Math.abs(outer-inner-travelWidth)<1e-6);
  for(let z=taperEnd;z<grooveEnd;z+=4) {
    const {inner,outer}=highwayEdges(z);
    assert.ok(Math.abs(outer-inner-3.66)<1e-6);
    const projection=normalScale(z);
    assert.ok(roadWidth(z)*projection>4.4);
    for(const sign of [-1,1]) {
      const at=(d:number)=>grooveContact(center(z)+d*sign/projection,z,.085);
      assert.equal(at(1.96),0);
      assert.equal(at(outer),0);
      assert.equal(at(4.2),z>=grooveStart?1:0);
      assert.equal(at(4.6),0);
    }
  }
});

test("the Sierra crosses the right strip uphill and the left strip when turned around",()=>{
  const ride=terrainRide(vehicleLayout,chassisFor("sierra"));
  const z=2500,x=center(z)-(4.2-vehicleLayout.wheelCenterZ/scale)/normalScale(z);
  const yaw=Math.atan2(1,-highwaySlope(z));
  const up=ride(x,z,yaw,0,true).grooves;
  assert.ok(up.right>.9 && !up.left && up.alignment>.99);
  const down=ride(x,z,yaw+Math.PI,0,true).grooves;
  assert.ok(down.left>.9 && !down.right && down.alignment>.99);
  assert.ok(ride(x,z,yaw+Math.PI/2,0,true).grooves.alignment<1e-6);
  assert.deepEqual(ride(center(trailStart)-4.2,trailStart,yaw,0,true).grooves,{left:0,right:0,alignment:0});
});

test("Cedar Pass has sustained descents, steep climbs, articulating ruts and a level crossing",()=>{
  let climb=0,descent=0,banked=0,twisted=0;
  for(let z=trailStart;z<summit;z++) {
    const across=(v:number)=>groundAt(center(v)+.87,v)-groundAt(center(v)-.87,v);
    const slope=groundAt(center(z+1),z+1)-groundAt(center(z),z);
    if(slope>.18) climb++;
    if(slope<-.12) descent++;
    if(Math.abs(across(z))>.13) banked++;
    if(Math.abs(across(z+1.4)-across(z-1.4))>.18) twisted++;
    if(Math.abs(z-5280)<17) assert.ok(Math.abs(across(z))+Math.abs(slope)<.001);
  }
  assert.ok(climb>420 && descent>230 && banked>100 && twisted>75);
});

for(const kind of ["bronco","sierra"] as const) test(kind+" springs and tires follow all four contact patches, settle and reset",()=>{
  const assembly=new T.Group();
  const {hubs,layout}=kind==="sierra" ? pickup(assembly):(()=>{
    const {root,layout}=createTestCar(kind,"");
    assembly.add(root);
    return {layout,hubs:root.children.filter(c=>c.name==="wheel")};
  })();
  const car=chassisFor(kind),apply=suspension(assembly,hubs,layout,car);
  const springs=assembly.children.filter(c=>c.name==="Coilover");
  assert.equal(springs.length,4);
  const sample=terrainRide(layout,car);
  const rotation=new T.Quaternion(),hub=new T.Vector3();
  const distance=hubs[0].getWorldPosition(new T.Vector3()).distanceTo(hubs[1].getWorldPosition(new T.Vector3()));
  const at=(z:number,reset=false)=>{
    const x=center(z),yaw=Math.atan2(2,center(z-1)-center(z+1));
    const state=sample(x,z,yaw,1/60,reset);
    const travel=apply({pitch:.01,roll:.02,heave:0},state.lifts);
    for(const [i,corner] of (["fr","fl","rr","rl"] as const).entries()) {
      const strut=springs[i],rod=strut.children[0],sleeve=strut.children[1],spring=strut.getObjectByName("Spring")!;
      const eye=spring.position.y+spring.scale.y;
      assert.ok(Math.abs(travel[corner]-(Math.hypot(.371,.038)-eye))<1e-6);
      assert.ok(sleeve.scale.y*.213<eye && rod.position.y-.108*rod.scale.y<sleeve.scale.y*.213);
      assert.ok(Math.abs(rod.position.y+.108*rod.scale.y-eye)<1e-6);
    }
    rotation.setFromEuler(new T.Euler(state.bank,0,state.pitch,"ZXY"));
    for(const wheel of hubs) {
      wheel.getWorldPosition(hub);
      hub.y-=layout.wheelCenterY;
      hub.divideScalar(scale).applyQuaternion(rotation).applyAxisAngle(assembly.up,yaw);
      const error=state.height+hub.y-groundAt(x+hub.x,z+hub.z);
      assert.ok(Math.abs(error)<.025,"contact error "+error+" at "+z);
    }
    if(kind==="sierra") {
      const gap=hubs[0].getWorldPosition(hub).distanceTo(hubs[1].getWorldPosition(new T.Vector3()));
      assert.ok(Math.abs(gap-distance)<1e-6);
    }
    return state;
  };
  const lengths=springs.map(()=>[] as number[]);
  // The first obstacle must articulate at walking pace, not just vibrate
  // when driving fast or at the far end of the trail.
  const entry=springs.map(()=>[] as number[]);
  for(let i=0;i<840;i++) {
    at(trailStart+5+i/30,i===0);
    springs.forEach((s,j)=>entry[j].push(s.getObjectByName("Spring")!.scale.y));
  }
  for(const samples of entry) assert.ok(Math.max(...samples)-Math.min(...samples)>.22);
  for(let i=0;i<1100;i++) {
    at(5507+i*.1,i===0);
    springs.forEach((s,j)=>lengths[j].push(s.getObjectByName("Spring")!.scale.y));
  }
  for(const samples of lengths) {
    assert.ok(Math.min(...samples)>.016);
    assert.ok(Math.max(...samples)-Math.min(...samples)>.16);
  }
  for(let i=0;i<160;i++) at(5617);
  const rest=at(5617).height;
  assert.ok(Math.abs(rest-at(5617,true).height)<1e-4);
  const flat=sample(0,0,0,0,true);
  assert.ok([flat.height,flat.bank,flat.pitch,...Object.values(flat.lifts)].every(v=>v===0));
});

test("cutaway half shafts and wishbones follow the hubs as the car crosses ruts",()=>{
  for(const kind of ["bronco","camry"] as const) {
    const {root,layout}=createTestCar(kind,"");
    const assembly=new T.Group();
    assembly.add(root);
    const hubs=root.children.filter(c=>c.name==="wheel");
    const engine=fleetPowertrain(kind,root,layout,()=>{});
    const move=suspension(assembly,hubs,layout,chassisFor(kind));
    const shafts:T.Object3D[]=[],arms:T.Object3D[]=[];
    root.traverse(o=>{
      if(o.name==="Half shaft") shafts.push(o);
      if(o.name==="Control arm") arms.push(o);
    });
    assert.equal(shafts.length,2);
    assert.equal(arms.length,8);
    for(const d of [-.12,0,.12]) {
      move({pitch:.031,roll:-.04,heave:0},{fl:d,fr:-d,rl:-d,rr:d});
      engine(stoppedTelemetry,1/60,3,true);
      const ends=[...arms,...shafts].map(link=>link.localToWorld(new T.Vector3(0,.5,0)));
      for(const hub of hubs) {
        const centre=hub.getWorldPosition(new T.Vector3());
        if((hub.position.x<0)===chassisFor(kind).frontDrive)
          assert.ok(ends.some(v=>v.distanceTo(centre)<1e-5));
        centre.addScaledVector(new T.Vector3(0,-.04,-Math.sign(hub.position.z)*.12),scale);
        assert.equal(ends.filter(v=>v.distanceTo(centre)<1e-5).length,2);
      }
    }
  }
});
