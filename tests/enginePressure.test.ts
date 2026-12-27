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

test("the Sierra keeps cross-plane half orders while the Integra fires twice per revolution",()=>{
  // At 2400 RPM, the shaft runs at 40 Hz. A cross-plane bank's unequal
  // intervals put energy on either side of the inline four's 80 Hz note.
  function levels(order:readonly number[],cc:number,rpm=2400) {
    const rate=48000;
    const pcm=new Float32Array(rate);
    const render=pressureEngine(rate,order,cc);
    const p={rpm,load:.85,boost:cc===1498 ? .74:0,ignition:1,stage:0,straight:0,
      growl:.55,rumble:.7,dirt:.55,hiss:.35,resonance:.4,burble:.6,raw:0,cab:0,bay:0};
    render(pcm,p);
    render(pcm,p);
    function peak(hz:number){
      let x=0,y=0;
      const step=2*Math.PI*hz/rate;
      for(let i=0;i<pcm.length;i++){
        x+=Math.cos(step*i)*pcm[i];
        y+=Math.sin(step*i)*pcm[i];
      }
      return Math.hypot(x,y)*2/rate;
    }
    const shaft=rpm/60;
    return {lower:peak(1.5*shaft),twice:peak(2*shaft),upper:peak(2.5*shaft),fourth:peak(4*shaft)};
  }
  const gm=levels(l84.order,l84.cc),acura=levels(firingOrder,1498);
  assert.ok(Math.min(gm.lower,gm.upper)>2*gm.twice && gm.fourth>.02);
  assert.ok(acura.twice>4*Math.max(acura.lower,acura.upper) && acura.twice>.02);
  // Keep the common firing note present through the crossover and
  // the turbo. A strong bank difference alone can drown it out.
  assert.ok(gm.fourth>Math.max(gm.lower,gm.upper));
  assert.ok(acura.twice>acura.fourth);
  // At 4800 RPM the old crossover nearly cancelled the 320 Hz firing
  // note. Keep it within 6 dB of either bank peak under acceleration.
  const fast=levels(l84.order,l84.cc,4800);
  assert.ok(2*fast.fourth>Math.max(fast.lower,fast.upper));
  const turbo=levels(firingOrder,1498,4800);
  assert.ok(turbo.twice>1.35*turbo.fourth);
});

test("port transit, starter release and rundown survive audio block boundaries",()=>{
  for(const [order,cc] of [[l84.order,5328],[firingOrder,1498],[firingOrder,2727]] as const) {
    const rate=44100;
    const p:EngineSignal={rpm:0,load:0,boost:0,ignition:0,stage:1,straight:0,
      growl:.55,rumble:.7,dirt:.55,hiss:.35,resonance:.4,burble:.6,raw:0,cab:0,bay:0};
    const batch=pressureEngine(rate,order,cc),blocks=pressureEngine(rate,order,cc);
    const a=new Float32Array(12288),b=new Float32Array(a.length);
    for(const [stage,rpm] of [[1,0],[2,205],[0,1340],[0,5710],[3,730],[3,205],[0,0]]) {
      p.stage=stage;p.rpm=rpm;p.ignition=Number(!stage && !!rpm);
      batch(a,p);
      for(let i=0;i<b.length;i+=128)blocks(b.subarray(i,i+128),p);
      // A silent block can sleep early after the shutdown envelope
      // falls below 1e-5. Live samples must match exactly.
      if(stage || rpm)assert.deepEqual(a,b);
      else assert.ok(a.every((s,i)=>Math.abs(s-b[i])<1e-5));
      assert.ok(a.every(Number.isFinite));
    }
  }
});

test("the engine and outlets swap ears together and return to the centered driving mix",()=>{
  const p:EngineSignal={rpm:1680,load:.35,boost:.23,ignition:1,stage:0,straight:0,
    growl:.55,rumble:.7,dirt:.55,hiss:.35,resonance:.4,burble:.6,raw:0,cab:0,bay:0};
  for(const [order,cc] of [[l84.order,5328],[firingOrder,1498],[firingOrder,2727]] as const){
    const render=pressureEngine(48000,order,cc),opposite=pressureEngine(48000,order,cc);
    const mono=pressureEngine(48000,order,cc);
    const [a,b,c,d,ref]=Array.from({length:5},()=>new Float32Array(128));
    for(let n=0;n<275;n++){
      const side=n>=20 && n<140;
      render(a,side ? {...p,frontL:1,frontR:.2,tailL:.25,tailR:.9}:p,b);
      opposite(c,side ? {...p,frontL:.2,frontR:1,tailL:.9,tailR:.25}:p,d);
      mono(ref,p);
      assert.deepEqual(a,d);
      assert.deepEqual(b,c);
      if(n<20 || n>=250){
        assert.deepEqual(a,ref);
        assert.deepEqual(b,ref);
      }
      if(n===20)assert.ok(Math.abs(a[0]-ref[0])<.001 && Math.abs(b[0]-ref[0])<.001);
      if(n===120)assert.ok(a.some((v,i)=>Math.abs(b[i]-v)>.02));
    }
  }
});

test("a shutter muffles one outlet before fully covering the engine and both tips",()=>{
  const signal={rpm:775,load:0,boost:0,ignition:1,stage:0,straight:0,
    growl:.55,rumble:.7,dirt:.55,hiss:.35,resonance:.4,burble:.6,raw:0,cab:0,bay:0,
    frontL:.42,frontR:.31,tailL:.28,tailR:.22};
  const run=pressureEngine(48000,firingOrder,1498),clear=pressureEngine(48000,firingOrder,1498);
  const [l,r,a,b]=Array.from({length:4},()=>new Float32Array(24000));
  const energy=(x:Float32Array)=>x.subarray(12000).reduce((v,s)=>v+s*s,0);
  for(const [frontWall,tailWallL,tailWallR] of [[0,0,0],[0,1,0],[1,1,1],[0,0,0]]){
    run(l,{...signal,frontWall,tailWallL,tailWallR},r);
    clear(a,signal,b);
    if(frontWall){
      assert.ok(energy(l)<.16*energy(a) && energy(r)<.16*energy(b));
      assert.ok(energy(l)>.002*energy(a));
    }else if(tailWallL){
      assert.deepEqual(r,b);
      assert.ok(energy(l)<energy(a));
    }else{
      assert.ok(l.subarray(18000).every((v,i)=>Math.abs(v-a[18000+i])<1e-6));
      assert.ok(r.subarray(18000).every((v,i)=>Math.abs(v-b[18000+i])<1e-6));
    }
  }
});

test("a camera change starts near the original sound and settles into the new perspective",()=>{
  const signal:EngineSignal={rpm:2500,load:.65,boost:.82,ignition:1,stage:0,straight:0,
    growl:.55,rumble:.7,dirt:.55,hiss:.35,resonance:.4,burble:.6,raw:0,cab:0,bay:0};
  function sample(cab:number,bay:number,switchView:boolean){
    const run=pressureEngine(48000,firingOrder,1498);
    const pcm=new Float32Array(12000);
    const target={...signal,cab,bay};
    run(pcm,switchView ? signal:target);
    run(pcm,target);
    return pcm;
  }
  const exterior=sample(0,0,false);
  for(const [cab,bay] of [[1,0],[0,1]]){
    const destination=sample(cab,bay,false);
    const change=sample(cab,bay,true);
    const difference=(a:Float32Array,b:Float32Array,from:number)=>
      a.subarray(from,from+128).reduce((s,x,i)=>s+(x-b[from+i])**2,0);
    const step=difference(exterior,destination,0);
    assert.ok(step>.001 && difference(change,exterior,0)<step*.035);
    assert.ok(difference(change,destination,11000)<step*.00001);
  }
});
