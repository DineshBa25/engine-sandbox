import { test } from "node:test";
import assert from "node:assert/strict";
import { cityTraffic, locate } from "../src/city/mobility";
import { bays, ranks, routeOptions, nearbyRank } from "../src/city/taxi/routes";
import { signalColor, stopBar, tangent, turnSign } from "../src/city/junctions";
import { airportAxis, airportBay, home, outerOffset } from "../src/city/plan";
import { positionCab } from "../src/city/taxi/service";
import * as T from "three";
import { streetSession, walkingCamera } from "../src/city/walk";
import { unitsPerMetre } from "../src/components/powertrain/layout";
import { dashboard } from "../src/city/taxi/dashboard";
import type { createCity } from "../src/city/world";

test("all ranks can reach every other bay without U-turns or blind cross-street stops",()=>{
  assert.equal(nearbyRank({x:home.truck.x,z:-429.28}),ranks[0]);
  for(const from of bays) {
    assert.equal(nearbyRank(from.curb),from);
    const options=routeOptions(from,new Set());
    assert.equal(options.length,ranks.length-1);
    assert.ok(from.distance>tangent+12 && from.distance<from.lane.length-stopBar-2.6);
    for(const {to,path,metres} of options) {
      assert.equal(path[0],from.lane);
      assert.equal(path.at(-1),to.lane);
      assert.ok(metres>=Math.hypot(from.x-to.x,from.z-to.z)-.001);
      for(let i=1;i<path.length;i++) {
        assert.equal(path[i].from,path[i-1].to);
        assert.notEqual(path[i].to,path[i-1].from);
      }
    }
  }
  const avoid=ranks[6].lane;
  const options=routeOptions(ranks[0],new Set([avoid]));
  assert.ok(options.every(o=>!o.path.includes(avoid)));
  assert.equal(options.find(o=>o.to.name===ranks[6].name)?.to.lane.dx,1);
});

test("six recessed airport pickups unload clear of traffic and feed the outside lane on both tabs",()=>{
  const stops=bays.filter(b=>b.lane.from.z===airportAxis);
  assert.equal(stops.length,6);
  const flow=cityTraffic(),remote=cityTraffic();
  for(const from of stops){
    const options=flow.options(from);
    assert.equal(options.length,ranks.length-1);
    for(const plan of options)assert.ok(turnSign(from.lane,plan.path[1])>=0);
    const trip=flow.board(options[0]),cab=trip.car;
    assert.ok(Math.abs(Math.abs(from.z-airportAxis)-airportBay)<1e-6);
    let previous=airportBay;
    for(let i=0;i<=28;i++){
      cab.distance=from.distance+i*.5;
      locate(cab);
      positionCab(trip);
      const v=(cab.z-airportAxis)*from.lane.dx;
      assert.ok(v<=previous+1e-6 && v>outerOffset-1e-6);
      previous=v;
      if(i===9){
        assert.ok(remote.restore(flow.snapshot()));
        assert.ok(Math.abs(remote.trip!.car.z-cab.z)<.001);
        assert.ok(Math.abs(remote.trip!.car.heading-cab.heading)<.001);
      }
    }
    assert.ok(Math.abs(previous-outerOffset)<1e-6);
    flow.endTrip();
  }
});

test("the Airport Road cab follows its own lane across the junction and allows for merges",()=>{
  const from=bays.find(b=>b.name==="Alder Motors" && b.lane.dx>0)!;
  const plan=routeOptions(from,new Set()).find(r=>r.to.name==="Paws Park")!;
  const [,exit,onward]=plan.path;
  assert.ok(exit.outer && !turnSign(exit,onward));
  for(const movement of ["parallel","same lane","merging out"]){
    const flow=cityTraffic();
    flow.cars.length=1;
    const [other]=flow.cars,trip=flow.board(plan),cab=trip.car;
    trip.phase="moving";
    // The two centres are only 2.45 m apart longitudinally as the cab
    // clears the far stripes. Only a parallel car is safely out of its way.
    Object.assign(cab,{admitted:true,distance:from.lane.length+tangent-2.1,speed:12});
    const next=movement==="same lane" ? onward : exit.to.exits.find(l=>turnSign(exit,l)<0)!;
    Object.assign(other,{lane:exit,next,enteredOuter:movement!=="parallel",
      distance:tangent+.35,speed:8});
    locate(cab);
    locate(other);
    const x=cab.x;
    flow.step(.1,0);
    if(movement==="parallel"){
      assert.ok(Math.abs(cab.x-x-1.2)<.001);
      assert.equal(cab.speed,12);
    }else assert.equal(cab.x,x,movement);
  }
});

test("return trips use the opposite curb when the parked vehicle closes the original lane",()=>{
  const flow=cityTraffic();
  for(let i=0;i<50;i++) flow.step(.1,i/10,home.truck);
  const options=flow.options(ranks[6]);
  const homeward=options.find(t=>t.to.name==="Market Street")!;
  assert.equal(options.length,ranks.length-1);
  assert.equal(homeward.to.lane.dx,-ranks[0].lane.dx);
  assert.ok(!homeward.path.includes(ranks[0].lane));
  flow.board(homeward);
  const remote=cityTraffic();
  assert.ok(remote.restore(flow.snapshot()));
  assert.equal(remote.trip!.to,homeward.to);
});

test("the cab yields, merges, obeys the light and pulls in at the metered distance",()=>{
  const flow=cityTraffic(), plane=cityTraffic(), size=flow.cars.length;
  const plan=flow.options(ranks[0])[0];
  assert.equal(plan.to.name,"East Bank");
  const passing=flow.cars.find(c=>c.lane===plan.from.lane)!;
  passing.distance=plan.from.distance;
  locate(passing);
  const trip=flow.board(plan), cab=trip.car;
  flow.step(.1,.1,home.truck);
  assert.equal(trip.phase,"boarding");
  assert.equal(cab.odometer,0);
  assert.equal(cab.z,plan.from.z);
  let admitted=false, mirrored=false, pullingIn=false;
  for(let i=2;i<1400 && trip.phase!=="arrived";i++) {
    const was=cab.admitted, t=i/10;
    flow.step(.1,t,home.truck);
    if(!was && cab.admitted) {
      assert.equal(signalColor(cab.lane.to,true,t),"green");
      admitted=true;
    }
    if(cab.odometer>4 && !mirrored) {
      const pkt=flow.snapshot();
      assert.ok(plane.restore(pkt));
      assert.ok(Math.abs(plane.trip!.car.z-cab.z)<.001 && Math.abs(plane.trip!.car.heading-cab.heading)<.001);
      pkt[pkt.length-1]=NaN;
      assert.ok(!plane.restore(pkt));
      assert.ok(plane.trip);
      mirrored=true;
    }
    if(cab.curbSignal===1) pullingIn=true;
  }
  assert.ok(admitted && mirrored && pullingIn);
  assert.equal(trip.phase,"arrived");
  assert.equal(cab.speed,0);
  assert.ok(Math.abs(cab.odometer-plan.metres)<.002);
  assert.ok(Math.hypot(cab.x-plan.to.x,cab.z-plan.to.z)<.002);
  flow.endTrip();
  assert.equal(flow.cars.length,size);
  assert.ok(plane.restore(flow.snapshot()));
  assert.equal(plane.trip,undefined);
  assert.equal(plane.cars.length,size);
});

test("leaving a taxi mid-junction clears its reservation and doesn't delete another car",()=>{
  const flow=cityTraffic(),size=flow.cars.length;
  const trip=flow.board(flow.options(ranks[0])[0]);
  for(let i=0;i<1400 && !trip.car.admitted;i++) flow.step(.1,i/10,home.truck);
  assert.ok(trip.car.admitted);
  flow.endTrip();
  flow.endTrip();
  assert.equal(flow.cars.length,size);
  assert.equal(flow.trip,undefined);
  assert.equal(flow.snapshot().length,6*size);
});

test("the passenger and console follow the same heading, and coffee survives a transfer",()=>{
  const handlers={addEventListener(){},removeEventListener(){}};
  const text:string[]=[];
  const brush=new Proxy({fillText:(s:string)=>text.push(s)},{get:(target,key)=>key==="fillText" ? target.fillText:()=>{}});
  Object.assign(globalThis,{window:handlers,document:{createElement:()=>({getContext:()=>brush})}});
  const group=new T.Group(),instruments=dashboard(group);
  const session=streetSession(),camera=new T.PerspectiveCamera();
  const walk=walkingCamera(session,camera,handlers as HTMLCanvasElement);
  const taxis=cityTraffic(), world={cafes:[{x:-389,z:-436,side:1}],blocked:()=>false,taxis};
  const update=()=>walk.update(world as ReturnType<typeof createCity>,home.truck,.05);
  assert.ok(walk.enter(world as ReturnType<typeof createCity>,home.truck));
  session.carrying=true;
  session.taxiMenu=true;
  update();
  session.destination=session.routes!.find(o=>o.to.name==="Harbor Pier");
  update();
  const trip=session.trip!;
  session.changeSeat=true;
  for(const heading of [Math.PI,4.01,-Math.PI/2,0]) {
    trip.car.heading=heading;
    update();
    instruments(trip,heading+8);
    const forward=camera.getWorldDirection(new T.Vector3());
    const local=group.children[0].worldToLocal(camera.position.clone().divideScalar(unitsPerMetre));
    assert.ok(Math.abs(local.x-.031)<.001 && Math.abs(local.z+.369)<.001);
    assert.ok(Math.abs(forward.x*Math.cos(heading)+forward.z*Math.sin(heading)-1)<.002);
  }
  assert.ok(text.includes("Harbor Pier") && text.includes("$3.00"));
  session.skip=true;
  update();
  instruments(taxis.trip,12);
  assert.ok(!group.children[0].visible && !session.passenger && !taxis.trip);
  assert.equal(session.rank,trip.to);
  assert.ok(session.carrying);
  assert.equal(session.pose?.height,0);
  walk.dispose();
  assert.equal(session.pose,undefined);
});
