import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { pavedHalfWidth,stopway,strip } from "../src/aircraft/flight";
import { engines,length,noseGear,span,trucks } from "../src/aircraft/widebody/dimensions";
import { southPath,standArc,standPath,wideStand } from "../src/aircraft/alderStand";
import { pushStop,standStop,tractorPose } from "../src/aircraft/widebody/alderTaxi";
import { pivot } from "../src/aircraft/widebody/taxiPath";
import { sections } from "../src/aircraft/widebody/wingPlan";
import { arrivalExit, elbow, exits, paved, returnLane, taxi } from "../src/aircraft/taxiways";
import { airframe } from "../src/city/aviation/airframe";
import { airport } from "../src/city/aviation/apron";
import { airTraffic, stands } from "../src/city/aviation/traffic";
import { byScope, circuit, circuitSeconds, flightAt, flightLine, kiosk } from "../src/city/aviation/pattern";
import { destinations, home, outerOffset, terminalGate } from "../src/city/plan";
import { inboundX, outboundX, toAirfield, visitorBays } from "../src/city/aviation/visitorDrive";
import { scenery } from "../src/city/scenery";
import { streetNetwork } from "../src/city/streets";
import { districts } from "../src/city/districts";
import { sidewalks } from "../src/city/sidewalks";
import { streetSession, walkingCamera } from "../src/city/walk";
import { unitsPerMetre as scale } from "../src/components/powertrain/layout";
import type { createCity } from "../src/city/world";

const brush=new Proxy({},{get:()=>()=>brush});
const handlers={addEventListener(){},removeEventListener(){}};
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})},window:handlers});
const city=scenery(new T.Group());
streetNetwork(city);
districts(city);
const scan=airport(city);
const fly=airTraffic(city);
const driver={...home.truck,...destinations[5]};

test("the full-size A380 clears the 36 corridor and the visitor bay stays outside the flight line",()=>{
  assert.equal(strip.start-strip.end,1740);
  assert.equal(2*strip.halfWidth,60);
  assert.equal(2*pavedHalfWidth,75);
  assert.ok(engines.every(e=>Math.abs(e.z)+2<strip.halfWidth));
  for(const truck of trucks)for(const track of truck.track)
    assert.ok(Math.abs(truck.z)+(track+truck.width)/2<strip.halfWidth);
  // Walk small cells across both wings. A single 40 m query would miss
  // objects in the next 100 m spatial hash cell.
  for(let x=strip.end;x<=strip.start;x+=4){
    for(let z=-38;z<=38;z+=4)assert.ok(!city.solids.blocked(x,z,0,2.05),`obstacle at ${x},${z}`);
    for(const side of [-1,1]){
      assert.ok(paved(x,side*(pavedHalfWidth-.1),0));
      assert.ok(!city.solids.blocked(x,side*span/2,0,2));
    }
  }
  assert.ok(!paved(driver.x,driver.z,0) && !city.solids.blocked(driver.x,driver.z,0,3.1));
  assert.ok(driver.z<taxi.parallel-22 && Math.abs(driver.x-exits[0].x)>8);
});

test("both stopways clear the A380 span and protect the circuit without closing either road",()=>{
  for(const [x,end,road,s] of [[strip.end,stopway.north,-1750,-1],[strip.start,stopway.south,150,1]]){
    for(let i=x;i!==end+s;i+=s){
      for(let z=-40;z<=40;z+=2)assert.ok(!city.solids.blocked(i,z,0,1.5),`obstacle at ${i},${z}`);
      assert.ok(paved(i,strip.halfWidth,0));
      if(i!==x)assert.ok(!paved(i,strip.halfWidth+.1,0));
    }
    assert.ok(paved(x,0,.44) && !paved(end,0,.44) && !paved(end+s,0,0));
    for(const position of [end-s,road]){
      const sim=circuit();
      sim.update(0,{...driver,x:position,z:1},home.plane,false);
      sim.update(20,driver,home.plane,false);
      assert.equal(sim.tracks[0].missed,position!==road);
    }
  }
});

test("both D curves keep the engines and all wheel pairs on pavement and clear the apron masts",()=>{
  for(const path of [standPath,southPath])for(let d=-wideStand.backtrack;d<=standStop;d+=.5){
    const {u,v,yaw}=path(d),sn=Math.sin(yaw),cs=Math.cos(yaw);
    const station=(x:number,z:number)=>[v+(x-pivot)*cs+z*sn,-u-(x-pivot)*sn+z*cs] as const;
    for(const truck of trucks)for(const [i,dx] of truck.axles.entries()){
      for(const side of [-1,1]){
        const wheel=station(truck.x+dx,truck.z+side*truck.track[i]/2);
        assert.ok(paved(...wheel,truck.width/2));
      }
    }
    // The engine coordinates mark the inlet. The rear of the cowl
    // cuts closer to the inner corner as the main gear turns.
    for(const e of engines)for(const aft of [0,1.2,2.45,3.01,4.32,5.36]){
      const point=station(e.x+aft,e.z);
      assert.ok(paved(...point,3.5)); // 2 m radius and 1.5 m spare
      assert.ok(!city.solids.blocked(...point,0,2));
    }
    const [,lead,trail]=sections[sections.length-1];
    for(const side of [-1,1])for(const tip of [lead,trail])
      assert.ok(!city.solids.blocked(...station(tip,side*span/2),0,2));
    for(let x=0;x<length;x+=4)assert.ok(!city.solids.blocked(...station(x,0),0,4));
  }
  assert.ok(wideStand.stop<wideStand.end-10);
});

test("the W1 tractor clears the nose, follows D and returns to its equipment box on pavement",()=>{
  for(const phase of ["off","push","release"]){
    for(let i=0;i<=640;i++){
      const f=i/640;
      const d=phase==="push" ? standStop-f*pushStop:phase==="off" ? standStop:-wideStand.backtrack;
      const tractor=tractorPose({...southPath(d),phase,distance:standStop-d,
        tow:phase==="push" ? 0:phase==="off" ? 1-f:f,
        steering:d>0 && d<standArc ? Math.atan((pivot-noseGear)/wideStand.radius):0});
      for(const body of [0,4.3,6.9,9.5]){
        const x=tractor.v-body*Math.cos(tractor.yaw),z=-tractor.u+body*Math.sin(tractor.yaw);
        assert.ok(paved(x,z,1.1));
        assert.ok(!city.solids.blocked(x,z,0,1.15));
      }
    }
  }
});

test("the circuit closes at flying speed without hitting buildings, crossing tracks or missing the landing zone",()=>{
  const phases=new Set<string>();
  let ground=0;
  for(let time=0;time<circuitSeconds;time+=.05) {
    const p=flightAt(time,0),q=flightAt(time+.01,0);
    const next=flightAt(time+circuitSeconds,0);
    phases.add(p.phase);
    assert.ok(Math.hypot(next.x-p.x,next.z-p.z,next.height-p.height)<1e-6);
    assert.ok(!city.solids.blocked(p.x,p.z,p.height,5.5));
    assert.ok(p.height>=0 && Math.abs(p.bank)<.49 && Math.abs(q.height-p.height)<.051);
    assert.ok(Math.abs((q.x-p.x)*100+p.speed*Math.cos(p.heading))<.04);
    assert.ok(Math.abs((q.z-p.z)*100+p.speed*Math.sin(p.heading))<.04);
    if(p.height===0) {
      ground+=.05;
      assert.equal(p.z,0);
      assert.ok(p.x<strip.start && p.x>strip.end && p.pitch===0 && p.bank===0);
    }
    for(let i=1;i<flightLine.length;i++) {
      const other=flightAt(time,i);
      assert.ok(Math.hypot(p.x-other.x,p.z-other.z)>810);
    }
  }
  assert.ok(ground>4 && ground<6);
  assert.deepEqual([...phases],["Final","Flare","Touch and go","Climb","Crosswind","Downwind","Base"]);
});

test("car, walker or pilot incursions trigger one shared missed approach, not a permanent diversion",()=>{
  const obstacle={...driver,x:-291,z:1};
  for(const trigger of ["car","walker","pilot"]) {
    const local=circuit(),remote=circuit();
    local.update(0,trigger==="car" ? obstacle:driver,home.plane,trigger==="pilot",trigger==="walker" ? obstacle:undefined);
    const data=local.snapshot();
    remote.restore(data);
    remote.restore([{turn:0,at:NaN},null,null,null]);
    remote.restore("bad");
    for(let t=0;t<66;t+=.125) {
      for(const sim of [local,remote]) sim.update(t,driver,home.plane,false);
      const p=local.tracks[0];
      assert.deepEqual(p,remote.tracks[0]);
      assert.ok(p.height>20);
      if(t>14 && t<24) assert.equal(p.phase,"Go-around");
    }
    local.update(circuitSeconds+20,driver,home.plane,false);
    assert.equal(local.tracks[0].height,0);
    assert.equal(local.tracks[0].missed,false);
  }
});

test("the fleet is full-scale, shares the same apron in both modes and leaves taxi routes clear",()=>{
  for(const livery of flightLine) {
    const shape=airframe(livery);
    shape.computeBoundingBox();
    const {min,max}=shape.boundingBox!;
    assert.ok(Math.abs(min.y)<.001 && max.y>3 && max.z-min.z>10 && max.x-min.x>8);
    assert.ok((shape.index?.count ?? shape.attributes.position.count)>3700);
    assert.equal(shape.attributes.position.count,shape.attributes.color.count);
  }
  for(const x of stands) assert.ok(city.solids.blocked(x,-100));
  for(let z=-178;z<=-16;z++) assert.ok(!city.solids.blocked(-27,z,0,5.6));
  // Keep buildings and the viewing party outside the jet sweep on A.
  for(let z=-66;z<=-16;z++) assert.ok(!city.solids.blocked(-27,z,0,19));
  for(let z=returnLane.cz;z<=-strip.halfWidth;z++)assert.ok(!city.solids.blocked(arrivalExit.x,z,0,19));
  for(let j=0;j<=24;j++){
    const {x,z}=elbow(j*Math.PI/48);
    assert.ok(!city.solids.blocked(x,z,0,19));
  }
  for(let x=returnLane.cx;x< -27;x++)assert.ok(!city.solids.blocked(x,taxi.parallel,0,19),"obstruction at "+x);
  for(const seconds of [0,21,61,119,220]) {
    const tracks=flightLine.map((_,id)=>flightAt(seconds,id));
    scan(seconds);
    fly(tracks,seconds);
    for(const t of tracks) {
      const mesh=city.world.getObjectByName(flightLine[t.id].tail)!;
      const normal=new T.Vector3(-1,0,0).applyQuaternion(mesh.quaternion);
      assert.ok(normal.x*Math.cos(t.heading)+normal.z*Math.sin(t.heading)<-.98);
      assert.equal(mesh.position.y,t.height);
    }
  }
});

test("the visitor drive clears the Sierra and the public walk reaches the scope beside the parked cars",()=>{
  function sweep(points:{x:number;z:number}[],radius:number,walk=false){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*4);
      for(let j=0;j<=n;j++){
        const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n;
        assert.ok(!city.solids.blocked(x,z,0,radius),`blocked at ${x},${z}`);
        if(walk)assert.ok((city.pavingTops.height(x,z)??0)>.05,`missing path at ${x},${z}`);
      }
    }
  }
  sweep(toAirfield,1.2);
  const outer=terminalGate.x-outerOffset;
  sweep([{x:outer,z:-209},{x:outer,z:-178},{x:inboundX,z:-156}],1.2);
  for(const x of [inboundX,outboundX])sweep([{x,z:-209},{x,z:-112}],1.2);
  for(const {x,z} of visitorBays){
    sweep([{x,z:-112},{x,z}],1.2);
    assert.ok(city.solids.blocked(x,z+3.55,0,1.2));
    assert.ok(!city.solids.blocked(x,z+3.55,0,.39));
  }
  sweep([{x:-18,z:-204},{x:-18,z:-138.5},{x:-9.58,z:-138.5},{x:-9.58,z:-94}],.39,true);
  sweep([{x:-9.58,z:-94},{x:driver.x,z:-94},{x:driver.x,z:-95}],.39);
});

test("airfield on foot: track a live plane, change camera and target, leave, then order coffee",()=>{
  const life=sidewalks(city);
  const street=streetSession(),camera=new T.PerspectiveCamera();
  const walk=walkingCamera(street,camera,handlers as HTMLCanvasElement,"integra");
  const sim={seconds:0,cafes:city.storefronts,blocked:city.solids.blocked,aircraft:[]} as unknown as ReturnType<typeof createCity>;
  assert.ok(walk.enter(sim,driver));
  const p=street.pose!,spot={...p};
  assert.ok(byScope(p));
  function step(t:number) {
    const aircraft=flightLine.map((_,id)=>flightAt(t,id));
    Object.assign(sim,{seconds:t,aircraft});
    street.encounter=life.update(p,t,driver,true,{aircraft});
    walk.update(sim,driver,.05);
  }
  step(0);
  assert.equal(street.encounter?.action,"Follow aircraft");
  street.action=true;
  step(.1);
  const visit=street.spotter!;
  assert.equal(visit.track.id,0);
  for(const aspect of [.46,1.86]) {
    camera.aspect=aspect;
    for(let j=0;j<8;j++) {
      visit.scope=j>3;
      street.changeSeat=true;
      step(j*5);
      const ray=camera.getWorldDirection(new T.Vector3());
      const dx=visit.track.x*scale-camera.position.x,dz=visit.track.z*scale-camera.position.z;
      assert.ok(Math.abs(ray.x*dz-ray.z*dx)<.001 && ray.x*dx+ray.z*dz>0);
      assert.equal(visit.track.id,(j+1)%4);
      assert.ok(camera.fov>.1 && camera.fov<=80);
    }
  }
  street.action=true;
  step(45);
  assert.equal(street.spotter,undefined);
  assert.deepEqual(street.pose,spot);
  assert.equal(camera.fov,72);
  Object.assign(p,{x:kiosk.x,z:kiosk.z+2.42,heading:Math.PI/2});
  step(47);
  assert.equal(street.encounter?.cafe,"ramp");
  street.action=true;
  step(47.1);
  assert.equal(street.pending?.drink,"ramp");
  walk.dispose();
});
