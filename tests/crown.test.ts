import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { scenery } from "../src/city/scenery";
import { streetNetwork } from "../src/city/streets";
import { districts } from "../src/city/districts";
import { sidewalks } from "../src/city/sidewalks";
import { destinations, home } from "../src/city/plan";
import { ranks } from "../src/city/taxi/routes";
import { taxiStands } from "../src/city/taxi/stands";
import { bay } from "../src/city/harbor/bay";
import { glassLift } from "../src/city/crown/tower";
import { benches } from "../src/city/crown/terrace";
import { curbHeight } from "../src/city/paving";
import { atCrown, coffeeBar, crown, duration, entryFloor, forecourt, insideDeck, liftAt, overlook, scope, stations, underRoof } from "../src/city/crown/visit";
import { curbside, walkingCamera, streetSession } from "../src/city/walk";
import type { createCity } from "../src/city/world";

const brush=new Proxy({},{get:()=>()=>brush});
const handlers={addEventListener(){},removeEventListener(){}};
Object.assign(globalThis,{window:handlers,document:{createElement:()=>({getContext:()=>brush})}});
const city=scenery(new T.Group());
streetNetwork(city);
districts(city);
taxiStands(city);
const life=sidewalks(city);
const driver={...home.truck,...destinations.find(d=>d.name==="Crown Center")!};
const ferry=bay(city.world);

test("Crown Center can be entered from both the map and taxi drop-off",()=>{
  for(const pos of [curbside(driver,city.solids.blocked)!,ranks.find(r=>r.name==="Crown Center")!.curb,forecourt]) {
    assert.ok(atCrown(pos));
    assert.ok(!city.solids.blocked(pos.x,pos.z,0,.29));
    assert.equal(life.update({...driver,...pos},1,driver,true)?.action,"Ride up");
  }
  assert.equal(life.update({...driver,height:crown.level},1,driver,true),undefined);
});

test("the fountain walk reaches every seat, with space beside the benches and a sloped sky lift approach",()=>{
  const blocked=(x:number,z:number,r=.29)=>city.solids.blocked(x,z,0,r);
  for(const {stool,heading} of benches){
    const {x,z}=stool;
    assert.ok(blocked(x,z));
    for(const d of [-1,1]){
      // Clear space for a companion or a stroller at both ends.
      for(let j=-1;j<=1;j++)assert.ok(!blocked(x+d*1.64,z+.26*j,.41));
    }
    const pos={...driver,x,z:z-1,height:curbHeight};
    assert.ok(!blocked(pos.x,pos.z));
    const seat=life.update(pos,1,driver,true)?.place;
    assert.deepEqual(seat?.stool,stool);
    assert.equal(seat?.heading,heading);
    assert.equal(life.update({...pos,z:z+1},1,driver,true)?.place,undefined);
  }
  for(let x=crown.x-30;x<=crown.x+30;x+=.2){
    for(const z of [-525.34,-526.18,-528.97])assert.ok(!blocked(x,z),[x,z].join(","));
  }
  for(let i=0;i<=25;i++){
    const z=crown.z+39.5-.1*i;
    const y=city.pavingTops.height(crown.x,z)!;
    assert.ok(!blocked(crown.x,z));
    assert.ok(Math.abs(y-(curbHeight+(entryFloor-curbHeight)*i/25))<1e-6);
  }
  assert.equal(city.pavingTops.height(crown.x,crown.z+crown.lift+1.54),liftAt(undefined,0).height);
  for(let z=crown.z+26.13;z<forecourt.z+4;z+=.13)
    for(const x of [crown.x-.37,crown.x,crown.x+.37])assert.ok(!blocked(x,z),[x,z].join(","));
  assert.ok(underRoof({...driver,...forecourt,height:entryFloor}));
  assert.ok(!underRoof({...driver,...forecourt,height:crown.level}));
  assert.ok(!underRoof({...driver,...benches[1].stool,height:curbHeight}));
});

test("Orchard Farm crates sell the fruit in front of the walker, from the pavement only",()=>{
  const p={...driver,x:-1034.5,z:-503.3,height:curbHeight,heading:-Math.PI/2};
  for(const [i,action] of ["Buy apple $0.85","Buy pear $0.95","Buy peach $1.25"].entries()){
    const pos={...p,x:p.x-i*1.38};
    assert.ok(!city.solids.blocked(pos.x,pos.z,0,.29));
    assert.ok(city.solids.blocked(pos.x,-501.59,0,.29));
    assert.equal(life.update(pos,1,driver,true)?.action,action);
    assert.equal(life.update(pos,1,driver,false)?.fruit,undefined);
    for(const changes of [{height:crown.level},{heading:Math.PI/2},{z:-506},{z:-501},{heading:0}]){
      assert.equal(life.update({...pos,...changes},1,driver,true)?.fruit,undefined);
    }
  }
});

test("a paid apple goes back in the car and can be eaten once on the terrace",()=>{
  let scans=0;
  const world={seconds:0,scanDrink(){scans++;},cafes:city.storefronts,blocked:city.solids.blocked,paving:city.pavingTops.height} as unknown as ReturnType<typeof createCity>;
  const session=streetSession(),camera=new T.PerspectiveCamera(72,320/568);
  const walk=walkingCamera(session,camera,handlers as HTMLCanvasElement);
  const update=()=>{
    session.encounter=life.update(session.pose!,1,driver,true);
    walk.update(world,driver,.05);
  };
  assert.ok(walk.enter(world,driver));
  Object.assign(session.pose!,{x:-1034.5,z:-503.3,height:curbHeight,heading:-Math.PI/2});
  session.action=true;update();
  update();
  assert.equal(scans,1);
  assert.deepEqual(session.purchases,[{market:"Bay Produce",item:["Apples","#b52e21","#dd4530","apple",85]}]);
  const bag=camera.getObjectByName("Market purchase")!;
  assert.ok(bag.visible);
  walk.exit();
  assert.ok(!bag.visible);
  assert.ok(walk.enter(world,driver));
  const {x,z}=benches[0].stool;
  Object.assign(session.pose!,{x,z:z-1,height:curbHeight});
  update();
  assert.ok(bag.visible);
  assert.equal(session.encounter?.action,"Sit on bench");
  session.action=true;update();
  assert.equal(session.encounter?.action,"Eat apple");
  session.action=true;update();
  assert.equal(session.purchases.length,0);
  assert.ok(!bag.visible && camera.getObjectByName("Market slice")?.visible);
  session.toggleStool=true;update();
  assert.ok(!session.seat && !camera.getObjectByName("Market slice"));
  assert.equal(session.pose?.z,z-1);
  update();
  session.action=true;update();
  assert.ok(session.seat && !session.encounter);
  walk.dispose();
  assert.ok(!camera.getObjectByName("Market purchase"));
});

test("glass doors close before travel and the aircraft sees the same lift car",()=>{
  const a=new T.Group(),b=new T.Group();
  const ground=glassLift(a),flight=glassLift(b);
  for(const down of [false,true]) {
    ground.set({started:8,down});
    flight.set(structuredClone(ground.run));
    let prev=down ? crown.level:.13;
    for(let i=0;i<=duration*20;i++) {
      const t=i/20+8;
      const {height,open,done}=liftAt(ground.run,t);
      assert.ok((height-prev)*(down ? -1:1)>=-1e-8 && Math.abs(height-prev)<1);
      if(height>.131 && height<crown.level-.001) assert.equal(open,0);
      assert.equal(done,i===duration*20);
      ground.update(t);
      flight.update(t);
      const car=a.getObjectByName("Crown express")!;
      assert.equal(car.position.y,height);
      assert.deepEqual(car.position,b.getObjectByName("Crown express")!.position);
      const leaves=car.children.filter(o=>o instanceof T.Group);
      assert.equal(leaves.length,4);
      for(const leaf of leaves) {
        const moving=leaf.position.z*(height>crown.level/2 ? -1:1)>0;
        assert.equal(Math.abs(leaf.position.x),.398+(moving ? open*.76:0));
      }
      prev=height;
    }
    assert.equal(prev,down ? .13:crown.level);
  }
});

test("walkers can circle the rail, find conversations, order espresso and approach each telescope",()=>{
  const eye={...driver,height:crown.level};
  for(let i=0;i<360;i++) {
    const a=i*Math.PI/180;
    for(const [r,ok] of [[8,false],[18,true],[22.4,false]] as const) {
      const p=overlook(a,r);
      assert.equal(insideDeck(p.x,p.z),ok);
    }
  }
  for(const [i,s] of stations.entries()) {
    const p=overlook(s.angle,20.25),post=overlook(s.angle,21.41);
    assert.ok(insideDeck(p.x,p.z) && !insideDeck(post.x,post.z));
    assert.equal(life.update({...eye,...p},0,driver,true)?.lens,i);
  }
  const atBar={...eye,...coffeeBar,x:coffeeBar.x-1.64};
  assert.ok(insideDeck(atBar.x,atBar.z));
  assert.equal(life.update(atBar,10,driver,true)?.action,"Order coffee");
  assert.equal(life.update({...eye,...overlook(-2.2,19.8)},10,driver,true)?.action,"Listen in");
});

test("the four live targets remain visible from their mounts, including a full ferry circuit",()=>{
  for(const [i,s] of stations.entries()) {
    for(let k=0;k<(s.target ? 1:120);k++) {
      const ship=ferry(k*Math.PI*2/(.009*120));
      const start=scope(i,ship);
      const target=s.target ?? {x:ship.x,z:ship.z,y:2.5};
      const eye=new T.Vector3(start.x,crown.level+1.64,start.z);
      const ray=new T.Vector3(0,0,-1).applyEuler(new T.Euler(start.pitch,Math.PI/2-start.heading,0,"YXZ"));
      const end=eye.clone().addScaledVector(ray,start.distance);
      assert.ok(end.distanceTo(new T.Vector3(target.x,target.y,target.z))<1e-5);
      // Start outside the tower's rectangular flight collision proxy.
      for(let d=18;d<start.distance-6;d+=1.3) {
        const {x,y,z}=eye.clone().addScaledVector(ray,d);
        assert.ok(!city.solids.blocked(x,z,y,.05),s.title+" at "+d);
      }
    }
  }
});

test("ride, pan, zoom and descend restore walking projection and leave the parked vehicle alone",()=>{
  const car={...driver};
  const lift=glassLift(city.world);
  const world={seconds:0,cafes:[{...coffeeBar,side:1}],blocked:city.solids.blocked,deckBlocked:life.blocked,
    lift,ferryPosition:ferry(0),ding(){}};
  const sim=world as ReturnType<typeof createCity>;
  const session=streetSession(),camera=new T.PerspectiveCamera(34,16/9);
  const walk=walkingCamera(session,camera,handlers as HTMLCanvasElement);
  assert.ok(walk.enter(sim,car));
  const update=(time:number)=>{
    world.seconds=time;
    lift.update(time);
    session.encounter=life.update(session.pose!,time,driver,true);
    walk.update(sim,car,.016);
  };
  const start={...session.pose!};
  session.action=true;
  update(0);
  update(duration/2);
  assert.ok(session.pose!.height>100 && session.pose!.height<110);
  update(duration);
  assert.equal(session.pose!.height,crown.level);
  assert.ok(insideDeck(session.pose!.x,session.pose!.z));
  const deck={...session.pose!};
  for(const [i,station] of stations.entries()) {
    session.tower!.lens=i;
    update(duration+1);
    assert.equal(camera.fov,station.fov);
    assert.ok(camera.near>1);
    session.changeSeat=true;
    session.keys.add("a");
    update(duration+2);
    assert.ok(session.tower!.pan!.heading<0 && camera.fov<station.fov);
    session.keys.clear();
    session.action=true;
    update(duration+3);
    assert.deepEqual(session.pose,deck);
    assert.equal(camera.fov,72);
    assert.equal(camera.near,.09);
  }
  session.tower!.descend=true;
  update(duration+4);
  update(duration*2+4);
  assert.deepEqual(session.pose,start);
  assert.equal(lift.run,undefined);
  assert.equal(session.tower,undefined);
  assert.deepEqual(car,driver);
  walk.dispose();
});
