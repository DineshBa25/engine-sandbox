import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {atGreen,greens} from "../src/city/park/crownGreen";
import {depotRoad,depotWalk,walkCenter} from "../src/city/aviation/fieldWalks";
import {fieldEdges} from "../src/city/aviation/fieldEdges";
import {crosswalks} from "../src/city/crosswalks";
import {pierCrossings} from "../src/city/harbor/crossings";
import {driverBody} from "../src/city/fleet/footprint";
import {crownJunction,meadowJunctions,orchardJunction,pierJunctions,reverseLane,stopLanes} from "../src/city/junctions";
import {orchardSeats,atOrchardSeat,atTrailGuide,trailhead,trailGuide,trailBeds} from "../src/city/orchardEntry";
import {rampOffset} from "../src/city/paving";
import {districts} from "../src/city/districts";
import {crossings,hasRamps,straightEastCurb,markedJunctions,lanes,marketStreet,pineAvenue,ridgeJunction,signalCycle,walkStart,type Junction} from "../src/city/junctions";
import {market} from "../src/city/market";
import {cityTraffic,locate,touchesCar,type Motorist} from "../src/city/mobility";
import {weatherFront} from "../src/city/weather/conditions";
import {directions} from "../src/city/navigation";
import {halfRoad,home,inWater,meadowRoad} from "../src/city/plan";
import {drivewayGeometry,driveHalf} from "../src/city/architecture/driveway";
import {roadBodies,bodies,modelFor,parkedId,roadModel} from "../src/city/fleet/specs";
import {centralAvenue,centralBlocks,atTrailSeat,trailSeat,occupiedCrossing} from "../src/city/central";
import {pedestrianBrake} from "../src/components/powertrain/pedestrianBrake";
import {integraLayout,unitsPerMetre,vehicleLayout} from "../src/components/powertrain/layout";
import {pineCurb,garden} from "../src/city/architecture/pine";
import {inlet} from "../src/city/drainage";
import {bays,nearbyRank} from "../src/city/taxi/routes";
import {curbHeight,lawnHeight} from "../src/city/paving";
import {curbside,streetSession,walkingCamera} from "../src/city/walk";
import {passengerWalk} from "../src/city/airportBays";
import {curbPath} from "../src/city/visitorGuide";
import {airportVisitors,pineVisitors,pierVisitors} from "../src/city/architecture/pineLayout";
import {atPineStop,landing} from "../src/city/architecture/pineStop";
import {sidewalkRoutes,walkers} from "../src/city/footpaths";
import type {Resident} from "../src/city/people";
import type {createCity} from "../src/city/world";
import {viaduct} from "../src/city/rail/viaduct";
import {scenery} from "../src/city/scenery";
import {crossStreet,roadName,streetNames} from "../src/city/streetNames";
import {streetNetwork} from "../src/city/streets";
import {taxiStands} from "../src/city/taxi/stands";

const brush=new Proxy({},{get:()=>()=>brush});
const handlers={addEventListener(){},removeEventListener(){}};
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})},window:handlers});
const city=scenery(new T.Group());
const lights=streetNetwork(city);
districts(city);
market(city);
viaduct(city);
taxiStands(city);
fieldEdges(city);

test("stepping out between a visitor stall and a taxi uses the same Airport Road sidewalk",()=>{
  for(const {lane,side,stalls:[bay]} of airportVisitors){
    const taxi=bays.find(b=>b.lane===lane)!;
    for(const offset of [0,5,7,9.8]){
      const x=bay.x+side*offset;
      const point=curbside({...home.truck,x,z:bay.z,heading:side>0 ? Math.PI:0},city.solids.blocked)!;
      assert.equal(point.z,lane.from.z+side*passengerWalk);
      assert.equal(city.pavingTops.height(point.x,point.z),curbHeight);
      assert.equal(nearbyRank(point),taxi);
      assert.ok(!city.solids.blocked(point.x,point.z,0,.45));
    }
  }
});

test("the whole pickup swings past the sign and curb into each Airport Road visitor space",()=>{
  assert.equal(airportVisitors.length,4);
  for(const {lane,side,stalls:[bay]} of airportVisitors){
    const path=curbPath(lane,bay);
    const foot=lane.from.z+side*passengerWalk;
    assert.equal(city.pavingTops.height(bay.x,foot),curbHeight);
    assert.ok(!city.solids.blocked(bay.x,foot,0,.45));
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      const angle=Math.atan2(b.z-a.z,b.x-a.x);
      const c=Math.cos(angle),s=Math.sin(angle);
      for(let step=0;step<=10;step++) {
        const x=a.x+(b.x-a.x)*step/10,z=a.z+(b.z-a.z)*step/10;
        for(const end of [-1,0,1])for(const edge of [-1,1]){
          const u=end*roadBodies.sierra.length/2,v=edge*roadBodies.sierra.width/2;
          const px=x+c*u-s*v,pz=z+s*u+c*v;
          assert.ok(!city.solids.blocked(px,pz,0,.12),`post at ${px},${pz}`);
          if(end && Math.abs(x-bay.x)>5)assert.ok((city.pavingTops.height(px,pz)??0)<.01,`curb at ${px},${pz}`);
        }
      }
    }
  }
});

test("pier walkers wait for approaching drivers and use the same crossing after a handoff",()=>{
  const people=pierCrossings(),copy=pierCrossings();
  const node=pierJunctions[0],arm=node.exits.find(e=>e.dx===1)!;
  const x=node.x+halfRoad+rampOffset;
  const driver={x:x+19,z:node.z-1.85};
  for(let i=0;i<140;i++)people.step(.1,driver,undefined,()=>false,-8,0);
  assert.ok(!people.occupied.has(arm));
  const before=people.snapshot();
  for(let i=0;i<40;i++)people.step(.1,undefined,undefined,()=>true,0,0);
  assert.equal(people.snapshot()[0],before[0]);
  copy.restore(people.snapshot());
  assert.ok(!copy.occupied.has(arm));
  for(let i=0;i<60;i++)people.step(.1,undefined,undefined,()=>false,0,0);
  copy.restore(people.snapshot());
  assert.ok(copy.occupied.has(arm));
  assert.deepEqual(copy.snapshot(),people.snapshot());
  copy.restore(Float32Array.of(0,1,0,0,NaN,1,0,0));
  assert.deepEqual(copy.snapshot(),people.snapshot());
  const eye={x,z:node.z};
  let passing=false;
  for(let i=0;i<130;i++) {
    copy.step(.1,undefined,eye,()=>false,0,0);
    copy.draw(eye,p=>{
      if(Math.abs(p.x-x)>4)return;
      assert.ok(Math.hypot(p.x-x,p.z-eye.z)>.77);
      if(Math.abs(p.z-eye.z)<.3)passing=true;
    });
  }
  assert.ok(passing && !copy.occupied.has(arm));
});

test("both approaches flash together on demand at each pier crossing, including after a handoff",()=>{
  const people=crosswalks(),{pier}=people;
  const lightsMesh=city.world.getObjectByName("Harbor Drive crossing beacons") as T.InstancedMesh;
  const node=pierJunctions[1],x=node.x+halfRoad+rampOffset;
  const step=(z?:number)=>{
    pier.step(.05,undefined,z===undefined ? undefined:{x,z:node.z+z},()=>false,0,0);
    lights(0,people);
  };
  step(halfRoad+1.24);
  assert.ok(!lightsMesh.visible);
  const pattern=[1,0,2,0,1,0,2,0,3,0,3,0,0,0,0,0];
  for(const bit of pattern){
    step(halfRoad+.42);
    assert.equal(pier.lamps(0),0);
    assert.equal(pier.lamps(1),bit);
    assert.equal(lightsMesh.count,bit===3 ? 8:bit ? 4:0);
    const positions=new Set<string>();
    for(let j=0;j<lightsMesh.count;j++){
      const m=new T.Matrix4();
      lightsMesh.getMatrixAt(j,m);
      const [u,,v]=new T.Vector3().setFromMatrixPosition(m).toArray();
      const dx=Math.sign(u-node.x),side=Math.sign(v-node.z);
      assert.ok(Math.abs(u-node.x)<13 && m.elements[8]*dx>.99);
      positions.add(dx+","+side);
    }
    assert.equal(positions.size,bit ? 4:0);
    const next=pierCrossings();
    next.restore(pier.snapshot());
    assert.equal(next.lamps(1),bit);
  }
  // A held visitor on Union's landing keeps the lamps going while the
  // Library pedestrian leaves. Warning lights alone never hold traffic.
  for(let i=0;i<400;i++)pier.step(.05,undefined,undefined,()=>true,0,0);
  assert.equal(pier.occupied.size,0);
  // Keep just the waiting Union visitor in a legacy walker-only frame.
  const previous=pier.snapshot().slice(0,12);
  previous[4]=24;
  pier.restore(previous);
  assert.equal(pier.lamps(0),1);
  assert.equal(pier.lamps(1),0);
  for(let i=0;i<600;i++)step();
  assert.equal(pier.lamps(0),0);
});

test("Library walkers can pass a stopped nose within the paint, never squeeze past a moving or blocking car",()=>{
  const node=pierJunctions[1],arm=node.exits.find(e=>e.dx===-1)!;
  const x=node.x-halfRoad-rampOffset;
  // Recorded on the drive from the pier to Ridge Highway. The front
  // bumper leaves room to pass, but only off the path centreline.
  const pose={x:-1013.20327,z:-1438.24555,heading:9.43544};
  for(const dir of [-1,1]){
    const people=pierCrossings(),data=people.snapshot();
    data[4]=-dir*7;data[5]=2*dir;
    people.restore(data);
    const car=driverBody(pose,"integra");
    for(let i=0;i<180;i++)people.step(.05,car,undefined,()=>false,.35,0);
    assert.ok(people.occupied.has(arm));
    const waiting=people.snapshot()[4];
    assert.equal(people.snapshot()[6],0);
    const blocking=driverBody({...pose,x:x-1.9},"integra");
    for(let i=0;i<30;i++)people.step(.05,blocking,undefined,()=>false,0,0);
    assert.equal(people.snapshot()[4],waiting);
    assert.equal(people.snapshot()[6],0);
    let offset=0,peak=0;
    for(let i=0;i<220;i++) {
      people.step(.05,car,undefined,()=>false,0,0);
      const state=people.snapshot(),side=state[6];
      assert.ok(Math.abs(side-offset)<.05001 && side>=0 && side<=.92);
      if(state[4]*dir<halfRoad)assert.ok(people.occupied.has(arm));
      const f=car.footprint!;
      assert.ok(Math.hypot(x+side-car.x-f.c*f.front,node.z-state[4]-car.z-f.s*f.front)>=f.radius+.659);
      peak=Math.max(peak,side);offset=side;
    }
    assert.ok(peak>.2 && offset===0 && !people.occupied.has(arm));
  }
});

test("a visitor waiting at Union Square leaves room to walk off the street onto the landing",()=>{
  const pier=pierCrossings();
  const node=pierJunctions[0],x=node.x+halfRoad+rampOffset;
  const eye={x:x+.03,z:node.z+halfRoad+.225};
  for(let i=0;i<65;i++)pier.step(.1,undefined,undefined,()=>true,0,0);
  for(let i=0;i<12;i++)pier.step(.1,undefined,eye,()=>true,0,0);
  let checked=0;
  while(eye.z<node.z+10.3){
    pier.step(.05,undefined,eye,()=>true,0,0);
    pier.draw(eye,p=>{
      if(Math.abs(p.x-eye.x)>4)return;
      assert.ok(Math.hypot(p.x-eye.x,p.z-eye.z)>.72);
      assert.ok(!city.solids.blocked(p.x,p.z,0,.3));
      checked++;
    });
    eye.z+=.1;
  }
  assert.ok(checked>19);
});

test("a through car stopped behind the Integra gives the Library crossing back to pedestrians",()=>{
  const node=pierJunctions[1],arm=node.exits.find(e=>e.dx===-1)!;
  const lane=reverseLane(arm),next=node.exits.find(e=>e.dx===1)!;
  const flow=cityTraffic(),car=flow.cars[0],pier=flow.pedestrians.pier;
  flow.cars.length=1;
  const rain=weatherFront("Rain");
  const driver=driverBody({x:-1015.46,z:-1438.24555,heading:Math.PI},"integra");
  Object.assign(car,{lane,next,distance:lane.length-23.855,speed:9,cruise:10});
  locate(car);
  const paths=pier.snapshot();
  paths[4]=10;
  pier.restore(paths);
  let crossing=false,cleared=false;
  for(let k=0;k<600;k++){
    flow.step(.05,k*.05,k<75 ? driver:undefined,undefined,rain);
    if(k===0)assert.ok(car.admitted && car.blockedByPlayer);
    if(pier.occupied.has(arm)){
      crossing=true;
      assert.ok(!car.admitted && car.x<node.x-13);
    }else if(crossing)cleared=true;
    if(car.lane===next)break;
  }
  assert.ok(crossing && cleared && car.lane===next);
});

test("pedestrians cross both ways at the pier, Crown Center and Southport and traffic waits for them",()=>{
  for(const [i,node] of [...pierJunctions,crownJunction,orchardJunction].entries()){
    const east=node===orchardJunction;
    const arm=node.exits.find(e=>east ? e.dz===1:e.dx===(i ? -1:1))!;
    const lane=reverseLane(arm),next=node.exits.find(e=>e.dx===lane.dx && e.dz===lane.dz)!;
    const flow=cityTraffic(),car=flow.cars[0];
    flow.cars.length=1;
    const visitors=flow.pedestrians.pier;
    let stopped=0,passed=false;
    const directions=new Set<number>();
    let started=false;
    for(let j=0;j<1260;j++){
      if(!started && visitors.occupied.has(arm)){
        started=true;
        Object.assign(car,{lane,next,distance:lane.length-48,speed:8,cruise:10,admitted:false});
      }
      flow.step(.1,j*.1);
      if(started && visitors.occupied.has(arm) && car.lane===lane && car.speed<.01)stopped++;
      if(started && car.lane===next)passed=true;
      visitors.draw(node,p=>{
        if(Math.abs(p.x-node.x)>49)return;
        assert.ok(!city.solids.blocked(p.x,p.z,0,.3),JSON.stringify(p));
        if(node===crownJunction || east){
          const surface=city.pavingTops.height(p.x,p.z)??0;
          assert.ok(Math.abs(p.height!-surface-.018)<1e-5,JSON.stringify(p));
        }
        assert.ok(!touchesCar(car,p.x,p.z,.32));
        // A player leaving the map can retrace the path to the bench
        // even when the visitor has stopped to read the other end.
        if(east && p.z>trailhead.z-3.59)assert.ok(p.x<trailGuide.x-.85);
        const station=east ? p.x-node.x:p.z-node.z;
        if(Math.abs(station)<halfRoad){
          assert.ok(visitors.occupied.has(arm));
          assert.ok(Math.abs((east ? p.z-node.z:p.x-node.x)-(arm.dx||arm.dz)*(halfRoad+rampOffset))<.01);
        }
        if(Math.abs(station)<.1)directions.add(Math.sign(east ? Math.cos(p.facing):Math.sin(p.facing)));
      });
    }
    assert.equal(directions.size,2);
    assert.ok(stopped>10 && passed);
  }
});

test("Pine Avenue shows WALK at the curb and keeps clearance instructions on the stripes",()=>{
  const driver={...home.truck,x:-996.45,z:413,heading:Math.PI/2};
  const street=streetSession(),people=crosswalks();
  const walk=walkingCamera(street,new T.PerspectiveCamera(),handlers as HTMLCanvasElement,"integra");
  const sim={blocked:city.solids.blocked,cafes:city.storefronts,paving:city.pavingTops.height,
    seconds:1,crossing:people.cue} as unknown as ReturnType<typeof createCity>;
  assert.ok(walk.enter(sim,driver));
  const p=street.pose!;
  function cue(z:number,seconds:number) {
    p.z=z;
    Object.assign(sim,{seconds});
    walk.update(sim,driver,.02);
    return street.crossing;
  }
  assert.equal(cue(413,1)?.phase,"walk");
  assert.equal(p.height,curbHeight);
  assert.equal(cue(413,6.95)?.phase,"walk");
  assert.equal(cue(413,7)?.phase,"wait");
  assert.deepEqual(cue(400,11),{street:"Pine Ave",phase:"finish",remaining:8});
  assert.equal(cue(387,10),undefined);
  assert.equal(p.height,curbHeight);
  p.heading=-Math.PI/2;
  assert.equal(cue(387,10)?.phase,"wait");
  assert.equal(cue(383,12),undefined);
  walk.dispose();
});

test("The marked route intersections have two clear curb ramps and a level landing at each full corner",()=>{
  const route=[...crossings.filter(hasRamps),...markedJunctions];
  assert.ok(route.some(n=>n.z===marketStreet) && route.some(n=>n.z===pineAvenue));
  for(const node of route)for(const sx of [-1,1])for(const sz of [-1,1]){
    if(straightEastCurb(node) && sz<0)continue; // Straight ramps are checked separately.
    const x=node.x+sx*halfRoad,z=node.z+sz*halfRoad;
    const mural=node.x===-490 && node.z===marketStreet && sx===1;
    assert.equal(city.solids.blocked(x+sx*(mural ? 3.94:.48),z+sz*.48,0,.08),node.signal);
    for(const alongX of [false,true]){
      const point=(a:number,d:number)=>[x+sx*(alongX ? a:d),z+sz*(alongX ? d:a)] as const;
      const height=(a:number,d:number)=>city.pavingTops.height(...point(a,d))!;
      for(const a of [1.39,1.85,2.75]){
        for(let i=0;i<=10;i++){
          const d=i*.075;
          assert.ok(Math.abs(height(a,d)-i*.006)<1e-6,[x,z,a,d,height(a,d)].join(","));
        }
        for(const d of [.3,1,1.5,2.01]){
          assert.ok(!city.solids.blocked(...point(a,d),0,.3),[x,z,a,d].join(","));
          if(d>=1)assert.equal(height(a,d),curbHeight);
        }
      }
      for(const a of [1.0625,3.0875]){
        assert.ok(Math.abs(height(a,.1)-.03)<1e-6);
        assert.ok(Math.abs(height(a,.6)-.048)<1e-6);
      }
    }
  }
});

test("traffic already inside Southport yields before the far Orchard Walk stripes and then leaves",()=>{
  const node=orchardJunction;
  const exit=node.exits.find(e=>e.dz===1)!;
  for(const straight of [true,false]){
    const flow=cityTraffic();
    const van=flow.cars.find(c=>roadModel(c)==="express")!;
    const lane=reverseLane(node.exits.find(e=>straight ? e.dz===-1:e.dx===-1)!);
    flow.cars.splice(0,flow.cars.length,van);
    Object.assign(van,{lane,next:exit,distance:lane.length-9,admitted:true,speed:straight ? 8.2:4.5,cruise:9});
    locate(van);
    const walker={x:node.x-halfRoad+.01,z:node.z+9.93};
    let stopped=false;
    for(let k=0;k<300;k++){
      const x=walker.x+2.35/30;
      if(!touchesCar(van,x,walker.z,.29))walker.x=x;
      flow.step(1/30,k/30,undefined,walker);
      assert.ok(!touchesCar(van,walker.x,walker.z,.29));
      if(occupiedCrossing(walker)===exit){
        assert.equal(van.lane,lane);
        if(van.speed<.02){
          stopped=true;
          for(let u=-halfRoad;u<=halfRoad;u+=.25)
            assert.ok(!touchesCar(van,node.x+u,walker.z,.29));
        }
      }
    }
    assert.ok(stopped && walker.x>node.x+halfRoad);
    assert.equal(van.lane,exit);
    assert.ok(van.speed>2);
  }
});

test("Southport warnings face both approaches and a returning flight preserves the active crossing",()=>{
  const {x,z}=orchardJunction;
  const mesh=city.world.getObjectByName("Harbor Drive crossing beacons") as T.InstancedMesh;
  for(const side of [-1,1]){
    const people=crosswalks(),{pier}=people;
    const walker={x:x+side*(halfRoad+.45),z:z+side*(halfRoad+rampOffset)};
    pier.step(.05,undefined,walker,()=>false,0,0);
    lights(0,people);
    assert.equal(pier.lamps(2),1);
    const corners=new Set<string>();
    for(let i=0;i<mesh.count;i++){
      const m=new T.Matrix4();
      mesh.getMatrixAt(i,m);
      const [u,y,v]=new T.Vector3().setFromMatrixPosition(m).toArray();
      const dz=Math.sign(v-z);
      assert.ok(Math.abs(u-x)<9 && Math.abs(v-z)<13);
      assert.ok(y>2 ? m.elements[10]*dz>.99:m.elements[10]*dz<-.99);
      corners.add([Math.sign(u-x),dz,y>2].join());
    }
    assert.equal(corners.size,8);
    const copy=pierCrossings(),now=pier.snapshot();
    copy.restore(now);
    assert.deepEqual(copy.snapshot(),now);
    const legacy=Float32Array.of(...now.slice(0,12),.2,7,1,.4,3,0);
    copy.restore(legacy);
    assert.deepEqual(copy.snapshot().slice(16,22),legacy.slice(12));
    assert.equal(copy.lamps(2),0);
    // A moving car arriving from either direction holds the visitor.
    for(let k=0;k<160;k++)
      copy.step(.1,{x:x+side*1.9,z:z+10+side*17},undefined,()=>false,0,-side*8);
    assert.equal(copy.occupied.has(orchardJunction.exits.find(e=>e.dz===1)!),false);
    assert.equal(copy.snapshot()[12],-8.875);
  }
});

test("a visitor returning to Marina Gardens passes a walker before the Southport ramp",()=>{
  const arm=orchardJunction.exits.find(e=>e.dz===1)!;
  for(const z of [-1139.906,-1140.75,-1141.28]){
    const visitor=pierCrossings(),data=visitor.snapshot();
    data.set([-10.39,-2,0,0],12);
    visitor.restore(data);
    const walker={x:728.85,z};
    for(let i=0;i<90;i++){
      visitor.step(.05,undefined,walker,()=>false,0,0);
      visitor.draw(walker,p=>{
        assert.ok(!city.solids.blocked(p.x,p.z,0,.3));
        // The inside shoulder can dip onto the Marina Way curb ramp.
        // Stay on the poured surface, clear of the road and raised lawn.
        const top=city.pavingTops.height(p.x,p.z);
        assert.ok(top!==undefined && top>0 && top<=curbHeight+1e-6);
        if(i>22)assert.ok(Math.hypot(p.x-walker.x,p.z-walker.z)>.77);
      });
    }
    assert.ok(visitor.snapshot()[12]<-13);
    assert.ok(!visitor.occupied.has(arm));
  }
});

test("Both Marina sidewalks cross Southport to lit, usable seats at Orchard Walk",()=>{
  const {x,z}=orchardJunction;
  assert.ok(city.solids.blocked(trailGuide.x,trailGuide.z,0,.3));
  for(const {x,z} of trailBeds)assert.ok(city.solids.blocked(x,z,0,.3));
  for(const d of [1.2,2.76,3.85]){
    const reader={x:trailGuide.x,z:trailGuide.z-d,heading:-Math.PI/2};
    assert.equal(atTrailGuide(reader)?.action,"Read trail map");
    assert.equal(atTrailGuide({...reader,heading:Math.PI}),undefined);
    assert.ok(!city.solids.blocked(reader.x,reader.z,0,.38));
  }
  for(let u=x+9.35;u<trailhead.x;u+=.125)for(const v of [-.74,0,.74])
    assert.ok(!city.solids.blocked(u,trailhead.z+v,0,.32));
  for(let i=0;i<32;i++){
    const t=(i+.5)/32,station=trailhead.x+trailhead.run*t;
    for(const dz of [-.82,0,.82]){
      const v=trailhead.z+dz;
      assert.ok(!city.solids.blocked(station,v,0,.32));
      assert.ok(Math.abs(city.pavingTops.height(station,v)!-(curbHeight-.15*t))<.0001);
    }
  }
  for(const seat of orchardSeats){
    const side=seat.side,v=z+side*(halfRoad+rampOffset);
    const arm=orchardJunction.exits.find(e=>e.dz===side);
    assert.ok(arm);
    for(let u=-11;u<=11;u+=.125){
      assert.equal(occupiedCrossing({x:x+u,z:v}),Math.abs(u)>halfRoad ? undefined:arm);
      assert.ok(!city.solids.blocked(x+u,v,0,.38));
    }
    for(let i=0;i<=36;i++){
      const p={x:seat.x-1,z:v+(seat.z-v)*i/36};
      assert.equal(city.pavingTops.height(p.x,p.z),curbHeight);
      assert.ok(!city.solids.blocked(p.x,p.z,0,.38));
      if(i===36)assert.deepEqual(atOrchardSeat(p)?.place?.stool,{x:seat.x,z:seat.z});
    }
    assert.ok(city.shade.posts.some(p=>p.alongZ && (p.z-z)*side>12 && (p.z-z)*side<20 &&
      (p.x-x)*side>0 && (p.x-x)*side<halfRoad && p.facing===-side));
  }
});

test("Westview connects both forest benches to the ramps and lights the downhill crossing",()=>{
  const {x,z}=ridgeJunction;
  assert.ok(markedJunctions.includes(ridgeJunction));
  for(const side of [-1,1]){
    const lights=city.shade.posts.filter(p=>p.alongZ && Math.abs(p.x-x)<halfRoad &&
      (p.z-z)*side>halfRoad && (p.z-z)*side<20);
    assert.ok(lights.some(p=>(p.x-x)*side>0 && p.facing===-side));
    for(let u=1.2;u<9.1;u+=.1){
      const px=x+side*(halfRoad+u),pz=z+halfRoad+1.52;
      assert.equal(city.pavingTops.height(px,pz),curbHeight);
      assert.ok(!city.solids.blocked(px,pz,0,.4),[px,pz].join());
    }
  }
});

test("the entire Depot sidewalk stays clear with the corner signs, fencing and lamps installed",()=>{
  const [a,b]=depotWalk.spans[0];
  for(let z=a+1.1;z<=b-1.1;z+=.2){
    assert.ok(!city.solids.blocked(depotRoad+walkCenter,z,0,1.04),String(z));
  }
});

test("Union Square has a clear walking line and road-facing lamps from Willow to the pier",()=>{
  const x=-1110;
  const posts=city.shade.posts.filter(p=>p.alongZ && Math.abs(p.x-x)<halfRoad && p.z<=-295 && p.z>=-1440)
    .sort((a,b)=>b.z-a.z);
  let last=-295;
  for(const p of posts){
    assert.ok((p.x-x)*p.facing<0 && last-p.z<=33,String(p.z));
    last=p.z;
  }
  assert.ok(last+1440<=33);
  for(const side of [-1,1])for(let z=-295;z>=-1431;z-=.25){
    assert.ok(!city.solids.blocked(x+side*(halfRoad+1.46),z,0,.4),[side,z].join());
  }
});

test("Crown Green has step-free paths, working seats and a clear sidewalk on every block",()=>{
  assert.equal(greens.length,5);
  for(const b of greens){
    const edge=b.z+b.width/2-2.5;
    const seat=atGreen({x:b.x+3.8,z:edge-.62})!;
    assert.equal(seat.action,"Sit on bench");
    assert.ok(city.solids.blocked(seat.x,seat.z,0,.1));
    assert.ok(!city.solids.blocked(seat.x,seat.z+1,0,.43));
    assert.ok(!atGreen({x:seat.x,z:seat.z-.8}));
    assert.ok(!atGreen({x:b.x,z:edge-.62}));
    for(let x=b.x-b.length/2+6;x<b.x+b.length/2-6;x+=.2)
      assert.ok(!city.solids.blocked(x,edge+1.25,0,.86),String(x));
    for(let i=0;i<=870;i++)for(const dx of [-1,0,1]){
      const x=b.x+dx,z=edge-i*.1;
      const y=curbHeight+(.149-curbHeight)*Math.min(1,(edge-z)/2.35,(z-(2*b.z-edge))/2.35);
      assert.ok(Math.abs(city.pavingTops.height(x,z)!-y)<1e-6,[x,z].join());
      assert.ok(!city.solids.blocked(x,z,0,.35),[x,z].join());
    }
  }
});

test("Meadow stop signs face upstream on the same column as each approach light",()=>{
  const signs=city.world.getObjectByName("Minor road stop signs") as T.InstancedMesh;
  const transform=new T.Matrix4(),p=new T.Vector3();
  let count=0;
  for(const [i,lane] of stopLanes.entries()){
    if(!meadowJunctions.includes(lane.to))continue;
    signs.getMatrixAt(i,transform);
    p.setFromMatrixPosition(transform);
    assert.ok(transform.elements[8]*lane.dx<-.99);
    const lamps=city.shade.posts.filter(l=>!l.alongZ && Math.abs(l.z+lane.dx*3.64-p.z)<.001 &&
      Math.abs(l.x-p.x)<4);
    assert.equal(lamps.length,1);
    const gap=(lamps[0].x-p.x)*lane.dx;
    assert.ok(gap>.095 && gap<.11,"face clears the clamp");
    count++;
  }
  assert.equal(count,6);
});

for(const avenue of [pineAvenue,meadowRoad])test(`Garage aprons at ${avenue} match the tire surface through both flares and across the level walk`,()=>{
  const mesh=new T.Mesh(drivewayGeometry());
  const garages=city.addresses.all.filter(a=>a.entrance?.garage && Math.abs(a.z-avenue)<50 &&
    (avenue===pineAvenue || a.x> -1330 && a.x< -890));
  if(avenue===pineAvenue)assert.ok(garages.length>150);
  else assert.equal(garages.length,24);
  const down=new T.Vector3(0,-1,0);
  for(const u of [-2.29,-2.01,-1.14,0,1.14,2.01,2.29]){
    for(const d of [.012,.21,.49,.71,1.28,1.78,1.97,2.37,2.499]){
      const ray=new T.Raycaster(new T.Vector3(u,1,d),down);
      const y=ray.intersectObject(mesh)[0].point.y;
      if(d>=.6 && d<=1.83)assert.ok(Math.abs(y-curbHeight)<1e-6);
      if(d>2.49)assert.ok(Math.abs(y-lawnHeight)<.001);
      for(const a of garages){
        const side=-a.entrance!.side;
        const road=city.pavingTops.height(a.x+side*u,avenue+side*(halfRoad+d))!;
        assert.ok(Math.abs(road-y)<1e-6,[a.number,u,d,road,y].join());
      }
    }
  }
  for(const a of garages){
    const z=avenue-a.entrance!.side*halfRoad;
    if(avenue===meadowRoad)for(let offset=-2.3;offset<2.4;offset+=.1)
      assert.ok(!city.solids.blocked(a.x+offset,z-a.entrance!.side*.55,0,.1),a.number);
    assert.ok(!city.solids.blocked(a.x,z,0,1.25),a.number);
    assert.ok(bays.every(b=>Math.abs(z-b.z)>2 || Math.abs(a.x-b.x)>driveHalf+3.54));
  }
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test("Central Avenue keeps Pine parking clear of the crossing, inlet, taxi stand and driveways",()=>{
  const curb=pineCurb();
  for(const side of [-1,1]){
    const drives=city.addresses.all.filter(a=>a.entrance?.garage && a.entrance.side===-side &&
      a.x>-1212 && a.x<-1118 && Math.abs(a.z-pineAvenue)<50).map(a=>a.x);
    const {gardens,spaces}=curb.block(-1212,-1118,side,drives,true,true);
    assert.equal(gardens.length,1);
    const x=gardens[0];
    assert.ok(city.solids.blocked(x,pineAvenue+side*6.45,0,.15));
    assert.ok(!city.solids.blocked(x,pineAvenue+side*1.85,0,1.75));
    assert.ok(!city.solids.blocked(-1220+halfRoad+inlet.setback,
      pineAvenue+side*(halfRoad-inlet.centre),0,inlet.halfWidth));
    const rank=bays.find(b=>b.lane.from.z===pineAvenue && b.lane.dx===side)!;
    assert.ok(spaces.length>=4);
    for(const {left,right} of spaces){
      assert.ok(left>=-1220+garden.end && right<-1110-17);
      assert.ok(right-left>=7.2-1e-6 && right-left<=8.2+1e-6);
      assert.ok(left>=rank.x+4 || right<=rank.x-4);
      assert.ok(drives.every(d=>left>d+driveHalf || right<d-driveHalf));
    }
  }
  curb.texture.dispose();
});

test("the signed pier bays leave a clear step to the right and room for cabs to pull away",()=>{
  for(const {stalls,side,lane,signX} of pierVisitors){
    const z=lane.from.z;
    assert.ok(city.solids.blocked(signX,z+side*(halfRoad+.45),0,.12));
    const taxi=bays.find(r=>r.lane===lane)!;
    for(const space of stalls){
      assert.ok(space.left>pierJunctions[0].x+19 && space.right<pierJunctions[1].x-19);
      assert.ok(space.left>taxi.x+16 || space.right<taxi.x-16);
      assert.ok(!city.solids.blocked(space.x,space.z,0,1.2));
      for(const offset of [-.25,0,.25]){
        const driver={...home.truck,x:space.x,z:space.z+offset,heading:side>0 ? Math.PI:0};
        const step=curbside(driver,city.solids.blocked)!;
        assert.ok((step.z-z)*side>halfRoad+1 && (step.z-z)*side<halfRoad+2);
        assert.ok(Math.abs(step.z-driver.z)>2.5);
      }
    }
  }
});

test("the visitor parking stays on the same sidewalk with a clear entrance to the Pine shelter",()=>{
  for(const {stalls,side,signX} of pineVisitors){
    assert.ok(city.solids.blocked(signX,pineAvenue+side*(halfRoad+.45),0,.12));
    for(const {x,z} of stalls){
      assert.ok(!city.solids.blocked(x,z,0,1.2));
      for(const gap of [-.25,0,.25]){
        const p=curbside({...home.truck,x,z:z+gap},city.solids.blocked)!;
        assert.ok((p.z-pineAvenue)*side>halfRoad+1 && (p.z-pineAvenue)*side<halfRoad+2);
        assert.ok(Math.hypot(p.x-x,p.z-z-gap)>2.5);
      }
    }
    for(let x=-1182;x<-1158;x+=.2)assert.ok(!city.solids.blocked(x,pineAvenue+side*9.28,0,.42));
  }
  const {x,z}=landing;
  for(let u=x-3.5;u<=x+3.5;u+=.1)
    assert.ok(!city.solids.blocked(u,pineAvenue-halfRoad-2.65,0,.29));
  for(let v=z+.52;v<pineAvenue-halfRoad-1;v+=.1)assert.ok(!city.solids.blocked(x,v,0,.32));
  const stop=atPineStop({x,z:z+.61})!;
  assert.equal(stop.action,"Sit on bench");
  assert.equal(stop.place?.heading,-Math.PI/2);
  assert.ok(city.solids.blocked(stop.x,stop.z,0,.16));
  assert.equal(atPineStop({x,z:z-1.52}),undefined);
});

test("the pickup near Pine masks a runner until they emerge beside the lane",()=>{
  const index=city.parking.findIndex(p=>Math.abs(p.x-centralAvenue+6.6)<.2 && p.z>350 && p.z<pineAvenue-17);
  assert.ok(index>=0);
  const pickup=city.parking[index],body=bodies[modelFor(parkedId(index),false,false)];
  assert.ok(body.height>1.8);
  const path=pickup.z+body.length/2+.72;
  const x=centralAvenue-1.85,trace=city.solids.beamReach;
  for(const model of ["integra","sierra"] as const){
    const rear=(model==="integra" ? integraLayout:vehicleLayout).rearAxleX/unitsPerMetre;
    const brakes=pedestrianBrake(model,rear),open=pedestrianBrake(model,rear);
    let masked=false,seen=false;
    // Run across the street just beyond the parked pickup, starting on
    // the sidewalk. Compare with the same trajectory on an empty curb.
    for(let frame=0;frame<40;frame++){
      const t=frame*.05,z=path-24+8.7*t;
      const runner={x:centralAvenue-9.32+2.65*t,z:path,facing:0,walking:true,running:true};
      const street={people:[runner]};
      const actual=brakes.update(street,trace,.05,x,z,-Math.PI/2,true,8.7,0,.74);
      if(trace(x,1,z,runner.x,1,path)<1){
        assert.equal(actual,undefined);
        if(open.update(street,()=>1,.05,x,z,-Math.PI/2,true,8.7,0,.74))masked=true;
      }else{
        assert.equal(actual,"Brake");
        seen=true;
        break;
      }
    }
    assert.ok(masked && seen);
  }
});

test("Central keeps the travel lanes, parking bays, footpaths and bench approaches open",()=>{
  const curb=pineCurb();
  for(const {start,end,mid} of centralBlocks)for(const side of [-1,1]){
    const x=(d:number)=>centralAvenue+d*side;
    const {gardens,spaces}=curb.central.find(face=>face.side===side && face.mid===mid)!;
    assert.equal(spaces.length,9);
    for(const z of gardens){
      assert.ok(city.solids.blocked(x(6.47),z,1.1,.14));
      assert.ok(!city.solids.blocked(x(6.47),z+3.8,0,.25));
    }
    let parked=0;
    for(const {left,right} of spaces){
      assert.ok(left>start+17 && right<end-17 && right-left>=7.2);
      const id=city.parking.findIndex(p=>Math.abs(p.x-x(6.47))<.5 && p.z>left && p.z<right);
      if(id<0){
        for(let z=left+1.23;z<right-1.2;z+=.25)assert.ok(!city.solids.blocked(x(6.47),z,0,1.2));
        continue;
      }
      parked++;
      const slot=city.parking[id],body=bodies[modelFor(parkedId(id),false,false)];
      const adjacent=lanes.find(l=>l.from.x===centralAvenue && l.to.x===centralAvenue &&
        Math.min(l.from.z,l.to.z)<slot.z && Math.max(l.from.z,l.to.z)>slot.z &&
        Math.sign(l.from.x-l.dz*l.offset-centralAvenue)===Math.sign(slot.x-centralAvenue));
      assert.ok(adjacent);
      assert.ok(Math.cos(slot.heading)*adjacent.dx+Math.sin(slot.heading)*adjacent.dz>.999);
      assert.ok(Math.abs(slot.z-mid)>20);
      assert.ok(slot.z-body.length/2>left+.65 && slot.z+body.length/2<right-.65);
      const curbGap=halfRoad-Math.abs(slot.x-centralAvenue)-body.width/2;
      assert.ok(curbGap>.2 && curbGap<.27);
      assert.ok(city.solids.blocked(slot.x,slot.z,body.height-.05,.1));
    }
    assert.equal(parked,2);
    for(let z=start+13;z<end-13;z+=.25){
      assert.ok(!city.solids.blocked(x(1.85),z,0,1.75));
      assert.ok(!city.solids.blocked(x(9.36),z,curbHeight,.43));
    }
    const seat=trailSeat(mid,side),z=seat.z;
    assert.ok(city.solids.blocked(seat.x,z,lawnHeight,.29));
    assert.ok(!atTrailSeat({x:x(9.36),z}) && !atTrailSeat({x:x(13.2),z}));
    assert.deepEqual(atTrailSeat({x:x(11.35),z})?.place?.stool,seat);
    for(let d=9.36;d<=11.35;d+=.1)assert.ok(!city.solids.blocked(x(d),z,lawnHeight,.29));
  }
  curb.texture.dispose();
});

test("walkers pass on Library Street and on the Pine Avenue stripes without stopping either person",()=>{
  const driver={x:-996.45,z:418.7},eye={x:-990.72,z:418.7};
  const paths=sidewalkRoutes(),people=crosswalks(),nearby:Resident[]=[];
  const signal=crossings.find(n=>n.x===-1000 && n.z===pineAvenue)!;
  const met=new Set<number>();
  let restored=false;
  for(let frame=0;frame<460;frame++){
    const dt=.032,time=.46+frame*dt;
    people.step(dt,time,driver,eye,()=>false);
    const next:Resident[]=[];
    function see(p:Resident){
      const gap=Math.hypot(p.x-eye.x,p.z-eye.z);
      if(gap>11)return;
      next.push(p);
      assert.ok(gap>.79 && !city.solids.blocked(p.x,p.z,0,.29));
      if(gap<1.1){
        assert.ok(p.walking);
        met.add(p.id);
        // The packet carries the crowd. At the far corner the player
        // alone can keep the signal red and is sent separately.
        if(p.id>>2===signal.index && Math.abs(p.z-signal.z)<halfRoad){
          assert.ok(people.held.has(signal.index));
          const replica=crosswalks();
          replica.restore(people.snapshot());
          assert.deepEqual(replica.snapshot(),people.snapshot());
          assert.deepEqual(replica.held,people.held);
          restored=true;
        }
      }
    }
    walkers(paths,time,eye,driver,true,undefined,see,{city,nearby});
    people.draw(eye,see);
    nearby.splice(0,nearby.length,...next);
    if(frame>12)eye.z-=dt*2.35;
  }
  assert.ok(eye.z<386 && met.size>=2 && restored);
  assert.ok(!people.held.has(signal.index));
});

test("each pedestrian completes a crossing on land, clear of buildings, poles and moving traffic",()=>{
  const flow=cityTraffic();
  const crossed=new Set<number>();
  for(let tick=0;tick<1050;tick++) {
    flow.step(.1,tick*.1,home.truck);
    const nearby=new Map<Junction,Motorist[]>();
    for(const c of flow.cars) for(const node of [c.lane.to,c.lane.from]) {
      if(!node.signal || Math.hypot(c.x-node.x,c.z-node.z)>19) continue;
      if(!nearby.has(node)) nearby.set(node,[]);
      nearby.get(node)!.push(c);
    }
    for(const node of crossings) flow.pedestrians.draw(node,p=>{
      if(p.id>>2!==node.index) return;
      assert.ok(!inWater(p.x,p.z,.3) && !city.solids.blocked(p.x,p.z,0,.295));
      if(p.height!>.1) return;
      assert.ok(flow.pedestrians.held.has(node.index));
      if(Math.min(Math.abs(p.x-node.x),Math.abs(p.z-node.z))<.2) crossed.add(p.id);
      for(const car of nearby.get(node)??[]) assert.ok(!touchesCar(car,p.x,p.z,.32));
    });
  }
  assert.equal(crossed.size,flow.pedestrians.snapshot().length/2);
});

const node=crossings.find(n=>n.x===-350 && n.z===-420)!;
const start=walkStart-node.offset+signalCycle;
const eye={x:node.x+9.85,z:node.z+1};

test("occupied exits delay WALK, signs count down and a person still on the stripes holds all red",()=>{
  const people=crosswalks();
  const mesh=city.world.getObjectByName("Pedestrian signals") as T.InstancedMesh;
  const index=crossings.indexOf(node)*8;
  function check(t:number,tile:number,occupied=false,walker?:typeof eye) {
    people.step(.05,start+t,undefined,walker,()=>occupied);
    lights(start+t,people);
    for(let i=index;i<index+8;i++) assert.equal(mesh.geometry.attributes.tile.getX(i),tile);
    return people.cue(eye,start+t);
  }
  assert.equal(check(0,0,true)?.phase,"wait");
  for(let i=1;i<30;i++) people.step(.05,start+i*.05,undefined,undefined,()=>true);
  const replica=crosswalks();
  replica.restore(people.snapshot(),people.timing(),start+1.45);
  assert.equal(replica.cue(eye,start+1.45)?.phase,"wait");
  assert.equal(check(1.5,13)?.phase,"walk");
  for(let i=31;i<170;i++) people.step(.05,start+i*.05,undefined,undefined,()=>false);
  assert.equal(check(8.45,13)?.phase,"walk");
  // Only the hand flashes. The number stays lit for a full second.
  assert.deepEqual(check(8.5,12),{street:"Market St",phase:"finish",remaining:12});
  assert.equal(check(9,25)?.remaining,12);
  assert.equal(check(9.5,11)?.remaining,11);
  assert.equal(people.cue({...eye,z:node.z+12},start+9.5)?.phase,"wait");
  replica.restore(people.snapshot(),people.timing(),start+9.5);
  assert.deepEqual(replica.cue(eye,start+9.5),people.cue(eye,start+9.5));
  assert.deepEqual(replica.snapshot(),people.snapshot());
  assert.deepEqual(replica.held,people.held);
  for(let i=191;i<390;i++) people.step(.05,start+i*.05,undefined,undefined,()=>false);
  assert.equal(check(19.5,1)?.remaining,1);
  assert.equal(check(20.5,0)?.remaining,0);
  assert.equal(check(22,0)?.phase,"finish");
  replica.restore(people.snapshot(),people.timing(),start+22);
  assert.ok(replica.held.has(node.index));
  assert.deepEqual(check(23.5,0,false,eye),{street:"Market St",phase:"finish",remaining:0});
  assert.ok(people.held.has(node.index));
  assert.equal(check(23.55,0)?.phase,"wait");
  assert.ok(!people.held.has(node.index));
});

test("a late bus clears before a full WALK and its countdown survive the flight handoff",()=>{
  const people=crosswalks(),flight=crosswalks();
  // The rear bumper clears between two tenths in a rainy turn.
  for(let k=0;k<=175;k++) {
    const t=start+k*.05;
    people.step(.05,t,undefined,undefined,()=>k<175);
    assert.equal(people.phase(node,t),"wait");
  }
  flight.restore(people.snapshot(),people.timing(),start+8.75);
  for(let k=176;k<616;k++){
    const t=start+k*.05;
    for(const view of [people,flight]) {
      view.step(.05,t,undefined,undefined,()=>false);
      assert.ok(Math.abs(view.elapsed(node,t)-(k-176)*.05)<1e-8);
      if(k<316)assert.equal(view.phase(node,t),"walk");
      if(k>=440)assert.ok(view.held.has(node.index));
    }
    if(k===440) {
      flight.restore(people.snapshot(),people.timing(),t);
      assert.ok(flight.held.has(node.index));
      assert.equal(flight.cue(eye,t)?.remaining,6);
    }
  }
});

test("every signal displays the street a driver would turn onto here, not a block away",()=>{
  const signs=city.world.getObjectByName("Street names") as T.InstancedMesh;
  let i=0;
  for(const n of crossings) for(const lane of n.exits) {
    const row=signs.geometry.attributes.label.getX(i++);
    for(const turn of n.exits.filter(l=>!!l.dx!==!!lane.dx)) {
      assert.equal(streetNames[streetNames.length-1-row],roadName(turn));
    }
  }
  assert.equal(i,signs.count);
});

test("a corner follows the direction of travel and navigation uses the same road names",()=>{
  const people=crosswalks();
  const corner={x:eye.x,z:node.z+10};
  assert.equal(people.cue({...corner,heading:Math.PI/2},start)?.street,"Market St");
  assert.equal(people.cue({...corner,heading:0},start)?.street,"Maple St");
  for(const lane of lanes) assert.ok(roadName(lane) && crossStreet(lane));
  const guide=directions("Alder Motors");
  guide.update(home.truck);
  assert.equal(guide.state.street,"Exchange St");
  guide.update({...home.truck,x:-486,z:-390,heading:-Math.PI/2});
  assert.equal(guide.state.street,"Airport Rd");
});
