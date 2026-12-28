import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, depart, feet, knots, newFlight, shortFinal, strip, windVelocityZ, type Control } from "../src/aircraft/flight";
import { practiceCall, landingWarning } from "../src/aircraft/landing";
import { advanceJet, beginGoAround, jetAlert, jetFlight, jetLandingCue, sticks } from "../src/aircraft/jet/flight";
import { bay } from "../src/aircraft/gannet";
import { spoilerMix } from "../src/aircraft/jet/spoilerMix";
import { navigationData } from "../src/aircraft/jet/navigation";
import { rad } from "../src/aircraft/jet/engines";
import { loadFlightControls, windLabel } from "../src/controls/flight";

test("practice wind defaults to calm and accepts only the two six-knot directions",()=>{
  let value:unknown;
  Object.assign(globalThis,{localStorage:{getItem:()=>JSON.stringify({windEastKt:value,large:true})}});
  for(value of [undefined,null,true,0,5,7,-1,"6",{},[6]]){
    assert.equal(loadFlightControls().windEastKt,0);
    assert.equal(loadFlightControls().large,true);
  }
  for(value of [6,-6])assert.equal(loadFlightControls().windEastKt,value);
  assert.deepEqual([0,6,-6].map(windLabel),["Calm","W 6 kt","E 6 kt"]);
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
