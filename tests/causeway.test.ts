import {test} from "node:test";
import assert from "node:assert/strict";
import {jetFlight} from "../src/aircraft/jet/flight";
import {atDoor,atTaxi,followSigns,hail,passenger,walkTerminal,type Passenger} from "../src/aircraft/jet/arrivals";
import {cab,causeway,crossingZ,driveCab,island,laneWidth,pierZ,roadAt} from "../src/aircraft/jet/causeway";
import {atCoffee,cafeDoor,dock,indoors,useCoffee,waterView,onPier,overlook,wharfStalls,wharfLights,wharfTrees,canopyFeet,wharfSeats} from "../src/aircraft/jet/pier";

test("The paired lanes close on the same kerb, outside the 09L lighting and below a 4% grade",()=>{
  const {points,pier,length}=causeway();
  assert.deepEqual(roadAt(0),roadAt(length));
  assert.equal(roadAt(pier).z,pierZ);
  assert.ok(crossingZ-island-5>900);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    assert.ok(b.d>a.d && b.d-a.d<6.3);
    assert.ok(Math.abs((b.y-a.y)/(b.d-a.d))<.04);
    assert.ok(Math.abs(roadAt(a.d+.001).bend)<.09);
    if(a.z>1100 && a.z<2300 && a.x>0)
      assert.ok(Math.abs(Math.abs(a.x-468)*2-laneWidth)<.001);
  }
});

test("The real passenger can take a bag to the pier and return to the same aircraft in rain",()=>{
  const s=jetFlight("b2"),p=passenger(s);
  p.phase="walking";
  p.bag=12;
  hail(p);
  assert.equal(!!p.ride,false);
  function walk(target:Passenger["target"]){
    followSigns(p,target);
    for(let i=0;i<1200 && p.target;i++){
      walkTerminal(p,s,.1);
      if(p.shore)assert.ok(onPier(p.x,p.z));
    }
    assert.equal(p.target,"");
  }
  function ride(){
    assert.ok(atTaxi(p));
    hail(p);
    assert.ok(p.ride);
    for(let i=0;i<1350 && p.ride;i++){
      walkTerminal(p,s,.4,undefined,.74);
      if(p.ride)assert.ok(Math.abs(p.ride.offset)<.1);
    }
    assert.equal(p.ride,undefined);
    assert.ok(atTaxi(p));
  }
  walk("exit");
  ride();
  assert.ok(p.shore);
  walk("pier");
  assert.ok(Math.abs(p.x-overlook.x)<.1);
  for(const [x,z] of [...wharfStalls,...wharfLights,...wharfTrees,...canopyFeet,...wharfSeats])
    assert.equal(onPier(x,z),false);
  p.x=-896;p.z=pierZ+59;
  walk("taxi");
  ride();
  assert.ok(!p.shore);
  walk("gate");
  assert.ok(atDoor(p));
  assert.equal(p.bag,12);
});

test("Hand driving can stop in the lane, steer, then return to automatic driving",()=>{
  const c=cab(false);
  c.auto=false;
  const idle={drive:0,brake:0,turn:0};
  driveCab(c,3.5,{...idle,drive:1});
  driveCab(c,.4,{...idle,turn:1});
  assert.ok(c.speed>6 && c.offset>.1 && c.offset<=.8);
  driveCab(c,3,{...idle,brake:1});
  assert.equal(c.speed,0);
  const stop=c.d;
  driveCab(c,1,idle);
  assert.equal(c.d,stop);
  c.auto=true;
  driveCab(c,13,idle);
  assert.ok(c.d>stop+72 && Math.abs(c.offset)<.07);
  driveCab(c,390,idle);
  assert.ok(c.end-c.d<=.05);
});

test("Bay Roasters opens onto the quay and serves a cup at the window without losing luggage",()=>{
  const s=jetFlight("b2"),p=passenger(s);
  Object.assign(p,dock,{phase:"walking",shore:true,bag:8});
  useCoffee(p);
  assert.equal(p.coffee,"empty");
  const walk=(target:Passenger["target"])=>{
    followSigns(p,target);
    for(let i=0;i<1360 && p.target;i++){
      walkTerminal(p,s,.1);
      assert.ok(onPier(p.x,p.z));
      if(Math.abs(p.x-cafeDoor.x)<.4 && Math.abs(p.z-cafeDoor.z)<1.3)
        assert.ok(p.panels>.96);
    }
    assert.equal(p.target,"");
  };
  walk("coffee");
  assert.ok(indoors(p) && atCoffee(p));
  useCoffee(p);
  walkTerminal(p,s,3);
  useCoffee(p);
  assert.equal(p.coffee,"brewing");
  walkTerminal(p,s,3);
  assert.equal(p.coffee,"ready");
  useCoffee(p);
  assert.ok(!atCoffee(p));
  walk("coffee");
  assert.ok(Math.abs(p.x-waterView.x)<.1 && Math.cos(p.yaw)>.99);
  useCoffee(p);
  assert.equal(p.coffee,"served");
  useCoffee(p);
  assert.equal(p.coffee,"empty");
  assert.equal(p.brew,0);
  walk("pier");
  assert.ok(!indoors(p));
  walk("coffee");
  assert.ok(atCoffee(p));
  walk("taxi");
  assert.ok(atTaxi(p) && !p.panels);
  assert.equal(p.bag,8);
});
