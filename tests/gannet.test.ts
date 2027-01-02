import {callTug,canCallTug} from "../src/aircraft/jet/pushback";
import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {bayPapi,exitLights,papiBars} from "../src/city/aviation/bayRunwayLights";
import {pilotEye,pivot} from "../src/aircraft/jet/shape";
import {Circuit} from "../src/aircraft/widebody/circuit";
import {interiorPose} from "../src/aircraft/widebody/deck";
import {bay,departurePath,departureProgress,e4,lineupStation,serviceBay,bayPaved,bayPoint,gatePath,gateProgress,gateStation,taxiExits} from "../src/aircraft/gannet";
import {feet} from "../src/aircraft/flight";
import {advanceJet,beginGoAround,jetFlight,startParkedEngines,sticks} from "../src/aircraft/jet/flight";
import {applyJetSwitch} from "../src/aircraft/jet/inputs";
import {atGate,noseStation,onJetPavement,standPosition,taxiCue} from "../src/aircraft/jet/taxi";
import {beginLineup,beginTaxiIn,beginTaxiOut} from "../src/aircraft/jet/taxiGuide";
import {navigationData} from "../src/aircraft/jet/navigation";
import {crossFuel} from "../src/aircraft/jet/crossing";

test("738 rolls over Gannet shoulders and grass on both runways and stops at the shore",()=>{
  for(const axis of [0,bay.separation]){
    const side=axis ? 1:-1;
    const s={...jetFlight("runway"),heading:Math.PI/2,z:bay.z-1000,brake:false,speed:32};
    for(const [offset,grass] of [[33,0],[51,1],[20,0],[96,1]]){
      s.x=bay.x+axis+side*offset;
      advanceJet(s,sticks(),.2);
      assert.equal(s.grass,grass);
      assert.ok(!s.failed && s.speed>30);
    }
    s.x=bay.x+axis+side*400;
    advanceJet(s,sticks(),.1);
    assert.equal(s.failed,"Water contact");
  }
});

test("Gannet Bay supports both strips, keeps landings off the parallel and follows the E2 fillets",()=>{
  for(const v of [0,bay.separation]){
    assert.ok(bayPaved(...bayPoint(450,v),3.6,false));
    assert.ok(!bayPaved(...bayPoint(450,v+bay.width/2-2),3.6,false));
  }
  assert.ok(!bayPaved(...bayPoint(bay.exit,bay.parallel),3.6,false));
  assert.ok(!bayPaved(...bayPoint(790,100),.44,true));
  for(let i=0;i<=1000;i++){
    const d=1+(gateStation-1)*i/1000;
    const [u,v]=gatePath(d);
    assert.ok(Math.abs(gateProgress(u,v)-d)<1e-6);
    assert.ok(bayPaved(...bayPoint(u,v),.44,true));
  }
});

test("Gannet exit lights start at each tangent and merge into one row across the hold",()=>{
  const lamps:{u:number,v:number,yaw:number,yellow:boolean}[]=[];
  exitLights((u,v,yaw,yellow)=>lamps.push({u,v,yaw,yellow}));
  assert.equal(new Set(lamps.map(p=>[p.u,p.v].join("/"))).size,lamps.length);
  for(const {u,v} of lamps)assert.ok(bayPaved(...bayPoint(u,v),0,true));
  for(const exit of taxiExits){
    const path=lamps.filter(p=>Math.abs(p.u-exit)<=bay.radius);
    const straight=path.filter(p=>p.u===exit);
    const bends=path.filter(p=>p.v===0);
    assert.equal(bends.length,exit===e4.u || exit===taxiExits[0] ? 1:2);
    for(const start of bends){
      assert.equal(Math.abs(start.u-exit),bay.radius);
      const branch=path.filter(p=>(p.u-exit)*(start.u-exit)>0);
      const throughHold=straight.findIndex(p=>p.v>e4.hold);
      const row=branch.concat(straight);
      for(const [i,p] of row.entries()){
        assert.equal(p.yellow,i%2===1 && i<=branch.length+throughHold);
        if(!i)continue;
        const last=row[i-1],d=Math.hypot(p.u-last.u,p.v-last.v);
        assert.ok(d>0 && d<=(last.v<bay.radius ? 7.6:15));
      }
      assert.ok(straight[throughHold].yellow && straight[throughHold].v<e4.hold+15);
    }
  }
});

test("taxi wheels can use each flared exit but cannot cut across the infield",()=>{
  for(const axis of [0,bay.separation]){
    const side=axis ? -1:1;
    for(const [center,turn] of [[60,1],[bay.exit,1],[2900,-1],[e4.u,-1]]){
      const paved=(du:number,v:number)=>bayPaved(...bayPoint(center+turn*du,axis+side*v),.25,true);
      assert.ok(paved(20,31));
      assert.ok(!paved(20,40));
      assert.ok(!paved(20,177));
      assert.ok(paved(20,191));
      assert.ok(paved(14.7,105));
      assert.ok(!paved(15,105));
    }
  }
});

// The shader uses the elevation of the actual camera above each lens.
// Stay clear of the red/white transition band all the way to the sill.
function checkPapi(side:number,u:number,eyeHeight:number){
  const bar=papiBars.find(b=>b.side===side && b.axis===0)!;
  const gradient=(eyeHeight-bayPapi.height)/(side*(bar.u-u)-bayPapi.offset);
  const [,low,high]=bayPapi.slopes;
  assert.ok(gradient>low+.00034 && gradient<high-.00034,
    `Expected two white and two red on ${side>0 ? "09L":"27R"} at ${u} m, saw ${Math.atan(gradient)*180/Math.PI}°`);
}

test("both A380 finals keep two white and two red from the pilot's eye in crosswind",()=>{
  const body=new T.Group(),eye=new T.PerspectiveCamera(),camera=new T.PerspectiveCamera();
  eye.position.set(-.524,0,0);
  for(const side of [1,-1]){
    const s=new Circuit();
    s.practice(true,10,0,side>0 ? "09L":"27R");
    assert.ok(s.beginLanding());
    for(const d of [1000,500,150,35,0]){
      while((side>0 ? -s.u:s.u-bay.length)>d && s.elapsed<100)s.step(.05,1,1);
      assert.ok(s.height>14 && s.elapsed<100);
      const gear=s.gearState;
      body.rotation.set(gear.bank,s.yaw,-gear.pitch,"YZX");
      body.position.y=gear.lift;
      interiorPose(camera,eye,body);
      checkPapi(side,s.u-camera.position.z,s.height+camera.position.y);
    }
  }
});

for(const wet of [false,true]){
  test(wet ? "Cold J1 departure, 09L missed approach, wet rollout and B2 shutdown":
    "738 crosses the sound clean, captures the 09L glidepath and stops on the B2 nose mark",()=>{
    const s=jetFlight(wet ? "stand":"gannet"),c=sticks();
    function advance(seconds:number){
      advanceJet(s,c,seconds,wet ? .74:1);
      assert.equal(s.failed,"");
      assert.ok(!s.stalled && !s.warning && !s.overspeed);
    }
    if(wet){
      applyJetSwitch(s,"KeyB");
      advance(60);
      applyJetSwitch(s,"KeyB");
      advance(28);
      startParkedEngines(s);
      advance(40);
      assert.ok(beginTaxiOut(s));
      advance(80);
      assert.equal(s.leg,"Hold short");
      assert.ok(!beginLineup({...s,fuel:crossFuel-1},true));
      const before=[s.x,s.z,s.fuel,s.elapsed];
      assert.ok(beginLineup(s,true));
      assert.deepEqual([s.x,s.z,s.fuel,s.elapsed],before);
      // Start the cruise comparison at the start of the takeoff
      // roll. The wider runway moved the hold bars farther from 36.
      for(let t=0;t<65 && String(s.leg)==="Line up";t++)advance(1);
      assert.equal(s.leg,"Departure");
    }
    const fuel=s.fuel;
    advance(214);
    assert.equal(s.leg,"Cruise");
    assert.ok(!s.gear && !s.flapAngle && Math.abs(s.height*feet-6000)<5);
    assert.ok(s.ias>230 && s.ias<240 && Math.abs(s.x-bay.x)<1);
    const nav=navigationData(s);
    assert.ok(nav.gannet && nav.bearing==="090" && nav.range>26 && nav.range<31);
    advance(365);
    assert.equal(s.leg,"Descent");
    assert.ok(!s.gearDown && s.flaps===15);
    advance(180);
    assert.equal(s.leg,"Final");
    assert.ok(s.gear===1 && s.flapAngle===30 && !beginTaxiIn(s));
    if(wet){
      assert.ok(beginGoAround(s));
      advance(22);
      assert.ok(!s.gearDown && s.climb>0 && s.height>150);
      advance(267);
      assert.equal(s.leg,"Final");
    }
    while(s.z>bay.z && s.height>0 && s.elapsed<1400)advance(.05);
    // 350 m at 3° puts the 738 wheel reference near 60 ft. Check
    // the eye as well as the wheels on both the direct and missed approach.
    assert.ok(s.height*feet>59 && s.height*feet<=64);
    const eye=new T.Vector3(...pilotEye);
    eye.y-=pivot;
    eye.applyEuler(new T.Euler(-s.bank,-s.heading,-s.pitch,"YZX"));
    checkPapi(1,bay.z-s.z-eye.z,s.height+pivot+eye.y-s.compression);
    advance(38);
    assert.equal(s.leg,"Arrived");
    assert.ok(s.brake && !s.speed && s.touchdown>0 && s.touchdown<210);
    assert.ok(bay.z-s.z>990 && bay.z-s.z<bay.exit-bay.radius);
    assert.ok(beginTaxiIn(s));
    advance(96);
    assert.ok(onJetPavement(s,true) && !beginTaxiIn(s));
    advance(272);
    assert.ok(!s.auto && atGate(s));
    assert.ok(Math.abs(s.x-noseStation-bay.x-bay.stop)<.35 && Math.abs(bay.z-s.z-bay.gate)<.1);
    assert.equal(taxiCue(s),"B2 · Parked");
    assert.ok(fuel-s.fuel>455 && fuel-s.fuel<750);
    applyJetSwitch(s,"Digit1");
    applyJetSwitch(s,"Digit2");
    advance(20);
    assert.ok(s.engines.every(e=>!e.enabled && e.n1<4));
  });
}

test("E4 connects B2 to the westbound runway through two clear turns",()=>{
  for(let i=-1660;i<=lineupStation+24;i++){
    const [u,v]=departurePath(i);
    assert.ok(Math.abs(departureProgress(u,v)-i)<1e-6);
    assert.ok(bayPaved(...bayPoint(u,v),.44,true));
  }
});

test("A wet return to J1 keeps the same jet, fuel, wheel motion and clock through B2",()=>{
  const s=jetFlight("gannet"),c=sticks();
  const engines=s.engines;
  const step=(seconds:number)=>{
    advanceJet(s,c,seconds,.74);
    assert.equal(s.failed,"");
    assert.ok(!s.warning && !s.stalled && !s.overspeed);
  };
  step(825);
  assert.ok(beginTaxiIn(s));
  step(360);
  assert.ok(atGate(s) && !canCallTug(s));
  const remaining=s.fuel,clock=s.elapsed;
  applyJetSwitch(s,"Digit1");
  applyJetSwitch(s,"Digit2");
  assert.ok(callTug(s));
  step(4);
  assert.equal(s.tug?.phase,"wait");
  step(48);
  assert.equal(s.tug?.phase,"ready");
  const roll=s.noseRoll;
  applyJetSwitch(s,"KeyB");
  assert.ok(s.returning && !s.gannet);
  for(let i=0;i<134;i++){
    step(1);
    const t=s.tug!;
    assert.ok(onJetPavement(s,true));
    assert.ok(Math.hypot(t.x-s.x-noseStation*Math.cos(s.heading),t.z-s.z-noseStation*Math.sin(s.heading))<.001);
  }
  assert.equal(s.tug?.phase,"set");
  assert.ok(Math.abs(s.x-bay.x-bay.parallel)<.01 && s.noseRoll<roll-90);
  applyJetSwitch(s,"KeyB");
  step(52);
  assert.equal(s.tug?.phase,"clear");
  assert.ok(Math.hypot(s.tug!.x-serviceBay.x,s.tug!.z-serviceBay.z)<.01);
  startParkedEngines(s);
  step(40);
  assert.ok(!beginTaxiOut({...s,fuel:crossFuel-1}));
  assert.ok(beginTaxiOut(s));
  step(300);
  assert.equal(s.leg,"Hold short");
  assert.ok(s.brake && s.speed===0 && Math.abs(s.z-bay.z+e4.u)<.2);
  const nose=s.x-bay.x+noseStation*Math.cos(s.heading);
  assert.ok(nose>e4.hold+28 && nose<e4.hold+30);
  assert.ok(!beginLineup(s,true));
  assert.ok(beginLineup(s));
  step(95);
  assert.ok(Math.sin(s.heading)<-.9999 && Math.abs(s.x-bay.x)<.5);
  step(202);
  assert.ok(!navigationData(s).gannet && !s.gear && !s.flapAngle && Math.abs(s.height*feet-6000)<5);
  step(510);
  assert.ok(s.height>360 && s.gear && s.flapAngle===30 && s.x>6000);
  step(91);
  assert.ok(s.height*feet<320 && Math.abs(s.z)<1 && Math.cos(s.heading)>.999);
  assert.ok(beginGoAround(s));
  step(288);
  assert.ok(s.brake && s.touchdown>0 && s.touchdown<220 && beginTaxiIn(s));
  step(290);
  assert.ok(standPosition(s)?.parked && taxiCue(s)==="J1 · Parked");
  assert.equal(engines,s.engines);
  assert.ok(s.elapsed>clock+1900 && s.fuel<remaining-600 && s.fuel>5000);
});

test("Stand B2 starts cold facing the terminal with the tow pin at the B2 bar",()=>{
  const s=jetFlight("b2");
  assert.ok(atGate(s) && s.tug?.b2 && s.tug.phase==="ready" && s.returning);
  assert.ok(s.engines.every(e=>!e.enabled && !e.n1));
  assert.ok(onJetPavement(s,true) && !beginTaxiIn(s) && !beginTaxiOut(s));
  assert.equal(s.tug.x,bay.x+bay.stop);
  assert.equal(s.tug.z,bay.z-bay.gate);
  applyJetSwitch(s,"KeyB");
  advanceJet(s,sticks(),85);
  applyJetSwitch(s,"KeyB");
  advanceJet(s,sticks(),5);
  assert.equal(s.tug.phase,"hold");
  assert.equal(s.speed,0);
  applyJetSwitch(s,"KeyB");
  advanceJet(s,sticks(),50);
  assert.equal(s.tug.phase,"set");
});
