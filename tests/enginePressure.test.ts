import {test} from "node:test";
import assert from "node:assert/strict";
import {bankPhase,l84,l84Torque} from "../src/sierraEngine";
import {pressureEngine,type EngineSignal} from "../src/engineAcoustics";
import {firingOrder} from "../src/inlineFour";

test("the Sierra V8 sends eight impulses to four shared throws over 720 degrees",()=>{
  const throws=new Set<number>();
  const banks=[[],[]] as number[][];
  for(const [i,cylinder] of l84.order.entries()){
    const phase=bankPhase(cylinder);
    assert.ok(Math.abs((phase+i*Math.PI/2)%(4*Math.PI)-2*Math.PI)<1e-8);
    banks[cylinder%2].push(i);
    if(cylinder%2) {
      const left=phase+Math.PI/4,right=bankPhase(cylinder+1)-Math.PI/4;
      assert.ok(Math.cos(left-right)>.9999999);
      throws.add(Math.round(left/(Math.PI/2)-.5)%4);
    }
  }
  assert.equal(throws.size,4);
  for(const bank of banks)
    assert.deepEqual(bank.map((e,i)=>(bank[(i+1)%4]-e+8)%8).sort(),[1,2,2,3]);
  assert.ok(Math.abs(l84Torque(4100)-519)<1);
  assert.ok(Math.abs(l84Torque(5600)*5600/7121-355)<1);
  assert.equal(l84.gears.length,10);
});

test("the GM and Acura profiles respond to load, fuel cut, cabin isolation and switch-off",()=>{
  for(const rate of [44100,48000])for(const engine of [l84,{order:firingOrder,cc:1498}]){
    const render=pressureEngine(rate,engine.order,engine.cc);
    const pcm=new Float32Array(rate/2);
    const p:EngineSignal={rpm:750,load:0,boost:0,ignition:1,stage:0,straight:0,
      growl:.55,rumble:.7,dirt:.55,hiss:.35,resonance:.4,burble:.6,raw:0,cab:0,bay:0};
    function power() {
      render(pcm,p);
      assert.ok(pcm.every(v=>Number.isFinite(v) && Math.abs(v)<1.45));
      return pcm.slice(rate/4).reduce((a,v)=>a+v*v,0);
    }
    const idle=power();
    p.rpm=3500;p.load=.96;p.boost=.95;
    const pull=power();
    assert.ok(pull>idle*3);
    p.cab=1;
    assert.ok(power()<pull);
    p.cab=0;p.load=0;p.boost=0;p.ignition=0;
    const pumping=power();
    assert.ok(pumping<.35*pull && pumping>0);
    p.rpm=0;
    power();
    assert.equal(power(),0);
  }
});
