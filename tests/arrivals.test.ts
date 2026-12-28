import {stairMotion} from "../src/aircraft/jet/alderArrival";
import {test} from "node:test";
import assert from "node:assert/strict";
import {jetFlight} from "../src/aircraft/jet/flight";
import {atDoor,atExit,atTaxi,visitFloor,bridgePosition,canVisit,followSigns,hall,luggage,nearestBag,
  parkedBridge,passenger,walkable,walkTerminal,type Passenger} from "../src/aircraft/jet/arrivals";
import {transfers} from "../src/city/aviation/groundTransport";

test("B2 connects only a parked, shut-down 738 and waits for both cores and fans",()=>{
  const s=jetFlight("b2"),p=passenger(s);
  assert.equal(canVisit(jetFlight("runway")),false);
  assert.ok(canVisit(s));
  for(const changes of [{brake:false},{height:1},{throttle:.08},{speed:.01},{auto:true},{reverse:true},{failed:"Stop"}]){
    assert.equal(canVisit({...s,...changes}),false);
  }
  s.engines[1].enabled=true;
  assert.equal(canVisit(s),false);
  s.engines[1].enabled=false;
  s.engines[1].n2=6;
  walkTerminal(p,s,.1);
  s.engines[1].n2=0;
  s.engines[0].n1=1.1;
  walkTerminal(p,s,.1);
  assert.equal(p.extension,0);
  assert.deepEqual(bridgePosition(p),parkedBridge);
  s.engines[0].n1=0;
  for(let i=0;i<81;i++)walkTerminal(p,s,.1);
  assert.equal(p.phase,"walking");
  assert.deepEqual(bridgePosition(p),p.door);
  p.phase="boarding";
  for(let i=0;i<81;i++)walkTerminal(p,s,.1);
  assert.deepEqual(bridgePosition(p),parkedBridge);
});

test("Walk from a slightly offset 738 to the carousel and pickup road and back without crossing walls",()=>{
  const s=jetFlight("b2");
  s.x+=.8;s.z-=.64;s.heading+=.04;
  assert.ok(canVisit(s));
  const p=passenger(s);
  p.phase="walking";
  function go(target:Passenger["target"]){
    followSigns(p,target);
    for(let i=0;i<800 && p.target;i++){
      walkTerminal(p,s,.1);
      assert.ok(walkable(p.door,p.x,p.z));
      if(Math.abs(p.x-hall.exit)<.4)assert.ok(p.panels>.9);
    }
    assert.equal(p.target,"");
  }
  assert.equal(nearestBag(p,10),undefined);
  go("bags");
  for(let t=0;t<110;t+=.25){
    const i=nearestBag(p,t);
    assert.notEqual(i,undefined);
    const bag=luggage(i!,t);
    const bearing=Math.atan2(bag.z-p.z,bag.x-p.x)-p.yaw;
    assert.ok(Math.cos(bearing)>Math.cos(.45),"A case stays in the narrow camera view");
  }
  p.bag=nearestBag(p,65);
  assert.equal(nearestBag(p,66),undefined);
  go("exit");
  assert.ok(atExit(p));
  go("gate");
  assert.ok(atDoor(p));
  assert.equal(p.panels,0);
  assert.ok(Math.sin(p.yaw)>.99);
});

test("Manual steering interrupts the guide, stays on the bridge and can rejoin from behind the belt",()=>{
  const s=jetFlight("b2"),p=passenger(s);
  p.phase="walking";
  followSigns(p,"exit");
  p.keys.press(4,"d");
  for(let i=0;i<30;i++)walkTerminal(p,s,.1);
  p.keys.release(4);
  assert.equal(p.target,"");
  assert.ok(p.x>p.door.x+.94 && p.x<=p.door.x+1.04);
  p.x=373;p.z=-10.6;
  followSigns(p,"exit");
  for(let i=0;i<500 && p.target;i++)walkTerminal(p,s,.1);
  assert.ok(atExit(p));
  p.keys.press(5,"w");
  for(let i=0;i<60;i++)walkTerminal(p,s,.1);
  assert.ok(p.x<hall.curb);
  assert.ok(transfers(32).every(space=>space.x>hall.x+hall.curb+1));
});

test("J1 routes follow the parked door, the steps and both sliding doors in either direction",()=>{
  for(const angle of [0,.126,-.126])for(const offset of [-1.97,1.97]){
    const s=jetFlight("stand");
    s.heading+=angle;
    s.x+=offset+13.93*Math.cos(s.heading);
    s.z+=offset*.65;
    assert.ok(canVisit(s));
    for(const changes of [{brake:false},{speed:.05},{reverse:true},{x:s.x+5},{z:s.z-3},{height:1}]){
      assert.equal(canVisit({...s,...changes}),false);
    }
    const p=passenger(s);
    assert.ok(p.alder);
    s.engines[1].n1=1.2;
    walkTerminal(p,s,.1);
    assert.equal(p.extension,0);
    s.engines[1].n1=0;
    for(let i=0;i<81;i++)walkTerminal(p,s,.1);
    assert.equal(p.phase,"walking");
    assert.ok(atDoor(p) && visitFloor(p)===3.04);
    const through=new Set<number>();
    function walk(to:Passenger["target"]){
      followSigns(p,to);
      for(let i=0;i<1100 && p.target;i++){
        const previous=visitFloor(p);
        walkTerminal(p,s,.1);
        assert.ok(Math.abs(visitFloor(p)-previous)<.12);
        assert.ok(p.alder!.allows(p.x,p.z));
        for(const z of [-126.5,-165.5])if(Math.abs(p.z-z)<.38){
          through.add(z);
          assert.equal(p.panels,1);
        }
      }
      assert.equal(p.target,"");
    }
    walk("bags");
    assert.equal(through.size,1);
    for(let i=0;i<109;i++)assert.notEqual(nearestBag(p,i),undefined);
    p.bag=nearestBag(p,38);
    assert.equal(nearestBag(p,38),undefined);
    walk("exit");
    assert.equal(through.size,2);
    assert.ok(atExit(p) && !atTaxi(p) && !atDoor(p));
    through.clear();
    walk("gate");
    assert.equal(through.size,2);
    assert.ok(atDoor(p) && visitFloor(p)===3.04);
    assert.ok(Math.cos(p.yaw)>.98);
  }
});

test("A passenger can interrupt the stairs guide, meet a rail and continue to Airport Road",()=>{
  const s=jetFlight("stand"),p=passenger(s);
  p.phase="walking";
  followSigns(p,"exit");
  for(let i=0;i<29;i++)walkTerminal(p,s,.1);
  assert.ok(visitFloor(p)>1 && visitFloor(p)<2 && !atDoor(p));
  p.keys.press(3,"d");
  for(let i=0;i<20;i++)walkTerminal(p,s,.1);
  p.keys.release(3);
  assert.equal(p.target,"");
  assert.ok(Math.abs(p.z-p.door.z)<=.55);
  followSigns(p,"exit");
  for(let i=0;i<860 && p.target;i++)walkTerminal(p,s,.1);
  assert.ok(atExit(p));
});

test("J1 cannot swing the door until the feet are down and the sliding guard is clear",()=>{
  for(let i=0;i<=160;i++){
    const {door,travel,feet,guard}=stairMotion(i/160);
    if(door>0)assert.equal(feet+travel,0);
    if(door<1)assert.equal(guard,1);
    if(travel>0)assert.equal(feet,1);
  }
  assert.deepEqual(stairMotion(1),{travel:0,feet:0,door:1,guard:0});
  const a=passenger(jetFlight("stand")).alder!;
  assert.ok(!a.allows(-275.78,-138));
  assert.ok(a.allows(-275.78,-146));
  assert.ok(!a.allows(-279,-146));
});
