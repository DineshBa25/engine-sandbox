import {test} from "node:test";
import assert from "node:assert/strict";
import {advanceJet,beginGoAround,canGoAround,detents,area,emptyLoaded,gravity,enginePrompt,jetAlert,jetLandingCue,jetFlight,jetFlyover,polar,startParkedEngines,sticks,vRotate} from "../src/aircraft/jet/flight";
import {spoilerMix,speedBrakeAngle,leverGates} from "../src/aircraft/jet/spoilerMix";
import {atmosphere,rad} from "../src/aircraft/jet/engines";
import {destinations} from "../src/city/plan";
import {stops} from "../src/city/highlands/route";
import {pavedHalfWidth,strip,knots} from "../src/aircraft/flight";
import {applyJetSwitch,jetInputs} from "../src/aircraft/jet/inputs";
import {flightPages} from "../src/aircraft/jet/flightComputers";
import {flapHandleAngle,reverseHandle} from "../src/aircraft/jet/controlStand";
import {direction,navigationData,trendPoint} from "../src/aircraft/jet/navigation";
import {rudderPedals} from "../src/aircraft/jet/pedals";
import {modeState} from "../src/aircraft/jet/modePanel";
import {flightReadouts} from "../src/aircraft/jet/instruments";
import {propagation} from "../src/aircraft/jet/sound";
import {overflight,lap} from "../src/city/aviation/liner";
import {divide} from "../src/city/highlands/divide";
import {join,turn} from "../src/aircraft/jet/homeCourse";
import {model} from "../src/city/harbor/model";
import * as T from "three";

test("738 flap gate follows the selected detent while the wing travels",()=>{
  const s=jetFlight("runway");
  const start=flapHandleAngle(s.flaps);
  assert.equal(applyJetSwitch(s,"KeyF"),true);
  assert.equal(s.flaps,10);
  assert.equal(s.flapAngle,5);
  assert.ok(flapHandleAngle(s.flaps)<start);
  advanceJet(s,sticks(),.5);
  assert.ok(s.flapAngle>5 && s.flapAngle<10);
  assert.equal(applyJetSwitch(s,"KeyF",true),true);
  assert.equal(flapHandleAngle(s.flaps),start);
  for(let i=1;i<detents.length;i++)assert.ok(flapHandleAngle(detents[i])<flapHandleAngle(detents[i-1]));
});

test("738 reverse lever waits at the idle stop during cowl deployment",()=>{
  const s=jetFlight("runway");
  assert.equal(reverseHandle(0),0);
  assert.equal(reverseHandle(.08),0);
  const idle=reverseHandle(.6);
  assert.ok(idle>0 && idle===reverseHandle(.15));
  assert.equal(applyJetSwitch(s,"KeyV"),true);
  advanceJet(s,sticks(),.6);
  for(const e of s.engines)assert.equal(reverseHandle(e.reverse),idle);
  advanceJet(s,sticks(),.8);
  for(const e of s.engines)assert.ok(reverseHandle(e.reverse)>idle);
  assert.equal(applyJetSwitch(s,"KeyV"),true);
  advanceJet(s,sticks(),1);
  for(const e of s.engines)assert.equal(reverseHandle(e.reverse),0);
});

test("738 pedals move in opposition while the toe brakes follow park and manual pressure",()=>{
  const root=new T.Group(),mat=new T.MeshBasicMaterial(),fixed=model();
  const update=rudderPedals(root,fixed,mat);
  const s=jetFlight("runway"),c=sticks();
  const left=root.getObjectByName("Left rudder pedals")!;
  const right=root.getObjectByName("Right rudder pedals")!;
  update(s);
  const neutral=left.position.x,park=left.rotation.z;
  assert.equal(right.position.x,neutral);
  assert.equal(applyJetSwitch(s,"KeyB"),true);
  update(s);
  const released=left.rotation.z;
  assert.ok(released<park);
  for(const sign of [1,-1]){
    c.yaw=sign;c.brakes=.5;
    advanceJet(s,c,3);
    update(s);
    assert.ok(Math.abs(left.position.x-neutral-.1*sign)<.0001);
    assert.ok(Math.abs(right.position.x-neutral+.1*sign)<.0001);
    assert.ok(Math.abs(left.rotation.z-(park+released)/2)<.0001);
    assert.equal(left.rotation.z,right.rotation.z);
  }
  fixed.finish().dispose();
  for(const mesh of root.children)(mesh as T.Mesh).geometry.dispose();
  mat.dispose();
});

test("738 track, speed and runway range match actual ground travel in crosswind",()=>{
  for(const wind of [-12,0,12]){
    const s=jetFlight("city");
    s.heading=0;
    s.slip=.02;
    const x=s.x,z=s.z,dt=1/120;
    advanceJet(s,sticks(),dt,1,1,wind);
    const {track,ground,range,bearing}=navigationData(s);
    assert.ok(Math.abs(Math.atan2(z-s.z,x-s.x)-track)<1e-9);
    assert.ok(Math.abs(Math.hypot(x-s.x,z-s.z)/dt-ground)<1e-8);
    const [nav]=flightPages(s);
    assert.equal(nav[4],bearing);
    assert.equal(nav[5],range.toFixed(2)+" NM");
    assert.equal(nav[6],Math.round(ground*knots)+" KT");
  }
  const parked=jetFlight("runway");
  parked.heading=-rad;
  assert.equal(direction(navigationData(parked).track),"359");
});

test("738 map trend starts along ground track and bends with bank",()=>{
  const [straight,ahead]=trendPoint(80,0,30);
  assert.equal(straight,0);
  assert.equal(ahead,-2400);
  const radius=80*30/(Math.PI/2);
  const bank=Math.atan(80**2/(gravity*radius));
  for(const side of [-1,1]){
    const [x,y]=trendPoint(80,bank*side,30);
    assert.ok(Math.abs(x-side*radius)<1e-8);
    assert.ok(Math.abs(y+radius)<1e-8);
  }
});

test("738 navigation page tracks runway bearing, wind and guidance handoff",()=>{
  const s=jetFlight("final");
  assert.equal(flightPages(s)[0][1],"FINAL");
  Object.assign(s,{auto:false,x:strip.start,z:1852,heading:-Math.PI*2.5,speed:50,climb:0,windZ:10});
  const [nav]=flightPages(s);
  assert.deepEqual(nav.slice(1),["MANUAL","PORT ALDER 36","270","090","1.00 NM",Math.round(60*knots)+" KT"]);
  s.z=0;
  assert.equal(flightPages(s)[0][4],"---");
  s.x-=1852;
  assert.equal(flightPages(s)[0][4],"180");
  s.engines[0].n1=38.2;
  s.engines[1].n1=0;
  s.engines[0].flow=630;
  s.engines[1].flow=0;
  s.fuel-=135;
  const [,progress]=flightPages(s);
  assert.equal(progress[2],"135 KG");
  assert.equal(progress[3],"630 KG/H");
  assert.equal(progress[6],"38.2 / 0.0");
});

test("a 738 switch only requests takeover when the aircraft accepts the action",()=>{
  for(const start of ["hangar","departure","final"] as const){
    const s=jetFlight(start);
    for(const code of start==="final" ? ["KeyV","KeyB"] : start==="hangar" ? ["KeyG","KeyV"] : ["KeyG"]){
      const before=structuredClone(s);
      assert.equal(applyJetSwitch(s,code),false);
      assert.deepEqual(s,before);
    }
    if(start==="final"){
      assert.equal(applyJetSwitch(s,"KeyG"),true);
      assert.equal(s.gearDown,false);
    }else if(start==="departure"){
      assert.equal(applyJetSwitch(s,"KeyV"),true);
      assert.equal(s.reverse,true);
    }
    assert.equal(applyJetSwitch(s,"KeyZ"),true);
    assert.equal(s.spoiler,true);
    assert.equal(applyJetSwitch(s,"Digit2"),true);
    assert.deepEqual(s.engines.map(e=>e.enabled),[true,false]);
  }
});

test("additional flap and trim commands at the stops do not request manual flight",()=>{
  const s=jetFlight("final");
  for(const back of [true,false]){
    s.flaps=back ? 0 : 40;
    s.trim=back ? -6 : 8;
    assert.equal(applyJetSwitch(s,"KeyF",back),false);
    assert.equal(applyJetSwitch(s,back ? "BracketLeft":"BracketRight"),false);
    assert.equal(applyJetSwitch(s,"KeyF",!back),true);
    assert.equal(s.flaps,back ? 1 : 30);
    assert.equal(applyJetSwitch(s,back ? "BracketRight":"BracketLeft"),true);
    assert.equal(s.trim,back ? -5.5 : 7.5);
  }
});

test("Shift softens only jet keys and lets the stronger brake win",()=>{
  const c={...sticks(),flareAssist:true};
  const axes={roll:.41,pitch:-.63,yaw:-.83,brakes:.8,rudderHeld:true};
  const keys=new Set(["ShiftRight","KeyX","KeyE","ArrowDown","ArrowLeft"]);
  assert.equal(jetInputs(c,axes,keys,.91),c);
  assert.deepEqual(c,{...axes,throttle:.91,flareAssist:true});
  const zero=sticks();
  jetInputs(c,zero,keys);
  assert.deepEqual(c,{...zero,roll:-.34,pitch:.34,yaw:.34,brakes:.34,flareAssist:true});
  keys.add("KeyW");
  keys.add("KeyD");
  keys.add("ShiftLeft");
  keys.delete("ShiftRight");
  jetInputs(c,{...axes,roll:0,brakes:.12},keys);
  assert.equal(c.roll,0);
  assert.equal(c.brakes,.34);
  assert.equal(c.throttle,.25);
  keys.delete("ShiftLeft");
  jetInputs(c,axes,keys);
  assert.equal(c.brakes,1);
  assert.equal(c.throttle,1);
  keys.clear();
  jetInputs(c,axes,keys);
  assert.equal(c.brakes,.8);
  assert.equal(c.throttle,0);
  assert.equal(c.flareAssist,true);
});

test("holding Shift at 60 knots preserves stopping distance under full touch braking",()=>{
  function stop(shift:boolean) {
    const s=jetFlight("runway"),c=sticks();
    s.brake=false;
    s.speed=60/knots;
    const keys=new Set(shift ? ["ShiftLeft"]:[]);
    jetInputs(c,{...sticks(),brakes:1},keys);
    while(s.speed>0 && s.elapsed<30 && !s.failed)advanceJet(s,c,1/60);
    assert.equal(s.failed,"");
    assert.equal(s.speed,0);
    return s.groundRoll;
  }
  const distance=stop(false);
  assert.ok(distance>120 && distance<135,distance.toString());
  assert.equal(stop(true),distance);
});

test("jet map flyovers start inbound with the wheels up and room to cross the ridge",()=>{
  for (const place of [...destinations,...stops]) {
    if (place.name==="Airfield") continue;
    const s=jetFlyover(place);
    assert.ok(!s.gear && !s.gearDown && !s.auto && s.throttle>0);
    assert.equal(s.heading,place.heading);
    assert.equal(s.height,place.z>2100 ? 760 : 480);
    assert.ok(Math.abs(Math.hypot(s.x-place.x,s.z-place.z)-595)<1e-6);
    advanceJet(s,sticks(),6);
    assert.equal(s.failed,"");
    assert.ok(Math.hypot(s.x-place.x,s.z-place.z)<40,place.name);
  }
  assert.equal(jetFlight("city").x,-1730);
});

test("a pilot taking over in the flare gets a cue and the actual descent rate on touchdown",()=>{
  const s=jetFlight("final"), c=sticks();
  while(s.height>1.2 && !s.failed && s.elapsed<60) advanceJet(s,c,.05);
  assert.equal(s.leg,"Flare");
  assert.equal(jetLandingCue(s),undefined);
  s.auto=false;
  assert.equal(jetLandingCue(s),"Idle · Flare");
  advanceJet(s,c,1.5);
  assert.ok(!s.failed && !s.height && s.touchdown>0);
  assert.equal(jetLandingCue(s),Math.round(s.touchdown)+" fpm");
  assert.equal(jetLandingCue({...s,failed:"Hard landing"}),undefined);
  assert.equal(jetLandingCue({...s,elapsed:s.landingTime+6.01}),undefined);
  assert.equal(jetLandingCue(jetFlight("runway")),undefined);
});

test("manual flare guidance stays off on a go-around, unsafe gear or a missed approach",()=>{
  const s={...jetFlight("final"),auto:false,height:11,x:0};
  assert.equal(jetLandingCue(s),"Idle · Flare");
  for(const change of [{height:12},{climb:.2},{throttle:.75},{gearDown:false},{gear:.9},
    {x:strip.end-10},{x:450},{z:strip.halfWidth-1},{landingTime:0},{leg:"Climb" as const}]) {
    assert.equal(jetLandingCue({...s,...change}),undefined,JSON.stringify(change));
  }
});

test("a missed manual final suppresses the flare and calls for a go-around before touchdown",()=>{
  const final={...jetFlight("final"),auto:false,height:10,x:-45};
  const outside=strip.halfWidth-3.5,inside=strip.halfWidth-3.7;
  for(const changed of [{z:outside},{z:-outside},{x:strip.end+799},{x:strip.start+101},
    {heading:Math.PI},{heading:6*rad},{slip:-6*rad}]){
    const s={...final,...changed};
    assert.equal(jetLandingCue(s),undefined,JSON.stringify(changed));
    assert.equal(jetAlert(s),"Go around");
    assert.equal(jetAlert({...s,throttle:.75}),undefined);
    assert.equal(jetAlert({...s,climb:1}),undefined);
    assert.equal(jetAlert({...s,landingTime:0}),undefined);
    assert.equal(jetAlert({...s,auto:true}),undefined);
    assert.equal(jetAlert({...s,leg:"City"}),undefined);
    assert.equal(jetAlert({...s,stalled:true}),"Stall");
    assert.equal(jetAlert({...s,gearDown:false}),"Lower gear");
    assert.equal(jetAlert({...s,fuel:0}),"No fuel");
    const cold=structuredClone(s);
    cold.engines.forEach(engine=>engine.enabled=false);
    assert.equal(jetAlert(cold),"Engines off");
    assert.equal(jetLandingCue(cold),undefined);
    cold.engines[0].enabled=true;
    cold.engines[0].lit=false;
    assert.equal(jetAlert(cold),"Right engine off");
    cold.engines[0].lit=true;
    assert.equal(jetAlert(cold),"Go around");
  }
  assert.equal(jetAlert({...final,z:outside,height:31}),undefined);
  assert.equal(jetAlert({...final,z:outside,height:30}),"Go around");
  assert.equal(jetAlert({...final,x:320,height:30}),undefined);
  assert.equal(jetAlert({...final,x:161,height:16}),undefined);
  assert.equal(jetAlert({...final,x:161,height:15}),"Go around");
  for(const changed of [{x:strip.end+801},{x:strip.start+99},{z:inside},{z:-inside},
    {heading:2*Math.PI},{heading:6*rad,slip:2*rad}]) {
    const s={...final,...changed};
    assert.equal(jetAlert(s),undefined);
    assert.equal(jetLandingCue(s),"Idle · Flare");
  }
});

test("a short rudder input leaves time for a manual go-around on either side of runway 36",()=>{
  for(const yaw of [-.3,.3]){
    const s={...jetFlight("final"),auto:false};
    const c=sticks();
    advanceJet(s,{...c,yaw,rudderHeld:true},1);
    while(s.height>0 && s.elapsed<60 && jetAlert(s)!=="Go around")advanceJet(s,c,.1);
    assert.ok(s.height>29 && s.height<=30.48 && Math.abs(s.z)>strip.halfWidth);
    const missed=structuredClone(s);
    advanceJet(missed,c,10);
    assert.ok(!missed.failed && !missed.height && missed.touchdown>0);
    // Beyond the wider strip the same control input now reaches the
    // terminal apron on the east side and open grass on the west.
    assert.ok(Math.abs(missed.z)>pavedHalfWidth);
    assert.equal(missed.grass,missed.z>0 ? 1:0);
    assert.equal(jetAlert(missed),undefined);
    // Allow time to notice the warning and operate two controls on a phone.
    advanceJet(s,c,2.5);
    s.throttle=1;
    assert.equal(jetAlert(s),undefined);
    assert.equal(jetLandingCue(s),undefined);
    advanceJet(s,{...c,pitch:.7},1.5);
    advanceJet(s,c,4.5);
    assert.ok(!s.failed && s.height>10 && s.climb>2 && s.landingTime<0);
  }
});

test("manual flare assistance reduces sink without touching power, steering or brakes",()=>{
  for(const handoff of [0,5,15,25,35]) {
    const s=jetFlight("final"),c=sticks();
    c.flareAssist=true;
    advanceJet(s,c,handoff);
    assert.equal(s.flareActive,false);
    s.auto=false;
    while(s.height>12 && s.elapsed<60 && !s.failed)advanceJet(s,c,.1);
    assert.ok(!s.failed && s.height>0);
    const plain=structuredClone(s);
    s.throttle=plain.throttle=0;
    let active=0;
    for(let i=0;i<150 && s.height>0 && !s.failed;i++){
      advanceJet(s,c,.1);
      assert.ok(!s.auto && s.throttle===0 && !s.brake && !s.reverse && !s.spoiler);
      assert.equal(s.aileron,0);
      assert.equal(s.rudder,0);
      assert.ok(s.climb<=0);
      if(s.flareActive){
        active++;
        assert.equal(jetLandingCue(s),"Flare assist");
      }
    }
    advanceJet(plain,sticks(),8);
    assert.ok(active>20 && !s.failed && s.height===0 && !s.flareActive);
    assert.ok(s.touchdown>50 && s.touchdown<300 && s.touchdown<plain.touchdown);
    assert.ok(s.x>strip.end+900);
  }
});

test("flare assistance requires a configured final, idle power and a centered yoke",()=>{
  const final={...jetFlight("final"),auto:false,height:11,x:-40,throttle:0};
  const play=(overrides:Partial<typeof final>,input:Partial<ReturnType<typeof sticks>>={})=>{
    const s={...structuredClone(final),...overrides};
    advanceJet(s,{...sticks(),flareAssist:true,...input},1/120);
    return s;
  };
  assert.ok(play({}).flareActive);
  for(const change of [{gearDown:false},{gear:.94},{height:13},{flapAngle:20},{bank:.13},{climb:1},
    {heading:.18},{throttle:.1},{spoiler:true},{spoilers:.4},{speed:50},{speed:90},
    {x:-1230},{z:strip.halfWidth-2},{leg:"Climb" as const},{warning:true},{landingTime:0}]) {
    assert.equal(play(change).flareActive,false,JSON.stringify(change));
  }
  for(const input of [{pitch:.2},{pitch:-.1},{roll:.05},{throttle:1},{flareAssist:false}]) {
    const s=play({});
    advanceJet(s,{...sticks(),flareAssist:true,...input},1/120);
    assert.equal(s.flareActive,false,JSON.stringify(input));
  }
});

test("a low approach warns until the landing gear actually finishes extending",()=>{
  const s=jetFlight("final");
  s.auto=false;
  assert.equal(jetAlert(s),undefined);
  s.gearDown=false;
  assert.equal(jetAlert(s),"Lower gear");
  advanceJet(s,sticks(),1.5);
  assert.ok(s.gear<.9);
  s.gearDown=true;
  advanceJet(s,sticks(),1);
  assert.equal(jetAlert(s),"Gear lowering");
  advanceJet(s,sticks(),.8);
  assert.equal(s.gear,1);
  assert.equal(jetAlert(s),undefined);
});

test("gear cues respect the approach envelope, speed limit and other alerts",()=>{
  const s=jetFlight("city");
  s.climb=-3;
  assert.equal(jetAlert(s),undefined);
  s.height=152;
  assert.equal(jetAlert(s),"Lower gear");
  s.height=153;
  assert.equal(jetAlert(s),undefined);
  s.height=80;
  for (const climb of [-.5,0,5]) {
    s.climb=climb;
    assert.equal(jetAlert(s),undefined);
  }
  s.climb=-3;
  s.ias=271;
  assert.equal(jetAlert(s),"Gear up");
  s.ias=270;
  assert.equal(jetAlert(s),"Lower gear");
  s.overspeed=true;
  assert.equal(jetAlert(s),"Overspeed");
  s.warning=true;
  assert.equal(jetAlert(s),"High angle of attack");
  s.stalled=true;
  assert.equal(jetAlert(s),"Stall");
  s.failed="Gear up landing";
  assert.equal(jetAlert(s),s.failed);
  assert.equal(jetAlert(jetFlight("runway")),undefined);
});

test("manual departures keep independent hangar switches and leave test thrust behind",()=>{
  const hangar=jetFlight();
  hangar.throttle=1;
  for(const [left,right,label] of [[true,true,undefined],[true,false,"Start right"],
    [false,true,"Start left"],[false,false,"Start engines"]] as const){
    hangar.engines[0].enabled=left;
    hangar.engines[1].enabled=right;
    const s=jetFlight("runway",hangar);
    assert.equal(s.throttle,0);
    assert.ok(s.brake);
    assert.deepEqual(s.engines.map(e=>e.n1),[left?21:0,right?21:0]);
    assert.equal(enginePrompt(s)?.text,label);
    startParkedEngines(s);
    assert.ok(s.engines.every(e=>e.enabled));
    assert.deepEqual(hangar.engines.map(e=>e.enabled),[left,right]);
  }
  for(const mode of ["departure","city","final","hangar"] as const)
    assert.ok(jetFlight(mode,hangar).engines.every(e=>e.lit && e.enabled));
});

test("manual engine alerts clear on restart and leave the parked start and urgent warnings visible",()=>{
  for (const side of [0,1]) {
    const s=jetFlight("runway");
    const lost=side ? "Right engine off":"Left engine off";
    const engine=s.engines[side];
    engine.enabled=false;
    assert.equal(jetAlert(s),undefined);
    assert.ok(enginePrompt(s)?.start);
    s.brake=false;
    assert.equal(jetAlert(s),lost);
    s.throttle=1;
    advanceJet(s,sticks(),8);
    assert.ok(s.ias>15);
    assert.equal(jetAlert(s),lost);
    assert.equal(jetAlert({...s,brake:true}),lost);
    assert.equal(jetAlert({...s,failed:"Runway excursion"}),"Runway excursion");
    engine.enabled=true;
    assert.equal(jetAlert(s),"Starting engines");
    s.throttle=0;
    advanceJet(s,{...sticks(),brakes:1},20);
    assert.ok(s.speed===0 && engine.lit && engine.n1>=19);
    assert.equal(jetAlert(s),undefined);
    const air=jetFlight("city");
    air.engines[side].enabled=false;
    assert.equal(jetAlert(air),lost);
    assert.equal(jetAlert({...air,stalled:true}),"Stall");
    assert.equal(jetAlert({...air,gearDown:false,height:120,climb:-2}),"Lower gear");
    air.engines[1-side].enabled=false;
    assert.equal(jetAlert(air),"Engines off");
    air.fuel=0;
    assert.equal(jetAlert(air),"No fuel");
  }
});

test("a parked twin start spins the cores before light-off and holds the jet until manual takeoff",()=>{
  const hangar=jetFlight();
  for(const engine of hangar.engines)engine.enabled=false;
  const s=jetFlight("runway",hangar), c=sticks();
  advanceJet(s,c,3);
  assert.ok(s.engines.every(e=>!e.lit && e.n2===0 && e.thrust===0 && e.flow===0));
  startParkedEngines(s);
  advanceJet(s,c,1);
  assert.equal(enginePrompt(s)?.text,"Starting");
  assert.equal(enginePrompt(s)?.spool,"n2");
  assert.ok(s.engines.every(e=>e.n2>0 && e.n1===0 && !e.lit && e.flow===0));
  advanceJet(s,c,2);
  assert.ok(s.engines.every(e=>e.lit && e.n1>0 && e.n1<19 && e.flow>0));
  assert.equal(enginePrompt(s)?.spool,"n1");
  assert.equal(enginePrompt(s)?.text,"Starting");
  advanceJet(s,c,14);
  assert.ok(s.engines.every(e=>e.n1>20 && e.n1<=21));
  assert.equal(enginePrompt(s),undefined);
  assert.equal(s.speed,0);
  s.throttle=1;
  advanceJet(s,c,6);
  s.brake=false;
  for(let i=0;s.ias<vRotate && i<300;i++)advanceJet(s,c,.1);
  assert.ok(s.ias>=vRotate && !s.failed);
  c.pitch=1;
  advanceJet(s,c,3);
  c.pitch=0;
  s.gearDown=false;
  advanceJet(s,c,9);
  assert.ok(s.height>33 && s.gear===0 && !s.failed);
});

test("startup tracks the lagging core and fan when only one engine starts cold",()=>{
  for(const cold of [0,1]){
    const hangar=jetFlight();
    hangar.engines[cold].enabled=false;
    const s=jetFlight("runway",hangar);
    startParkedEngines(s);
    advanceJet(s,sticks(),1);
    assert.equal(enginePrompt(s)?.spool,"n2");
    assert.ok(s.engines[cold].n2<s.engines[1-cold].n2);
    advanceJet(s,sticks(),3);
    assert.equal(enginePrompt(s)?.spool,"n1");
    assert.ok(s.engines[cold].n1<s.engines[1-cold].n1);
    advanceJet(s,sticks(),14);
    assert.equal(enginePrompt(s),undefined);
  }
});

test("the parked shortcut waits for idle, forward thrust, fuel and the parking brake",()=>{
  const s=jetFlight("runway");
  s.engines[0].enabled=false;
  for(const patch of [{fuel:0},{reverse:true},{throttle:.3},{brake:false},{speed:5},{height:42},
    {failed:"Runway excursion"},{auto:true}]){
    const trial={...s,...patch};
    startParkedEngines(trial);
    assert.equal(trial.engines[0].enabled,false);
    assert.ok(!enginePrompt(trial)?.start);
  }
});

test("the cockpit strip follows the actual gear, flap travel and flight mode",()=>{
  const state=jetFlight("final");
  assert.deepEqual(flightReadouts(state),["DOWN","AUTO","137","000","456","-730","CMD","30"]);
  state.auto=false;state.gearDown=false;state.flaps=15;
  advanceJet(state,sticks(),1);
  const data=flightReadouts(state);
  assert.equal(data[0],"TRANS");
  assert.equal(data[1],"MAN");
  assert.equal(data[6],"OFF");
  assert.equal(data[7],"28");
});

test("the MCP holds a speed reference through takeover and changes mode on a go-around",()=>{
  const c=sticks(),s=jetFlight("final");
  const start=modeState(s);
  assert.ok(start.active && start.approach && !start.vnav);
  assert.equal(start.speed,"137");
  s.ias=143;
  assert.equal(modeState(s).speed,"137");
  s.ias=137;
  assert.ok(beginGoAround(s));
  assert.ok(modeState(s).toga && !modeState(s).approach);
  const selected=modeState(s).speed;
  c.roll=.2;
  advanceJet(s,c,.1);
  assert.ok(!modeState(s).active);
  assert.equal(modeState(s).speed,selected);
});

test("engine light-off, independent spools, wind down, fuel and slow motion",()=>{
  const s=jetFlight(),c=sticks();
  const [left,right]=s.engines;
  left.enabled=false;
  const before=s.fuel;
  advanceJet(s,c,40);
  assert.equal(left.flow,0);
  assert.ok(s.fuel<before && left.n1<.1 && right.n1>40 && right.n2>65);
  left.enabled=true;
  advanceJet(s,c,1);
  assert.ok(!left.lit && left.n2>5);
  advanceJet(s,c,2);
  assert.ok(left.lit && left.n1<12 && left.egt>130);
  s.throttle=1;
  const angle=left.fanAngle;
  advanceJet(s,c,12,1,0);
  assert.equal(left.fanAngle,angle);
  assert.ok(left.thrust>110000 && right.thrust<=116001 && left.flow>3100);
  assert.equal(s.speed,0);
  s.fuel=0;
  advanceJet(s,c,3);
  assert.ok(!left.lit && !right.lit && right.n1<67 && right.n1>0);
});

test("passenger circuit uses aerodynamic controls from rotation through a wet rollout",()=>{
  for(const [dt,grip] of [[.1,1],[1/47,.74]]){
    const s=jetFlight("departure"),c=sticks();
    const legs=new Set<string>();
    const selections=[s.flaps];
    let maxBank=0,maxHeight=0,clean=0;
    while(s.elapsed<295 && s.leg!=="Arrived"){
      advanceJet(s,c,dt,grip);
      legs.add(s.leg);
      if(s.leg==="City"){
        const m=modeState(s);
        assert.ok(m.vnav && m.active);
        assert.equal(m.heading,"180");
        assert.equal(m.speed,"");
        assert.ok(s.referenceKnots>150 && s.referenceKnots<205);
      }
      if(s.leg==="Final")assert.ok(modeState(s).approach && modeState(s).heading==="360");
      assert.ok(!s.failed && !s.stalled && !s.warning && !s.overspeed);
      if(s.flaps!==selections[selections.length-1]){
        if(s.flaps===0 || s.flaps===1){
          assert.ok(s.leg==="City" && s.gear===0 && s.height>305 && Math.abs(s.bank)<16*rad);
        }
        selections.push(s.flaps);
      }
      if(s.flapAngle===0){
        assert.ok(s.ias>180 && s.ias<205 && Math.abs(s.height-355)<10);
        clean+=dt;
      }
      if(s.leg==="Base turn")assert.ok(s.flapAngle>=15);
      assert.ok(s.load<1.62 && s.load>.45);
      maxBank=Math.max(maxBank,Math.abs(s.bank));maxHeight=Math.max(maxHeight,s.height);
      if(s.height>80 && s.leg==="Climb")assert.ok(s.gear<.39);
      if(s.leg==="Flare")assert.ok(Math.abs(s.z)<1 && s.gear===1 && s.flapAngle===30);
      if(s.height===0)assert.ok(s.x>strip.end && Math.abs(s.z)<1.2);
    }
    assert.equal(legs.size,9);
    assert.equal(modeState(s).active,false);
    assert.deepEqual(selections,[5,1,0,1,5,15,25,30]);
    assert.ok(clean>12);
    assert.ok(maxBank>.44 && maxBank<.69 && maxHeight>330);
    assert.ok(s.touchdown>40 && s.touchdown<360 && s.brake);
    assert.ok(s.x>strip.end+145 && s.speed<.1);
    assert.ok(s.engines.every(e=>e.n1<26) && s.fuel<6450);
  }
});

test("taking over during cleanup keeps the requested notch and the cockpit follows the actuator",()=>{
  const s=jetFlight("departure"),c=sticks();
  while(s.flaps===5 && s.elapsed<110)advanceJet(s,c,.1);
  assert.equal(s.flaps,1);
  assert.ok(s.flapAngle>4 && s.flapAngle<5);
  assert.equal(flightReadouts(s)[7],"5");
  c.roll=.1;
  advanceJet(s,c,.1);
  c.roll=0;
  assert.ok(!s.auto);
  advanceJet(s,c,5);
  assert.ok(s.ias>182);
  assert.equal(s.flaps,1);
  assert.equal(s.flapAngle,1);
  assert.equal(flightReadouts(s)[7],"1");
  assert.ok(applyJetSwitch(s,"KeyF"));
  assert.equal(s.flaps,2);
  assert.equal(s.flapAngle,1);
  advanceJet(s,c,.75);
  assert.equal(flightReadouts(s)[7],"2");
});

test("a go-around keeps the same aircraft and can be flown twice before a wet landing",()=>{
  const s=jetFlight("final"),c=sticks();
  const step=()=>advanceJet(s,c,.1,.74);
  for(let attempt=0;attempt<2;attempt++){
    while((s.leg!=="Final" || s.height>30) && s.elapsed<550 && !s.failed)step();
    assert.ok(s.leg==="Final" && !s.failed);
    const before=structuredClone(s);
    assert.ok(beginGoAround(s));
    assert.equal(s.leg,"Go-around");
    assert.equal(s.flaps,15);
    assert.equal(s.throttle,1);
    assert.ok(!beginGoAround(s));
    assert.deepEqual([s.x,s.z,s.height,s.speed,s.elapsed,s.fuel,s.flapAngle,s.engines],
      [before.x,before.z,before.height,before.speed,before.elapsed,before.fuel,before.flapAngle,before.engines]);
    assert.ok(Math.cos(s.heading-before.heading)>.999999);
    while(s.gearDown && s.elapsed-before.elapsed<9 && !s.failed){
      step();
      assert.ok(s.height>0 && !s.warning && !s.stalled);
      if(s.climb<=0)assert.equal(s.gear,1);
    }
    assert.ok(!s.gearDown && s.climb>0 && s.gear>.9);
    assert.ok(s.fuel<before.fuel);
    while(s.leg!=="City" && s.elapsed-before.elapsed<140 && !s.failed)step();
    assert.ok(s.leg==="City" && s.gear===0 && s.flapAngle===5);
  }
  while(s.leg!=="Arrived" && s.elapsed<800 && !s.failed)step();
  assert.ok(!s.failed && s.brake && s.touchdown>0 && s.touchdown<360);
  assert.ok(s.x>strip.end+145 && Math.abs(s.z)<1);
});

test("go-around rechecks a late request and releases the guide on pilot input",()=>{
  const s=jetFlight("final"),c=sticks();
  for(const change of [{height:22},{climb:-6},{heading:.14},{z:50},{fuel:0},{spoiler:true},
    {height:23,auto:false,ias:129,trim:-6,pitchRate:-.065},{landingTime:0}]){
    const rejected={...s,...change},before=structuredClone(rejected);
    assert.ok(!beginGoAround(rejected));
    assert.deepEqual(rejected,before);
  }
  s.engines[1].enabled=false;
  assert.ok(!canGoAround(s));
  s.engines[1].enabled=true;
  s.auto=false;
  s.trim=-6;
  assert.ok(beginGoAround(s) && s.auto);
  advanceJet(s,c,1);
  assert.ok(s.trim>-6 && s.trim<0 && s.flapAngle>15 && s.flapAngle<30);
  const trim=s.trim;
  c.roll=.1;
  advanceJet(s,c,.1);
  assert.ok(!s.auto && s.trim===trim);
});

test("manual rotation, coordinated banking, trim, inversion of control and brake response",()=>{
  const s=jetFlight("runway"),c=sticks();
  s.throttle=1;
  advanceJet(s,c,6);
  assert.equal(s.speed,0);
  s.brake=false;
  while(s.ias<vRotate && s.elapsed<40)advanceJet(s,c,.04);
  assert.ok(s.height===0 && s.x> -760);
  c.pitch=1;
  advanceJet(s,c,3);
  c.pitch=0;
  s.gearDown=false;
  advanceJet(s,c,9);
  assert.ok(s.height>33 && s.gear===0 && !s.failed);
  c.roll=1;
  advanceJet(s,c,1.24);
  c.roll=0;
  advanceJet(s,c,1.6);
  assert.ok(s.bank>.34 && s.heading>0 && s.z<0);
  const a=jetFlight("city");
  const b=jetFlight("city");
  a.trim=4;b.trim=-2;
  advanceJet(a,c,4);advanceJet(b,c,4);
  assert.ok(a.climb>b.climb+2);
  const hold=jetFlight("departure");
  c.brakes=1;
  advanceJet(hold,c,.1);
  assert.ok(!hold.auto && hold.pedal>0);
});

test("lift breaks down at high alpha and gear, spoilers and air density affect performance",()=>{
  const clean=polar(.1,0,0,0,160);
  assert.ok(polar(.1,5,0,0,160).cl>clean.cl);
  assert.ok(polar(.1,0,1,0,160).cd>clean.cd);
  assert.ok(polar(.1,0,0,1,160).cl<clean.cl);
  assert.ok(polar(29*rad,0,0,0,160).cl<polar(14*rad,0,0,0,160).cl);
  assert.ok(atmosphere(6000).rho<atmosphere(0).rho*.6);
});

test("ground pass closes continuously and pitch falls over the observer, not in a tracking camera",()=>{
  const s=jetFlight("city");
  const eye={heading:0,x:0,height:2,z:-24};
  const pass=(time:number)=>propagation(overflight(s,time),eye,true);
  const inbound=pass(6),closest=pass(780/79),outbound=pass(14);
  assert.ok(inbound.doppler>1.15 && outbound.doppler<.88);
  assert.ok(closest.level>inbound.level && closest.level>outbound.level);
  assert.equal(propagation(s,eye,false).doppler,1);
  assert.ok(propagation(s,eye,false).pan<0);
  assert.ok(propagation(s,{...eye,heading:Math.PI},false).pan>0);
  for(let t=0;t<lap;t+=.17){
    const {x,z,height,speed}=overflight(s,t);
    overflight(s,t+lap);
    assert.ok(Math.hypot(x-s.x,z-s.z,height-s.height)<1e-6);
    overflight(s,t+.01);
    assert.ok(Math.abs(Math.hypot(x-s.x,z-s.z,height-s.height)*100-speed)<.01);
    assert.ok(height>100 && s.engines[0].n1<99);
  }
});

test("the decorative ice divide clears the base turn and glide path without flattening the lake skyline",()=>{
  const g=divide(),pos=g.attributes.position;
  assert.ok(g.index && g.index.count>pos.count);
  assert.ok(g.attributes.normal.array.every(Number.isFinite));
  let summit=0;
  for(let i=0;i<pos.count;i++){
    if(pos.getZ(i)<260)assert.ok(pos.getX(i)>5100);
    // The outer bank stays clear of both straight legs and the arc.
    const offset=Math.hypot(Math.max(0,pos.getX(i)-join),Math.max(0,pos.getZ(i)+turn))-turn;
    assert.ok(offset>520 && g.attributes.normal.getY(i)>0);
    if(Math.abs(pos.getZ(i)-1710)<100 && pos.getX(i)<3200)summit=Math.max(summit,pos.getY(i));
  }
  assert.ok(summit>950);
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const ray=new T.Raycaster(new T.Vector3(2420,143,0),new T.Vector3(-1,-.052,0).normalize(),0,3000);
  assert.equal(ray.intersectObject(mesh).length,0);
});

test("738 armed speed brake stays down through flare, deploys at idle and retracts with power",()=>{
  const s=jetFlight("final"),c=sticks();
  assert.equal(applyJetSwitch(s,"KeyZ",true),false);
  s.auto=false;
  assert.equal(speedBrakeAngle(s),leverGates.down);
  assert.ok(applyJetSwitch(s,"KeyZ",true));
  assert.equal(speedBrakeAngle(s),leverGates.armed);
  c.flareAssist=true;
  while(s.height>12 && s.elapsed<45)advanceJet(s,c,.05);
  s.throttle=0;
  while(s.height>0 && s.elapsed<55){
    assert.equal(s.spoiler,false);
    assert.equal(s.spoilers,0);
    advanceJet(s,c,.02);
  }
  assert.equal(s.failed,"");
  assert.ok(s.touchdown>100 && s.touchdown<340);
  assert.equal(s.spoiler,true);
  assert.equal(s.speedBrakeMode,"automatic");
  advanceJet(s,c,2);
  assert.ok(spoilerMix(s).ground>.98 && Math.abs(speedBrakeAngle(s)-leverGates.up)<.01);
  s.throttle=.24;
  advanceJet(s,c,2);
  assert.equal(s.spoiler,false);
  assert.ok(s.spoilers<.01);
  assert.equal(s.speedBrakeMode,"manual");
});

test("738 speed brake arming respects the flight stop, go-around and wheel spin-up",()=>{
  assert.equal(applyJetSwitch(jetFlight("runway"),"KeyZ",true),false);
  const s=jetFlight("final");
  s.auto=false;
  assert.ok(applyJetSwitch(s,"KeyZ",true));
  assert.ok(applyJetSwitch(s,"KeyZ"));
  assert.equal(s.speedBrakeMode,"manual");
  assert.ok(!applyJetSwitch(s,"KeyZ",true));
  advanceJet(s,sticks(),2);
  assert.ok(Math.abs(speedBrakeAngle(s)-leverGates.flight)<.01);
  for(const which of ["goAround","slow","power","gear"]){
    const jet=jetFlight("final");
    jet.auto=false;
    assert.ok(applyJetSwitch(jet,"KeyZ",true));
    if(which==="goAround")assert.ok(beginGoAround(jet));
    else {
      jet.x=-231;
      jet.height=.01;
      jet.speed=(which==="slow" ? 59:134)/knots;
      jet.throttle=which==="power" ? .18:0;
      if(which==="gear")jet.gear=0;
      advanceJet(jet,sticks(),.02);
      assert.equal(jet.height,0);
    }
    assert.ok(!jet.spoiler && jet.spoilers===0);
    if(which==="power"){
      jet.throttle=0;
      advanceJet(jet,sticks(),.15);
      assert.ok(jet.spoiler && jet.spoilers>0);
    }else assert.equal(jet.speedBrakeMode,"manual");
  }
});

test("spoilers limit their travel in the air and stow progressively while the gear moves",()=>{
  const jet=jetFlight("city"),clean=jetFlight("city"),ground=jetFlight("runway");
  const controls=sticks();
  jet.spoiler=ground.spoiler=true;
  for(const s of [jet,clean,ground])advanceJet(s,controls,2);
  assert.ok(jet.spoilers>.47 && jet.spoilers<=.48 && ground.spoilers>.99);
  assert.ok(jet.climb<clean.climb && !jet.failed);
  jet.gearDown=true;
  jet.spoiler=false;
  advanceJet(jet,controls,.1);
  assert.ok(jet.spoilers>.3 && jet.spoilers<.47);
  advanceJet(jet,controls,2);
  assert.ok(jet.gear>0 && jet.gear<1 && jet.spoilers<.002);
});

test("the 738 roll mixer unloads the low wing and restores lift as the opposite panels close",()=>{
  function roll(input:number,speedBrake=false){
    const s=jetFlight("final"),c=sticks();
    s.auto=false;s.spoiler=speedBrake;
    advanceJet(s,c,1.1);
    c.roll=input;
    advanceJet(s,c,.7);
    return s;
  }
  const level=roll(0),right=roll(.34),left=roll(-.34);
  assert.ok(right.load<level.load && right.ias<level.ias);
  assert.ok(right.rightWing.bend<right.leftWing.bend);
  assert.equal(right.rightWing.bend,left.leftWing.bend);
  assert.equal(right.rollRate,-left.rollRate);
  assert.equal(jetAlert(right),undefined);
  const extended=roll(.34,true),straight=roll(0,true);
  const panels=spoilerMix(extended);
  assert.ok(panels.right>extended.spoilers && panels.left<extended.spoilers && !panels.ground);
  assert.ok(extended.rollRate>right.rollRate && extended.rollRate<roll(1,true).rollRate);
  assert.ok(Math.abs(extended.load-straight.load)<.001);
  assert.equal(jetAlert(extended),"Stow speed brakes");
  extended.spoiler=false;
  advanceJet(extended,sticks(),.1);
  assert.equal(jetAlert(extended),"Stow speed brakes");
  advanceJet(extended,sticks(),1.2);
  assert.equal(jetAlert(extended),undefined);
});

test("lifting off during reverse clears the switch and lets the reverser doors stow progressively",()=>{
  const s=jetFlight("runway"), c=sticks();
  s.brake=false;
  s.throttle=1;
  advanceJet(s,c,26);
  assert.ok(s.ias>150 && !s.height && !s.failed);
  s.throttle=0;
  advanceJet(s,c,.3);
  s.reverse=true;
  c.pitch=.95;
  for(let i=0;i<480 && !s.height;i++)advanceJet(s,c,1/120);
  assert.ok(s.height>0 && !s.failed);
  assert.equal(s.reverse,false);
  assert.equal(s.throttle,0);
  assert.ok(s.engines.every(e=>e.reverse>.8));
  const door=s.engines[0].reverse;
  advanceJet(s,c,.1);
  assert.ok(s.engines[0].reverse<door && s.engines[0].reverse>0);
  c.throttle=1;
  advanceJet(s,c,1.1);
  assert.ok(s.throttle>.3 && s.height>0);
  assert.ok(s.engines.every(e=>e.reverse===0));
});

test("a stale reverse request cannot deploy on touchdown",()=>{
  const s=jetFlight("final"), c=sticks();
  s.auto=false;
  s.height=.02;
  s.x=-320;
  s.climb=-1;
  s.reverse=true;
  advanceJet(s,c,.5);
  assert.equal(s.height,0);
  assert.equal(s.failed,"");
  assert.equal(s.reverse,false);
  assert.ok(s.engines.every(e=>e.reverse===0));
  s.reverse=true;
  advanceJet(s,c,1.5);
  assert.ok(s.reverse && s.engines.every(e=>e.reverse===1));
});

test("final approach, reverser interlock, rejected gear-up landings and runway excursions",()=>{
  const c=sticks(),s=jetFlight("final");
  advanceJet(s,c,68);
  assert.equal(s.failed,"");
  assert.equal(s.leg,"Arrived");
  assert.ok(s.touchdown>0 && s.touchdown<450 && s.height===0);
  const airborne=jetFlight("city");
  airborne.reverse=true;
  advanceJet(airborne,c,2);
  assert.equal(airborne.engines[0].reverse,0);
  assert.equal(airborne.reverse,false);
  const gear=jetFlight("final");
  gear.auto=false;gear.gear=0;gear.gearDown=false;gear.height=1;gear.x=-320;
  advanceJet(gear,c,1);
  assert.equal(gear.failed,"Gear up landing");
  const off=jetFlight("runway");
  off.z=strip.halfWidth;
  advanceJet(off,c,.01);
  assert.equal(off.failed,"");
  assert.equal(off.grass,0);
  off.z=pavedHalfWidth;
  advanceJet(off,c,.01);
  assert.equal(off.grass,.44);
});

function singleEngineRoll(off:number,yaw=0,grip=1) {
  const hangar=jetFlight();
  hangar.engines[off].enabled=false;
  const s=jetFlight("runway",hangar);
  s.brake=false;
  s.throttle=1;
  advanceJet(s,{...sticks(),yaw},12,grip);
  return s;
}

test("unequal forward thrust turns the rolling jet toward the stopped engine",()=>{
  for(const grip of [1,.68]){
    const leftOut=singleEngineRoll(0,0,grip),rightOut=singleEngineRoll(1,0,grip);
    assert.ok(!leftOut.failed && !rightOut.failed);
    assert.equal(leftOut.heading,-rightOut.heading);
    assert.equal(leftOut.z,-rightOut.z);
    assert.equal(leftOut.groundRoll,rightOut.groundRoll);
    assert.ok(leftOut.heading< -3*rad && leftOut.heading> -7*rad);
    assert.ok(leftOut.z>3 && leftOut.z<5);
    assert.ok(leftOut.speed*knots>30 && leftOut.speed*knots<34);
    for(const side of [0,1]){
      const corrected=singleEngineRoll(side,side ? -.065:.065,grip);
      assert.ok(!corrected.failed && Math.abs(corrected.heading)<.5*rad);
      assert.ok(Math.abs(corrected.z)<.4);
    }
  }
  const matched=jetFlight("runway");
  matched.brake=false;
  matched.throttle=1;
  advanceJet(matched,sticks(),12);
  assert.equal(matched.heading,0);
  assert.equal(matched.z,0);
});

test("asymmetric thrust respects parking, reverse and wheel braking to a stop",()=>{
  for(const side of [0,1]){
    const s=jetFlight("runway"),c=sticks();
    s.engines[side].enabled=false;
    s.throttle=1;
    advanceJet(s,c,6);
    assert.ok(s.engines[1-side].thrust>100000);
    assert.equal(s.speed,0);
    assert.equal(s.heading,0);
    s.brake=false;
    advanceJet(s,c,7);
    const sign=side ? 1:-1;
    assert.ok(sign*s.yawRate>0);
    s.reverse=true;
    advanceJet(s,c,4);
    assert.ok(s.engines[1-side].thrust<0);
    assert.ok(sign*s.yawRate<0);
    c.brakes=1;
    advanceJet(s,c,8,.68);
    assert.ok(!s.failed);
    assert.equal(s.speed,0);
    assert.equal(s.yawRate,0);
    const stopped=s.heading;
    advanceJet(s,c,2,.68);
    assert.equal(s.heading,stopped);
  }
});

test("jet tires share runway grip between steering and brakes in either turn",()=>{
  for(const yaw of [-1,1]){
    function turn(kts:number,brakes:number,grip:number,spoilers=0) {
      const s=jetFlight("runway");
      s.brake=false;
      s.speed=kts/knots;
      s.pedal=brakes;
      s.spoiler=!!spoilers;
      s.spoilers=spoilers;
      s.rudder=yaw;
      s.steer=.584*yaw/(1+(s.speed/9)**2);
      s.yawRate=s.speed*Math.tan(s.steer)/15.6;
      const speed=s.speed;
      const cl=polar(0,s.flapAngle,s.gear,spoilers,0,0,s.speed/atmosphere(0).sound).cl;
      const load=Math.max(0,Math.min(gravity,gravity-.5*atmosphere(0).rho*speed**2*area*cl/(emptyLoaded+s.fuel)));
      advanceJet(s,{...sticks(),yaw,rudderHeld:true,brakes},1/120,grip);
      assert.equal(Math.sign(s.yawRate),yaw);
      const lateral=speed*Math.abs(s.yawRate);
      assert.ok(Math.hypot(lateral,load*.423*brakes*grip)<=load*.45*grip+1e-9);
      return lateral;
    }
    // Slow taxiing and gentle inputs still follow the wheels.
    assert.equal(turn(10,1,.74),turn(10,0,1));
    const free=turn(60,0,1), dry=turn(60,1,1), wet=turn(60,1,.74);
    assert.ok(free>dry && dry>wet && wet>0);
    assert.ok(Math.abs(wet/dry-.74)<1e-8);
    const partial=turn(60,.6,.74);
    assert.ok(partial>wet && partial<free);
    assert.ok(turn(100,1,.74,1)>turn(100,1,.74));
    assert.ok(turn(100,0,.74)<turn(100,0,1));
  }
});

test("braking a turning jet to rest ends yaw and leaves the heading fixed",()=>{
  for(const grip of [1,.74]) for(const dt of [1/120,1/30,.1]){
    const s=jetFlight("runway"),c={...sticks(),brakes:1,yaw:1,rudderHeld:true};
    s.brake=false;
    s.speed=10/knots;
    while(s.speed>0 && s.elapsed<10) advanceJet(s,c,dt,grip);
    assert.ok(s.heading>0 && !s.failed);
    assert.equal(s.speed,0);
    assert.equal(s.yawRate,0);
    const heading=s.heading;
    advanceJet(s,{...c,yaw:-1},1,grip);
    assert.equal(s.heading,heading);
    assert.ok(s.steer<0);
  }
});

test("a wet runway leaves the airborne jet controls unchanged",()=>{
  const dry=jetFlight("city"),wet=jetFlight("city");
  const c={...sticks(),yaw:.8,roll:.5,brakes:1,rudderHeld:true};
  advanceJet(dry,c,2);
  advanceJet(wet,c,2,.74);
  assert.deepEqual(dry,wet);
});

test("jet pedals apply progressive braking and rudder separately from parking and roll",()=>{
  const s=jetFlight("runway"),c={...sticks(),roll:.8,yaw:-.4,brakes:.35};
  s.brake=false;
  advanceJet(s,c,2);
  assert.ok(Math.abs(s.rudder+.4)<.001 && Math.abs(s.pedal-.35)<.001);
  assert.ok(s.aileron>.79 && !s.brake);
  c.yaw=c.brakes=0;
  advanceJet(s,c,2);
  assert.ok(s.rudder>.79 && s.pedal<.001);
  s.brake=true;
  advanceJet(s,c,2);
  assert.ok(s.pedal>.999);
  const approach=jetFlight("final");
  advanceJet(approach,{...sticks(),brakes:.1},.1);
  assert.equal(approach.auto,false);
});
