import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, depart, feet, knots, newFlight, shortFinal, strip, windVelocityZ, type Control } from "../src/aircraft/flight";
import { practiceCall, landingWarning } from "../src/aircraft/landing";
import { advanceJet, beginGoAround, jetAlert, jetFlight, jetLandingCue, sticks } from "../src/aircraft/jet/flight";
import { bay } from "../src/aircraft/gannet";
import { spoilerMix } from "../src/aircraft/jet/spoilerMix";
import { navigationData } from "../src/aircraft/jet/navigation";
import { rad } from "../src/aircraft/jet/engines";
import { loadFlightControls, windLabel, crosswindLabel } from "../src/controls/flight";
import { Circuit } from "../src/aircraft/widebody/circuit";
import { groundTrack, knot } from "../src/aircraft/widebody/wind";

test("practice wind accepts a single valid direction and defaults to calm",()=>{
  let value:unknown;
  Object.assign(globalThis,{localStorage:{getItem:()=>JSON.stringify({windEastKt:value,large:true})}});
  for(value of [undefined,null,true,0,5,7,-1,"6",{},[6]]){
    assert.equal(loadFlightControls().windEastKt,0);
    assert.equal(loadFlightControls().large,true);
  }
  for(value of [6,-6])assert.equal(loadFlightControls().windEastKt,value);
  assert.deepEqual([0,6,-6].map(windLabel),["Calm","W 6 kt","E 6 kt"]);
  for(const south of [10,-10,2,"10",null]){
    Object.assign(globalThis,{localStorage:{getItem:()=>JSON.stringify({windSouthKt:south,windEastKt:value})}});
    value=0;
    assert.equal(loadFlightControls().windSouthKt,south===10 || south===-10 ? south:0);
    value=6;
    assert.equal(loadFlightControls().windSouthKt,0);
  }
  assert.deepEqual([10,-10].map(crosswindLabel),["N 10 kt","S 10 kt"]);
});

test("A380 holds 27R in either crosswind and loads the upwind trucks first during the flare",()=>{
  for(const side of [1,-1])for(const dt of [.05,1/60]){
    const s=new Circuit();
    s.practice(true,side*10);
    const m=s.manual!,track=groundTrack(s);
    assert.ok(Math.abs(track.track+Math.PI/2)<1e-10);
    assert.ok(track.drift*side<-.07 && track.speed<s.airspeed);
    s.step(67,1,1);
    assert.ok(!m.aligning && Math.abs(s.v)<1 && s.height>12.2);
    m.throttle=0;
    m.inputs.pitch=.34;
    s.step(1.2,1,1);
    m.inputs.pitch=0;
    assert.ok(m.aligning && s.controls.yaw*side<-.7 && s.bank*side<-.01);
    let first=0;
    for(let i=0;i<6/dt && s.height;i++){
      s.step(dt,1,1);
      if(!first)first=s.gearState.legs.find(l=>l.axles.some(a=>a.contact))?.z??0;
    }
    assert.ok(first*side<0 && m.touchdown && m.touchdown<550);
    assert.ok(Math.abs(s.v)<1 && Math.abs(s.yaw-Math.PI/2)<.0175);
    assert.ok(Math.abs(m.motion.lateral)<1.7 && s.bank*side<-.03);
    s.step(.1,1,1);
    for(const wing of [true,false]){
      const pair=s.gearState.legs.filter(l=>l.z && l.wing===wing);
      assert.ok(pair.find(l=>l.z*side<0)!.flex>pair.find(l=>l.z*side>0)!.flex);
    }
    m.select(s,"KeyV");
    m.inputs.brakes=1;
    s.step(30,1,1);
    assert.equal(m.failed,"");
    assert.ok(!s.speed && !s.bank && !m.motion.lateral && Math.abs(s.v)<3);
  }
});

test("A380 lateral takeover and go-around cancel alignment without discarding the wind",()=>{
  for(const input of ["pedals","roll","power"]){
    const s=new Circuit();
    s.practice(true,10);
    const m=s.manual!;
    s.step(67.3);
    assert.ok(m.aligning);
    if(input==="power")m.throttle=1;
    if(input==="pedals")m.inputs.rudderHeld=true;
    if(input==="roll")m.inputs.roll=.2;
    s.step(.1);
    m.inputs.rudderHeld=false;m.inputs.roll=0;m.throttle=.4;
    s.step(.5);
    assert.ok(!m.aligning && !s.controls.yaw && m.motion.south===10);
  }
});

test("A380 exchanges the complete velocity vector at touchdown and wheel release",()=>{
  const s=new Circuit();
  s.phase="push";s.speed=2;s.yaw=-Math.PI;
  assert.ok(Math.abs(Math.sin(groundTrack(s).track/2))<1e-8);
  s.phase="climb";s.height=10;s.speed=80;s.climbRate=12;
  assert.equal(groundTrack(s).speed,80);
  s.practice(true);
  const m=s.manual!.motion;
  m.east=6;m.south=10;m.slip=-.04;
  s.speed=70;s.climbRate=0;
  const before=groundTrack(s);
  m.contact(s,s.speed);s.height=0;
  assert.ok(Math.abs(s.speed-(70*Math.cos(.04)-6*knot))<1e-8);
  assert.ok(Math.abs(groundTrack(s).track-before.track)<1e-8);
  assert.ok(Math.abs(groundTrack(s).speed-before.speed)<1e-8);
  m.release(s);
  assert.ok(Math.abs(s.speed-70)<1e-8 && Math.abs(m.slip+.04)<1e-8 && !m.lateral);
});

test("moving air changes ground track independently of heading, slip, speed and lift",()=>{
  for(const east of [-6,6])for(const heading of [0,Math.PI/2,Math.PI]){
    const sky={...shortFinal(),heading,stickX:.15},jet={...jetFlight("final"),heading,auto:false};
    const stillSky={...sky},stillJet=structuredClone(jet);
    const keys=new Set<Control>(),c={...sticks(),yaw:.25};
    for(let i=0;i<4*90;i++){
      advance(sky,keys,1/90,1,1,east);
      advance(stillSky,keys,1/90);
    }
    advanceJet(jet,c,4,1,1,east);
    advanceJet(stillJet,c,4);
    if(heading===0)assert.ok((jet.fd.bank-stillJet.fd.bank)*east<0);
    for(const [s,still] of [[sky,stillSky],[jet,stillJet]] as const){
      assert.ok(Math.abs(s.z-still.z+4*east/knots)<1e-8);
      assert.equal(s.windZ,-east/knots);
      // The flight director asks for a bank into the wind. All actual
      // control positions and flight dynamics must still be identical.
      const cues="fd" in s && "fd" in still ? {fd:{...s.fd,bank:still.fd.bank}}:{};
      assert.deepEqual({...s,...cues,z:still.z,windZ:still.windZ},still);
    }
  }
});

test("wheels and guided flights stay on track until the pilot takes over",()=>{
  const keys=new Set<Control>(),c=sticks();
  const sky={...newFlight(),runway:true},jet=jetFlight("runway");
  for(let i=0;i<180;i++)advance(sky,keys,1/90,1,1,6);
  advanceJet(jet,c,2,1,1,-6);
  assert.equal(sky.z,0);
  assert.equal(jet.z,0);
  const climb=depart(),approach=jetFlight("final");
  while(climb.height<10 && climb.elapsed<40)advance(climb,keys,1/90,1,1,6);
  assert.ok(climb.autoClimb && climb.height>=10 && climb.z===0);
  climb.stickY=.1;
  advance(climb,keys,1/90,1,1,6);
  assert.ok(!climb.autoClimb && climb.z<0);
  advanceJet(approach,c,20,1,1,-6);
  assert.ok(approach.auto && Math.abs(approach.z)<.01);
  advanceJet(approach,{...c,pitch:.01},1,1,1,-6);
  assert.ok(!approach.auto && approach.z>3);
  assert.equal(windVelocityZ(-6,1.5),3/knots);
});

test("738 missed approach retains the pilot’s wind and rolls out on the centreline at both airports",()=>{
  for(const gannet of [false,true])for(const east of [-6,6]){
    const s=jetFlight("final"),c=sticks();
    if(gannet)Object.assign(s,{gannet,x:bay.x,z:bay.z+2420,heading:Math.PI/2});
    s.auto=false;
    const tick=(dt:number)=>advanceJet(s,c,dt,.74,1,east);
    c.roll=-Math.sign(east)*.34;
    tick(.4);
    const {left,right}=spoilerMix(s);
    assert.ok((left-right)*east>0);
    c.roll*=-1;
    tick(.4);
    c.roll=0;
    tick(1);
    assert.ok(beginGoAround(s));
    let crab=false,aligned=false,contacts=0;
    const offset=()=>Math.abs(gannet ? s.x-bay.x:s.z);
    while(!s.failed && s.elapsed<380 && s.leg!=="Arrived"){
      const airborne=s.height>0;
      tick(.1);
      if(s.height){
        assert.equal(s.windZ,-east/knots);
        if(!gannet && s.leg==="Final" && s.height<45 && -Math.sin(s.heading)*east>2*rad*6)crab=true;
        if(!gannet && s.height<.6 && Math.abs(Math.sin(s.heading))<.3*rad &&
          s.rudder*east>0 && s.aileron*east<0)aligned=true;
      }else{
        if(airborne){
          contacts++;
          assert.ok(offset()<1);
          assert.ok(s.touchdown>130 && s.touchdown<235);
          if(gannet){
            const {gs,tas}=navigationData(s);
            assert.ok(Math.abs(s.speed*knots-s.ias-east)<1);
            assert.ok(Math.abs(gs-tas-east)<=1);
          }
        }
        assert.ok(offset()<1.5);
      }
    }
    assert.equal(s.failed,"");
    assert.equal(s.leg,"Arrived");
    assert.equal(contacts,1);
    if(!gannet)assert.ok(crab && aligned);
    assert.ok(offset()<.2 && !s.recoveryWind && !s.windZ);
  }
});

test("a low approach drifting away from the strip cannot offer a flare or engage assist",()=>{
  for(const east of [-6,6]){
    const sign=Math.sign(east);
    const jet={...jetFlight("final"),auto:false,x:-45,height:10,heading:sign*4*Math.PI/180,throttle:0};
    const sky={...shortFinal(),x:-45,height:9/feet,heading:sign*7*Math.PI/180};
    assert.equal(jetLandingCue(jet),"Idle · Flare");
    assert.equal(practiceCall(sky),"flare");
    advanceJet(jet,{...sticks(),flareAssist:true},.05,1,1,east);
    advance(sky,new Set(),1/90,1,1,east);
    assert.equal(jetAlert(jet),"Go around");
    assert.equal(jetLandingCue(jet),undefined);
    assert.ok(!jet.flareActive);
    assert.equal(landingWarning(sky),"Go around");
    assert.equal(practiceCall(sky),"missed");
    assert.equal(practiceCall({...sky,windZ:0,heading:sign*Math.PI/6}),"missed");
  }
});

test("turning into the wind keeps either aircraft over runway 36 through the flare",()=>{
  for(const east of [-6,6]){
    const sky=shortFinal(),jet=jetFlight("final"),keys=new Set<Control>(),c=sticks();
    sky.heading-=Math.asin(east/(knots*sky.speed));
    while(sky.height>0 && sky.elapsed<38){
      if(sky.height*feet<=10){sky.throttle=0;sky.stickY=.65;}
      advance(sky,keys,1/90,1,1,east);
      assert.ok(Math.abs(sky.z)<strip.halfWidth);
      assert.notEqual(practiceCall(sky),"missed");
    }
    assert.ok(sky.landingTime>20 && !sky.landedOffRunway && sky.touchdown<255);
    advanceJet(jet,c,15,1,1,east);
    jet.auto=false;
    c.flareAssist=true;
    jet.heading-=Math.asin(east/(knots*jet.speed));
    while(jet.height>0 && jet.elapsed<60 && !jet.failed){
      if(jet.height<=12)jet.throttle=0;
      advanceJet(jet,c,.05,1,1,east);
      assert.notEqual(jetAlert(jet),"Go around");
    }
    assert.ok(!jet.failed && jet.height===0 && jet.touchdown>50 && jet.touchdown<300);
    assert.ok(Math.abs(jet.z)<strip.halfWidth-3.6);
  }
});
