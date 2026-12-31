import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { destinations, harbor, home, inWater, onBoardwalk, pier, pierWalk, soundPier, walkableShore } from "../src/city/plan";
import { crossingCenter, pierJunctions } from "../src/city/junctions";
import { curbHeight } from "../src/city/paving";
import { scenery } from "../src/city/scenery";
import { sidewalks } from "../src/city/sidewalks";
import { dogPosition } from "../src/city/people";
import { curbside, streetSession, walkingCamera } from "../src/city/walk";
import { waterfront } from "../src/city/waterfront";
import { boarding, interval, nextCabin, rideStatus, suspension, wheel } from "../src/city/harbor/ride";
import { stroller, visitors } from "../src/city/harbor/visitors";
import { atPierSeat, nearLanding, pierSeats } from "../src/city/harbor/promenade";
import { atDirectory,directory,librarySeat } from "../src/city/harbor/directory";
import { sit } from "../src/city/cafe/plan";
import { carriesUmbrella } from "../src/city/weather/umbrellas";
import { coffeeStand, fishStand, ticketStand } from "../src/city/harbor/boardwalk";
import { chowderCounter } from "../src/city/harbor/chowder";
import type { createCity } from "../src/city/world";

const brush=new Proxy({},{get:()=>()=>brush});
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
const city=scenery(new T.Group());
const animate=waterfront(city);
city.finish();
const driver={...home.truck,...destinations[1]};

test("Harbor Drive exits stay on the parked side and the crossing ramps meet the pier walk",()=>{
  const {curb,depth}=pierWalk;
  const height=city.pavingTops.height;
  for(const [x,z,side] of [[-1063,-1438.15,1],[-1041,-1433.47,1],[-1033,-1446.47,-1]]) {
    const foot=curbside({...driver,x,z},city.solids.blocked)!;
    assert.ok((foot.z-z)*side>0 && Math.hypot(foot.x-x,foot.z-z)<8);
    if(side<0)assert.equal(height(foot.x,foot.z),curbHeight);
  }
  for(const node of pierJunctions)for(const side of [-1,1]){
    const x=node.x+side*crossingCenter;
    for(let i=0;i<=10;i++){
      assert.ok(Math.abs(height(x,curb-i*.075)!-i*.006)<1e-6);
    }
    for(let d=.8;d<depth;d+=.1){
      assert.equal(height(x,curb-d),curbHeight);
      assert.ok(!city.solids.blocked(x,curb-d,0,.4));
    }
  }
  const start=curb-depth;
  assert.ok((pier.deck-curbHeight)/(start-harbor)<.05);
  for(let i=0;i<=20;i++){
    const h=height(pier.x,start+(harbor-start)*i/20);
    assert.ok(Math.abs(h!-(curbHeight+(pier.deck-curbHeight)*i/20))<1e-6);
  }
});

test("Harbor Pier is accessible on foot without opening up water for cars",()=>{
  const spawn=curbside(driver,city.solids.blocked)!;
  assert.ok(onBoardwalk(spawn.x,spawn.z));
  for(let z=spawn.z;z>=boarding.z;z-=.1) {
    assert.ok(walkableShore(pier.x,z));
    assert.ok(!city.solids.blocked(pier.x,z,0,.29));
  }
  for(let z=harbor;z>harbor-pier.length+1;z-=.1) {
    assert.ok(!city.solids.blocked(pier.x+20,z,0,.29));
    assert.ok(walkableShore(pier.x+20,z));
    assert.ok(inWater(pier.x,z,1.1));
    assert.ok(!walkableShore(pier.x+32,z));
  }
  assert.ok(!walkableShore(pier.x,harbor-pier.length));
  assert.ok(!walkableShore(-1380,harbor-25));
  assert.ok(city.solids.blocked(pier.x,pier.wheelZ,40,2));
});

test("the guardrail follows the edge while the waterfront walk and pier stay open",()=>{
  for(let x=pier.x-210;x<=-780;x+=.25){
    assert.ok(!city.solids.blocked(x,harbor+4.36,0,.39));
    if(Math.abs(x-pier.x)>pier.width/2+.5)
      assert.ok(city.solids.blocked(x,harbor+.32,0,.39));
  }
  assert.ok(!city.solids.blocked(pier.x,harbor+.32,0,.39));
});

test("Maple Place keeps the library entrance and through path clear between the guide and bench",()=>{
  for(const spot of [directory,librarySeat]){
    assert.ok(city.solids.blocked(spot.x,spot.z,0,.27));
    assert.ok(!city.solids.blocked(spot.x,spot.z-1.1,0,.4));
  }
  for(let z=-1431;z<-1424;z+=.1)assert.ok(!city.solids.blocked(-1031.5,z,0,1.48));
  for(let x=-1041;x<-1022;x+=.18){
    const p={x,z:-1429.37};
    assert.ok(!city.solids.blocked(x,p.z,0,.42));
    assert.equal(atPierSeat(p),undefined);
    assert.equal(atDirectory(p),undefined);
  }
  const desk=atDirectory({...directory,z:directory.z-1.25})!;
  assert.equal(desk.action,"Read pier map");
  assert.match(desk.reply,/Library St/);
  assert.equal(atDirectory({...directory,z:directory.z+1}),undefined);
  const reading={x:directory.x,z:-1430.71};
  assert.equal(atDirectory({...reading,heading:-Math.PI/2})?.action,"Read pier map");
  for(const heading of [0,Math.PI,Math.PI/2])assert.equal(atDirectory({...reading,heading}),undefined);
  const seat=atPierSeat({...librarySeat,z:librarySeat.z-.98})!;
  assert.equal(seat.place?.heading,Math.PI/2);
  assert.equal(seat.place?.cup?.y,curbHeight+.46);
});

test("the promenade has a clear path to a seat and back on each side of the pier",()=>{
  const people=sidewalks(city);
  for(const side of [-1,1])assert.ok(pierSeats.some(s=>(s.x-pier.x)*side>0));
  for(const {x,z} of pierSeats){
    assert.ok(!nearLanding(x,1.11));
    assert.ok(city.solids.blocked(x,z,0,.29));
    assert.equal(atPierSeat({x,z:harbor+4.36}),undefined);
    // Approach at right angles from the through path. Check the bay next
    // to the short end as well as the spot used to stand back up.
    for(let v=harbor+4.36;v>z+.89;v-=.1)assert.ok(!city.solids.blocked(x,v,0,.39),String(x));
    for(const v of [-.61,0,.61])assert.ok(!city.solids.blocked(x-1.55,z+v,0,.38),String(x));
    const entry={...driver,x,z:z+1,height:city.pavingTops.height(x,z+1)!};
    const prompt=people.update(entry,13,driver,true);
    assert.equal(prompt?.action,"Sit on bench");
    const p={...entry},seat=sit(p,prompt?.place)!;
    assert.ok(seat.picnic);
    assert.equal(p.heading,Math.PI/2);
    assert.deepEqual([p.x,p.z],[x,z]);
    assert.ok(Math.abs(seat.cup.y-city.pavingTops.height(x,z)!-.46)<1e-6);
    assert.deepEqual(seat.returnTo,entry);
  }
});

test("all pier walking circuits keep people and dogs off the counters, railings, seats and posts",()=>{
  for(let i=0;i<32;i++) for(let time=0;time<=130;time+=.125) {
    const p=stroller(i,time);
    for (const at of p.dog ? [p,dogPosition(p,time)]:[p]) {
      assert.ok(walkableShore(at.x,at.z));
      assert.ok(!city.solids.blocked(at.x,at.z,0,.31),JSON.stringify({i,time,at}));
    }
  }
});

test("the boarding camera follows the actual upright cabin through an entire lap",()=>{
  const group=city.world.getObjectByName("Alder Eye")!;
  const cars=group.children.find(m=>m instanceof T.InstancedMesh) as T.InstancedMesh;
  const matrix=new T.Matrix4();
  for(const time of [0,.02,12,55.1,111.99,112,3999.4]) {
    const ride={...nextCabin(time),boarded:false,returnTo:boarding};
    const at=ride.departure;
    assert.ok(at>=time && at-time<interval);
    assert.equal(rideStatus(ride,at-.1).phase,"waiting");
    assert.equal(rideStatus(ride,at+wheel.period).phase,"done");
    assert.ok(Math.abs(suspension(at,ride.index).x-pier.x)<1e-5);
    for(let i=0;i<wheel.period;i+=.75) {
      animate(at+i);
      const current=rideStatus(ride,at+i);
      assert.equal(current.phase,"riding");
      if (current.phase!=="riding") continue;
      cars.getMatrixAt(ride.index,matrix);
      const {x,y,z}=new T.Vector3().setFromMatrixPosition(matrix);
      assert.ok(Math.hypot(x-current.x,y-current.height-wheel.floorDrop,z-current.z)<.0002);
      assert.equal(matrix.elements[5],1);
    }
  }
});

test("the two pier light trails follow the active shore, mirrors and lighting",()=>{
  const patches=city.world.children.filter(m=>m.name==="Pier lanterns on the water");
  assert.equal(patches.length,2);
  const lamp=(i:number)=>patches[i] as T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>;
  const main=new T.PerspectiveCamera(65,1,.1,440);
  main.position.set(pier.x+48,1.7,harbor+4);
  const mirror=main.clone();
  mirror.position.x=soundPier.x+47;
  const was=city.lamps.value;
  try{
    city.view.prepare(main);
    city.lamps.value=0;animate(0);
    assert.ok(patches.every(m=>!m.visible));
    city.lamps.value=1;animate(1);
    assert.deepEqual(patches.map(m=>m.visible),[true,false]);
    city.view.defer();animate(2);city.view.prepare(main,mirror);
    assert.ok(patches.every(m=>m.visible));
    city.view.prepare(mirror);animate(3);
    assert.deepEqual(patches.map(m=>m.visible),[false,true]);
    for(const [i,x] of [pier.x,soundPier.x].entries()){
      const {geometry,material}=lamp(i);
      assert.equal(material.uniforms.lamps,city.lamps);
      assert.equal(material.uniforms.rain,city.front.rain);
      const lights=geometry.attributes.lamp;
      assert.equal(lights.count,12);
      for(let j=0;j<lights.count;j++){
        assert.ok(Math.abs((lights.getX(j)-x)*lights.getW(j)-pier.width/2+.42)<.001);
        assert.ok(lights.getZ(j)<harbor && lights.getZ(j)>harbor-pier.length);
      }
    }
  }finally{
    city.view.prepare();city.lamps.value=was;animate(0);
  }
});

test("all three attendants work under the pier awnings while walkers still carry umbrellas",()=>{
  const counters=[coffeeStand,fishStand,ticketStand];
  const found=new Set<typeof coffeeStand>();
  let open=0;
  visitors({...driver,x:pier.x,z:pier.wheelZ},5,person=>{
    const stand=counters.find(p=>p.x===person.x && Math.abs(p.z-person.z)<.1);
    if(stand){
      found.add(stand);
      assert.equal(carriesUmbrella(person,1),false);
    }else if(carriesUmbrella(person,1))open++;
  },()=>{});
  assert.equal(found.size,3);
  assert.ok(open>0);
});

test("kiosks, coffee and the ride have reachable interaction points",()=>{
  const life=sidewalks(city);
  for (const [spot,action] of [[coffeeStand,"Order coffee"],[fishStand,"Try the chowder"],[ticketStand,"Ask about boarding"]] as const) {
    const p={...driver,x:spot.x,z:spot.z+2.2,heading:Math.PI/2};
    assert.ok(!city.solids.blocked(p.x,p.z,0,.29));
    assert.equal(life.update(p,5,driver,true)?.action,action);
  }
  for(let i=0;i<32;i++) {
    const p={...driver,...boarding,heading:Math.PI/2};
    assert.equal(life.update(p,i*3,driver,true)?.action,"Ride the wheel");
    assert.ok(!life.blocked(p.x,p.z,.3));
  }
});

test("the chowder counter hands out one portion, takes the bowl back and clears abandoned orders",()=>{
  const world=new T.Group(),service=chowderCounter(world);
  const customer={...driver,x:fishStand.x,z:fishStand.z+2.04,height:pier.deck};
  function at(time:number) {
    service.update(customer,time,true);
    return service.offer(customer)!;
  }
  assert.equal(service.offer({...customer,z:fishStand.z-2}),undefined);
  assert.equal(world.children.length,0);
  assert.match(at(0).use!(),/Cod/);
  assert.equal(at(.7).action,"");
  assert.ok(service.reach>.95);
  const tray=world.children[0],soup=tray.getObjectByName("Cod, potato and chives")!;
  const first=tray.position.z;
  assert.equal(at(2).action,"Take a spoonful");
  assert.ok(tray.position.z>first && tray.position.z<fishStand.z+1.14);
  const full=soup.position.y;
  at(2).use!();
  assert.equal(at(2.55).use,undefined);
  assert.ok(tray.getObjectByName("Spoon")!.position.y>.25);
  assert.equal(at(4).action,"Finish chowder");
  assert.ok(soup.visible && soup.position.y<full);
  at(4).use!();
  assert.equal(at(6).action,"Return bowl");
  assert.ok(!soup.visible && tray.visible);
  at(6).use!();
  assert.equal(at(8).action,"Try the chowder");
  assert.ok(!tray.visible);
  at(9).use!();
  at(11);
  service.update({...customer,x:customer.x+6},11.1,true);
  assert.ok(!tray.visible);
  assert.equal(at(12).action,"Try the chowder");
  assert.equal(world.children.length,1);
});

test("walking camera cancels before boarding, exits at height, and resets after the full ride",()=>{
  const handlers={addEventListener(){},removeEventListener(){}};
  Object.assign(globalThis,{window:handlers});
  const session=streetSession();
  const camera=new T.PerspectiveCamera();
  const walk=walkingCamera(session,camera,handlers as HTMLCanvasElement);
  const world={seconds:0,cafes:[{...coffeeStand,side:1}],blocked:city.solids.blocked};
  const step=(seconds:number,action:boolean)=>{
    world.seconds=seconds;
    session.action=action;
    walk.update(world as ReturnType<typeof createCity>,driver,1/60);
  };
  session.pose={...driver,...boarding};
  session.encounter={...boarding,ride:true,name:"Alder Eye",line:"",reply:"",action:"Ride"};
  step(1,true);
  assert.equal(session.ride?.boarded,false);
  step(2,true);
  assert.equal(session.ride,undefined);
  for(const early of [true,false]) {
    step(3,true);
    step(4+wheel.period/2,false);
    assert.ok(session.pose.height>78);
    step(early ? 64:4+wheel.period,early);
    assert.equal(session.ride,undefined);
    assert.equal(session.pose.x,boarding.x);
    assert.equal(session.pose.z,boarding.z);
    assert.equal(session.pose.height,0);
  }
  step(20,true);
  walk.exit();
  assert.ok(!session.ride && !session.pose);
  walk.dispose();
});
