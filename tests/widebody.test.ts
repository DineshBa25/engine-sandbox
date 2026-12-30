import assert from "node:assert/strict";
import {test} from "node:test";
import {airportIsland,bay,bayPaved,bayPoint,e4,taxiExits} from "../src/aircraft/gannet";
import {pivot} from "../src/aircraft/widebody/taxiPath";
import {Circuit,guidedHeight} from "../src/aircraft/widebody/circuit";
import {inspectionPower} from "../src/aircraft/widebody/inspection";
import {exposure,fanDrive,intake,rotor} from "../src/aircraft/widebody/intake";
import {flashState,signalLights} from "../src/aircraft/widebody/signals";
import {forwardLenses,forwardPower} from "../src/aircraft/widebody/forwardLights";
import {gearCues,gearSource} from "../src/aircraft/widebody/gearSound";
import {gustLoads,rollMoment,wingLoad} from "../src/aircraft/widebody/wingLoad";
import {engineField,engineFlow,intakeFlow,mixingNoise,reversePressure} from "../src/aircraft/widebody/engineSound";
import {exhaustStream} from "../src/aircraft/widebody/exhaust";
import {cabinTransmission,floorVibration,panePath} from "../src/aircraft/widebody/cabinSound";
import {EngineSample,WheelSample} from "../src/aircraft/widebody/soundHistory";
import {trailLength} from "../src/aircraft/widebody/turf";
import {AxleStrikes} from "../src/aircraft/widebody/touchdownSound";
import {Flyby} from "../src/aircraft/widebody/flyby";
import {strakeWake} from "../src/aircraft/widebody/strakeWake";
import {strake} from "../src/aircraft/widebody/cowl";
import {flapSlot} from "../src/aircraft/widebody/flapProfile";
import {edgeField,flapField,flapMotion,slotField} from "../src/aircraft/widebody/flapSound";
import {railStations,slatSlot} from "../src/aircraft/widebody/slats";
import {slatField} from "../src/aircraft/widebody/slatSound";
import {spoilerRams,spoilerStroke} from "../src/aircraft/widebody/spoilerDrive";
import {SpoilerFlow,spoilerWake} from "../src/aircraft/widebody/spoilerSound";
import {aileronEdges,AileronFlow} from "../src/aircraft/widebody/aileronSound";
import {TailMotion,elevatorField} from "../src/aircraft/widebody/tailSound";
import {bladesPerFan,combinationTones,fanHz,fanRadius,flightInlet,groundIngestion,inletTones,
  lastStageBlades,outletTones,tipMach,turbineTones} from "../src/aircraft/widebody/fan";
import {inletCloud} from "../src/aircraft/widebody/moisture";
import {Core,fanTarget} from "../src/aircraft/widebody/core";
import {fuelLoads,fuelRate} from "../src/aircraft/widebody/fuel";
import {nozzleStation,plugEnd,pylonPose,rotorStation} from "../src/aircraft/widebody/pylon";
import {gearMotion,landingGear} from "../src/aircraft/widebody/landingGear";
import {setParkedWheel} from "../src/aircraft/widebody/wheel";
import {bodyStay} from "../src/aircraft/widebody/dragstay";
import {wheelWells} from "../src/aircraft/widebody/bays";
import {belly} from "../src/aircraft/widebody/airframe";
import {readings,relative} from "../src/aircraft/widebody/instruments";
import {guidance} from "../src/aircraft/widebody/docking";
import {b3,bodyGear,bodyJournal,engines,length,mainTrunnion,noseGear,parkingNose,span,trucks,wingTrack} from "../src/aircraft/widebody/dimensions";
import {HighLift,droop,fullFlap} from "../src/aircraft/widebody/highLift";
import {pumpSpeed,pumpLevel} from "../src/aircraft/widebody/hydraulics";
import {flightSurfaces} from "../src/aircraft/widebody/surfaces";
import {driveGeometry,rollerHeight,rollerRadius,rollerStations,wheelTurn} from "../src/aircraft/widebody/flapLinkage";
import {ailerons,hingeAxis} from "../src/aircraft/widebody/ailerons";
import {flapHinge,flapSpans,flapTracks,fowler,lastRib,outboardSpoilerLimit,rearPin,section,skin as wingSkin,spoilerPanels,trackDrop,travelScale,WingBend} from "../src/aircraft/widebody/wingPlan";

import {BufferAttribute,Group,Matrix4,Mesh,MeshBasicMaterial,PerspectiveCamera,Vector3} from "three";
import {forebody,skin} from "../src/aircraft/widebody/nose";
import {Windshield} from "../src/aircraft/widebody/windshield";
import {tailCone} from "../src/aircraft/widebody/tailCone";
import {cameraPods,exteriorViews} from "../src/aircraft/widebody/externalCameras";
import {exteriorEye} from "../src/aircraft/widebody/clearance";
import {exhaust,reverseAssembly} from "../src/aircraft/widebody/reverser";
import {model} from "../src/city/harbor/model";

test("380 slat gaps taper with the wing and drive the wind sound through reversal",()=>{
  assert.equal(railStations.length,12);
  for(const z of railStations){
    const [,lead,end]=section(z),slot=slatSlot(z);
    assert.ok(slot.closed>0 && slot.closed<.016);
    const relative=slot.full/(end-lead);
    assert.ok(relative>.02 && relative<.03);
    const widths=Array.from({length:24},(_,i)=>slot.gap(i/23));
    for(let i=22;i>=0;i--){
      assert.ok(widths[i]<widths[i+1]);
      assert.equal(widths[i],slot.gap(i/23));
    }
  }
  const field=(f:number)=>slatField(1,1.8,f);
  const clean=field(0),takeoff=field(20/23),full=field(1);
  assert.equal(clean.opening,0);
  assert.equal(clean.width,0);
  assert.ok(full.width>takeoff.width && takeoff.width>0);
  assert.ok(takeoff.opening>0 && takeoff.opening<1);
  assert.ok(Math.abs(full.opening-1)<1e-6);
  assert.deepEqual(field(20/23),takeoff);
});

test("380 slat sound follows the curved racks, wing flex, camera orientation and flyby",()=>{
  const eye={x:28.46,y:10.62,z:-17.23,rightX:.571,rightZ:-.821};
  const near=slatField(-1,0,1,eye),far=slatField(1,0,1,eye);
  assert.ok(near.level>2*far.level);
  assert.ok(near.pan>0 && far.pan<0);
  assert.equal(slatField(-1,0,1,{...eye,rightX:-eye.rightX,rightZ:-eye.rightZ}).pan,-near.pan);
  assert.notEqual(slatField(-1,0,0,eye).level,near.level);
  assert.ok(slatField(-1,2,1,eye).level>near.level);
  const pass=(x:number)=>slatField(-1,2,1,{...eye,x,velocity:{x:-71,y:0,z:0}}).pitch;
  assert.ok(pass(-90)>1 && pass(120)<1);
});

test("380 flap sound follows actual rolling distance, direction and the listener on each wing",()=>{
  const first=flapMotion(0,1,1),last=flapMotion(32,33,1),reverse=flapMotion(33,32,1);
  assert.ok(first.roll>4*last.roll && first.shaft>last.shaft && last.shaft>last.roll);
  assert.equal(reverse.roll,last.roll);
  assert.deepEqual([first.sign,last.sign,reverse.sign],[1,1,-1]);
  for(const m of [flapMotion(8,8,.1),flapMotion(0,33,0)])assert.deepEqual([m.roll,m.shaft,m.sign],[0,0,0]);
  const observer={x:44,y:9,z:0,rightX:0,rightZ:-1};
  const left=flapField(1,1,first.stroke,observer),right=flapField(-1,1,first.stroke,observer);
  assert.equal(left.level,right.level);
  assert.equal(left.pan,-right.pan);
  assert.ok(right.pan>0 && right.pan<1);
  observer.z=-10;
  const near=flapField(-1,1,first.stroke,observer);
  assert.ok(near.level>2*flapField(1,1,first.stroke,observer).level);
  assert.notEqual(near.level,flapField(-1,1,last.stroke,observer).level);
  assert.ok(flapField(-1,3,first.stroke,observer).level>near.level);
  const pass=(x:number)=>flapField(-1,1,first.stroke,{...observer,x,velocity:{x:-70,y:0,z:0}});
  assert.ok(pass(-120).pitch>1 && pass(130).pitch<1);
  const above=flapField(-1,1,first.stroke,{...observer,rightZ:0,rightY:1});
  assert.ok(above.pan<0 && above.pitch===1);
});

test("380 flap wind follows the deployed side edge and unloads under the local roll spoiler",()=>{
  const {controls}=new Circuit();
  const ear={x:45.4,y:8,z:-26,rightX:1,rightZ:0};
  const stowed=edgeField(-1,controls,0,ear),full=edgeField(-1,controls,1,ear);
  assert.equal(stowed.level,0);
  assert.ok(full.front.pan<0 && full.aft.pan>0);
  assert.ok(full.aft.pan>stowed.aft.pan);
  assert.ok(full.aft.gain>4*edgeField(1,controls,1,ear).aft.gain);
  controls.flex=2;
  const raised=edgeField(-1,controls,1,ear);
  assert.ok(raised.aft.range<full.aft.range && raised.level>full.level);
  controls.roll=1;
  for(let i=0;i<80;i++)controls.moveSpoilers(0,.01);
  assert.ok(edgeField(-1,controls,1,ear).level<raised.level);
  assert.equal(edgeField(1,controls,1,ear).level,raised.level);
  const pitch=(x:number)=>edgeField(1,controls,1,{...ear,x,velocity:{x:-71,y:0,z:0}}).front.pitch;
  assert.ok(pitch(-120)>1 && pitch(130)<1);
});

test("380 flap slots clear the lip, retrace the stroke and feed the local wind sound",()=>{
  for(const [a,b] of flapSpans)for(const z of [a,(a+b)*.5,b]){
    const rib=section(z),slot=flapSlot(rib),chord=rib[2]-rib[1];
    assert.ok(slot.closed>0 && slot.closed<.025);
    assert.ok(slot.full>.012*chord && slot.full<.015*chord);
    const gaps=Array.from({length:34},(_,i)=>slot.gap(i/33));
    for(let i=33;i>=0;i--){
      assert.ok(gaps[i]>=slot.closed && gaps[i]<=slot.full);
      assert.equal(slot.gap(i/33),gaps[i]);
    }
  }
  const {controls}=new Circuit();
  const ear={x:43,y:8,z:-16,rightX:0,rightZ:1};
  const hear=(side:number,f=1)=>slotField(side,controls,f,ear);
  const full=hear(-1),other=hear(1);
  assert.equal(hear(-1,0).level,0);
  assert.ok(hear(-1,.5).width<full.width && full.level>other.level);
  controls.flex=2;
  const lifted=hear(-1),far=hear(1);
  assert.ok(lifted.level>full.level);
  controls.roll=1;
  controls.moveSpoilers(0,1);
  assert.ok(hear(-1).level<lifted.level);
  assert.deepEqual(hear(1),far);
});

test("380 flap drive sound follows the crank turning faster near FULL while roller speed falls",()=>{
  const middle=flapMotion(19,20,1),late=flapMotion(32,33,1),reverse=flapMotion(33,32,1);
  assert.ok(late.shaft>middle.shaft && late.roll<middle.roll);
  assert.equal(reverse.shaft,late.shaft);
  assert.ok(late.wheel<reverse.wheel && reverse.wheel<middle.wheel);
  assert.equal(flapMotion(31,32,1).wheel,reverse.wheel);
  assert.equal(flapMotion(19,20,1).shaft,middle.shaft);
});

test("380 gear sound follows interlocked door and leg travel, including mid-stroke reversals",()=>{
  const sample=(a:number,b:number,wing=false,dt=.1)=>gearCues(gearMotion(a),gearMotion(b),dt,wing);
  assert.ok(sample(1,.993).strike>0);
  assert.equal(sample(1,.993,true).strike,0);
  assert.equal(sample(.81,.8,true).exposed,1);
  assert.ok(sample(.81,.8).exposed<1);
  assert.ok(sample(.678,.669,true).doorRate>0);
  for(const wing of [false,true]){
    assert.equal(sample(.5,.51,wing).strike,0);
    assert.equal(sample(.51,.5,wing).strike,0);
    assert.ok(sample(.15,.14,wing).strike>0);
    assert.equal(sample(.14,.13,wing).strike,0);
    assert.ok(sample(.007,0,wing).strike>0);
    assert.equal(sample(0,0,wing).strike,0);
    assert.equal(sample(0,1,wing,5).strike,0);
  }
});

test("380 body centre doors seat only at their own stops, including after reversing the lever",()=>{
  const sample=(a:number,b:number,dt=.1)=>gearCues(gearMotion(a),gearMotion(b),dt,false,true);
  const outside=gearCues(gearMotion(.82),gearMotion(.81),.1,true);
  assert.equal(outside.centreRate+outside.fairingRate,0);
  const moving=sample(.82,.81);
  assert.ok(moving.centreRate>0 && !moving.doorRate && !moving.seat);
  assert.equal(sample(.81,.82).centreRate,moving.centreRate);
  assert.equal(sample(.81,.82).seat,false);
  assert.equal(sample(.78,.77).seat,true);
  assert.equal(sample(.77,.76).seat,false);
  assert.equal(sample(.91,.92).seat,true);
  assert.equal(sample(.78,.77,0).seat,false);
  assert.equal(sample(.77,.77).centreRate,0);
  assert.ok(sample(.25,.24).fairingRate>0 && sample(.25,.24).centreRate===0);
});

test("380 gear audio follows five folding legs and samples delayed door movement in Flyby",()=>{
  const open=gearMotion(1),up=gearMotion(0);
  const down=trucks.map(t=>gearSource(t,open)),stowed=trucks.map(t=>gearSource(t,up));
  assert.equal(new Set(down.map(p=>p.z)).size,5);
  assert.ok(stowed[0].x<down[0].x);
  for(const [i,{x,z}] of trucks.entries()){
    assert.equal(down[i].z,z);
    assert.ok(stowed[i].y>down[i].y);
    if(Math.abs(z)>4)assert.ok(Math.abs(stowed[i].z)<Math.abs(z));
    else if(z)assert.ok(stowed[i].x>x);
  }
  const s=new Circuit(),data=new WheelSample();
  s.practice(true);s.manual!.select(s,"KeyG");
  s.step(4.5);
  assert.ok(gearMotion(s.gear).wingDoor>0);
  s.soundHistory.wheels(s,.5,data);
  assert.equal(gearMotion(data.gear).wingDoor,0);
  assert.ok(Math.abs(data.gear-(1-4/13))<1e-5);
  assert.ok(data.airspeed>0);
});

test("380 pushback uses red beacons and only the airborne wingtips give a second flash",()=>{
  const s=new Circuit();
  const dark={beacon:0,wing:0,tail:0},red={...dark,beacon:1};
  assert.deepEqual(flashState(s,0),dark);
  s.phase="push";
  assert.deepEqual(flashState(s,.03),red);
  s.practice(true);
  assert.deepEqual(flashState(s,.03),{beacon:1,wing:1,tail:1});
  assert.deepEqual(flashState(s,.21),dark);
  assert.deepEqual(flashState(s,.25),{...dark,wing:1});
  assert.deepEqual(flashState(s,.5),dark);
  s.height=0;
  assert.deepEqual(flashState(s,1.15),red);
  assert.deepEqual(flashState(s,1.37),dark);
});

test("380 intake shadow normals face forward at the lip and inward in the barrel",()=>{
  const b=model();
  intake(b,[0,0,0]);
  const {position:p,normal:n}=b.finish().attributes;
  let lip=0,duct=0;
  for(let i=0;i<p.count;i++){
    if(Math.abs(p.getX(i))<1e-5){
      lip++;
      assert.ok(n.getX(i)<-.9);
    }
    if(Math.abs(p.getX(i)-.305)<1e-5){
      duct++;
      assert.ok(p.getY(i)*n.getY(i)+p.getZ(i)*n.getZ(i)<0);
    }
  }
  assert.ok(lip>=48 && duct>=48);
});

test("380 inspection switch is independent of automatic fin lighting and gear position",()=>{
  const s=new Circuit();
  assert.deepEqual(inspectionPower(s,1),{scan:0,logo:1});
  s.practice(true);
  s.gear=0;
  assert.deepEqual(inspectionPower(s,.65),{scan:.65,logo:.65});
  s.wingLights="Off";
  assert.deepEqual(inspectionPower(s,1),{scan:0,logo:1});
  s.highLift.preset(0);
  s.gear=1;
  assert.deepEqual(inspectionPower(s,1),{scan:0,logo:0});
  s.wingLights="On";
  assert.deepEqual(inspectionPower(s,0),{scan:1,logo:0});
  s.practice();
  assert.deepEqual(inspectionPower(s,0),{scan:0,logo:0});
});

test("380 wing lights stay fixed as the five nose lamps switch off at gear unlock",()=>{
  const s=new Circuit();
  const lamps=()=>forwardPower(s).toArray();
  assert.deepEqual(lamps(),[0,0,0,0]);
  s.practice();
  assert.deepEqual(lamps(),[0,1,0,1]);
  s.manual!.throttle=1;
  assert.deepEqual(lamps(),[1,1,1,1]);
  s.height=20;s.climbRate=5;
  s.gearState.advance(s,.02,0,80,5);
  assert.deepEqual(lamps(),[1,1,1,0]);
  s.gear=.99;
  assert.deepEqual(lamps(),[1,0,0,0]);
  s.practice(true);
  assert.deepEqual(lamps(),[1,0,0,0]);
  const count=[0,0,0,0];
  forwardLenses((group,[x,y,z])=>{
    count[group-6]++;
    if(group<8)assert.ok(Math.abs(z)>3.8 && Math.abs(z)<4.95 && y>4 && x>21);
    else assert.ok(x<noseGear && y<2.2 && Math.abs(z)<.4);
  });
  assert.deepEqual(count,[4,2,3,2]);
});

test("380 fans clear the barrel, merge highlights per engine and recover blade position on pause",()=>{
  const pair=rotor(),pivots=[new Group(),new Group()];
  const [left,right]=pivots.map(p=>fanDrive(p,pair));
  const {position:p,fanBlade}=pair.still.attributes;
  let tips=0,atTip=false,noses=0;
  for(let i=0;i<p.count;i++)if(fanBlade.getX(i)){
    const r=Math.hypot(p.getY(i),p.getZ(i));
    const x=rotorStation+p.getX(i);
    assert.ok(x>.824 && x<1.325 && r<1.494*Math.cos(Math.PI/48));
    const rim=Math.abs(r-fanRadius)<1e-5;
    if(fanBlade.getX(i)>.99){
      // The presampled sweep belongs only to the two sides of the nose.
      // It must not repeat on the blade behind it or the rear disc.
      const azimuth=Math.atan2(p.getY(i),p.getZ(i))-fanBlade.getY(i);
      assert.ok(Math.abs(Math.sin(azimuth*bladesPerFan/2))<.0003);
      if(rim)noses++;
    }
    if(rim && !atTip && x<rotorStation)tips++;
    atTip=rim;
  }
  assert.equal(tips,bladesPerFan);
  assert.equal(noses,2*bladesPerFan);
  for(const g of [pair.still,pair.fast]){
    g.computeBoundingBox();
    assert.equal(g.boundingBox!.min.x,Math.fround(-.705));
  }
  const active=(p:Group)=>p.children.filter(c=>c.visible).map(c=>(c as Mesh).geometry);
  left(.46,21);right(1.47,5);
  assert.deepEqual(active(pivots[0]),[pair.fast]);
  assert.deepEqual(active(pivots[1]),[pair.still]);
  const idle=exposure(21),power=exposure(93);
  assert.ok(idle.sweep<Math.PI*.2 && idle.blade>.99);
  assert.ok(idle.contrast>.1 && idle.contrast<.2 && power.contrast<.001);
  assert.ok(power.sweep>2 && power.sweep<Math.PI);
  assert.equal(exposure(0).sweep,0);
  assert.equal(exposure(0).turbine,0);
  assert.ok(exposure(5).turbine>.99 && exposure(5).blade<.3);
  // Frozen airport geometry must keep the spinner's original paint coordinates.
  const parked=pair.still.clone().rotateY(.5).translate(36,5,-12);
  for(let i=0;i<p.count;i++){
    const coords=parked.attributes.fanBlade;
    assert.ok(Math.abs(coords.getZ(i)*fanRadius-p.getY(i))<.00003);
    assert.ok(Math.abs(coords.getW(i)*fanRadius-p.getZ(i))<.00003);
  }
  left(.46,0);
  assert.deepEqual(active(pivots[0]),[pair.still]);
  assert.equal(pivots[0].rotation.x,.46);
});

test("380 rear turbine clears the stationary exhaust case at every shaft angle",()=>{
  const {still,fast}=rotor();
  for(const g of [still,fast]){
    const {position:p,normal:n,fanBlade}=g.attributes;
    let edges=0,annulus=0;
    for(let i=0;i<p.count;i++)if(fanBlade.getY(i)<-.5){
      const r=Math.hypot(p.getY(i),p.getZ(i)),x=p.getX(i)+rotorStation;
      assert.ok(x>5.2 && x<5.55 && r>.453+(x-5.2)*.017/.58 && r<.733*Math.cos(Math.PI/48));
      assert.ok(n.getX(i)>0,"aft face must be visible through the struts");
      if(x<5.3)annulus++;
      if(r>.72 && x>5.48)edges++;
    }
    assert.ok(annulus>0);
    assert.equal(edges,g===still ? lastStageBlades:0);
  }
  const shell=model();
  exhaust(shell,[0,0,0],model());
  const g=shell.finish();
  g.computeBoundingBox();
  assert.ok(Math.abs(g.boundingBox!.max.x-5.36-2.19)<.00001);
  assert.ok(plugEnd-nozzleStation>1.4);
});

test("Trent fan orders stay tied to N1 and differ between the four inlets",()=>{
  assert.equal(fanHz(100)*bladesPerFan,1160);
  assert.ok(tipMach(55,63,0)<.9 && tipMach(93,63,0)>1.25);
  assert.ok(tipMach(69,115,9000)>1 && tipMach(69,115,0)<1);
  const spectra=engines.map((_,i)=>combinationTones(i));
  for(const [i,spectrum] of spectra.entries()){
    assert.deepEqual(spectrum,combinationTones(i));
    assert.equal(spectrum.real[0],0);
    assert.equal(spectrum.imag.length,bladesPerFan);
    for(const other of spectra.slice(0,i))assert.notDeepEqual(spectrum,other);
    const forward=inletTones(i);
    const orders=Array.from(forward.real,(x,j)=>Math.hypot(x,forward.imag[j]));
    assert.equal(orders.indexOf(Math.max(...orders)),bladesPerFan);
    assert.ok(orders[23]>.1 && orders[25]>.1 && orders[12]===0);
    assert.notDeepEqual(forward,inletTones((i+1)%4));
    const aft=outletTones(i);
    const amplitudes=Array.from(aft.real,(x,j)=>Math.hypot(x,aft.imag[j]));
    const peak=amplitudes.indexOf(Math.max(...amplitudes));
    assert.equal(peak,2*bladesPerFan);
    assert.ok(Math.abs(peak*fanHz(21)-487.2)<1e-6);
    const lp=turbineTones(i);
    const rear=Array.from(lp.real,(x,j)=>Math.hypot(x,lp.imag[j]));
    assert.equal(rear.indexOf(Math.max(...rear)),lastStageBlades);
    assert.notDeepEqual(lp,turbineTones((i+1)%4));
  }
});

test("380 LP turbine follows the hot core through reverse, throttle changes and coast",()=>{
  const engine=new Core();
  engine.steady(55);
  const ahead=engineFlow(engine,55,0),reverse=engineFlow(engine,55,1);
  assert.ok(reverse.jet<ahead.jet && reverse.turbine===ahead.turbine);
  engine.steady(63);
  const rising=engineFlow(engine,55,0);
  engine.steady(47);
  const falling=engineFlow(engine,55,0);
  assert.ok(rising.turbine>ahead.turbine && ahead.turbine>falling.turbine);
  engine.step(.1,55,0);
  const coast=engineFlow(engine,55,0);
  assert.ok(coast.turbine>0 && coast.turbine<falling.turbine);
  assert.equal(engineFlow(engine,0,0).turbine,0);
});

test("380 exhaust heat and mixing follow the individual cores, free stream and bypass doors",()=>{
  const f=new Circuit(),sample=new EngineSample();
  const stream=(i:number)=>{
    sample.capture(f,i);
    return exhaustStream(sample,sample.n1,sample.reverse,sample.airspeed);
  };
  const pressure=()=>mixingNoise(sample.capture(f,2)).pressure;
  assert.equal(pressure(),0);
  f.n1[2]=55;f.cores[2].steady(55);
  const forward=stream(2),initial=pressure();
  assert.ok(forward.heat>0 && stream(1).heat===0 && initial>0);
  f.controls.reversers=1;
  const reverse=stream(2);
  assert.equal(reverse.primary,forward.primary);
  assert.equal(reverse.heat,forward.heat);
  assert.equal(reverse.bypass,0);
  assert.ok(pressure()>0 && pressure()<initial);
  f.controls.reversers=0;
  f.speed=70;
  assert.ok(pressure()<initial);
  f.speed=0;
  f.n1[2]=93;f.cores[2].steady(93);
  assert.ok(stream(2).heat>forward.heat && pressure()>initial);
  f.n1[2]=f.cores[2].step(.05,f.n1[2],0);
  assert.ok(stream(2).heat>0 && stream(2).primary===0);
  f.cores[2].step(35,f.n1[2],0);
  assert.ok(f.cores[2].egt>100 && stream(2).heat===0);
});

test("380 approach fans separate at part power while preserving the collective trim",()=>{
  const f=new Circuit();
  f.practice(true);
  const gaps=f.n1.slice(1).map((n,i)=>(fanHz(f.n1[i])-fanHz(n))*bladesPerFan);
  assert.ok(Math.max(...gaps)-Math.min(...gaps)>.5);
  for(const level of [0,1,12,30,58,72]){
    const sum=engines.reduce((acc,_,i)=>acc+fanTarget(i,level),0);
    assert.ok(Math.abs(sum-(84+level*(4-6*.006)))<1e-8);
  }
  const mach=tipMach(f.n1[0],f.speed,f.height);
  assert.equal(flightInlet(0,mach),0);
  assert.equal(flightInlet(f.speed,mach),1);
  assert.equal(flightInlet(f.speed,tipMach(93,f.speed,0)),0);
});

test("380 mounts pitch about the wing, carry both sound sources and unload in reverse",()=>{
  const s=new Circuit();
  s.practice();
  s.manual!.throttle=1;
  s.step(8);
  for(const [i,e] of engines.entries()){
    const mount=s.controls.mounts[i],pitch=mount.pitch;
    const tip=2.4,base=pylonPose(e,tip),loaded=pylonPose(e,tip,pitch);
    assert.ok(loaded.y-base.y>.04 && loaded.y-base.y<.06);
    const matrix=new Matrix4().makeRotationX(loaded.angle).multiply(new Matrix4().makeRotationZ(loaded.twist));
    matrix.setPosition(loaded.x,loaded.y,loaded.z);
    const [,lead,,datum]=section(Math.abs(e.z));
    const fixed=new WingBend(e.z).set(tip).point(lead,datum);
    const pivot=new Vector3(lead-e.x,datum-e.y,0).applyMatrix4(matrix);
    assert.ok(pivot.distanceTo(new Vector3(fixed.x,fixed.y,fixed.z))<1e-9);
    const ear={x:25,y:8,z:4,rightX:0,rightZ:1};
    const sound=engineField(e,tip,ear,false,340,pitch);
    for(const [x,field] of [[rotorStation,sound.fan],[nozzleStation,sound.jet]] as const){
      const p=new Vector3(x,0,0).applyMatrix4(matrix);
      assert.ok(Math.abs(field.range-Math.hypot(p.x-ear.x,p.y-ear.y,p.z-ear.z,1))<1e-9);
    }
    for(let j=0;j<50;j++)mount.advance(.05,55,1,0,0);
    assert.equal(mount.pitch>0,i===1 || i===2);
    mount.steady(21);
    mount.advance(.05,21,0,0,-1);
    assert.ok(mount.pitch>0);
    for(let j=0;j<80;j++)mount.advance(.05,21,0,0,0);
    assert.equal(mount.pitch,0);
  }
});

test("the APU clears its inlet before start, takes starter loads and cools before closing",()=>{
  const f=new Circuit(),a=f.apu;
  f.command();f.step(2);
  assert.ok(a.door>0 && a.door<1 && !a.starter && !a.n2);
  f.step(3);
  assert.ok(a.door===1 && a.starter && a.n2>0 && !a.lit);
  f.step(4);
  assert.ok(a.starter && a.lit && a.n1>0 && a.n1<a.n2);
  f.command();f.step(7);
  assert.ok(a.lit && !a.starter && !a.available);
  f.step(75);
  assert.deepEqual([f.phase,a.mode,a.n1],["start","BLEED",100]);
  assert.ok(f.air.auxiliaryLoad>0 && a.bleed===f.air.auxiliaryLoad && a.n2>86);
  f.start(1);f.step(1);
  const one=a.bleed;
  assert.ok(one>0 && a.n2>86 && f.air.auxiliaryLoad===0);
  f.start(3);f.step(2);
  assert.ok(a.bleed>one && a.mode==="BLEED" && a.n1===100);
  f.command();f.step(42);
  assert.deepEqual([f.phase,a.mode,a.bleed],["idle","AVAIL",0]);
  f.command();f.step(49);
  assert.deepEqual([a.mode,a.n1],["COOL",100]);
  f.step(6);
  assert.ok(a.lit && !a.available && Math.abs(a.n1-83.5)<.01);
  f.step(6);
  assert.ok(!a.lit && a.n2>7 && a.door===1);
  f.step(16);
  assert.ok(a.n2<7 && a.door>0 && a.door<1);
  f.step(5);
  assert.deepEqual([a.mode,a.door,a.n1,a.n2],["OFF",0,0,0]);
});

test("380 fresh air moves from the gate to the APU, yields to starter air and returns on engine bleed",()=>{
  const s=new Circuit(),air=s.air;
  assert.equal(air.ground,1);
  s.command();s.step(9);
  assert.equal(air.supply,0);
  s.command();s.step(82);
  assert.deepEqual([air.ground,air.left,air.right],[0,1,1]);
  assert.ok(air.auxiliaryLoad>0);
  s.command();s.step(.45);
  assert.ok(air.supply>0 && air.supply<1);
  s.step(20);
  assert.equal(air.supply,0);
  s.step(21);
  assert.deepEqual([air.left,air.right,air.auxiliaryLoad],[1,1,0]);
  s.practice(true);
  assert.deepEqual([s.air.left,s.air.right,s.air.ground],[1,1,0]);
  s.cores[0].lit=s.cores[1].lit=false;
  s.air.step(2,false,false,s.cores);
  assert.deepEqual([s.air.left,s.air.right],[0,1]);
});

test("380 fuel follows each combustor and the APU through start, reverse and cutoff",()=>{
  for(const [demand,rate] of [[.07,.255],[.30,.72],[.85,2.157],[1,2.605]])
    assert.ok(Math.abs(fuelRate(demand)-rate)<1e-8);
  const s=new Circuit();
  s.step(5);assert.equal(s.fuel.used,0);
  s.command();s.step(9);s.command();s.step(82);
  assert.ok(s.fuel.auxiliary>0 && s.fuel.used>0);
  s.start(2);s.step(3);
  assert.deepEqual(s.fuel.flow,[0,0,0,0]);
  s.step(2);
  assert.ok(s.fuel.flow[2]>0 && s.fuel.flow[2]<.255);
  s.step(20);
  assert.deepEqual(s.fuel.flow,[0,0,.255,0]);
  s.practice();
  const tank=s.fuel;
  s.step(10);assert.ok(Math.abs(tank.used-10.2)<1e-7);
  s.manual!.select(s,"KeyV");s.manual!.reversePower=1;s.step(12);
  assert.ok(tank.flow[1]>.6 && tank.flow[2]>.6);
  assert.equal(tank.flow[0],tank.flow[3]);
  s.started[1]=false;s.step(.1);
  assert.ok(s.n1[1]>21 && !tank.flow[1] && tank.flow[2]>.6);
  tank.used=tank.block-.01;s.step(.15);
  assert.equal(tank.remaining,0);
  assert.ok(!s.cores.some(c=>c.lit) && tank.flow.every(rate=>rate===0));
});

test("380 dispatch weight changes all ground contacts, wing bend and takeoff without resetting on a tow",()=>{
  const rolls=fuelLoads.map(kg=>{
    const s=new Circuit();
    s.loadFuel(kg);s.practice();
    const m=s.manual!,g=s.gearState;
    const height=g.lift+s.controls.tip(1),squash=g.legs[2].flex;
    assert.equal(s.fuel.remaining,kg);
    for(const leg of g.legs)for(const a of leg.axles){
      assert.ok(a.contact && Math.abs(g.lift+a.deflection-leg.extension)<1e-6);
    }
    s.v=-90;s.step(.5);
    const fuel=s.fuel.remaining;
    m.returnToRunway(s);
    assert.ok(m.park && s.v===0 && s.fuel.remaining===fuel);
    m.select(s,"KeyB");m.throttle=1;
    const u=s.u,rotation=s.fuel.rotation;
    for(let i=0;i<1300 && !s.height;i++){
      if(s.airspeed*1.94384>=s.fuel.rotation)m.inputs.pitch=1;
      s.step(.05);
    }
    assert.ok(s.height>0 && s.u>500 && !m.failed);
    assert.equal(s.fuel.rotation,rotation);
    s.loadFuel(20000);
    assert.ok(s.fuel.block===kg && s.fuel.remaining<fuel);
    return {height,squash,roll:u-s.u,tip:s.controls.tip(1)};
  });
  for(const [i,r] of rolls.slice(1).entries()){
    assert.ok(r.height<rolls[i].height && r.squash>rolls[i].squash);
    assert.ok(r.roll>rolls[i].roll+300 && r.tip>rolls[i].tip);
  }
});

test("380 wet heavy circuit reaches E2 at taxi speed and shuts down on the same fuel load",()=>{
  const s=new Circuit();
  s.loadFuel(180000);
  for(const wait of [9,82,42,180,55]){s.command();s.step(wait,1,1);}
  s.command();s.step(500,1,1);
  for(let i=0;i<2500 && s.phase!=="exit";i++)s.step(.05,1,1);
  assert.equal(s.phase,"exit");
  assert.ok(s.speed>4 && s.speed<5);
  s.step(55,1,1);s.command();s.step(160,1,1);
  assert.equal(s.prompt,"Shut down");
  s.command();s.step(40);s.command();s.step(70);
  assert.ok(s.canVisit && s.fuel.used>2000 && s.fuel.remaining>177000);
});

test("380 motoring, light-off, air cutout and idle follow the selected engine",()=>{
  const f=new Circuit();
  f.command();f.step(9);f.command();f.step(82);
  f.start(2);
  const c=f.cores[2],cold=c.egt;
  f.step(2.9);
  assert.equal(c.mode(f.n1[2]),"MOTOR");
  assert.equal(c.starterSpeed,c.n3);
  assert.equal(engineFlow(c,f.n1[2],0).combustion,0);
  assert.ok(c.n3>c.n2 && c.n2>f.n1[2] && f.n1[2]>0);
  assert.equal(c.egt,cold);
  f.step(2);
  assert.equal(c.mode(f.n1[2]),"IGN");
  assert.ok(engineFlow(c,f.n1[2],0).combustion>0);
  assert.ok(c.egt>cold && c.fire>0);
  f.step(6.2);
  assert.equal(c.mode(f.n1[2]),"ACCEL");
  assert.ok(!c.starter && c.air>0 && c.air<1 && c.lit);
  const {starterSpeed,n3}=c;
  f.step(.5);
  assert.ok(c.starterSpeed>0 && c.starterSpeed<starterSpeed && c.n3>n3);
  f.step(11.5);
  assert.equal(c.starterSpeed,0);
  assert.deepEqual(f.n1,[0,0,21,0]);
  assert.deepEqual(f.cores.map(c=>c.n3),[0,0,59,0]);
  f.command();f.step(42);
  assert.equal(f.phase,"idle");
  f.cores.forEach((c,i)=>{
    assert.equal(c.mode(f.n1[i]),"RUN");
    assert.equal(c.air,0);
    assert.equal(c.n2,43);
  });
});

test("380 fans coast independently, lose drag as they slow and hold the final blade angle",()=>{
  function cutoff(){
    const f=new Circuit();
    f.practice();
    f.manual=undefined;
    f.phase="parked";
    f.command();
    return f;
  }
  const f=cutoff();
  assert.equal(new Set(f.rotation).size,4);
  const start=[...f.rotation];
  f.step(5);
  const first=[...f.n1];
  assert.equal(new Set(first).size,4);
  f.step(5);
  f.n1.forEach((n,i)=>{
    assert.ok(n>0 && n<first[i] && first[i]-n<21-first[i]);
    assert.ok(!f.cores[i].lit && f.rotation[i]!==start[i]);
  });
  f.step(12);
  assert.ok(f.cores.every(c=>!c.n3 && !c.n2) && f.n1.every(n=>n>0));
  f.step(4.7);
  assert.ok(f.n1.some(n=>!n) && f.n1.some(n=>n>0));
  assert.equal(f.phase,"shutdown");
  f.step(1.3);
  assert.equal(String(f.phase),"off");
  const end=[...f.rotation];
  f.step(3);
  assert.deepEqual(f.rotation,end);
  const fine=cutoff();
  for(let i=0;i<60*28;i++)fine.step(1/60);
  fine.rotation.forEach((angle,i)=>assert.ok(Math.abs(angle-end[i])<.002));
});

test("380 fan and nozzle straddle a window and the hot jet dies before the fan stops",()=>{
  const engine=engines[2];
  const eye={x:25,y:6,z:-3,rightX:1,rightZ:0};
  const {fan,jet}=engineField(engine,0,eye,true);
  assert.ok(fan.pan<0 && jet.pan>0);
  const raised=engineField(engine,2,eye,true);
  assert.ok(raised.fan.gain!==fan.gain);
  const near={...eye,x:12,z:-16};
  const face=engineField(engine,0,near,false);
  assert.ok(face.inlet>2*engineField(engines[1],0,near,false).inlet);
  assert.ok(face.inlet>face.rear);
  const aft=engineField(engine,0,{...near,x:41},false);
  assert.ok(aft.rear>aft.inlet);
  const f=new Circuit();
  f.practice();
  const c=f.cores[2];
  const running=engineFlow(c,f.n1[2],0);
  const inlet=intakeFlow(c,f.n1[2]);
  const fanSpeed=c.step(.05,f.n1[2],0);
  const coast=engineFlow(c,fanSpeed,0);
  assert.ok(fanSpeed>20 && coast.jet>0 && coast.jet<running.jet && intakeFlow(c,fanSpeed)<inlet);
  assert.equal(coast.combustion+coast.rumble,0);
  assert.equal(engineFlow(c,0,0).jet,0);
});

test("380 reverse sound travels from the inboard sleeves and follows fan speed through stow",()=>{
  const ear={x:12,y:6,z:-14,rightX:1,rightZ:0,velocity:{x:-63,y:0,z:0}};
  const field=engineField(engines[2],.7,ear,false,340,.006,true);
  const chute=field.cascade!;
  assert.ok(field.fan.delay<chute.delay && chute.delay<field.jet.delay);
  assert.ok(reversePressure(55,1,0)>9*reversePressure(21,1,0));
  assert.equal(reversePressure(55,.5,0),.5*reversePressure(55,1,0));
  assert.equal(reversePressure(55,0,0),0);
  assert.equal(reversePressure(0,1,0),0);
  const s=new Circuit();
  s.practice(true);s.step(69.1,.9,1);s.manual!.throttle=0;s.step(2,.9,1);
  s.manual!.select(s,"KeyV");s.step(5.8,.9,1);
  const sample=new EngineSample();
  const pressure=engines.map((_,i)=>{
    sample.capture(s,i);
    return reversePressure(sample.n1,sample.reverse,0);
  });
  assert.ok(!pressure[0] && pressure[1]>.9 && pressure[2]>.9 && !pressure[3]);
  s.manual!.select(s,"KeyV");s.step(.5,.9,1);
  sample.capture(s,1);
  assert.ok(sample.reverse && reversePressure(sample.n1,sample.reverse,0)<pressure[1]);
  s.step(5,.9,1);
  assert.equal(s.controls.reversers,0);
});

test("380 cabin returns follow deck width and the distance to either window",()=>{
  for(const [half,y] of [[2.78,9.05],[3.24,6.34]]){
    const seat=cabinTransmission(half-.11,y),aisle=cabinTransmission(-1.31,y);
    assert.deepEqual(seat,cabinTransmission(.11-half,y));
    assert.ok(seat.cutoff>aisle.cutoff && seat.gain>aisle.gain && seat.reflection<aisle.reflection);
    assert.ok(Math.abs(343*seat.delay-2*half)<1e-6);
  }
});

test("380 side panes drain at rest, shed water aft in flight and dry above the rain layer",()=>{
  const s=new Circuit(),pane=s.windshield.panes;
  s.step(3,.9,1);
  assert.ok(pane.film>.95 && pane.down>0 && !pane.aft && !pane.flow);
  s.practice(true);
  const flying=s.windshield.panes;
  assert.equal(flying.film,0);
  s.step(3,.9,1);
  assert.ok(flying.aft && flying.flow>.9 && flying.film>.4 && flying.film<.65);
  const film=flying.film;
  s.height=1120;
  s.step(.2,.9,1);
  assert.ok(!s.windshield.rain && flying.film>0 && flying.film<film);
  s.step(12,.9,1);
  assert.equal(flying.film,0);
});

test("380 rain follows the nearer sidewall and the passenger's head direction on both decks",()=>{
  for(const [half,y] of [[2.78,9.05],[3.24,6.34]])for(const side of [-1,1]){
    const ear={x:22,y,z:side*(half-.12),rightX:0,rightZ:1};
    const near=panePath(ear,side,0),far=panePath(ear,-side,0);
    assert.ok(near.gain>2*far.gain && near.frequency>far.frequency);
    assert.ok(near.pan*side>0 && near.pan===-far.pan);
    assert.ok(panePath(ear,side,1).gain<near.gain);
    assert.ok(!panePath({...ear,rightX:side,rightZ:0},side,0).pan);
  }
});

test("380 flyby holds a world position through a pass and measures track speed across cuts",()=>{
  const s=new Circuit(),camera=new Flyby();
  s.yaw=0;s.speed=100;s.u=0;s.v=0;s.height=930;
  const start=camera.frame(s,2);
  for(let i=1;i<=16;i++){
    s.elapsed+=.5;s.v-=50;
    const shot=camera.frame(s,2);
    assert.equal(shot.x+s.v,start.x);
    assert.equal(shot.z-s.u,start.z);
    assert.equal(camera.velocity.x,-100);
    assert.ok(shot.range>=96);
  }
  const portrait=camera.frame(s,2/3);
  assert.ok(portrait.fov>camera.frame(s,2).fov);
  s.elapsed+=1.2;s.v-=120;
  const next=camera.frame(s,2);
  assert.ok(next.x<0 && Math.abs(camera.velocity.x+100)<1e-7);
  camera.reset();
  assert.equal(camera.frame(s,2).x,next.x);
});

test("380 passing engine pitch follows closing speed only in Flyby",()=>{
  const engine=engines[2],speed=85;
  const eye={x:-320,y:engine.y,z:engine.z,rightX:1,rightZ:0};
  const velocity={x:-speed,y:0,z:0};
  const pass=(x:number)=>engineField(engine,0,{...eye,x,velocity},false,340);
  const front=pass(eye.x),behind=pass(320);
  assert.ok(Math.abs(front.fan.pitch-340/(340-speed))<1e-10);
  assert.ok(Math.abs(behind.jet.pitch-340/(340+speed))<1e-10);
  assert.ok(front.fan.pan>0 && behind.fan.pan<0);
  assert.ok(Math.abs(front.fan.delay-(engine.x+rotorStation-eye.x)/(340-speed))<1e-10);
  assert.ok(front.fan.delay<front.jet.delay && behind.fan.delay>behind.jet.delay);
  assert.ok(front.jet.delay<front.mixing.delay && behind.jet.delay>behind.mixing.delay);
  assert.equal(engineField(engine,0,eye,false).fan.delay,0);
  assert.equal(engineField(engine,0,eye,false).fan.pitch,1);
  // When the inlet is directly abeam, its sound still arrives from
  // the approach side. Pitch crosses unity one propagation time later.
  const x=engine.x+rotorStation;
  const offset=(earX:number)=>engineField(engine,0,{...eye,x:earX,z:eye.z+100,velocity},false,340);
  assert.ok(offset(x).fan.pitch>1);
  assert.equal(offset(x+25).fan.pitch,1);
  assert.ok(offset(x+25).jet.pitch>1);
});

test("380 Flyby hears each starter and light-off after propagation, including after a camera cut",()=>{
  const s=new Circuit(),out=new EngineSample();
  const hear=(delay:number,i=1)=>s.soundHistory.engine(s,i,delay,out);
  s.command();s.step(10);s.command();s.step(82);
  s.start(1);
  s.step(.5);
  assert.equal(hear(1).starter,false);
  assert.equal(hear(0).starter,true);
  assert.ok(Math.abs(hear(.117).n3-4.36*.383)<1e-7);
  s.step(4);
  assert.equal(hear(.4).lit,false);
  assert.equal(out.fire,0);
  assert.equal(out.flow,0);
  assert.equal(out.egt,15);
  assert.ok(hear(.3).lit && out.fire>.95);
  assert.ok(out.flow>0 && out.flow<s.fuel.flow[1]);
  assert.ok(out.egt>15 && out.egt<s.cores[1].egt);
  assert.equal(hear(.3,2).n3,0);
  s.practice(true);
  assert.equal(hear(2).n1,s.n1[1]);
  s.manual!.throttle=1;
  for(let i=0;i<960;i++)s.step(1/120);
  assert.equal(hear(2).n1,s.n1[1]);
  s.manual!.throttle=0;
  s.step(1);
  assert.ok(hear(1.5).n1>s.n1[1]+10);
  assert.ok(out.flow>s.fuel.flow[1]);
  const hot=engineFlow(out,out.n1,out.reverse);
  out.flow=s.fuel.flow[1];
  const quiet=engineFlow(out,out.n1,out.reverse);
  assert.ok(quiet.rumble<hot.rumble && quiet.combustion<hot.combustion);
  assert.equal(hear(0).n1,s.n1[1]);
});

test("380 Flyby keeps separate main and nose events, even within a 25 ms sound sample",()=>{
  const f=new Circuit(),out=new WheelSample();
  f.practice(true);
  // Start the simulated impact in the paved touchdown zone on 27R.
  f.u=bay.length-390;
  const g=f.gearState,log=f.soundHistory;
  log.record(f);
  f.height=.48;f.pitch=.061;
  f.elapsed=.01;
  g.advance(f,.01,1,f.speed,-1.5);
  log.record(f);
  assert.equal(g.bodyContacts,2);
  assert.equal(g.wingContacts,0);
  f.manual!.throttle=0;
  f.controls.advance(f,.01,f.pitch,f.bank,f.climbRate);
  assert.ok(f.controls.dump>0 && f.controls.spoilers>0);
  f.elapsed=.02;f.height=f.pitch=0;
  g.advance(f,.01,1,f.speed,-1.5);
  log.record(f);
  f.elapsed=.03;
  const hear=(d:number)=>f.soundHistory.wheels(f,d,out);
  const strikes=new AxleStrikes();
  assert.equal(hear(.021).main,0);
  assert.ok(out.impacts.every(v=>!v));
  assert.equal(out.mainSlip,0);
  assert.ok(hear(.018).main>0 && out.mainSlip>0 && out.wet===1);
  assert.deepEqual(Array.from(out.impacts,Boolean),trucks.map(t=>t.x===bodyGear));
  const body=trucks.findIndex(t=>t.x===bodyGear);
  assert.ok(strikes.read(out,body)>0);
  assert.equal(strikes.read(hear(.021),body),0);
  assert.equal(strikes.read(hear(.018),body),0);
  assert.ok(!out.noseDown && !out.nose && !out.noseSlip);
  assert.ok(hear(.009).noseDown && out.noseSlip>0 && out.nose>0);
  assert.ok(out.impacts.every(v=>v>0));
  assert.ok(strikes.read(out,body)>0);
  strikes.seed(out,out);
  assert.ok(trucks.every((_,i)=>strikes.read(out,i)===0));
  const landed=out.impacts.slice();
  f.step(2);
  assert.deepEqual(hear(0).impacts,landed);
  f.practice(true);
  assert.equal(hear(.5).main+out.nose+out.wet,0);
});

test("380 door interlocks hold through a gear reversal while the body trucks clear the wing doors",()=>{
  const f=new Circuit();
  f.practice(true);
  const m=f.manual!;
  const cycle=(ticks:number)=>{
    m.select(f,"KeyG");
    for(let i=0;i<ticks;i++){
      f.step(.05);
      const p=gearMotion(f.gear);
      if(p.fold>0 && p.fold<1)assert.equal(p.door,1);
      if(p.fold>0)for(const leg of f.gearState.legs){
        assert.ok(!leg.tilt && !leg.extension && !leg.roll);
        assert.ok(leg.axles.every(a=>!a.contact && !a.yaw));
      }
      if(p.wingFold>0 && p.wingFold<1)assert.equal(p.wingDoor,1);
      if(p.fold<1)assert.equal(p.strut,1);
      if(p.wingDoor>0)assert.ok(p.fold>.14);
    }
  };
  cycle(133);
  assert.ok(gearMotion(f.gear).wingFold>0);
  cycle(90);
  cycle(264);
  assert.equal(f.gear,0);
  assert.equal(gearMotion(f.gear).strut,0);
  cycle(264);
  assert.equal(f.gear,1);
  const {door,wingDoor,strut}=gearMotion(f.gear);
  assert.deepEqual([door,wingDoor,strut],[0,0,1]);
});

test("380 speed brake handle, hydraulic panels and pitch compensation follow the same selection",()=>{
  for(const setting of [.25,.5,.75,1]){
    const s=new Circuit();
    s.practice(true);
    const m=s.manual!,c=s.controls;
    if(setting===1)m.select(s,"KeyZ");
    else m.setBrake(s,setting);
    s.step(.1);
    assert.ok(c.brakeLever>0 && c.spoilers<c.brakeLever*.51);
    s.step(1.1);
    assert.equal(c.brakeLever,setting);
    for(const side of [-1,1])for(let i=1;i<=8;i++)assert.equal(c.spoiler(side,i),setting*.51);
    assert.ok(s.pitch>.045 && s.climbRate>-4.3 && s.speed<71);
    assert.equal(s.brakes.decel,0);
    m.select(s,"KeyZ");
    s.step(1.8);
    assert.equal(c.spoilers,0);
    assert.ok(Math.abs(s.climbRate*196.85+739)<15);
  }
});

test("380 retracts the flight speed brakes with low lift reserve or go-around thrust",()=>{
  for(const latched of [true,false]){
    const s=new Circuit();
    s.practice(true);
    const m=s.manual!;
    if(latched)m.select(s,"KeyZ");
    else m.inputs.brakes=1;
    s.step(5);
    assert.equal(s.controls.spoilers,.51);
    s.step(6);
    if(latched)assert.equal(m.cue(s),"Speed brake · Auto stow");
    assert.ok(!m.canExtend(s) && !m.lowSpeed && s.climbRate>-4);
    m.select(s,"KeyZ");
    assert.equal(m.handle(s),0);
    assert.equal(s.controls.spoilers,0);
  }
  const s=new Circuit();
  s.practice(true);
  const m=s.manual!;
  m.select(s,"KeyZ");
  s.step(1);
  m.throttle=1;
  s.step(1);
  assert.ok(!m.speedBrake && m.armed && !s.controls.spoilers);
});

test("380 manual landing can disarm automatic lift dump and still command it during rollout",()=>{
  for(const armed of [false,true]){
    const s=new Circuit();
    s.practice(true);
    const m=s.manual!;
    if(!armed)m.select(s,"KeyZ",true);
    assert.equal(m.armed,armed);
    s.step(69);
    m.throttle=0;
    s.step(3);
    assert.ok(!m.failed && m.touchdown && s.gearState.mainRolling);
    assert.equal(s.controls.dump,Number(armed));
    assert.equal(s.controls.spoilers,Number(armed));
    m.select(s,"KeyZ");
    s.step(1.8);
    assert.equal(s.controls.dump,Number(!armed));
    assert.equal(s.controls.spoilers,Number(!armed));
  }
});

test("380 controls slew with the stick, unload the wing under speed brakes and reset on the runway",()=>{
  const f=new Circuit();
  f.practice(true);
  const c=f.controls,inputs=f.manual!.inputs;
  Object.assign(inputs,{roll:1,pitch:-1,yaw:.7,brakes:1});
  f.step(.1);
  assert.ok(c.roll>0 && c.roll<1 && c.pitch<0 && c.yaw>0);
  f.step(.48);
  assert.ok(Math.abs(c.spoilerTravel(1,1)-.058)<1e-9 && c.spoilers<.51);
  f.step(.06);
  assert.deepEqual([c.roll,c.pitch,c.yaw,c.spoilers],[1,-1,.7,.51]);
  assert.ok(c.flex>0 && c.flex<1.85);
  Object.assign(inputs,{roll:0,pitch:0,yaw:0,brakes:0});
  f.step(.6);
  assert.ok(c.spoilers>0 && c.spoilers<.2);
  f.step(.2);
  // Roll priority preserves the commanded bank under braking.
  // Opposite stick arrests the roll as the brakes finish retracting.
  assert.deepEqual([c.pitch,c.yaw,c.spoilers],[0,0,0]);
  assert.ok(c.roll<0 && c.roll>-.15 && f.bank<-.14 && f.bank>-.16);
  f.step(.2);
  assert.ok(Math.abs(c.roll)<.05);
  f.step(1.8);
  assert.deepEqual([c.roll,c.pitch,c.yaw,c.spoilers],[0,0,0,0]);
  f.practice();
  assert.equal(f.controls.flex,0);
});

test("380 guided control check confirms both banks and both tail axes without steering",()=>{
  for(const hz of [20,60,120]){
    const s=new Circuit(),c=s.controls,q=s.check;
    for(const seconds of [10,81,42]){s.command();s.step(seconds);}
    if(hz!==60)s.command();
    const stops=new Set<string>();
    for(let frame=0;frame<26*hz && !q.done;frame++){
      s.step(1/hz);
      if(!q.axis)continue;
      assert.deepEqual([s.highLift.flap,s.highLift.slat,s.steering],[17,20,0]);
      if(!q.reached)continue;
      stops.add(q.axis+q.target);
      assert.ok(c.pitch===q.pitch && c.yaw===q.yaw && c.middleRoll===q.roll);
      for(const side of [-1,1]){
        const up=side*q.roll<0;
        assert.equal(c.raised(side),up);
        if(up)assert.ok(c.spoiler(side,8)>.59 && c.aileron(side,0,s.flaps)>.33);
      }
    }
    assert.ok(q.done);
    assert.deepEqual([...stops],["pitch1","pitch-1","pitch0","roll-1","roll1","roll0","yaw-1","yaw1","yaw0"]);
    if(hz===60){s.command();s.step(18);assert.ok(q.done);}
  }
});

test("380 engine pumps follow the two circuits, go quiet at the stops and carry through a flyby",()=>{
  const s=new Circuit();
  s.practice(true);
  const h=s.hydraulics;
  assert.equal(h.green+h.yellow,0);
  // CONF 1 above the auto-extension threshold drives only the slats.
  s.highLift.preset(0);
  h.advance(s,0);
  s.highLift.select(1,218);
  s.highLift.advance(.5,218,true,0);
  h.advance(s,.5);
  assert.ok(h.green>.1 && !h.yellow);
  assert.equal(h.load(0),h.load(1));
  assert.equal(h.load(2),h.load(3));
  assert.equal(pumpLevel(0,h.green),0);
  assert.ok(pumpLevel(59,h.green)>0 && pumpSpeed(59)<pumpSpeed(80));
  // Store acoustic load with engine time. The observer hears it
  // after the valves have stopped moving on the aircraft.
  s.soundHistory.record(s);
  s.elapsed+=.1;h.advance(s,.1);
  assert.ok(s.soundHistory.engine(s,0,.1,new EngineSample()).pump>h.green);
  assert.equal(s.soundHistory.engine(s,3,.1,new EngineSample()).pump,0);
  s.highLift.advance(20,218,true,0);
  h.advance(s,20);
  h.advance(s,1);
  h.advance(s,.1);
  assert.equal(h.green+h.yellow,0);
  s.practice();
  s.manual!.inputs.roll=1;s.step(.58);
  assert.ok(s.hydraulics.green>0 && s.hydraulics.yellow>0);
  s.step(3);
  assert.equal(s.hydraulics.green+s.hydraulics.yellow,0);
});

test("380 taking over mid-check cancels the order without snapping a spoiler shut",()=>{
  const s=new Circuit();
  for(const t of [10,81,42,16.6]){s.command();s.step(t);}
  const opening=s.controls.spoiler(-1,8);
  assert.ok(opening>.5);
  s.takeControls();
  assert.equal(s.check.axis,undefined);
  assert.equal(s.controls.spoiler(-1,8),opening);
  s.manual!.inputs.roll=-1;
  s.step(1.7);
  assert.ok(s.controls.spoiler(1,8)>.59 && !s.controls.raised(-1));
});

test("380 trim drives the stabilizer without using up elevator travel",()=>{
  const s=new Circuit();
  s.practice();
  const f=s.manual!,c=s.controls;
  for(let i=0;i<44;i++)f.select(s,"BracketRight");
  assert.equal(f.trim,10);
  s.step(.8);
  assert.ok(Math.abs(c.stabilizer-1)<1e-8);
  assert.equal(c.pitch,0);
  f.inputs.pitch=-1;
  s.step(8);
  assert.equal(c.stabilizer,10);
  assert.equal(c.pitch,-1);
  for(let i=0;i<52;i++)f.select(s,"BracketLeft");
  f.inputs.pitch=0;
  s.step(10);
  assert.deepEqual([f.trim,c.stabilizer,c.pitch],[-2,-2,0]);
  const handoff=new Circuit();
  handoff.phase="ready";
  handoff.controls.trimTo(1.75,2);
  handoff.takeControls();
  handoff.step(.1);
  assert.equal(handoff.manual!.trim,1.75);
  assert.equal(handoff.controls.stabilizer,1.75);
});

test("380 pitch responds to the moving elevator pairs and carries rate through a reversal",()=>{
  const peaks:number[]=[];
  for(const hz of [20,60,120]){
    const s=new Circuit();
    s.practice(true);
    const {elevators}=s.controls,[inner,outer]=elevators.drives;
    const step=(seconds:number)=>{for(let i=0;i<seconds*hz;i++)s.step(1/hz);};
    const level=s.pitch;
    s.manual!.inputs.pitch=1;
    step(.2);
    assert.ok(inner.angle>6 && outer.angle>inner.angle && outer.angle<10);
    assert.ok(s.pitch>level && s.pitch<level+.008);
    step(.6);
    assert.deepEqual([inner.angle,outer.angle],[30,30]);
    const atReversal=s.pitch;
    s.manual!.inputs.pitch=-1;
    step(.2);
    assert.ok(inner.angle>outer.angle && outer.angle>20 && elevators.effort>0);
    assert.ok(s.pitch>atReversal);
    step(.2);peaks.push(s.pitch);
    step(.7);
    assert.deepEqual([inner.angle,outer.angle],[-20,-20]);
    assert.ok(s.pitch<atReversal);
  }
  assert.ok(Math.max(...peaks)-Math.min(...peaks)<.002);
});

test("380 tail sounds measure actual strokes through reversal, trim and reset",()=>{
  const s=new Circuit(),c=s.controls,motion=new TailMotion();
  const eye={x:70,y:11,z:-10,rightX:0,rightZ:1};
  const near=elevatorField(c,-1,1,eye),far=elevatorField(c,1,1,eye);
  assert.ok(near.gain>far.gain && near.pan<0 && far.pan>0);
  motion.sample(c,0);
  c.elevators.advance(.3,.5);
  c.elevators.advance(0,.5);
  motion.sample(c,1);
  assert.equal(c.pitch,0);
  assert.ok(motion.flow.every(v=>v>.28 && v<.34));
  assert.equal(motion.screw,0);
  c.trimTo(10,.4);motion.sample(c,.4);
  assert.deepEqual(motion.flow,[0,0]);
  assert.equal(motion.screw,1);
  assert.notEqual(elevatorField(c,-1,1,eye).range,near.range);
  motion.reset();
  c.elevators.advance(1,.8);
  motion.sample(c,.8);
  assert.deepEqual(motion.flow,[0,0]);
  motion.sample(c,.1);
  assert.deepEqual(motion.flow,[0,0]);
  s.practice(true);motion.sample(s.controls,.05);
  assert.deepEqual(motion.flow,[0,0]);
  assert.equal(motion.screw,0);
});

test("380 elevators rotate rigidly on both swept hinges and follow the trimmed spar",()=>{
  const root=new Group(),change=flightSurfaces(root,new MeshBasicMaterial(),g=>g);
  const c=new Circuit().controls;
  const tail=root.getObjectByName("Stabilizers") as Mesh;
  const p=tail.geometry.attributes.position,rest=p.clone();
  const point=(i:number)=>new Vector3().fromBufferAttribute(p,i);
  const ends=[-1,1].flatMap(side=>[4,12].map(station=>{
    const indices=Array.from({length:p.count},(_,i)=>i).filter(i=>
      Math.abs(rest.getZ(i)*side-station)<1.2 && rest.getX(i)>69.8);
    assert.ok(indices.length>2);
    const a=indices[0],b=indices.at(-1)!;
    return {a,b,length:point(a).distanceTo(point(b))};
  }));
  for(const pitch of [-1,.5,1]){
    c.pitch=pitch;change(0,c);
    for(const {a,b,length} of ends){
      assert.ok((point(a).y-rest.getY(a))*pitch>0);
      assert.ok(Math.abs(point(a).distanceTo(point(b))-length)<.00002);
    }
  }
  const a=ends[0].a;
  const before=point(a);
  c.trimTo(10,9);change(0,c);
  assert.ok(point(a).y>before.y+.6);
  c.pitch=0;c.trimTo(0,9);change(0,c);
  assert.deepEqual(p.array,rest.array);
});

test("380 pedals drive the swept rudder before the heading reverses and the valves quiet down",()=>{
  const rates:number[]=[];
  for(const hz of [20,60,120]){
    const s=new Circuit(),motion=new TailMotion();
    s.practice(true);
    const c=s.controls,inputs=s.manual!.inputs;
    const fly=(n:number)=>{
      const previous=s.yaw;
      for(let i=0;i<n*hz;i++)s.step(1/hz);
      motion.sample(c,n);
      return (s.yaw-previous)/n;
    };
    motion.sample(c,0);
    inputs.yaw=1;
    const first=fly(.2);
    assert.ok(first<0 && first>-.002 && c.yaw>0 && c.yaw<.5);
    assert.ok(motion.rudder>.5 && motion.rudder<1);
    fly(.4);
    assert.equal(c.yaw,1);
    assert.ok(fly(.2)<-.015);
    assert.equal(motion.rudder,0);
    inputs.yaw=-1;
    assert.ok(fly(.4)<0 && c.yaw>0 && motion.rudder>.7);
    // Even after the rudder has crossed neutral, the airframe needs
    // time to arrest the original turn.
    assert.ok(fly(.2)<0 && c.yaw<0);
    rates.push(fly(.4));
    assert.equal(c.yaw,-1);
    inputs.yaw=0;
    fly(1);fly(.8);
    assert.equal(c.yaw,0);
    assert.equal(motion.rudder,0);
    assert.ok(Math.abs(fly(.2))<.0001);
  }
  assert.ok(Math.min(...rates)>.005 && Math.max(...rates)-Math.min(...rates)<.001);
});

test("380 both rudders turn 30 degrees either way without shearing or uploading the wings",()=>{
  const root=new Group(),change=flightSurfaces(root,new MeshBasicMaterial(),g=>g);
  const c=new Circuit().controls;
  change(0,c);
  const tail=root.getObjectByName("Stabilizers") as Mesh;
  const wings=root.getObjectByName("High lift, spoilers and ailerons") as Mesh;
  const wing=wings.geometry.attributes.position as BufferAttribute,version=wing.version;
  const p=tail.geometry.attributes.position,rest=p.clone();
  const point=(i:number)=>new Vector3().fromBufferAttribute(p,i);
  const axis=new Vector3(8.66-.763*7.36,11.55,0).normalize();
  const panels=[false,true].map(upper=>{
    const ids=Array.from({length:p.count},(_,i)=>i).filter(i=>
      rest.getX(i)>71.1 && rest.getY(i)>11.399 && (rest.getY(i)>17.175)===upper);
    assert.ok(ids.length>3);
    const a=ids.reduce((i,j)=>rest.getY(i)<rest.getY(j) ? i:j);
    const b=ids.reduce((i,j)=>rest.getY(i)>rest.getY(j) ? i:j);
    const edge=()=>point(b).sub(point(a));
    assert.ok(edge().length()>5);
    return {a,edge,original:edge()};
  });
  for(const yaw of [1,-1,.5]){
    c.yaw=yaw;change(0,c);
    for(const {a,edge,original} of panels){
      assert.ok((point(a).z-rest.getZ(a))*yaw<-.25);
      assert.ok(edge().distanceTo(original.clone().applyAxisAngle(axis,yaw*Math.PI/6))<.00002);
    }
  }
  c.yaw=0;change(0,c);
  assert.deepEqual(p.array,rest.array);
  assert.equal(wing.version,version);
});

test("380 gusts follow position and span and fade to zero at runway height",()=>{
  const f=new Circuit();
  f.practice();
  f.speed=101;
  assert.deepEqual(gustLoads(f,1),{common:0,split:0});
  f.height=900;
  const a=gustLoads(f,1);
  f.elapsed+=51;
  assert.deepEqual(a,gustLoads(f,1));
  const dry=gustLoads(f,0);
  assert.equal(dry.split,0);
  f.yaw+=Math.PI;
  const b=gustLoads(f,1);
  assert.ok(Math.abs(a.common-b.common)<1e-12);
  assert.ok(Math.abs(a.split+b.split)<1e-12 && Math.abs(a.split)>1e-6);
  let rainEnergy=0,clearEnergy=0;
  for(let i=0;i<200;i++){
    f.u+=7;
    rainEnergy+=gustLoads(f,1).common**2;
    clearEnergy+=gustLoads(f,0).common**2;
  }
  assert.ok(clearEnergy>0 && rainEnergy>clearEnergy*4);
});

test("380 positive load relief uses only the outer three spoilers and leaves full roll authority",()=>{
  const f=new Circuit();
  f.practice();
  const c=f.controls;
  f.speed=101;f.height=750;
  f.highLift.preset(0);
  const load=(acc:number)=>{
    for(let i=0;i<30;i++)c.advance(f,.025,0,0,-acc*.025);
  };
  load(3.5);
  assert.ok(c.relief>.9 && c.spoilers===0);
  for(const side of [-1,1]){
    for(let j=1;j<=8;j++)assert.equal(c.spoiler(side,j)>0,j>=6);
    for(let j=0;j<3;j++)assert.ok(c.aileron(side,j,0)>0);
  }
  f.manual!.inputs.roll=1;
  load(3.5);
  assert.equal(c.aileron(-1,0,0),.42);
  assert.equal(c.aileron(1,0,0),-.42);
  f.highLift.preset(4);load(3.5);
  assert.equal(c.relief,0);
  f.highLift.preset(0);f.speed=72;load(3.5);
  assert.equal(c.relief,0);
  f.speed=101;load(0);
  assert.equal(c.relief,0);
});

test("380 banks from real panel positions and arrests opposite roll requests at the commanded bank",()=>{
  for(const hz of [20,60,120]){
    const flight=new Circuit();
    flight.practice(true);
    const stick=flight.manual!.inputs,c=flight.controls;
    function run(t:number){for(let i=0;i<Math.round(t*hz);i++)flight.step(1/hz);}
    stick.roll=1;
    run(.2);
    assert.ok(flight.bank<0 && flight.bank>-.005 && rollMoment(c,1)>0);
    run(.7);
    const turn=flight.bank;
    assert.ok(turn<-.11 && turn>-.13);
    stick.roll=-1;
    run(.3);
    assert.ok(flight.bank<turn && c.middleRoll>0);
    run(.6);
    assert.ok(rollMoment(c,1)<0);
    stick.roll=0;
    run(4);
    assert.ok(Math.abs(flight.bank)<.002 && !c.roll);
    run(.5); // Let the delayed centre panel follow the last correction.
    assert.ok(Math.abs(flight.bank)<.002 && !c.roll && !c.middleRoll);
    stick.roll=-1;
    run(1);
    stick.roll=0;
    run(4);
    assert.ok(flight.bank>.20 && flight.bank<.24 && !c.roll);
    stick.roll=-1;run(4);
    assert.ok(flight.bank>.85 && flight.bank<=.91);
    stick.roll=0;run(9);
    assert.ok(Math.abs(flight.bank-33*Math.PI/180)<.002);
  }
});

test("380 symmetrical lift dump is neutral and the lagging centre aileron and spoilers can roll independently",()=>{
  const c=new Circuit().controls;
  c.moveSpoilers(1,2);
  c.dump=1;
  assert.equal(rollMoment(c,1),0);
  c.dump=0;c.moveSpoilers(0,2);
  c.middleRoll=1;
  assert.ok(rollMoment(c,1)>.25);
  c.middleRoll=0;
  c.roll=-1;c.moveSpoilers(0,2);
  c.roll=0;
  assert.ok(rollMoment(c,1)<-.19);
});

test("380 roll transfers lift to the opposite wing and the two tips settle on release",()=>{
  for(const side of [-1,1]){
    const f=new Circuit();
    f.practice(true);
    const c=f.controls;
    f.manual!.inputs.roll=side;
    f.step(.8);
    assert.ok(c.spoiler(-side)>c.spoiler(side));
    for(let i=1;i<=8;i++){
      assert.equal(c.spoiler(side,i),0);
      assert.equal(c.spoiler(-side,i)>0,i>2);
    }
    assert.ok(c.tip(side)-c.tip(-side)>.35);
    f.manual!.inputs.roll=0;
    f.step(3);
    assert.ok(Math.abs(c.tip(side)-c.tip(-side))<.002);
    f.practice();
    f.manual!.inputs.roll=side;
    f.step(.8);
    assert.equal(f.controls.tip(1),f.controls.tip(-1));
  }
});

test("380 wing deflection follows the same roll reversal and speed brake travel at 20 and 120 Hz",()=>{
  function trace(hz:number){
    const s=new Circuit();
    s.practice(true);
    const {controls:c}=s,inputs=s.manual!.inputs;
    const samples:number[]=[];
    for(let i=0;i<2*hz;i++){
      inputs.roll=i<hz/2 ? 1:i<hz ? -1:0;
      inputs.brakes=i<hz ? 0:1;
      s.step(1/hz);
      if((i+1)%(hz/10)===0)samples.push(c.flex,c.tip(1)-c.tip(-1));
    }
    // The wing unloads briefly, then recovers with pitch compensation
    // even though the speed brake is still extended.
    assert.ok(c.spoilers>.5 && c.flex>1.7 && c.flex<1.81);
    assert.ok(c.flex>samples[samples.length-6] && s.climbRate>-4.3);
    return samples;
  }
  const reference=trace(120);
  trace(20).forEach((v,i)=>assert.ok(Math.abs(v-reference[i])<.01));
});

test("380 seats compress on contact, rebound and lean forward under braking without carrying motion across resets",()=>{
  for(const hz of [20,60]){
    const s=new Circuit();
    s.practice(true);
    s.step(69);
    s.manual!.throttle=0;
    let dip=0,recovery=0;
    for(let i=0;i<hz*3;i++){
      s.step(1/hz);
      const dy=s.ride.up(48.43);
      if(s.gearState.mainRolling){
        dip=Math.min(dip,dy);
        recovery=Math.max(recovery,dy);
      }
    }
    assert.ok(dip<-.01 && dip>=-.014 && recovery>.002);
    assert.ok(Math.abs(s.ride.up(48.43))<.001);
    s.manual!.inputs.brakes=1;
    s.step(1);
    assert.ok(s.ride.aft<-.015 && s.ride.aft>=-.019);
    s.practice();
    assert.deepEqual([s.ride.up(22),s.ride.aft,s.ride.right],[0,0,0]);
  }
});

test("380 outer panels flex in opposite directions in a roll and settle independently after contact",()=>{
  for(const dt of [.05,1/60]){
    const s=new Circuit();
    s.practice(true);
    const c=s.controls;
    s.manual!.inputs.roll=1;
    for(let t=0;t<1;t+=dt)s.step(dt);
    assert.ok(c.outerBend(-1)<-.05 && c.outerBend(1)>.08);
    s.manual!.inputs.roll=-1;
    for(let t=0;t<1;t+=dt)s.step(dt);
    assert.ok(c.outerBend(-1)>.08 && c.outerBend(1)<-.05);
    s.practice(true);
    s.step(69.1,.9,1);
    s.manual!.throttle=0;
    let high=0,low=0;
    for(let t=0;t<4;t+=dt){
      s.step(dt,.9,1);
      const h=s.controls.outerBend(1);
      if(s.gearState.rolling)high=Math.max(high,h);
      if(high>.035)low=Math.min(low,h);
    }
    assert.ok(high>.035 && low<-.035 && Math.abs(s.controls.outerBend(1))<.002);
  }
});

test("380 outer bending preserves spar length and leaves the outer engine and flap hinge in place",()=>{
  for(const side of [-1,1])for(const lift of [-.19,.19]){
    const point=(z:number,extra:number)=>{
      const [,lead,end,y]=section(z);
      return new WingBend(side*z).set(2.6,.021,extra).point(lead+.38*(end-lead),y);
    };
    for(const z of [25.7,26])assert.deepEqual(point(z,lift),point(z,0));
    let previous=point(26,lift),length=0;
    for(let i=1;i<=200;i++){
      const z=26+(lastRib-26)*i/200,p=point(z,lift);
      const height=(p.y-section(z)[3])-(previous.y-section(26+(lastRib-26)*(i-1)/200)[3]);
      length+=Math.hypot(p.z-previous.z,height);
      previous=p;
    }
    assert.ok(Math.abs(length-(lastRib-26))<.00001);
    assert.ok(Math.abs(previous.y-point(lastRib,0).y-lift)<1e-8);
  }
});

test("380 fences lean as the spar bends and the lamps and pylons follow both wings through rebound",()=>{
  const root=new Group(),flight=new Circuit();
  const move=flightSurfaces(root,new MeshBasicMaterial(),g=>g),lights=signalLights(root);
  const skin=(root.getObjectByName("Flexible wing boxes") as Mesh).geometry.attributes.position;
  const rest=skin.clone();
  for(const tip of [1.85,3.6,-.6,0]){
    flight.controls.flex=tip;
    move(0,flight.controls);
    const {lenses}=lights(flight,.05,480,1);
    for(const side of [-1,1]){
      const rim=new WingBend(side*lastRib).set(tip);
      const top=rim.point(48.63,7.98),bottom=rim.point(48.84,5.70);
      assert.ok(Math.abs(Math.hypot(top.x-bottom.x,top.y-bottom.y,top.z-bottom.z)-Math.hypot(2.28,.21))<1e-8);
      if(tip>0)assert.ok(side*top.z<side*bottom.z && side*rim.point(48,6.68).z<lastRib);
      const lamp=lenses[side>0 ? 0:1];
      let gap=Infinity,upper=Infinity;
      for(let i=0;i<skin.count;i++){
        if(side*rest.getZ(i)<39)continue;
        const y=skin.getY(i),z=skin.getZ(i);
        gap=Math.min(gap,Math.hypot(skin.getX(i)-lamp.x,y-lamp.y,side*z-lamp.z));
        upper=Math.min(upper,Math.hypot(skin.getX(i)-top.x,y-top.y,z-top.z));
      }
      assert.ok(gap<.025 && upper<.016);
    }
    for(const e of engines){
      const mount=pylonPose(e,tip),frame=new WingBend(e.z).set(tip);
      const pose=new Matrix4().makeRotationX(mount.angle).multiply(new Matrix4().makeRotationZ(mount.twist));
      pose.setPosition(mount.x,mount.y,mount.z);
      const [,lead,,y]=section(Math.abs(e.z));
      const point=frame.point(lead,y),attach=new Vector3(lead-e.x,y-e.y,0).applyMatrix4(pose);
      assert.ok(attach.distanceTo(new Vector3(point.x,point.y,point.z))<1e-9);
      const eye={x:22,y:6,z:3,rightX:1,rightZ:0};
      const {fan,jet}=engineField(e,tip,eye,true);
      for(const [x,field] of [[rotorStation,fan],[nozzleStation,jet]] as const){
        const mapped=new Vector3(x,0,0).applyMatrix4(pose);
        assert.ok(Math.abs(field.range-Math.hypot(mapped.x-eye.x,mapped.y-eye.y,mapped.z-eye.z,1))<1e-9);
      }
    }
  }
  assert.deepEqual(skin.array,rest.array);
});

test("380 chords twist nose down with upward bending after hinge travel, with a rigid carry-through",()=>{
  const root=new Group(),s=new Circuit().controls,move=flightSurfaces(root,new MeshBasicMaterial(),g=>g);
  const g=(root.getObjectByName("High lift, spoilers and ailerons") as Mesh).geometry;
  // Extend the inner pair as well so this check covers every drive.
  s.roll=.7;s.moveSpoilers(.1,2);
  move(1,s);
  assert.equal(g.drawRange.count,g.index!.count);
  const rest=g.attributes.position.clone(),norm=g.attributes.normal.clone();
  for(const tip of [1.85,-.4,3.6,0]){
    s.flex=tip;
    move(1,s);
    for(const side of [-1,1]){
      const tipFrame=new WingBend(side*lastRib).set(tip);
      const front=tipFrame.point(47,6.68),back=tipFrame.point(49,6.68);
      assert.equal(Math.sign(back.y-front.y),Math.sign(tip));
      assert.ok(Math.abs(Math.hypot(back.x-front.x,back.y-front.y,back.z-front.z)-2)<1e-9);
      assert.deepEqual(new WingBend(side*6).set(tip).point(39,5),{x:39,y:5,z:side*6});
    }
    for(let i=0;i<rest.count;i+=37){
      const v=new Vector3().fromBufferAttribute(g.attributes.position,i);
      const frame=new WingBend(rest.getZ(i)).set(tip).point(rest.getX(i),rest.getY(i));
      assert.ok(v.distanceTo(new Vector3(frame.x,frame.y,frame.z))<.00001);
      const n=new Vector3().fromBufferAttribute(g.attributes.normal,i);
      assert.ok(Math.abs(n.length()-new Vector3().fromBufferAttribute(norm,i).length())<1e-6);
    }
  }
  assert.deepEqual(g.attributes.position.array,rest.array);
  assert.deepEqual(g.attributes.normal.array,norm.array);
});

test("380 wet wake follows both moving flap edges and leaves the old air behind during roll",()=>{
  const f=new Circuit(),root=new Group(),move=flightSurfaces(root,new MeshBasicMaterial(),g=>g);
  const skin=(root.getObjectByName("High lift, spoilers and ailerons") as Mesh).geometry.attributes.position;
  f.practice(true);
  const wake=f.wingWake;
  f.step(.5,1,0);
  assert.equal(wake.until,0);
  f.manual!.select(f,"KeyF",true);
  f.step(1,1,1);
  const old=wake.trails[0].history[wake.head],saved={...old};
  f.manual!.inputs.roll=1;
  f.step(.8,1,1);
  assert.deepEqual(old,saved);
  const [right,left]=wake.trails;
  assert.ok(left.history[wake.head].strength>right.history[wake.head].strength);
  move(f.flaps,f.controls,f.slats);
  root.rotation.set(f.bank,f.yaw,-f.gearState.pitch,"YZX");
  root.position.set(f.v,f.height+f.gearState.lift,-f.u);
  root.updateMatrixWorld();
  for(const trail of [right,left]){
    const p=trail.history[wake.head];
    const origin=new Vector3(p.x,p.y,p.z).applyMatrix4(root.matrixWorld.clone().invert());
    origin.x+=pivot;
    let gap=Infinity;
    const vertex=new Vector3();
    for(let i=0;i<skin.count;i++)gap=Math.min(gap,origin.distanceTo(vertex.fromBufferAttribute(skin,i)));
    // Midpoint between the upper and lower edges of the 27 mm seam.
    assert.ok(Math.abs(gap-.01352)<.00002,"distance to flap "+gap);
  }
  f.manual!.inputs.roll=0;
  f.step(2,1,0);
  assert.ok(wake.until<f.elapsed);
  f.practice();
  f.speed=70;f.step(.3,1,1);
  assert.equal(f.wingWake.until,0);
});

test("380 rain stays on the flap after the shower and drains faster at approach speed",()=>{
  const parked=new Circuit(),flying=new Circuit();
  flying.practice(true);
  for(const s of [parked,flying]){
    s.step(.25,1,0);
    assert.equal(s.wingWake.film,0);
    s.step(2,1,1);
    assert.ok(s.wingWake.film>.95);
    s.step(3,0,0);
    assert.ok(s.wingWake.film>0 && s.wingWake.film<.95);
  }
  assert.ok(flying.wingWake.film<.5*parked.wingWake.film);
  assert.ok(flying.wingWake.runback>parked.wingWake.runback);
  flying.step(18,0,0);
  assert.equal(flying.wingWake.film,0);
});

test("380 fan throats fog independently under power in rain and clear with ram air or reduced power",()=>{
  const s=new Circuit();
  s.practice(true);
  s.step(1,1,1);
  assert.equal(s.wingWake.inletPeak,0);
  s.manual!.throttle=1;
  s.step(7,1,1);
  assert.ok(s.wingWake.inlets.every(v=>v>.32 && v<1));
  assert.ok(s.wingWake.inlets[0]>s.wingWake.inlets[3]);
  assert.equal(inletCloud(93,160,150,1),0);
  assert.equal(inletCloud(93,0,0,0),0);
  s.manual!.throttle=0;
  s.step(7,1,1);
  assert.equal(s.wingWake.inletPeak,0);
  s.n1.splice(0,4,93,21,93,0);
  s.windshield.rain=1;
  s.wingWake.advance(s,1,.05);
  assert.deepEqual(s.wingWake.inlets.map(v=>Number(v>0)),Float32Array.of(1,0,1,0));
});

test("380 outboard fans lose ground ingestion before the lower pair on the takeoff roll",()=>{
  const outer=engines[0].y,inner=engines[1].y;
  assert.equal(groundIngestion(21,0,inner),0);
  assert.ok(groundIngestion(93,0,outer)>.6);
  assert.equal(groundIngestion(93,24,outer),0);
  assert.ok(groundIngestion(93,24,inner)>.3);
  assert.equal(groundIngestion(93,40,inner),0);
  assert.equal(groundIngestion(93,0,inner+3),0);
});

test("380 upper wing cloud forms under load in rain and clears on lift dump or unloading",()=>{
  const s=new Circuit();
  s.practice(true);
  s.step(1,1,0);
  assert.equal(s.wingWake.cloud,0);
  s.step(.5,1,1);
  const loaded=s.wingWake.cloud;
  assert.ok(loaded>.8);
  s.manual!.inputs.pitch=-1;
  s.step(1.8,1,1);
  assert.ok(s.wingWake.cloud<loaded*.3);
  s.step(1,1,0);
  assert.equal(s.wingWake.cloud,0);

  s.practice(true);
  s.step(69.1,.9,1);
  s.manual!.throttle=0;
  assert.ok(s.wingWake.cloud>.7);
  s.step(2.6,.9,1);
  assert.equal(s.controls.dump,1);
  assert.equal(s.wingWake.cloud,0);
  assert.ok(s.airspeed>65);
});

test("380 condensation starts on the four tilted strakes and responds to incidence and unloading",()=>{
  const s=new Circuit(),streams=engines.map(strakeWake);
  s.practice(true);
  s.step(.6,1,0);
  assert.ok(streams.every(w=>!w.update(s)));
  s.step(.6,1,1);
  s.manual!.inputs.roll=1;
  s.step(.8,1,1);
  for(const [i,stream] of streams.entries()){
    assert.ok(stream.update(s));
    const e=engines[i],b=model();
    strake(b,[0,0,e.z]);
    const m=pylonPose(e,s.controls.tip(e.z),s.controls.mounts[i].pitch),mount=new Group();
    mount.position.set(m.x,m.y,m.z);
    mount.rotation.set(m.angle,0,m.twist,"XYZ");
    mount.updateMatrix();
    const p=b.finish().translate(0,0,-e.z).attributes.position;
    let gap=Infinity;
    const vertex=new Vector3();
    for(let j=0;j<p.count;j++)gap=Math.min(gap,stream.samples[0].point.distanceTo(
      vertex.fromBufferAttribute(p,j).applyMatrix4(mount.matrix)));
    // Half the thickness of the bright trailing edge of the fin.
    assert.ok(Math.abs(gap-.046*.29*.47)<.00001);
    assert.equal(stream.samples.at(-1)!.alpha,0);
  }
  const strength=streams.map(w=>Math.max(...w.samples.map(p=>p.alpha)));
  assert.ok(strength[0]>strength[3] && strength[1]>strength[2]);
  s.manual!.inputs.roll=0;
  s.manual!.inputs.pitch=-1;
  s.step(1,1,1);
  assert.ok(streams.every(w=>!w.update(s)));
});

test("380 centre ailerons follow roll by 350 ms while common droop and lift dump stay together",()=>{
  for(const dt of [.05,.025,1/60]){
    const f=new Circuit();
    f.practice(true);
    const c=f.controls,stick=f.manual!.inputs;
    function run(duration:number){
      while(duration>1e-8){const t=Math.min(dt,duration);f.step(t);duration-=t;}
    }
    const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,a+" vs "+b);
    stick.roll=1;
    run(.35);
    near(c.roll,1);near(c.middleRoll,0);
    for(const side of [-1,1]){
      const offset=c.aileron(side,1,f.flaps);
      near(offset,-droop(f.flaps));
      near(c.aileron(side,0,f.flaps)-offset,2.5*(c.aileron(side,2,f.flaps)-offset));
    }
    run(.1);near(c.middleRoll,.287);
    run(.25);near(c.middleRoll,1);
    stick.roll=-1;run(.45);
    assert.ok(c.roll<0 && c.middleRoll>0);
    near(c.middleRoll,.713);
    c.dump=1;
    for(const side of [-1,1])for(let i=0;i<3;i++)near(c.aileron(side,i,f.flaps),.43);
    f.practice();run(.6);near(f.controls.middleRoll,0);
  }
});

test("380 spoiler pins follow 116 mm strokes and reverse at hydraulic rates without a position jump",()=>{
  const s=new Circuit().controls;
  const check=(stroke:number)=>{
    for(const {index,limit} of spoilerPanels)for(const side of [-1,1]){
      const {hx,hy,armX,armY,closed}=spoilerRams[index-1];
      const a=limit*s.spoiler(side,index),c=Math.cos(a),h=Math.sin(a);
      const length=Math.hypot(hx+armX*c-armY*h,hy+armX*h+armY*c);
      assert.ok(Math.abs(length-closed-stroke)<1e-9);
      assert.ok(Math.abs(s.spoilerTravel(side,index)-stroke)<1e-9);
    }
  };
  check(0);
  s.moveSpoilers(1,.5);check(.05);
  s.moveSpoilers(0,.25);check(.03);
  s.moveSpoilers(1,.86);check(.116);
  assert.equal(spoilerStroke,.116);
  s.moveSpoilers(0,1.44);check(.0008);
  s.moveSpoilers(0,.01);check(0);
  assert.ok(!s.raised(-1) && !s.raised(1));
});

test("380 roll spoilers limit gentle corrections, favour the tip and still follow the air brake",()=>{
  const s=new Circuit().controls;
  s.roll=.45;s.moveSpoilers(0,2);
  for(let i=3;i<=8;i++)assert.ok(s.spoiler(-1,i)*outboardSpoilerLimit<=3*Math.PI/180);
  s.roll=1;s.moveSpoilers(0,2);
  for(let i=4;i<=8;i++)assert.ok(s.spoiler(-1,i)>s.spoiler(-1,i-1));
  s.moveSpoilers(.7,2);
  for(let i=1;i<=8;i++)for(const side of [-1,1])assert.equal(s.spoiler(side,i),.7);
});

test("380 outboard twist follows the moving ailerons under load and unwinds at taxi speed",()=>{
  const f=new Circuit();
  f.practice();
  const c=f.controls;
  f.manual!.inputs.roll=1;
  f.step(1);
  assert.equal(c.twist(1),0);
  assert.equal(c.twist(-1),0);
  f.highLift.preset(0);
  f.speed=96;f.height=600;
  const step=(dt:number)=>c.advance(f,dt,f.pitch,f.bank,f.climbRate);
  for(let i=0;i<30;i++)step(.04);
  const a=c.twist(1);
  assert.ok(a>.015 && a<.03 && Math.abs(c.twist(-1)+a)<1e-8);
  const mount=new WingBend(25);
  assert.equal(mount.set(1.8,a).twistSin,mount.set(1.8,0).twistSin);
  const tip=new WingBend(lastRib);
  assert.ok(tip.set(1.8,a).point(47,6).y<tip.set(1.8,0).point(47,6).y);
  f.manual!.inputs.roll=-1;
  step(.04);
  assert.ok(c.twist(1)>a*.9);
  for(let i=0;i<40;i++)step(.04);
  assert.ok(c.twist(1)<-.015);
  f.speed=6;f.height=0;
  for(let i=0;i<70;i++)step(.04);
  assert.equal(c.twist(1),0);
  assert.equal(c.twist(-1),0);
});

test("380 aileron gap noise follows unequal panel travel, camera position and wing flex",()=>{
  const c=new Circuit().controls,eye={x:48,y:10,z:-28,rightX:0,rightZ:-1};
  assert.equal(aileronEdges(c,-1,1,eye),undefined);
  c.roll=1;
  const onset=aileronEdges(c,-1,1,eye)!;
  assert.ok(onset.pan>0 && onset.gap>.5);
  assert.ok(aileronEdges(c,1,1,eye)!.gain<onset.gain/4);
  c.middleRoll=1;
  const steady=aileronEdges(c,-1,1,eye)!;
  assert.ok(steady.gain<onset.gain && steady.pan>onset.pan);
  c.flex=3;
  assert.ok(aileronEdges(c,-1,1,eye)!.gain>steady.gain);
  c.roll=-1;
  assert.ok(aileronEdges(c,-1,1,eye)!.gap>onset.gap);
  c.dump=1;
  assert.equal(aileronEdges(c,-1,1,eye),undefined);
});

test("380 outer hydraulic flow stops before the delayed centre valve",()=>{
  const f=new Circuit();
  f.practice();
  const c=f.controls,right=new AileronFlow(-1),left=new AileronFlow(1);
  const ear={x:43,y:8,z:0,rightX:0,rightZ:-1};
  const sample=(flow=right,dt=.05)=>flow.sample(c,f.flaps,dt,ear);
  assert.equal(sample(),undefined);
  assert.equal(sample(left),undefined);
  f.manual!.inputs.roll=1;
  f.step(.05);
  const a=sample()!,b=sample(left)!;
  assert.ok(a.outer>0 && a.outer<1 && a.oil>0 && a.azimuth>0);
  assert.ok(b.outer>0 && b.outer<1 && b.oil>0 && b.azimuth<0);
  f.step(.3);sample(right,.3);
  f.step(.05);
  const delayed=sample()!;
  assert.ok(delayed.oil>0 && delayed.outer===0);
  f.step(.4);sample(right,.4);
  assert.equal(sample(),undefined);
  f.manual!.inputs.roll=-1;
  f.step(.05);
  assert.ok(sample()!.outer>0);
  f.step(.1);
  right.reset();
  assert.equal(sample(),undefined);
  f.step(.1);
  assert.equal(sample(right,0),undefined);
  f.practice(true);
  assert.equal(right.sample(f.controls,f.flaps,.05,ear),undefined);
});

test("380 aileron edges rotate at constant radius on a stationary wing as the centre catches up",()=>{
  const root=new Group(),move=flightSurfaces(root,new MeshBasicMaterial(),g=>g);
  const mesh=root.getObjectByName("High lift, spoilers and ailerons") as Mesh;
  const p=mesh.geometry.attributes.position,rest=p.clone(),s=new Circuit().controls;
  assert.deepEqual(ailerons.map(panel=>panel[2].length),[4,4,5]);
  s.roll=-1;
  move(1,s);
  const first=p.clone();
  s.middleRoll=1;
  move(1,s);
  for(const side of [-1,1])for(const [j,[a,b]] of ailerons.entries()){
    let checked=0;
    for(let i=0;i<p.count;i++){
      const z=side*rest.getZ(i);
      if(z<a+.02 || z>b-.02 || rest.getX(i)<section(z)[2]-.005)continue;
      const [x,y]=hingeAxis(z);
      const radius=(q:typeof p)=>Math.hypot(q.getX(i)-x,q.getY(i)-y);
      assert.ok(Math.abs(radius(p)-radius(rest))<.00001);
      assert.equal(first.getY(i)!==p.getY(i),j===1);
      checked++;
    }
    assert.ok(checked>=8);
  }
});

test("380 phases both ailerons and spoilers from the first main contact and cancels at power",()=>{
  const f=new Circuit();
  f.practice(true);
  const gear=f.gearState,c=f.controls,m=f.manual!;
  m.throttle=0;
  f.height=.4;f.pitch=.06;f.bank=.045;f.climbRate=-1;
  const hold=()=>{
    for(let i=0;i<50;i++){
      gear.advance(f,.02,0,f.speed,f.climbRate);
      c.advance(f,.02,f.pitch,f.bank,f.climbRate);
    }
  };
  hold();
  assert.equal(gear.wingContacts,1);
  assert.ok(c.spoilers>0 && c.spoilers<.5 && c.dump>0 && c.dump<.5);
  for(const side of [-1,1])for(let i=0;i<3;i++){
    assert.ok(c.aileron(side,i,f.flaps)>-droop(f.flaps) && c.aileron(side,i,f.flaps)<.12);
  }
  f.height=f.bank=f.climbRate=0;
  m.touchdown=260;
  hold();
  assert.equal(gear.wingContacts,2);
  assert.equal(gear.bodyContacts,2);
  for(const side of [-1,1]){
    for(let i=1;i<=8;i++)assert.equal(c.spoiler(side,i),1);
    for(let i=0;i<3;i++)assert.ok(c.aileron(side,i,f.flaps)>.4);
  }
  m.throttle=1;
  hold();
  assert.ok(!c.dump && Math.abs(c.spoilerTravel(1,1)-.036)<1e-9);
  hold();
  assert.ok(!c.dump && !c.spoilers && c.aileron(1,0,f.flaps)<0);
});

test("380 slats and flaps brake separately before reversing, with the sound following the shaft",()=>{
  for(const fps of [20,60,144]){
    const h=new HighLift(),dt=1/fps;
    h.select(2,0);
    const step=()=>h.advance(dt,0,false,0);
    step();
    const first=flapMotion(0,h.flap,dt);
    assert.ok(first.speed>0 && first.speed<.1);
    for(let i=1;i<2*fps;i++)step();
    const flap=h.flap,slat=h.slat;
    h.select(0,0);
    let split=false,peakF=flap,peakS=slat,previous=1;
    for(let i=0;i<3*fps;i++){
      const start=h.flap,front=h.slat;
      step();
      if(h.slat<front && h.flap>start)split=true;
      const {speed,sign}=flapMotion(start,h.flap,dt);
      assert.ok(Math.abs(speed*sign-previous)<dt/.32+.01);
      previous=speed*sign;
      peakF=Math.max(peakF,h.flap);peakS=Math.max(peakS,h.slat);
    }
    assert.ok(split && Math.abs(peakF-flap-.1744)<.002 && Math.abs(peakS-slat-.1564)<.002);
    assert.deepEqual([h.slat,h.flap,previous],[0,0,0]);
  }
});

test("380 low-speed lock arrests a moving slat and presets never inherit shaft speed",()=>{
  const h=new HighLift();
  h.preset(4);
  h.select(0,170);
  h.advance(1.1,170,true,.11);
  const leading=h.slat,trailing=h.flap;
  h.advance(.5,150,true,.11);
  assert.ok(h.locked && h.slat===leading && h.flap<trailing);
  h.advance(.05,170,true,.11);
  assert.ok(!h.locked && h.slat<leading && h.slat>leading-.01);
  h.preset(2);
  h.advance(1,160,true,.11);
  assert.deepEqual([h.slat,h.flap,h.position],[20,17,2]);
});

test("380 pedestal selections and keys share one moving handle and high-lift transmission",()=>{
  const s=new Circuit();
  s.practice(true);
  const m=s.manual!,h=s.highLift;
  assert.equal(h.handle,4);
  m.setFlap(s,1.97);
  s.step(.1);
  assert.ok(h.lever===2 && h.handle>3 && h.handle<4 && h.flap>32);
  s.step(.4);
  assert.equal(h.handle,2);
  assert.ok(h.flap<33 && h.flap>32);
  m.select(s,"KeyF",true);
  s.step(.2);
  assert.equal(h.handle,1);
  assert.equal(h.label,"1+F");
  m.setFlap(s,0);
  s.step(.3);
  assert.ok(h.locked && h.slat>22);
  assert.equal(h.handle,0);
  s.practice();
  assert.equal(s.highLift.handle,2);
});

test("380 lever 1 keeps slats out while the flaps unload and re-extend independently",()=>{
  const h=new HighLift();
  h.select(1,210);
  h.advance(16,210,true,.05);
  assert.deepEqual([h.label,h.slat,h.flap,h.position],["1",20,0,1]);
  h.advance(4,204,true,.05);
  assert.ok(h.flap>0 && h.flap<8 && h.slat===20);
  h.advance(5,208,true,.05);
  assert.deepEqual([h.label,h.slat,h.flap],["1+F",20,8]);
  h.advance(9,212,true,.05);
  h.advance(10,206,true,.05);
  assert.deepEqual([h.label,h.slat,h.flap],["1",20,0]);
  for(const [lever,slat,flap,down] of [[2,20,17,5],[3,23,26,5],[4,23,33,10]]){
    h.select(lever,155);
    h.advance(16,155,true,.05);
    assert.deepEqual([h.slat,h.flap,h.position],[slat,flap,lever]);
    assert.ok(Math.abs(droop(flap/33)*180/Math.PI-down)<1e-6);
  }
  h.advance(10,187,true,.05);
  h.advance(10,182,true,.05);
  assert.deepEqual([h.lever,h.relief,h.slat,h.flap],[4,true,23,26]);
  h.advance(10,179,true,.05);
  assert.equal(h.flap,33);
  h.select(0,142);
  h.advance(33,142,true,.11);
  assert.deepEqual([h.locked,h.slat,h.flap],[true,23,0]);
  h.advance(1,167,true,.18);
  assert.equal(h.slat,23);
  h.advance(19,167,true,.11);
  assert.deepEqual([h.locked,h.position,h.slat,h.flap],[false,0,0,0]);
});

test("380 loaded tips, nacelles and extended leading edges stay in the published ramp envelopes",()=>{
  const root=new Group(),move=flightSurfaces(root,new MeshBasicMaterial(),g=>g);
  move(1,new Circuit().controls,1);
  const wing=(root.getObjectByName("Flexible wing boxes") as Mesh).geometry.attributes.position;
  const p=(root.getObjectByName("High lift, spoilers and ailerons") as Mesh).geometry.attributes.position;
  // AC 2-3-0 Figs. 001 and 004. Identify the lip vertices before
  // bending the spar, which moves them inboard as well as vertically.
  const lips=[];
  for(const [span,low,high] of [[4.98,3.95,4.10],[9.4,4.60,4.78],[14.2,5.12,5.32],
    [15.44,5.12,5.35],[18.54,5.34,5.61],[21.48,5.53,5.85],[25.08,5.65,6.04],
    [26.31,5.77,6.21],[30.54,5.87,6.40],[34.87,5.96,6.58],[38.79,6.02,6.75]]){
    const [,lead,aft]=section(span);
    for(const side of [-1,1]){
      const indices=[];
      for(let i=0;i<p.count;i++){
        if(Math.abs(p.getZ(i)-span*side)<.0001 && p.getX(i)<lead+.15*(aft-lead))indices.push(i);
      }
      lips.push({indices,low,high,span:span*side});
    }
  }
  for(const kg of fuelLoads){
    const s=new Circuit();
    s.loadFuel(kg);s.practice();
    const rise=s.gearState.lift;
    move(1,s.controls,1);
    for(const {indices,low,high,span} of lips){
      const y=rise+Math.min(...indices.map(i=>p.getY(i)));
      assert.ok(y>=low && y<=high,`span ${span}, height ${y}, fuel ${kg}`);
    }
    for(const side of [-1,1]){
      let top=-Infinity,bottom=Infinity;
      for(let i=0;i<wing.count;i++)if(side*wing.getZ(i)>39.3){
        top=Math.max(top,wing.getY(i)+rise);bottom=Math.min(bottom,wing.getY(i)+rise);
      }
      assert.ok(top>=7.49 && top<=8.27 && bottom>=5.21 && bottom<=5.97);
    }
    for(const e of engines){
      const floor=pylonPose(e,s.controls.tip(e.z)).y+rise-1.97;
      assert.ok(Math.abs(e.z)>20 ? floor>=1.90 && floor<=2.27:floor>=1.05 && floor<=1.30);
    }
  }
});

test("380 droop covers stay joined to the rotating lip and the flexing spar through reversals",()=>{
  const root=new Group(),controls=new Circuit().controls;
  const move=flightSurfaces(root,new MeshBasicMaterial(),g=>g);
  const positions=(name:string)=>(root.getObjectByName(name) as Mesh).geometry.attributes.position;
  const wing=positions("Flexible wing boxes"),nose=positions("High lift, spoilers and ailerons");
  const indices=(p:typeof nose,z:number,side:number,u:number)=>{
    const point=new Vector3(...wingSkin(section(z),u,side)),found:number[]=[];
    for(let i=0;i<p.count;i++)if(new Vector3().fromBufferAttribute(p,i).distanceTo(point)<.00001)found.push(i);
    return found;
  };
  const joints=[-1,1].flatMap(side=>[5.8,11.4].map(z=>{
    const lip=indices(nose,z,side,.137),back=indices(nose,z,side,.14),fixed=indices(wing,z,side,.14);
    assert.ok(lip.length>=2 && back.length && fixed.length);
    const at=(i:number)=>new Vector3().fromBufferAttribute(nose,i);
    return (stroke:number)=>{
      const edge=new Vector3().fromBufferAttribute(wing,fixed[0]);
      for(const i of lip)assert.ok(at(i).distanceTo(at(lip[0]))<.00001);
      for(const i of back)assert.ok(at(i).distanceTo(edge)<.00001);
      assert.ok(at(lip[0]).distanceTo(edge)>.6*stroke);
    };
  }));
  for(const stroke of [0,.6,.27,1,0]){
    controls.flex=3*stroke;
    move(0,controls,stroke);
    for(const check of joints)check(stroke);
  }
});

test("380 slat-only travel moves the leading edges while both trailing edges stay put",()=>{
  const root=new Group(),move=flightSurfaces(root,new MeshBasicMaterial(),g=>g);
  const mesh=root.getObjectByName("High lift, spoilers and ailerons") as Mesh;
  const p=mesh.geometry.attributes.position,rest=p.clone();
  const clean=mesh.geometry.drawRange.count;
  move(0,undefined,20/23);
  const slats=mesh.geometry.drawRange.count;
  assert.ok(slats>clean);
  for(const side of [-1,1]){
    let slat=0,flap=0;
    for(let i=0;i<p.count;i++){
      const z=side*rest.getZ(i);
      if(z<16 || z>24)continue;
      if(rest.getX(i)<36 && rest.getX(i)-p.getX(i)>.52)slat++;
      if(rest.getX(i)>42){
        assert.equal(p.getX(i),rest.getX(i));
        assert.equal(p.getY(i),rest.getY(i));
        flap++;
      }
    }
    assert.ok(slat>20 && flap>20);
  }
  move(.2,undefined,20/23);
  assert.ok(mesh.geometry.drawRange.count>slats);
  move(0,undefined,0);
  assert.equal(mesh.geometry.drawRange.count,clean);
  assert.deepEqual(p.array,rest.array);
});

test("380 spoiler noise follows the projected panels and the camera's right vector",()=>{
  const s=new Circuit().controls,ear={x:35,y:13,z:0,rightX:0,rightZ:-1};
  assert.equal(spoilerWake(s,-1,ear),undefined);
  s.roll=1;s.moveSpoilers(0,2);
  const right=spoilerWake(s,-1,ear)!;
  assert.ok(right.pan>0 && right.gain>0);
  assert.equal(spoilerWake(s,1,ear),undefined);
  assert.equal(spoilerWake(s,-1,{...ear,rightZ:1})!.pan,-right.pan);
  s.moveSpoilers(s.spoiler(-1),2);
  const both=spoilerWake(s,-1,ear)!;
  assert.ok(both.gain>right.gain && both.pan<right.pan);
  assert.equal(spoilerWake(s,1,ear)!.pan,-both.pan);
  s.moveSpoilers(1,2);
  assert.ok(spoilerWake(s,-1,ear)!.height>both.height);
  assert.ok(spoilerWake(s,-1,{...ear,y:150})!.gain<both.gain*.25);
});

test("380 valve sound follows real stroke, falls silent on hold and skips resets and seeks",()=>{
  const s=new Circuit().controls,ear={x:35,y:10,z:0,rightX:0,rightZ:-1};
  const left=new SpoilerFlow(1),right=new SpoilerFlow(-1);
  assert.equal(left.sample(s,.1,ear),undefined);
  assert.equal(right.sample(s,.1,ear),undefined);
  s.roll=1;s.moveSpoilers(0,.2);
  assert.equal(left.sample(s,.2,ear),undefined);
  const up=right.sample(s,.2,ear)!;
  assert.ok(up.level>0 && up.pan>0 && !up.returning && !up.stop);
  s.moveSpoilers(0,.9);right.sample(s,.9,ear);
  assert.equal(right.sample(s,.1,ear),undefined);
  s.roll=0;s.moveSpoilers(0,.1);
  const back=right.sample(s,.1,ear)!;
  assert.ok(back.returning===1 && !back.stop && back.speed<up.speed);
  s.moveSpoilers(0,1);
  assert.ok(right.sample(s,1,ear)!.stop>0);
  assert.equal(right.sample(s,.04,ear),undefined);
  s.moveSpoilers(1,2);assert.equal(right.sample(s,2,ear),undefined);
  s.moveSpoilers(0,.2);right.reset();
  assert.equal(right.sample(s,.2,ear),undefined);
  assert.equal(right.sample(new Circuit().controls,.02,ear),undefined);
});

test("380 spoiler linkages follow six roll panels or all sixteen brakes and disappear at rest",()=>{
  const root=new Group(),s=new Circuit().controls;
  const move=flightSurfaces(root,new MeshBasicMaterial(),g=>g);
  const mesh=root.getObjectByName("High lift, spoilers and ailerons") as Mesh;
  const {drawRange,index,attributes:{position:p,normal:n}}=mesh.geometry;
  const closed=drawRange.count,rest=p.clone();
  const links=[...new Set(index!.array.slice(closed))];
  assert.ok(links.length>0);
  const firstLink=Math.min(...links);
  assert.ok(index!.array.subarray(0,closed).every(i=>i<firstLink));
  const checkUpload=()=>{
    const end=drawRange.count;
    const firstHidden=end===index!.count ? p.count:Math.min(...index!.array.subarray(end));
    assert.ok(index!.array.subarray(0,end).every(i=>i<firstHidden));
    for(const attr of [p,n]){
      assert.deepEqual(attr.updateRanges,firstHidden===p.count ? []:[{start:0,count:firstHidden*attr.itemSize}]);
    }
  };
  // Keep updates pending through several poses, as when the wing is off camera.
  checkUpload();
  // Sample each cylinder at the centre of its blade, clear of the ribs.
  const stations=[7.71,11.48,15.275,18.865,22.27,25.47,28.28,30.77];
  const raised=(sign:number)=>stations.filter(z=>links.some(i=>
    Math.abs(sign*p.getZ(i)-z)<.1 && p.getY(i)>rest.getY(i)+.12)).length;
  for(const sign of [-1,1]){
    s.roll=sign;s.moveSpoilers(0,2);move(0,s);
    checkUpload();
    assert.ok(drawRange.count>closed);
    assert.equal(raised(sign),0);
    assert.equal(raised(-sign),6);
  }
  const rollCount=drawRange.count;
  assert.ok(rollCount<index!.count);
  s.roll=0;s.relief=1;s.moveSpoilers(0,2);move(0,s);
  checkUpload();
  assert.ok(drawRange.count>closed && drawRange.count<rollCount);
  s.relief=0;s.moveSpoilers(1,.03);move(0,s);
  assert.equal(drawRange.count,index!.count);
  checkUpload();
  s.moveSpoilers(1,2);move(0,s);
  assert.deepEqual([raised(-1),raised(1)],[8,8]);
  assert.deepEqual(spoilerPanels.filter(p=>p.backup).map(p=>p.index),[5,6]);
  // Measure the actual angle between stowed and deployed skin chords.
  for(const sign of [-1,1])for(const {a,index} of spoilerPanels){
    const [x,y,z]=wingSkin(section(a),.542,sign);
    const i=rest.array.findIndex((v,i)=>i%3===0 && Math.abs(v-x)<.00001 &&
      Math.abs(rest.array[i+1]-y)<.00001 && Math.abs(rest.array[i+2]-z)<.00001)/3;
    assert.ok(i>=0);
    const angle=(attr:typeof p)=>Math.atan2(attr.getY(i+2)-attr.getY(i),attr.getX(i+2)-attr.getX(i));
    assert.ok(Math.abs((angle(p)-angle(rest))*180/Math.PI-(index<=2 ? 35:50))<.001);
  }
  s.moveSpoilers(0,2);move(0,s);
  assert.equal(drawRange.count,closed);
  assert.deepEqual(p.array,rest.array);
  checkUpload();
  s.flex=1.8;move(0,s);
  checkUpload();
  s.moveSpoilers(.5,2);move(0,s);
  checkUpload();
});

test("380 Fowler panels each ride two supports with a fixed-length drive strut through reversal",()=>{
  for(const [a,b] of flapSpans)assert.equal(flapTracks.filter(([z])=>z>a && z<b).length,2);
  for(const [z] of flapTracks){
    const {position,lever,rod,flap,carriage,length,radius,lugX,lugY,rear,aftX,aftY}=driveGeometry(section(z));
    const t=section(z)[4],link=rearPin.length*travelScale(z);
    let previous=-1;
    for(let i=0;i<=100;i++){
      const f=1-Math.abs(i/50-1);
      position(f);
      assert.ok(i<=50 ? carriage.x>previous:carriage.x<previous);
      previous=carriage.x;
      const ax=lever.x+radius*Math.cos(lever.angle),ay=lever.y+radius*Math.sin(lever.angle);
      assert.ok(Math.hypot(rod.x+length*Math.cos(rod.angle)-ax,rod.y+length*Math.sin(rod.angle)-ay)<1e-9);
      const c=Math.cos(flap.angle),s=Math.sin(flap.angle);
      assert.ok(Math.hypot(rod.x-carriage.x-lugX*c+lugY*s,rod.y-carriage.y-lugX*s-lugY*c)<1e-9);
      if(z!==flapTracks[0][0]){
        const dx=flap.x+aftX*c-aftY*s-rear.x,dy=flap.y+aftX*s+aftY*c-rear.y;
        assert.ok(Math.hypot(dx-link*Math.cos(rear.angle),dy-link*Math.sin(rear.angle))<1e-9);
      }
      const turn=wheelTurn(carriage.x,t);
      assert.ok(Math.abs(turn*rollerRadius*t+Math.hypot(carriage.x,carriage.y))<1e-9);
      for(const u of rollerStations){
        const y=carriage.y+rollerHeight(u)*t;
        assert.ok(Math.abs(y-t*rollerHeight(u+carriage.x/t))<1e-9);
      }
      if(i===25)assert.ok(carriage.x>.6*travelScale(z));
      if(i===50)assert.ok(Math.abs(carriage.x-travelScale(z))<1e-9);
    }
  }
});

test("380 flap drive opens one inspection section and restores the wing when switching cameras",()=>{
  const root=new Group(),s=new Circuit().controls,move=flightSurfaces(root,new MeshBasicMaterial(),g=>g);
  const mesh=(name:string)=>root.getObjectByName(name) as Mesh;
  const frame=mesh("Flexible wing boxes").geometry,leaf=mesh("High lift, spoilers and ailerons").geometry;
  const clean={...leaf.drawRange};
  assert.equal(mesh("Flap drive fittings"),undefined);
  move(0,s,0,true);
  const detail=mesh("Flap drive fittings"),p=detail.geometry.attributes.position;
  const home=p.array.slice();
  assert.ok(detail.visible && frame.drawRange.start>0 && leaf.drawRange.start>0);
  assert.ok(leaf.drawRange.count+leaf.drawRange.start>clean.count);
  s.flex=1.37;move(.68,s,.86,true);
  assert.ok(p.array.every(Number.isFinite) && p.array.some((v,i)=>Math.abs(v-home[i])>.3));
  move(.68,s,.86,false);
  assert.ok(!detail.visible && !frame.drawRange.start && !leaf.drawRange.start);
  s.flex=0;move(0,s);
  assert.deepEqual(leaf.drawRange,clean);
  move(0,s,0,true);
  assert.ok(detail.visible);
  assert.deepEqual(p.array,home);
  move(0,s);
  assert.deepEqual(leaf.drawRange,clean);
});

test("380 aft fairing crowns stay under the moving flap through partial travel and reversal",()=>{
  const root=new Group(),move=flightSurfaces(root,new MeshBasicMaterial(),g=>g);
  const {position:p,uv,color}=(root.getObjectByName("High lift, spoilers and ailerons") as Mesh).geometry.attributes;
  // The last strip also contains the aileron underside at the right.
  const crowns=Array.from({length:p.count},(_,i)=>i).filter(i=>uv.getX(i)<2/3 && uv.getY(i)>0 && uv.getY(i)<.2);
  // The high visibility paint must follow the cone, including on a
  // reversal. Only the five external tracks have painted ends.
  const tips=crowns.filter(i=>color.getX(i)>5*color.getY(i));
  const ends=new Map<number,number>();
  for(const i of tips){
    const z=p.getZ(i);
    const track=flapTracks.find(([center,,,width])=>Math.abs(Math.abs(z)-center)<width/2);
    assert.ok(track);
    const key=Math.sign(z)*track[0],prior=ends.get(key);
    if(prior===undefined || p.getX(i)>p.getX(prior))ends.set(key,i);
  }
  assert.equal(ends.size,10);
  // The blunt end plates have a finite depth. Only the second
  // fairing in from each tip has an outlet beyond that plate.
  for(const [z,i] of ends){
    const end=p.getX(i);
    let low=Infinity,high=-Infinity,aft=end;
    for(let j=0;j<p.count;j++){
      if(Math.abs(p.getZ(j)-z)>.12)continue;
      const x=p.getX(j),y=p.getY(j);
      if(Math.abs(x-end)<1e-4){
        low=Math.min(low,y);high=Math.max(high,y);
      }
      if(x>end)aft=Math.max(aft,x);
    }
    assert.ok(high-low>.15 && high-low<.27);
    if(Math.abs(z)===flapTracks[4][0])assert.ok(aft-end>.3 && aft-end<.36);
    else assert.equal(aft,end);
  }
  const initial=Array.from(ends.values(),i=>[i,p.getY(i)]);
  for(const f of [0,.1,.25,.55,.9,1,.75,.15,0]){
    move(f);
    for(const [i,y] of initial){
      if(!f)assert.equal(p.getY(i),y);
      else assert.ok(p.getY(i)<y-f);
    }
    const a=f*fullFlap*Math.PI/180,c=Math.cos(a),h=Math.sin(a);
    const checked=new Set<number>();
    for(const i of crowns){
      // Take the actual posed vertex back into the flap's rest frame.
      const z=p.getZ(i),rib=section(Math.abs(z)),slide=fowler(f)*travelScale(z);
      const [x,y]=wingSkin(rib,flapHinge,1,0);
      const dx=p.getX(i)-x-slide,dy=p.getY(i)-y+trackDrop*slide;
      const u=(x+dx*c-dy*h-rib[1])/(rib[2]-rib[1]);
      if(u<.834 || u>1)continue;
      const gap=wingSkin(rib,u,1,-1)[1]-(y+dx*h+dy*c);
      assert.ok(gap>.005,`fairing at ${z} m, stroke ${f}, clearance ${gap} m`);
      const track=flapTracks.find(([center,,,width])=>Math.abs(Math.abs(z)-center)<=width/2+1e-4);
      assert.ok(track);
      checked.add(Math.sign(z)*track[0]);
    }
    assert.equal(checked.size,10);
  }
});

test("380 full flaps and the five track fairings clear the runway through rotation",()=>{
  const root=new Group();
  const change=flightSurfaces(root,new MeshBasicMaterial(),g=>g);
  const moving=root.getObjectByName("High lift, spoilers and ailerons") as Mesh;
  const p=moving.geometry.attributes.position;
  // AC A380 §2-3-0, approximate extended edge and track heights in metres.
  const stations=[[5.86,1.54],[14,3.43],[21.5,4.56],[26,5.11],
    [9.9,2.17],[13.35,2.87],[16.2,3.08],[20.75,3.48],[24.72,3.86]];
  const angle=.159;
  for(let j=0;j<=20;j++){
    change(j/20);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=Math.abs(p.getZ(i));
      if(x>52 || z<5.7 || z>26.01)continue;
      assert.ok(y*Math.cos(angle)-(x-bodyGear-1.7)*Math.sin(angle)>.25);
    }
  }
  for(const side of [-1,1])for(const [z,height] of stations){
    let bottom=Infinity;
    for(let i=0;i<p.count;i++){
      if(p.getX(i)<52 && Math.abs(p.getZ(i)-side*z)<.05)bottom=Math.min(bottom,p.getY(i));
    }
    assert.ok(Math.abs(bottom-height)<.1,`at z=${z*side}, got ${bottom} m`);
  }
});

test("380 door cylinders stay pinned, sequence the wing pair later and retrace on reversal",()=>{
  const wells=wheelWells(),root=new Group(),metal=new MeshBasicMaterial();
  wells.cut(skin(1));wells.cut(skin(-1));
  flightSurfaces(root,metal,wells.cut);
  const move=wells.fit(root,metal);
  const drives=root.getObjectByName("Powered gear door actuators") as Mesh;
  const p=drives.geometry.attributes.position;
  function travel(down:number){
    move(gearMotion(down));
    assert.equal(drives.visible,down!==0 && down!==1);
    return p.array.slice();
  }
  const closed=travel(1),first=travel(.73),middle=travel(.62),open=travel(.45);
  const moved=new Set<number>();
  for(let j=0;j<closed.length;j+=3){
    const x=closed[j],wing=x>31 && x<35;
    const side=Math.sign(closed[j+2]),key=side*(wing ? 1:x<10 ? 2:Math.abs(closed[j+2])<2.6 ? 3:4);
    assert.equal(open[j],x);
    if(wing)assert.equal(first[j+1],closed[j+1]);
    else assert.equal(first[j+1],open[j+1]);
    if(open[j+1]<closed[j+1]-.2)moved.add(key);
  }
  assert.equal(moved.size,8);
  assert.deepEqual(travel(.62),middle);
  assert.deepEqual(travel(0),closed);
});

test("380 body doors close around each leg, tuck the forward panels inside and retrace both jacks",()=>{
  const wells=wheelWells(),root=new Group(),metal=new MeshBasicMaterial();
  wells.cut(skin(1));wells.cut(skin(-1));
  const fairing=model();
  belly(fairing);wells.cut(fairing.finish());
  const move=wells.fit(root,metal);
  const p=(root.getObjectByName("Gear doors · powered and strut leaves") as Mesh).geometry.attributes.position;
  const down=p.clone();
  move(gearMotion(0));
  const up=p.clone();
  for(const side of [-1,1]){
    let folded=0;
    for(let i=0;i<p.count;i++){
      if(p.getX(i)<35.48 || side*p.getZ(i)<0)continue;
      assert.ok(down.getY(i)>1.7);
      if(p.getX(i)<39.5 && Math.abs(p.getZ(i))>2.4 && Math.abs(p.getZ(i))<2.8){
        assert.ok(Math.abs(down.getZ(i)-side*2.632)>.31);
        if(down.getY(i)>p.getY(i)+.25)folded++;
      }
    }
    assert.ok(folded>25);
  }
  for(const pose of [.89,.825,.26,.18]){
    move(gearMotion(pose));
    const middle=p.array.slice();
    move(gearMotion(1));
    assert.deepEqual(p.array,down.array);
    move(gearMotion(pose));
    assert.deepEqual(p.array,middle);
    move(gearMotion(0));
    assert.deepEqual(p.array,up.array);
  }
});

test("380 wing fairings ride the legs and both auxiliary doors fold back before the tires swing in",()=>{
  const wells=wheelWells(),root=new Group(),metal=new MeshBasicMaterial();
  wells.cut(skin(1));wells.cut(skin(-1));
  const body=model();
  belly(body);wells.cut(body.finish());
  flightSurfaces(root,metal,wells.cut);
  const move=wells.fit(root,metal);
  const {position:p,uv}=(root.getObjectByName("Gear doors · powered and strut leaves") as Mesh).geometry.attributes;
  move(gearMotion(0));
  const closed=p.clone();
  const ids=Array.from({length:p.count},(_,i)=>i).filter(i=>
    uv.getX(i)>0 && uv.getX(i)<.5 && p.getX(i)>31 && p.getX(i)<35.4);
  const fairing=ids.filter(i=>Math.abs(p.getZ(i))>4.24 && Math.abs(p.getZ(i))<6.74);
  const fold=ids.filter(i=>Math.abs(p.getZ(i))<4.24);
  assert.ok(fairing.length && fold.length);
  for(const down of [1,.8,.55,.34,.15,.34,.55,1,0]){
    const motion=gearMotion(down);
    move(motion);
    const a=(1-motion.wingFold)*Math.PI/2;
    for(const i of fairing){
      const dy=closed.getY(i)-mainTrunnion,dz=Math.abs(closed.getZ(i))-wingTrack;
      assert.ok(Math.abs(p.getY(i)-mainTrunnion-dy*Math.cos(a)-dz*Math.sin(a))<1e-5);
      assert.ok(Math.abs(Math.abs(p.getZ(i))-wingTrack-dz*Math.cos(a)+dy*Math.sin(a))<1e-5);
    }
    if(motion.wingDoor===1)for(const i of fold){
      assert.ok(p.getY(i)>-.62 && Math.abs(p.getZ(i))>.75);
      if(Math.abs(closed.getZ(i))>4.2)assert.ok(Math.abs(p.getZ(i))<1.3);
    }
  }
  assert.deepEqual(p.array,closed.array);
});

test("380 dragstays straighten at downlock and both rigid arms retrace a mid-cycle reversal",()=>{
  const root=new Group(),gear=landingGear(root,new MeshBasicMaterial(),()=>{},true);
  const stays=root.getObjectByName("Body gear dragstays") as Mesh;
  const p=stays.geometry.attributes.position;
  const locked=bodyStay(0),length=Math.hypot(locked.wallX-locked.x,locked.wallY-locked.y)/2;
  const extended=p.array.slice();
  for(let j=0;j<=100;j++){
    const {x,y,kneeX,kneeY,wallX,wallY}=bodyStay(j/100);
    assert.ok(Math.abs(Math.hypot(x-kneeX,y-kneeY)-length)<1e-8);
    assert.ok(Math.abs(Math.hypot(wallX-kneeX,wallY-kneeY)-length)<1e-8);
    assert.ok(j ? kneeY<(wallY+y)/2:kneeY===(wallY+y)/2);
  }
  gear(.57,0);
  const half=p.array.slice();
  assert.notDeepEqual(half,extended);
  gear(0,0);
  assert.equal(stays.visible,false);
  gear(.57,0);
  assert.deepEqual(p.array,half);
  gear(.28,0);gear(1,0);
  assert.equal(stays.visible,true);
  assert.deepEqual(p.array,extended);
});

test("380 wheel instances match the published tire tracks and move with the inclined beams",()=>{
  const f=new Circuit();
  const gear=landingGear(new Group(),new MeshBasicMaterial(),()=>{},true);
  assert.equal(gear.main.count,20);
  assert.equal(gear.front.count,2);
  const m=new Matrix4(),left=new Vector3(),right=new Vector3();
  for(const approach of [false,true]){
    f.practice(approach);
    gear(1,0,0,f.gearState);
    let i=0;
    for(const [k,leg] of f.gearState.legs.entries()){
      const wheels=k ? gear.main:gear.front;
      for(const [j,axle] of leg.axles.entries()){
        wheels.getMatrixAt(k ? i++:0,m);left.setFromMatrixPosition(m);
        wheels.getMatrixAt(k ? i++:1,m);right.setFromMatrixPosition(m);
        const spacing=!k ? 1.05:leg.axles.length===2 ? 1.35:j===1 ? 1.55:1.53;
        assert.ok(Math.abs(left.distanceTo(right)-spacing)<1e-5);
        const shift=leg.x===bodyGear ? bodyJournal*Math.sin(leg.tilt):0;
        assert.equal(leg.dx,shift);
        assert.ok(Math.abs(left.x-leg.x-shift-axle.offset*Math.cos(leg.tilt))<1e-5);
        assert.ok(Math.abs(left.y-leg.radius+leg.extension-axle.offset*Math.sin(leg.tilt))<1e-5);
      }
    }
  }
});

test("380 trucks rock onto the runway and spin up before the nose lowers",()=>{
  const f=new Circuit();
  f.practice(true);
  const g=f.gearState,[nose,wing,body]=g.legs;
  assert.ok(wing.tilt>body.tilt && body.tilt>0 && !g.rolling);
  f.step(67);
  f.manual!.throttle=0;f.manual!.inputs.pitch=.34;
  f.step(1.2);f.manual!.inputs.pitch=0;
  let rocking=false,mainOnly=false,noseImpact=false;
  for(let i=0;i<360;i++){
    f.step(.02);
    if(body.axles[0].contact && !body.axles[2].contact){
      assert.ok(body.axles[0].speed>0 && !body.axles[2].speed);
      rocking=true;
    }
    if(wing.axles[1].contact && !nose.axles[0].contact){
      assert.equal(nose.axles[0].distance,0);
      assert.ok(Math.abs(body.tilt-g.pitch)<1e-6 && body.extension<body.stroke);
      mainOnly=true;
    }
    if(g.nose>.1 && nose.axles[0].slip>0)noseImpact=true;
    for(const leg of g.legs)for(const a of leg.axles){
      const bottom=f.height+g.lift+(pivot-leg.x-leg.dx)*Math.sin(g.pitch)+
        (leg.radius-leg.extension)*Math.cos(g.pitch)+a.offset*Math.sin(leg.tilt-g.pitch)-leg.radius+a.deflection;
      assert.ok(a.deflection>=0 && a.deflection<=leg.limit+.0001);
      if(!a.contact)assert.equal(a.deflection,0);
      assert.ok(a.contact ? Math.abs(bottom)<.0001:bottom>0);
    }
  }
  assert.ok(rocking && mainOnly && noseImpact && g.rolling===1 && !f.tireSlip);
});

test("380 loaded tires flatten at B3, rebound at rotation and settle onto the runway axle by axle",()=>{
  const gear=landingGear(new Group(),new MeshBasicMaterial(),()=>{},true);
  for(const [i,set] of [gear.front,gear.main].entries()){
    const p=set.geometry.attributes.position,t=trucks[i];
    const height=t.radius-t.squash;
    let patch=0,side=0;
    for(let j=0;j<p.count;j++){
      assert.ok(height+p.getY(j)>-1e-6);
      if(Math.abs(height+p.getY(j))<1e-6)patch++;
      side=Math.max(side,p.getZ(j));
    }
    assert.ok(patch>=9 && side>t.width/2+.015);
  }
  const f=new Circuit();
  f.practice();
  const main=f.gearState.legs[2].axles[0];
  assert.equal(main.deflection,trucks[2].squash);
  f.manual!.throttle=1;
  f.step(31.8);
  assert.ok(main.deflection>0 && main.deflection<trucks[2].squash);
  f.manual!.inputs.pitch=1;
  f.step(3.6);
  assert.ok(f.height>0 && !main.contact && !main.deflection);
  f.practice(true);
  const [a,b,c]=f.gearState.legs[2].axles;
  f.step(69);f.manual!.throttle=0;
  let first=false,peak=0;
  for(let i=0;i<240;i++){
    f.step(.02);
    if(a.deflection>.003 && !b.deflection && !c.deflection)first=true;
    peak=Math.max(peak,a.deflection);
  }
  assert.ok(first && peak>b.deflection && b.deflection>.05);
  assert.ok(Math.abs(a.deflection-c.deflection)<1e-6);
});

test("B3 rotates the A380 hubs and sidewall lettering together without moving the tire footprints",()=>{
  const gear=landingGear(new Group(),new MeshBasicMaterial(),()=>{},true);
  for(const set of [gear.front,gear.main]){
    const nose=set===gear.front,angles=new Set<number>();
    const {position,uv}=set.geometry.attributes;
    for(let i=0;i<set.count;i++){
      const copy=set.geometry.clone();
      setParkedWheel(copy,i,nose);
      const p=copy.attributes.position,map=copy.attributes.uv;
      const angle=(uv.getX(0)-map.getX(0))*2*Math.PI;
      angles.add(angle);
      const c=Math.cos(angle),s=Math.sin(angle);
      for(let k=0;k<p.count;k++){
        const x=position.getX(k),y=position.getY(k);
        if(uv.getY(k)>0){
          assert.equal(p.getX(k),x);
          assert.equal(p.getY(k),y);
          assert.equal(map.getY(k)<.5,nose);
        }else{
          assert.ok(Math.abs(p.getX(k)-(x*c-y*s))<1e-6);
          assert.ok(Math.abs(p.getY(k)-(x*s+y*c))<1e-6);
        }
      }
      copy.dispose();
    }
    assert.equal(angles.size,set.count);
  }
});

test("380 inside wheels travel less in a turn and only the rear body axle countersteers",()=>{
  const f=new Circuit();
  f.practice();
  f.speed=6;f.manual!.inputs.yaw=-1;
  f.step(1);
  const [nose,outer,body,inner]=f.gearState.legs;
  assert.ok(nose.axles[0].yaw>0 && body.axles[2].yaw<0);
  assert.equal(body.axles[0].yaw,0);
  assert.equal(inner.axles[1].yaw,0);
  assert.ok(outer.axles[0].distance>inner.axles[0].distance);
  assert.ok(nose.axles[0].split>0 && outer.axles[0].split>0 && body.axles[2].split>0);
});

test("380 steering hardware follows both rear wheel pairs independently and returns to centre",()=>{
  const root=new Group(),f=new Circuit();
  f.practice();
  const gear=landingGear(root,new MeshBasicMaterial(),()=>{},true);
  const beams=root.children.filter(o=>o.name==="6 wheel bogie").map(o=>
    (o.getObjectByName("Axle beam") as Mesh).geometry.attributes.position);
  const rest=beams.map(b=>b.clone());
  assert.equal(beams.length,2);
  for(const steer of [-1.02,.31,1.02,0]){
    f.steering=steer;
    f.gearState.advance(f,.02,0,0,0);
    gear(1,steer,0,f.gearState);
    const m=new Matrix4(),left=new Vector3(),right=new Vector3();
    for(const [j,p] of beams.entries()){
      gear.main.getMatrixAt(8+10*j,m);left.setFromMatrixPosition(m);
      gear.main.getMatrixAt(9+10*j,m);right.setFromMatrixPosition(m);
      const yaw=Math.atan2(left.x-right.x,left.z-right.z);
      const end=trucks[2].axles[2];
      const q=rest[j];
      let tips=0,ram=0;
      for(let i=0;i<p.count;i++){
        const x=q.getX(i),z=q.getZ(i);
        if(x<.25 || !steer){
          assert.equal(p.getX(i),x);
          assert.equal(p.getZ(i),z);
        }
        if(x>1.48 && Math.abs(z)>.52){
          assert.ok(Math.abs(p.getX(i)-end-(x-end)*Math.cos(yaw)-z*Math.sin(yaw))<1e-5);
          assert.ok(Math.abs(p.getZ(i)-z*Math.cos(yaw)+(x-end)*Math.sin(yaw))<1e-5);
          tips++;
        }
        if(x>1.55 && x<end && q.getY(i)>.23 && Math.abs(z)>.28 && Math.abs(p.getX(i)-x)>.003)ram++;
      }
      assert.ok(tips>20 && (steer ? ram>10:ram===0));
    }
  }
});

test("apron joints excite the loaded axles and both wings, then subside at the tug stop",()=>{
  const f=new Circuit();
  const {pavement}=f.gearState;
  f.command();f.step(10);
  assert.equal(pavement.main+pavement.nose,0);
  f.command();
  let bend=0,split=0,front=false,rear=false;
  for(let i=0;i<1400;i++){
    f.step(.04);
    front||=pavement.nose>.2 && pavement.main<.02;
    rear||=pavement.main>.2 && pavement.nose<.02;
    bend=Math.max(bend,Math.abs(f.controls.flex));
    split=Math.max(split,Math.abs(f.controls.tip(1)-f.controls.tip(-1)));
  }
  assert.ok(front && rear && bend>.004 && bend<.05 && split>.002);
  f.step(22);
  assert.equal(pavement.main+pavement.nose,0);
  assert.ok(Math.abs(f.controls.tip(1))<.0001);
});

test("runway response follows rolling speed and ends when the wheels lift off",()=>{
  const f=new Circuit();
  f.practice();
  const g=f.gearState;
  f.speed=64;
  g.advance(f,.02,0,f.speed,0);
  const impulse=g.pavement.common;
  assert.ok(impulse && !g.pavement.main && !g.pavement.nose);
  f.speed=32;
  g.advance(f,.02,0,f.speed,0);
  assert.ok(Math.abs(impulse-4*g.pavement.common)<1e-9);
  f.height=150;
  g.advance(f,.02,0,f.speed,0);
  assert.ok(!g.pavement.common && !g.pavement.split);
  f.height=0;
  g.advance(f,.02,0,f.speed,-1.2);
  assert.ok(g.pavement.common<-.6);
});

test("380 tire spin-up at touchdown takes longer on a wet runway and ends in rolling contact",()=>{
  function contact(wet:number){
    const f=new Circuit();
    f.practice();
    f.speed=68;
    f.step(.15,wet);
    const slip=f.tireSlip;
    assert.ok(slip>0 && f.wheelDistance<5);
    f.step(.32,wet);
    assert.equal(f.tireSlip,0);
    return slip;
  }
  assert.ok(contact(1)>contact(0));
});

test("380 floor noise follows the loaded axles on each side and ends before wheel spin stops",()=>{
  const s=new Circuit();
  s.practice();
  const hear=(side:number,x=bodyGear)=>floorVibration(s,x,side);
  assert.equal(hear(1)+hear(-1),0);
  const m=s.manual!;
  m.throttle=1;
  for(let i=0;i<450 && s.airspeed<75;i++)s.step(.1);
  const left=hear(-1),right=hear(1);
  assert.ok(left>0 && right>0 && right>hear(1,noseGear));
  const axle=s.gearState.legs.find(t=>t.x===bodyGear && t.z>0)!.axles[0];
  const loaded=axle.deflection;
  axle.deflection=0;
  assert.equal(hear(-1),left);
  assert.ok(hear(1)<right);
  axle.deflection=loaded;
  m.inputs.pitch=1;
  s.step(5);
  assert.ok(s.height>0 && axle.speed>0 && !axle.contact);
  assert.equal(hear(1)+hear(-1),0);
});

test("380 axle loads, rolling sound and touchdown deposits follow spin-up and reset together",()=>{
  for(const wet of [0,.9]){
    const s=new Circuit(),sample=new WheelSample();
    s.practice(true);
    const g=s.gearState,marks=g.legs.flatMap(l=>l.axles.map(a=>a.mark));
    s.step(69,wet);
    s.manual!.throttle=0;
    const hear=(delay=0)=>s.soundHistory.wheels(s,delay,sample);
    assert.equal(hear().mainLoad+sample.mainRoll+sample.noseLoad+sample.noseRoll,0);
    assert.equal(g.pavement.marks,0);
    let first=0;
    for(let i=0;i<120;i++){
      s.step(.02,wet);
      if(!first && hear().mainLoad){
        first=s.elapsed;
        assert.ok(sample.mainRoll>0 && sample.mainRoll<s.speed && !sample.noseRoll);
        assert.ok(hear(.03).mainLoad===0 && !sample.mainRoll);
      }
    }
    assert.ok(first>69 && hear().mainLoad>.6 && sample.noseLoad>.6);
    assert.ok(Math.abs(sample.mainRoll-s.speed)<.001 && Math.abs(sample.noseRoll-s.speed)<.001);
    for(const m of marks){
      assert.ok(!m.slip && !m.tail && m.startU-m.endU>8 && m.startU-m.endU<32);
      assert.ok(wet ? m.strength<.08:m.strength>.7);
    }
    const snapshot=marks.map(m=>({...m}));
    s.step(1,wet);
    assert.deepEqual(marks,snapshot);
    s.practice();
    assert.equal(s.gearState.pavement.marks,0);
    assert.equal(hear(1).mainRoll+sample.noseRoll,0);
  }
});

test("380 spin-up smoke stays at the tire tracks and spray stops at liftoff",()=>{
  const f=new Circuit();
  f.practice(true);
  f.step(1);
  f.u=bay.length-390;
  f.height=.48;f.pitch=.061;f.elapsed+=.01;
  const g=f.gearState,wake=g.wake;
  g.advance(f,.01,0,f.speed,-1.5);
  const first=wake.particles.filter(p=>p.life>0);
  assert.deepEqual(first.map(p=>Number((p.v-f.v).toFixed(3))),[-2.632,2.632]);
  assert.ok(first.every(p=>!p.water && !p.dust));
  const station=first[0].u;
  f.height=f.pitch=0;
  for(let i=0;i<60;i++){
    f.u-=f.speed*.01;f.elapsed+=.01;
    g.advance(f,.01,0,f.speed,0);
  }
  assert.equal(first[0].u,station);
  assert.ok(wake.particles.every(p=>p.time<first[0].time+.4));
  f.elapsed+=2;
  assert.ok(f.elapsed>wake.until);
  g.advance(f,.01,1,f.speed,0);
  assert.equal(wake.particles.filter(p=>p.water).length,5);
  const until=wake.until;
  f.height=10;f.elapsed+=.3;
  g.advance(f,.01,1,f.speed,0);
  assert.equal(wake.until,until);
  f.practice();
  f.step(.5,1);
  assert.equal(f.gearState.wake.until,0);
});

test("380 wheels crossing a shoulder emit smoke, dust and scrub only on the matching surface",()=>{
  for(const [v,wet] of [[-37,0],[-54,0],[-54,1]]){
    const s=new Circuit(),wheels=new WheelSample();
    s.practice(true);s.v=v;
    s.step(67,wet);
    const f=s.manual!;
    f.throttle=0;f.inputs.pitch=.34;
    s.step(1.2,wet);f.inputs.pitch=0;
    let squeal=0;
    for(let i=0;i<290 && !f.failed;i++){
      s.step(.02,wet);
      squeal=Math.max(squeal,wheels.capture(s).mainSlip);
    }
    assert.equal(f.failed,"");
    const trail=s.gearState.wake.particles.filter(p=>p.life);
    const shoulder=bay.width/2+airportIsland.shoulder;
    assert.ok(trail.length);
    assert.ok(trail.every(p=>wet ? p.water && !p.dust:!p.water && p.dust===(Math.abs(p.v)>shoulder)));
    s.soundHistory.wheels(s,.1,wheels);
    if(v===-37){
      assert.ok(squeal>5 && wheels.mainGrass>.45 && wheels.mainGrass<.55);
      assert.ok(trail.some(p=>p.dust) && trail.some(p=>!p.dust));
    }else{
      assert.equal(squeal,0);
      assert.equal(wheels.mainGrass,1);
      assert.equal(s.gearState.pavement.marks,0);
    }
    f.returnToRunway(s);
    assert.equal(wheels.capture(s).mainGrass+wheels.noseGrass,0);
    assert.equal(wheels.mainRoll+wheels.noseRoll,0);
  }
});

test("380 wet reverse spray leaves the powered inboard cascade and drifts after stow",()=>{
  const s=new Circuit();
  s.practice();
  const {wake,legs}=s.gearState;
  s.controls.reversers=1;
  s.n1.fill(55);
  wake.advance(s,legs,0);
  assert.equal(wake.until,0);
  s.n1[1]=0;
  s.elapsed+=.1;
  wake.advance(s,legs,1);
  const first=wake.particles.filter(p=>p.rise);
  assert.equal(first.length,3);
  assert.ok(first.every(p=>p.water && p.du<0 && Math.abs(p.v-s.v-engines[2].z)<4));
  const snapshots=first.map(p=>({...p}));
  s.n1[1]=55;s.n1[2]=21;s.elapsed+=.1;
  wake.advance(s,legs,1);
  const next=wake.particles.filter(p=>p.rise && p.time===s.elapsed);
  assert.equal(next.length,6);
  const strength=(sign:number)=>Math.max(...next.filter(p=>sign*(p.v-s.v)>0).map(p=>p.opacity));
  assert.ok(strength(1)>5*strength(-1));
  const end=wake.until;
  s.u-=5;s.elapsed+=.1;s.controls.reversers=0;
  wake.advance(s,legs,1);
  assert.deepEqual(first,snapshots);
  assert.ok(wake.until===end && end>s.elapsed);
});

test("380 blocker doors pivot inside the translating bypass duct and clear the core",()=>{
  const cowl=model();
  exhaust(model(),[0,0,0],cowl);
  const root=new Group(),sleeve=new Mesh(cowl.finish());
  root.add(sleeve);
  // The pylon runs through the crown of the moving cowl.
  const skin=sleeve.geometry.attributes.position;
  for(let j=0;j<skin.count;j++)assert.ok(Math.abs(skin.getZ(j))>skin.getY(j)*.13);
  const move=reverseAssembly(new MeshBasicMaterial())(root,sleeve);
  const blocker=sleeve.getObjectByName("Bypass blocker doors") as Mesh;
  const vanes=root.getObjectByName("Fixed cascade vanes") as Mesh;
  const grid=vanes.geometry.attributes.position,rest=grid.clone();
  move(1);
  const followers=Array.from({length:grid.count},(_,i)=>i).filter(i=>grid.getX(i)>rest.getX(i)+.5);
  // The collars group into three roughly 53° sectors on each half.
  const drives=new Set(followers.map(i=>{
    const z=grid.getZ(i),sector=Math.round(Math.atan2(grid.getY(i),Math.abs(z))/.93);
    return Math.sign(z)*(sector+2);
  }));
  assert.equal(drives.size,6);
  const p=blocker.geometry.attributes.position;
  for(let step=0;step<=40;step++){
    const t=step/40;
    move(t);
    assert.equal(sleeve.position.x,.73*t);
    assert.equal(vanes.visible,t>0);
    assert.equal(blocker.visible,t>0);
    for(const i of followers)assert.ok(Math.abs(grid.getX(i)-rest.getX(i)-sleeve.position.x)<1e-6);
    let min=Infinity;
    for(let i=0;i<p.count;i++){
      const r=Math.hypot(p.getY(i),p.getZ(i));
      // Allow for the chord between adjacent vertices on the duct wall.
      const limit=1.571-(p.getX(i)-3.037)*.079/1.713;
      assert.ok(r<limit-.004 && r>1.08);
      min=Math.min(min,r);
    }
    if(step===40)assert.ok(min<1.11);
  }
  move(0);
  assert.ok(!blocker.visible && !vanes.visible);
});

test("380 electric sleeves accelerate, brake on cancellation and lock without driving the hydraulic pumps",()=>{
  const s=new Circuit();
  s.practice();s.step(2);
  const c=s.controls,f=s.manual!,a=c.sleeve(1)!,b=c.sleeve(2)!;
  assert.ok(!c.sleeve(0) && !c.sleeve(3));
  f.select(s,"KeyV");f.reversePower=0;
  s.step(.1);
  const initial=a.rate;
  s.step(.45);
  assert.ok(a.rate>initial && initial>0 && a.position>b.position && b.position>0);
  const p=a.position;
  f.select(s,"KeyV");s.step(.08);
  assert.ok(a.position>p && a.rate>0);
  s.step(.31);
  assert.ok(a.rate<0 && !a.strike);
  assert.equal(s.hydraulics.green+s.hydraulics.yellow,0);
  const sample=new EngineSample();
  assert.equal(sample.capture(s,1).sleeveRate,a.rate);
  assert.equal(sample.capture(s,0).sleeveRate,0);
  for(let i=0;i<100 && c.reversers;i++)s.step(.02);
  assert.equal(c.reversers,0);
  assert.ok(a.strike && b.strike);
  assert.equal(s.soundHistory.engine(s,1,.25,sample).sleeveStrike,0);
  s.step(.8);
  assert.equal(a.strike+b.strike,0);
});

test("380 reverse spools up only engines two and three once the sleeves open",()=>{
  const f=new Circuit();
  f.practice();
  f.manual!.select(f,"KeyV");
  f.step(1);
  assert.ok(f.controls.reversers>0 && f.controls.reversers<1);
  assert.deepEqual(f.n1,[21,21,21,21]);
  f.step(4);
  assert.equal(f.controls.reversers,1);
  assert.ok(f.n1[1]>50 && f.n1[2]>50 && f.n1[0]===21 && f.n1[3]===21);
  f.manual!.select(f,"KeyV");
  f.manual!.inputs.throttle=1;
  f.step(.8);
  assert.equal(f.controls.reversers,1);
  assert.ok(f.n1[1]<50 && f.n1[1]>36);
  f.step(1.6);
  assert.ok(f.controls.reversers>0 && f.controls.reversers<1);
  assert.equal(f.manual!.throttle,0);
  f.manual!.inputs.throttle=0;
  f.step(1.6);
  assert.equal(f.controls.reversers,0);
  assert.deepEqual(f.n1,[21,21,21,21]);
});

test("380 autobrake blends with reverse and heats just the braked pairs through the exit",()=>{
  const f=new Circuit(),b=f.brakes;
  for(const delay of [9,82,42,180,55]){f.command();f.step(delay);}
  f.command();
  // Start at flare entry. The approach speed and flap schedule change
  // the time to the runway, but braking must still wait for the wheels.
  for(let i=0;i<600 && f.phase!=="flare";i++)f.step(1);
  assert.equal(f.phase,"flare");
  const start=f.speed;
  assert.equal(b.decel,0);
  for(let i=0;i<120 && f.phase!=="land";i++)f.step(.05);
  f.step(.45);
  assert.equal(f.phase,"land");
  assert.ok(f.speed<start && b.target && b.decel<1);
  f.step(6);
  assert.ok(b.achieved && f.n1[1]>50 && b.decel<1);
  const early=b.decel;
  f.step(17);
  const wheel=f.soundHistory.wheels(f,0,new WheelSample());
  assert.ok(b.decel>early+1 && f.n1[1]<25 && wheel.braking===b.decel);
  assert.equal(b.pairs.length,8);
  assert.ok(b.pairs.every(p=>p.energy>0 && p.disc>p.indicated && p.indicated>20));
  const sensed=b.hottest;
  f.step(12);
  assert.ok(!b.achieved && !b.decel && b.hottest>sensed);
  f.takeControls();
  assert.equal(f.brakes,b);
  f.practice();
  assert.ok(f.brakes.hottest===20 && f.brakes.pairs.every(p=>!p.pressure && !p.energy));
});
test("380 separates body parking brakes, wet grip and the free aft wheels on retraction",()=>{
  const f=new Circuit();
  f.step(1);
  for(const [i,p] of f.brakes.pairs.entries()){
    assert.equal(p.pressure>0,i%4>=2);
    assert.equal(p.energy,0);
  }
  f.practice();
  const m=f.manual!;
  f.speed=40;m.inputs.brakes=1;
  f.step(.08,1);
  assert.ok(f.brakes.limited && !f.brakes.decel);
  f.step(1.2,1);
  assert.ok(f.brakes.limited && f.brakes.decel>2 && f.brakes.decel<2.8);
  f.practice();
  const gear=f.gearState;
  f.speed=72;
  gear.advance(f,.4,0,0,0);
  f.height=20;f.gear=.75;
  for(let i=0;i<60;i++)gear.advance(f,.05,0,72,0);
  for(const leg of gear.legs.filter(t=>t.z)){
    assert.ok(leg.axles.slice(0,2).every(a=>!a.speed));
    if(!leg.wing)assert.ok(leg.axles[2].speed>60);
  }
});

test("380 hands partial reverse to the pilot and holds at idle reverse until stow",()=>{
  const f=new Circuit();
  for(let i=0;i<1500 && f.phase!=="land";i++){
    if(f.prompt)f.command();
    f.step(1);
  }
  assert.equal(f.reversePower,1);
  for(let i=0;i<300 && f.speed>36;i++)f.step(.1);
  assert.ok(f.reversePower>.45 && f.reversePower<.55);
  const power=f.reversePower;
  f.takeControls();
  const m=f.manual!;
  assert.equal(m.reversePower,power);
  assert.equal(m.throttle,0);
  m.inputs.throttle=-1;
  f.step(5);
  assert.equal(f.reversePower,0);
  assert.equal(f.controls.reversers,1);
  assert.deepEqual(f.n1,[21,21,21,21]);
  m.inputs.throttle=1;
  f.step(1.6);
  // The lever now leads the fan by the time needed to load both
  // downstream spools. Hold the lever at half reverse and let it settle.
  assert.ok(m.reversePower>.49 && m.reversePower<.51);
  assert.ok(f.n1[1]>31 && f.n1[1]<35 && f.n1[2]>31 && f.n1[2]<35);
  m.inputs.throttle=0;
  f.step(.65);
  assert.ok(f.n1[1]>36 && f.n1[2]>36 && f.n1[0]===21 && f.n1[3]===21);
});

test("380 step thrust leads with N3 and the four fans accelerate independently then settle",()=>{
  const f=new Circuit();
  f.practice();
  f.manual!.throttle=1;
  f.step(2);
  assert.equal(new Set(f.n1.map(n=>n.toFixed(2))).size,4);
  for(const [i,c] of f.cores.entries()){
    const hp=(c.n3-59)/37,ip=(c.n2-43)/51,lp=(f.n1[i]-21)/72;
    assert.ok(hp>ip && ip>lp && lp>.23 && lp<.35);
  }
  f.step(6);
  for(const [i,n] of f.n1.entries())assert.ok(Math.abs(n-(93-.432*i))<1e-8);
  f.manual!.throttle=0;
  f.step(.7);
  for(const [i,c] of f.cores.entries()){
    const hp=(c.n3-59)/37,ip=(c.n2-43)/51,lp=(f.n1[i]-21)/72;
    assert.ok(hp<ip && ip<lp && lp<1);
  }
});

test("380 runway flex follows the airfoils through manual rotation at both physics rates",()=>{
  for(const dt of [.05,1/60]){
    const s=new Circuit();
    s.practice();
    s.speed=68;
    const takeoff=wingLoad(s,0,dt);
    s.highLift.select(0,130);
    assert.equal(wingLoad(s,0,dt),takeoff);
    s.highLift.preset(0);
    assert.ok(wingLoad(s,0,dt)<takeoff*.6);
    s.practice();
    s.manual!.throttle=1;
    const c=s.controls;
    let peak=0,free=false;
    for(let i=0;i*dt<36;i++){
      if(i*dt>=31.9)s.manual!.inputs.pitch=1;
      const before=c.flex;
      s.step(dt,.9,1);
      if(!free && s.height>0){
        free=true;
        assert.ok(c.flex>1.7 && c.flex<1.9);
      }
      peak=Math.max(peak,Math.abs(c.flex-before)/dt);
    }
    assert.ok(free && !s.manual!.failed);
    assert.ok(peak<1);
  }
});

test("380 static departure waits for all four fans, unloads the trucks and pitches through liftoff",()=>{
  for(const dt of [.05,1/60]){
    const f=new Circuit(),g=f.gearState;
    for(const wait of [9,82,42,180,55]){f.command();f.step(wait);}
    assert.equal(f.phase,"ready");
    f.command();
    const start=f.u;
    // A slow inboard fan must hold the brakes even if engine 4 is ready.
    f.started[1]=false;
    f.step(6);
    assert.ok(f.n1[3]>49 && f.u===start && !f.speed);
    f.started[1]=true;
    let moved=false,nose=false,body=false,free=false,unloaded=0,peak=0;
    for(let i=0;i*dt<80 && f.height<3;i++){
      const pitch=f.pitch;
      f.step(dt);
      if(!moved && f.speed){
        moved=true;
        assert.ok(f.n1.every(n=>n>48.9 && n<=50.1));
      }
      peak=Math.max(peak,(f.pitch-pitch)/dt);
      assert.ok(f.pitch>=pitch-1e-8);
      if(!f.pitch && f.speed>68){
        assert.equal(g.rolling,1);
        assert.ok(g.legs[2].extension>.2 && f.controls.flex>.75);
      }
      if(!g.legs[0].axles[0].contact && g.wingContacts)nose=true;
      if(!g.wingContacts && g.bodyContacts)body=true;
      if(g.rolling && !g.legs[2].flex)unloaded+=dt;
      if(!g.rolling && !free){
        assert.ok(f.controls.flex>1.7 && f.controls.flex<1.9);
        assert.ok(g.legs.every(leg=>Math.abs(leg.extension-leg.stroke)<1e-6));
        free=true;
      }
      if(free)assert.equal(g.rolling,0);
    }
    assert.ok(moved && nose && body && free && unloaded<=.1);
    assert.ok(Math.abs(peak*180/Math.PI-3)<.01);
  }
});

test("380 guided climb and flare meet their adjacent flight paths without a rate step",()=>{
  const up=(x:number)=>guidedHeight(x,40000);
  const down=(x:number)=>guidedHeight(40000,x);
  assert.equal(up(0),0);
  assert.ok(up(5)<.001);
  assert.equal(down(0),0);
  assert.ok(Math.abs(down(390)-15.24)<.15);
  for(const [height,points] of [[up,[600,300+1094/.131,300+1186/.131]],[down,[260,22000]]] as const){
    for(const x of points){
      const left=(height(x)-height(x-.1))*10,right=(height(x+.1)-height(x))*10;
      assert.ok(Math.abs(left-right)<.0001);
    }
  }
  let last=0;
  for(let x=0;x<450;x++){
    const slope=down(x+1)-down(x);
    assert.ok(slope>last-1e-8 && slope<.053);
    last=slope;
  }
});

test("380 handoff preserves the aircraft, moving gear, flap position and engine speeds",()=>{
  const f=new Circuit();
  f.takeControls();
  assert.equal(f.phase,"docked");
  for(let i=0;i<4500 && f.height<55;i++){
    if(f.prompt)f.command();
    f.step(.1);
  }
  const pose=()=>[f.u,f.v,f.yaw,f.pitch,f.bank,f.speed,f.climbRate,f.height,f.gear,f.flaps,f.slats,f.lever,...f.n1];
  const before=pose();
  assert.ok(f.height>=55 && f.gear>0 && f.gear<1);
  f.takeControls();
  assert.deepEqual(pose(),before);
  const m=f.manual!;
  assert.equal(m.gearDown,false);
  assert.equal(m.flap,2);
  assert.equal(m.throttle,f.lever);
  f.step(.1);
  assert.ok(f.gear<before[8] && f.height>before[7] && f.height<before[7]+2);
  assert.equal(m.failed,"");
});

test("27R manual departure needs rotation, unlocks gear after liftoff and banks into the turn",()=>{
  const f=new Circuit();
  f.practice();
  const m=f.manual!;
  m.select(f,"KeyG");
  assert.equal(m.gearDown,true);
  m.select(f,"KeyB");
  m.throttle=1;
  f.step(6);
  assert.equal(f.speed,0);
  m.select(f,"KeyB");
  for(let i=0;i<450 && f.airspeed<75;i++)f.step(.1);
  assert.equal(f.height,0);
  assert.equal(m.cue(f),"Rotate");
  m.inputs.pitch=1;
  f.step(5);
  m.inputs.pitch=0;
  assert.ok(f.height>5 && f.climbRate>5);
  m.select(f,"KeyG");
  m.select(f,"KeyF",true);
  m.select(f,"KeyF",true);
  f.step(13.2);
  const yaw=f.yaw;
  m.inputs.roll=.6;
  f.step(2);
  assert.ok(f.yaw<yaw && f.bank<-.2);
  assert.ok(f.gear===0 && f.flaps>0);
  f.step(1);
  assert.equal(f.flaps,0);
  assert.equal(m.failed,"");
});

test("380 can retry the last part of a manual final and fly a different outcome",()=>{
  const s=new Circuit();
  s.practice(true);
  const f=s.manual!,wing=s.controls,leg=s.gearState.legs[2];
  for(let i=0;i<1040;i++)s.step(.05,1,1);
  const state=()=>[s.height,s.speed,s.pitch,s.u,s.v,s.climbRate,f.throttle,f.trim,
    s.fuel.used,...s.n1,wing.flex,leg.extension,s.brakes.pairs[0].disc,s.gear,f.flap];
  const approaching=state();
  s.step(3.8,1,1);f.motion.south=10;s.step(9.1,1,1);
  f.inputs.pitch=-1;s.step(2,1,1);f.inputs.pitch=0;s.step(4,1,1);
  assert.equal(f.failed,"Hard landing");
  assert.ok(f.touchdown!>800 && f.canRewind);
  s.wingLights="On";
  f.rewind(s);
  assert.ok(s.manual===f && !f.failed && f.touchdown===undefined);
  assert.deepEqual(state(),approaching);
  assert.equal(f.motion.south,10);
  assert.equal(s.wingLights,"On");
  assert.equal(s.soundHistory.engine(s,0,1,new EngineSample()).time,s.elapsed);
  assert.equal(s.soundHistory.wheels(s,.2,new WheelSample()).rolling,0);
  assert.ok(!s.gearState.wake.until && !s.wingWake.until);
  f.throttle=1;f.inputs.pitch=1;s.step(2.5,1,1);f.inputs.pitch=0;s.step(9,1,1);
  assert.ok(s.height>100 && s.climbRate>4 && !f.failed && f.canRewind);
  f.rewind(s);
  assert.deepEqual(state(),approaching);
});

test("380 rewind stops at takeover, refuelling, tow and new flight boundaries",()=>{
  const s=new Circuit();
  s.practice();
  const f=s.manual!;
  s.step(3);
  assert.ok(f.canRewind);
  s.loadFuel(180000);
  assert.ok(!f.canRewind);
  s.v=100;s.step(.1);
  f.returnToRunway(s);
  assert.ok(!f.canRewind && f.park);
  const start=s.elapsed;
  s.step(.5);f.select(s,"KeyF");s.step(6);
  f.rewind(s);
  assert.ok(s.elapsed===start && f.flap===2 && s.fuel.block===180000 && !s.v);
  s.step(.1);s.practice(true);
  f.rewind(s);
  assert.ok(s.height>250 && !s.manual!.canRewind);
});

test("380 can run onto the grass at speed, steer back, brake and depart in the same flight",()=>{
  for(const wet of [0,1]){
    const s=new Circuit();
    s.practice();
    const f=s.manual!,c=f.inputs,ground=s.gearState.pavement;
    const run=(ticks:number)=>{for(let i=0;i<ticks;i++)s.step(.1,wet);};
    c.throttle=1;run(84);c.throttle=0;
    c.yaw=1;run(18);c.yaw=0;run(33);
    // The old 55 cm margin ended this run just inside the edge.
    const nose=s.gearState.legs[0].axles[0];
    assert.ok(nose.v< -bay.width/2+.55 && nose.v> -bay.width/2);
    assert.equal(f.failed,"");
    run(1);
    assert.ok(nose.v< -bay.width/2);
    assert.equal(ground.grass,0);
    assert.equal(f.failed,"");
    run(23);
    assert.ok(ground.grass>0 && ground.grass<.95);
    c.throttle=-1;run(32);c.throttle=0;
    assert.ok(ground.grass>.99 && s.v< -65 && f.canReturn(s));
    assert.equal(f.warning(s),undefined);
    c.yaw=-1;run(74);c.yaw=0;run(60);
    c.yaw=1;run(33);c.yaw=0;
    assert.ok(Math.abs(s.v)<6 && !ground.grass && !f.canReturn(s));
    c.brakes=1;run(147);c.brakes=0;
    assert.equal(s.speed,0);
    assert.ok(s.u>2500 && s.u<2700);
    c.throttle=1;run(330);c.pitch=1;run(60);
    assert.ok(s.height>5 && s.manual===f && !f.failed);
  }
});

test("380 grass bearings use the nose direction, nearest strip and both runway ends",()=>{
  const s=new Circuit();
  s.practice();
  const f=s.manual!;
  f.park=false;
  for(const axis of [0,bay.separation]){
    const cue=(u:number,v:number,yaw:number)=>{
      s.u=u;s.v=axis+v;s.yaw=yaw;
      s.gearState.advance(s,.02,0,0,0);
      return f.cue(s);
    };
    const mid=bay.length/2;
    assert.equal(cue(mid,-73,Math.PI/2),"Grass · Runway left");
    assert.equal(cue(mid,-73,-Math.PI/2),"Grass · Runway right");
    assert.equal(cue(mid,73,0),"Grass · Runway ahead");
    assert.equal(cue(mid,73,Math.PI),"Grass · Runway behind");
    assert.equal(cue(-90,0,Math.PI/2),"Grass · Runway behind");
    assert.equal(cue(bay.length+90,0,Math.PI/2),"Grass · Runway ahead");
    assert.equal(cue(mid,0,Math.PI/2),undefined);
  }
});

test("380 trucks rock across the shoulder and keep the rendered tires on the loaded surface",()=>{
  const f=new Circuit(),body=new Group(),pose=new Matrix4(),point=new Vector3();
  const draw=landingGear(body,new MeshBasicMaterial(),()=>{},true);
  f.practice();
  const g=f.gearState,c=f.manual!.inputs;
  c.throttle=1;f.step(8.4);c.throttle=0;
  c.yaw=1;f.step(1.8);c.yaw=0;f.step(3.8);
  let tilt=0,roll=0,split=0;
  for(let step=0;step<100;step++){
    if(step===34)c.throttle=-1;
    f.step(.05);
    draw(1,f.steering,0,g);
    body.rotation.set(g.bank,f.yaw,-g.pitch,"YZX");
    let index=0;
    for(const [i,leg] of g.legs.entries()){
      const set=i ? draw.main:draw.front;
      if(i)tilt=Math.max(tilt,Math.abs(leg.tilt-g.pitch));
      roll=Math.max(roll,Math.abs(g.bank));
      for(const a of leg.axles){
        split=Math.max(split,Math.abs(a.uneven));
        for(const side of [1,-1]){
          set.getMatrixAt(i ? index++:side===1 ? 0:1,pose);
          point.setFromMatrixPosition(pose);
          point.x-=pivot;point.applyQuaternion(body.quaternion);
          const flex=a.deflection+side*a.uneven;
          const height=g.lift+point.y-leg.radius+flex;
          const bed=a.bed+side*(a.camber+leg.cross*a.track*.5);
          assert.ok(flex>=0 && flex<=leg.limit+.0001);
          assert.ok(flex ? Math.abs(height-bed)<.0005:height>=bed-.0005);
        }
      }
    }
  }
  assert.ok(tilt>.01 && roll>.005 && split>.01);
  assert.ok(g.field.heave.position<-.09 && !f.manual!.failed);
  c.throttle=0;c.brakes=1;f.step(22);c.brakes=0;
  assert.ok(!f.speed && g.lift<-.09 && !f.manual!.failed);
  const tire=g.legs[1].axles[0];
  assert.ok(tire.leftSoil>.99 && tire.rightSoil>.99);
  f.manual!.returnToRunway(f);
  assert.equal(g.lift,f.fuel.stance);
  assert.equal(g.bank,0);
  assert.ok(g.legs.every(l=>!l.bed && !l.grade && !l.cross));
  const soil=tire.leftSoil;
  f.step(1);
  assert.equal(tire.leftSoil,soil);
  f.manual!.park=false;f.speed=25;
  f.step(4);
  assert.ok(tire.leftSoil>.3 && tire.leftSoil<.5);
});

test("380 tread pickup follows individual tire contact and rewind restores the clean tire",()=>{
  const f=new Circuit();
  f.practice();f.manual!.park=false;
  f.u=2300;f.v=-(bay.width/2+airportIsland.shoulder);f.speed=7;
  const nose=f.gearState.legs[0].axles[0];
  f.step(4);
  assert.ok(nose.leftSoil>.9);
  assert.equal(nose.rightSoil,0);
  f.manual!.rewind(f);
  assert.equal(nose.leftSoil,0);
  assert.equal(f.gearState.field.roll.position,0);
});

test("380 shoulder knocks follow the loaded trucks, survive flyby delay and stay silent on a tow",()=>{
  function crossing(outbound:boolean){
    const f=new Circuit(),sample=new WheelSample(),heard=new AxleStrikes("edges");
    f.practice();
    f.u=2600;f.v=outbound ? -22:-53;f.yaw=-Math.PI/2+(outbound ? .26:-.26);
    f.gearState.park(f);
    f.manual!.park=false;f.speed=31;
    sample.capture(f);heard.seed(sample,sample);
    assert.ok(sample.edges.every(e=>!e));
    f.step(1.35);
    f.soundHistory.wheels(f,.7,sample);
    assert.ok(sample.edges.every(e=>!e));
    sample.capture(f);
    assert.ok(heard.read(sample,0)>0);
    assert.equal(heard.read(sample,0),0);
    assert.ok(sample.edges.slice(1).some(e=>!e));
    f.step(2);
    sample.capture(f);
    assert.ok(sample.edges.every(e=>e>0));
    assert.ok(sample.impacts.every(e=>!e));
    const rolled=sample.edges.slice();
    f.step(1);
    if(outbound)f.manual!.returnToRunway(f);
    assert.deepEqual(sample.capture(f).edges,rolled);
    return rolled.reduce((sum,e)=>sum+e,0);
  }
  assert.ok(crossing(false)>crossing(true));
});

test("380 anti-skid limits follow the eight braked axles across the shoulder",()=>{
  function stop(v:number,wet:number){
    const s=new Circuit();
    s.practice();
    const f=s.manual!,gear=s.gearState;
    f.park=false;s.u=3100;s.v=v;s.speed=37.5;
    s.step(.4,wet,wet);
    const start=s.u;
    f.inputs.brakes=1;
    s.step(.8,wet,wet);
    if(v===-37){
      const pairs=s.brakes.pairs;
      // The port trucks are on grass while the starboard trucks
      // and the nose are still supported by the paved shoulder.
      for(let i=0;i<4;i++)assert.ok(pairs[i].pressure<.8*pairs[i+4].pressure);
      assert.deepEqual(gear.turf.trails.map(t=>t.active),[false,true,true,false,false]);
    }
    s.step(21,wet,wet);
    assert.equal(f.failed,"");
    assert.equal(s.speed,0);
    assert.equal(gear.pavement.mainBump,0);
    const distance=start-s.u;
    if(!v)assert.equal(gear.turf.trails.length,0);
    if(v===-77){
      for(const trail of gear.turf.trails){
        assert.ok(trail.count>trailLength);
        assert.equal(trail.rows.length,trailLength);
        assert.ok(trail.rows.every(row=>row.v< -bay.width/2-airportIsland.shoulder));
      }
      f.rewind(s);
      assert.ok(s.speed>0 && !gear.turf.trails.length);
      s.step(.3,wet,wet);
      assert.ok(gear.turf.trails.every(t=>t.rows[0].start));
      f.returnToRunway(s);
      assert.ok(gear.turf.trails.every(t=>!t.active));
    }
    return distance;
  }
  let dry=0;
  for(const wet of [0,1]){
    const paved=stop(0,wet),split=stop(-37,wet),grass=stop(-77,wet);
    assert.ok(paved<split && split<grass);
    if(wet)assert.ok(grass>dry);
    else dry=grass;
  }
});

test("380 shoulder and taxiway support is independent of speed and the optional tow keeps the flight",()=>{
  for(const axis of [0,bay.separation]){
    const s=new Circuit();
    s.practice();
    const f=s.manual!,gear=s.gearState,sign=axis ? -1:1;
    s.u=3100;s.speed=21;
    for(const v of [-30,30,bay.parallel]){
      s.v=axis+sign*v;s.step(.1);
      assert.ok(!f.failed && !f.canReturn(s) && !gear.pavement.grass);
    }
    s.v=axis+sign*90;f.select(s,"KeyF");f.select(s,"BracketRight");s.step(1);
    const before=[s.elapsed,s.u,s.slats,s.flaps,f.flap,f.trim,...s.n1];
    assert.ok(f.canReturn(s));
    f.returnToRunway(s);
    assert.deepEqual([s.elapsed,s.u,s.slats,s.flaps,f.flap,f.trim,...s.n1],before);
    assert.ok(s.manual===f && !f.failed && f.park && !f.canReturn(s));
    assert.ok(!s.speed && !f.throttle && !gear.pavement.grass);
    assert.equal(s.v,axis);
    assert.ok(gear.legs.every(leg=>leg.axles.every(a=>!a.speed && !a.slip && a.contact)));
    f.select(s,"KeyB");f.throttle=.6;s.step(5);
    assert.ok(s.speed>1 && s.u<before[1] && !f.failed);
  }
});

test("380 runway overruns use the grass beyond the threshold and allow recovery at the water",()=>{
  const s=new Circuit();
  s.practice();
  const f=s.manual!;
  s.u=2;s.speed=32;s.step(4);
  assert.ok(s.u< -100 && !f.failed && f.canReturn(s));
  s.step(15);
  assert.equal(f.failed,"Water contact");
  f.returnToRunway(s);
  assert.ok(!f.failed && f.park && s.u>0 && !s.speed);
  f.select(s,"KeyB");f.throttle=.5;
  const start=s.u;s.step(6);
  assert.ok(s.u>start);
});

test("manual final supports a flare and rollout, a gear warning, or a go-around",()=>{
  function final(){
    const f=new Circuit();
    f.practice(true);
    f.step(67);
    assert.ok(f.height>11 && f.height<16 && f.climbRate<0);
    return f;
  }
  const stop=(wet:number)=>{
    const f=final(),m=f.manual!;
    m.throttle=0;
    m.inputs.pitch=.34;
    f.step(1.2,wet);
    m.inputs.pitch=0;
    f.step(5.2,wet);
    assert.ok(m.touchdown!>0 && m.touchdown!<550 && !f.height);
    assert.ok(f.u>3000 && f.u<3500);
    m.select(f,"KeyV");
    assert.ok(m.reverse);
    m.inputs.brakes=1;
    f.step(26,wet);
    assert.equal(m.failed,"");
    assert.equal(f.speed,0);
    return f.u;
  };
  assert.ok(stop(1)<stop(0)-50);
  const missed=final(),m=missed.manual!;
  m.select(missed,"KeyG");
  missed.step(.3);
  assert.equal(m.warning(missed),"Gear not down");
  m.throttle=1;
  m.inputs.pitch=.7;
  missed.step(5);
  assert.ok(missed.height>8 && missed.climbRate>0);
  assert.equal(m.touchdown,undefined);
  assert.equal(m.failed,"");
});

test("B3 fits the double decker and interlocks bridge travel, push and start",()=>{
  const f=new Circuit();
  assert.equal(trucks.reduce((n,t)=>n+t.axles.length*2,0),22);
  assert.equal(parkingNose-noseGear,b3.stop);
  assert.ok(2*b3.halfWidth-span>12);
  assert.ok(parkingNose-length-bay.parallel>40);
  assert.ok(325.16-parkingNose>5);
  assert.ok(engines.every(e=>e.y-1.97>=1.05 && Math.abs(e.z)+1.97<span/2));
  f.command();f.step(4);f.command();f.start(2);
  assert.ok(f.bridge>.48 && f.bridge<.52);
  assert.equal(f.speed,0);
  assert.ok(!f.started.some(Boolean));
  f.step(4.1);f.command();f.step(8);f.start(1);
  assert.equal(f.bridge,0);
  assert.ok(!f.started[1]);
  f.step(71);f.start(1);f.step(24);
  assert.deepEqual(f.n1,[0,21,0,0]);
  assert.equal(f.phase,"start");
});

function onPavement(f:Circuit){
  for(const t of trucks)for(const [index,axle] of t.axles.entries())for(const side of [-1,1]){
    const dx=t.x+axle-pivot,z=t.z+side*t.track[index]/2;
    const u=f.u+dx*Math.sin(f.yaw)-z*Math.cos(f.yaw);
    const v=f.v+dx*Math.cos(f.yaw)+z*Math.sin(f.yaw);
    if(!bayPaved(...bayPoint(u,v),t.width/2,true))assert.fail("Wheel left the pavement during "+f.phase+" at "+u+", "+v);
  }
}

test("manual 380 arrivals can take the next usable exit and park at B3 from either direction",()=>{
  for(const [u,west,name] of [[2689,true,"E2"],[1650,true,"E1"],[1250,false,"E2"],
    [2300,false,"E3"],[3180,false,"E4"],[3540,true,"E3"]] as const){
    const s=new Circuit();
    s.practice();
    s.u=u;s.v=west ? 17:-17;s.speed=11;
    s.yaw=(west ? 1:-1)*Math.PI/2+4*Math.PI+.19;
    assert.equal(s.taxiOption?.route.name,name);
    const yaw=s.yaw;
    s.acceptTaxi("missed");assert.ok(s.manual);
    s.acceptTaxi("Taxi via "+name);
    assert.ok(!s.manual && s.caption.includes(name));
    assert.deepEqual([s.u,s.yaw,s.speed],[u,yaw,11]);
    let cleared=false;
    for(let i=0;i<11000 && s.phase!=="parked";i++){
      const {u,v,yaw,speed}=s;
      s.step(.05,1);
      assert.ok(Math.abs(yaw-s.yaw)<.009 && Math.abs(speed-s.speed)<.06);
      assert.ok(Math.abs(Math.hypot(s.u-u,s.v-v)-s.speed*.05)<.006);
      onPavement(s);
      if(s.phase==="clearRunway"){
        assert.ok(s.caption.includes(name) && !s.speed && s.v+pivot-length>e4.hold);
        cleared=true;s.command();
      }
    }
    assert.ok(cleared && s.parkBrake && s.toStop===0 && guidance(s)==="STOP");
    assert.equal(s.u,b3.u);
    assert.ok(s.apu.available && !s.flaps && s.started.every(Boolean));
    s.command();s.step(35);s.command();s.step(9);
    assert.ok(s.canVisit);
  }
});

function vacateApproach(exit=bay.exit,wet=0){
  const s=new Circuit();s.practice(true);
  if(exit>bay.exit){
    s.yaw=-Math.PI/2;s.u=bay.length-s.u;
  }
  const f=s.manual!;
  f.vacate.select(s,exit);
  assert.equal(f.vacate.exit,exit);
  s.step(66.6,wet);
  assert.ok(s.height>0 && !f.vacate.active && !s.brakes.target);
  f.throttle=0;f.inputs.pitch=.34;s.step(1.2,wet);f.inputs.pitch=0;
  s.step(6.5,wet);
  assert.ok(f.touchdown && !f.failed && s.controls.dump && f.vacate.active);
  return s;
}

test("380 Brake to Vacate slows for the chosen turn and leaves the pilot in charge of taxi",()=>{
  for(const [exit,wet,reverse,label] of [[1560,0,false,"E2"],[60,1,true,"E1"],[2900,1,false,"E3"],[3740,0,true,"E4"]] as const){
    const s=vacateApproach(exit,wet),f=s.manual!;
    assert.equal(s.exitName,label);
    assert.equal(s.landingRunway,exit<=bay.exit ? "27R":"09L");
    if(reverse)f.select(s,"KeyV");
    let decel=false;
    for(let i=0;i<1500 && f.vacate.exit;i++){
      assert.ok(!s.taxiOption && !f.vacate.late);
      if(f.reverse && s.speed<23)f.select(s,"KeyV");
      s.step(.1,wet);
      decel ||= s.brakes.achieved;
    }
    assert.ok(s.manual===f && !f.failed && !f.vacate.exit && !s.brakes.target);
    assert.ok(decel && s.brakes.pairs.every(pair=>pair.energy>0));
    assert.ok(s.speed>4.9 && s.speed<5.3);
    assert.ok(Math.abs(Math.abs(s.u-exit)-bay.radius-95)<4);
    assert.equal(s.taxiOption?.label,"Taxi via "+label);
    assert.equal(s.exitName,label);
    assert.equal(s.landingRunway,exit<=bay.exit ? "27R":"09L");
    const before=[s.u,s.v,s.speed,s.elapsed,s.fuel.remaining];
    s.acceptTaxi("Taxi via "+label);
    assert.deepEqual([s.u,s.v,s.speed,s.elapsed,s.fuel.remaining],before);
    s.step(80,wet);
    assert.equal(s.phase,"clearRunway");
    assert.equal(s.exitName,label);
  }
});

test("380 pedal takeover, thrust, disarming, grass and a go-around cancel BTV",()=>{
  const approach=new Circuit();approach.practice(true);
  const m=approach.manual!;
  m.vacate.select(approach,2900);
  assert.ok(!m.vacate.exit);
  m.vacate.select(approach,bay.exit);
  m.throttle=1;approach.step(.1);
  assert.ok(!m.vacate.exit);
  for(const action of ["pedals","power","spoilers","grass","cancel"]){
    const s=vacateApproach(),f=s.manual!;
    if(action==="pedals")f.inputs.brakes=.8;
    if(action==="power")f.throttle=.6;
    if(action==="spoilers")f.select(s,"KeyZ",true);
    if(action==="grass")s.v=-80;
    if(action==="cancel")f.vacate.cancel();
    s.step(1);
    assert.ok(!f.vacate.exit && !s.brakes.target && !s.brakes.achieved);
    assert.equal(s.brakes.decel>1,action==="pedals");
    if(action==="grass")assert.ok(f.canReturn(s));
  }
});

test("380 late BTV demand stays bounded and the pilot can rewind to the armed approach",()=>{
  const s=vacateApproach(),f=s.manual!;
  s.u=bay.exit+bay.radius+150;
  s.step(1,1);
  assert.ok(f.vacate.late && s.brakes.target>2 && s.brakes.target<2.5);
  assert.equal(f.cue(s),"E2 too close · Brake");
  f.inputs.brakes=1;s.step(.1);
  assert.ok(!f.vacate.exit);
  f.inputs.brakes=0;f.rewind(s);
  assert.ok(s.height>0 && !s.brakes.target && !f.vacate.active && !f.vacate.late);
  assert.equal(f.vacate.exit,bay.exit);
});

test("B3 guidance resumes from the exit, parallel and final straight without repositioning",()=>{
  for(const [u,v,yaw,speed,label] of [
    [bay.exit+2,87,Math.PI+.04,4,"Taxi via E2"],
    [2900,149,Math.PI,0,"Taxi to B3"],
    [2560,bay.parallel+3,Math.PI/2-.03,10,"Taxi to B3"],
    [1810,bay.parallel-2,-Math.PI/2+.06,9,"Taxi to B3"],
    [b3.u+.7,257,Math.PI-.012,2,"Park at B3"]
  ] as const){
    const f=new Circuit();f.practice();
    Object.assign(f,{u,v,yaw,speed});
    f.manual!.park=!speed;
    assert.equal(f.taxiOption?.label,label);
    f.acceptTaxi(label);
    assert.deepEqual([f.u,f.v,f.yaw,f.speed],[u,v,yaw,speed]);
    assert.ok(!f.manual);
    for(let i=0;i<3400 && f.phase!=="parked";i++){
      const {speed,u,v,yaw}=f;
      f.step(.05);
      assert.ok(Math.abs(speed-f.speed)<.025 && Math.abs(yaw-f.yaw)<.012);
      assert.ok(Math.abs(Math.hypot(f.u-u,f.v-v)-f.speed*.05)<.001);
      onPavement(f);
      if(f.phase==="clearRunway")f.command();
    }
    assert.ok(f.parkBrake && f.toStop===0 && guidance(f)==="STOP");
  }
});

test("A380 pilots can take over on the way to B3 and secure a manually parked aircraft",()=>{
  const s=new Circuit();s.practice();
  s.acceptTaxi("Taxi via E3");s.step(140);
  for(const [after,label] of [[50,"Taxi to B3"],[67,"Taxi to B3"],[12,"Park at B3"]] as const){
    s.takeControls();
    assert.ok(s.manual);
    s.step(.1);
    assert.equal(s.taxiOption?.label,label);
    s.acceptTaxi(label);s.step(after);
  }
  s.takeControls();
  assert.ok(s.manual && s.approachingStand);
  assert.match(guidance(s),/ M$/);
  s.u+=.9;assert.equal(guidance(s),"RIGHT");
  s.u-=1.8;assert.equal(guidance(s),"LEFT");
  s.v=parkingNose-pivot+1;assert.equal(guidance(s),"TOO FAR");
  assert.ok(!s.taxiOption);
  s.u=b3.u+.05;s.v=parkingNose-pivot-.1;s.speed=0;
  s.manual!.throttle=0;s.manual!.park=true;
  const {u,v,elapsed}=s;
  assert.equal(guidance(s),"STOP");
  s.acceptTaxi("Secure B3");
  assert.deepEqual([s.u,s.v,s.elapsed],[u,v,elapsed]);
  assert.ok(s.parkBrake && s.prompt==="Shut down");
  s.command();s.step(35);s.command();s.step(9);
  assert.ok(s.canVisit);
});

test("manual rollout keeps hot brakes and fan state, with an optional exit after reverse stows",()=>{
  const s=new Circuit();
  s.practice(true);
  const m=s.manual!;
  assert.ok(!s.taxiOption);
  s.step(66.5,1);m.throttle=0;m.inputs.pitch=.34;s.step(1.2,1);m.inputs.pitch=0;s.step(6.3,1);
  assert.ok(m.touchdown && !s.taxiOption);
  m.select(s,"KeyV");m.inputs.brakes=1;s.step(30,1);
  assert.ok(!s.taxiOption && !s.speed && s.brakes.hottest>30);
  m.select(s,"KeyV");m.select(s,"KeyB");s.step(1);
  assert.ok(!s.taxiOption);
  s.step(5);
  const record=()=>[s.u,s.v,s.elapsed,s.wheelDistance,s.brakes.hottest,...s.n1];
  const before=record();
  s.acceptTaxi("Taxi via E2");
  assert.deepEqual(record(),before);
  assert.ok(!s.parkBrake && !s.manual);
  s.step(4);s.takeControls();
  assert.ok(s.manual && s.speed>1);
  s.v=51;
  assert.ok(!s.taxiOption);
});

function circuit(wet:number){
  const f=new Circuit(),stops:string[]=[];
  let climb=false,approach=false,slowed=0,distance=Infinity;
  for(let tick=0;tick<24000;tick++){
    if(f.prompt){
      stops.push(f.phase);
      if(f.phase==="complete")break;
      if(f.phase==="clearRunway"){
        assert.equal(f.u,bay.exit);
        assert.ok(f.v+pivot-length>e4.hold+6);
        assert.equal(f.speed,0);
      }
      if(f.phase==="parked"){
        assert.equal(guidance(f),"STOP");
        assert.ok(distance<=.2);
        assert.equal(f.u,b3.u);
        assert.ok(Math.abs(f.v+pivot-noseGear-b3.stop)<.001);
        assert.equal(f.bridge,0);assert.equal(f.speed,0);
        assert.ok(f.n1.every(n=>n>0));
      }
      if(f.phase==="hold")assert.ok(f.v-pivot>=e4.hold+1.99);
      if(f.phase==="ready")assert.ok(f.v===0 && Math.abs(Math.sin(f.yaw)-1)<1e-6);
      f.command();
    }
    f.step(.05,wet);
    if(f.phase==="parking"){
      const sign=guidance(f);
      if(sign.endsWith(" M")){
        const shown=parseFloat(sign);
        assert.ok(shown<=distance);
        assert.ok(Math.abs(shown-f.toStop)<(shown>15 ? 1:.051));
        distance=shown;
      }
    }
    if(f.height>950){
      climb=true;
      assert.equal(f.gear,0);
      assert.equal(f.flaps,0);
    }
    if(f.phase==="flare"){
      approach=true;
      assert.equal(f.gear,1);
      assert.equal(f.flaps,1);
    }
    if(f.phase==="land" && f.speed<=13 && !slowed)slowed=f.u;
    if(f.phase==="exit")assert.ok(f.speed<4.7);
    if(f.phase==="shutdown")assert.equal(f.bridge,0);
    if(f.phase==="boarding")assert.ok(f.n1.every(n=>n===0));
    if(f.height>0)continue;
    onPavement(f);
  }
  assert.ok(climb && approach);
  assert.deepEqual(stops,["docked","clear","start","idle","hold","ready","clearRunway","parked","off","complete"]);
  assert.equal(f.bridge,1);
  assert.ok(f.elapsed>1100 && f.u===b3.u && f.toStop===0);
  assert.deepEqual([f.gearState.mains,f.gearState.nose],[0,0]);
  f.command();
  assert.deepEqual(f,new Circuit());
  return slowed;
}
test("09L pushes west, holds at E1 and returns via E3 with all 22 tires on the pavement",()=>{
  const s=new Circuit();
  s.chooseRunway("09L");
  s.motion.south=10;
  let northTurn=false,flared=false,braked=false;
  const prompts:string[]=[];
  for(let i=0;i<30000;i++){
    if(s.prompt){
      prompts.push(s.prompt);
      if(s.phase==="complete")break;
      if(s.phase==="start")assert.equal(readings(s).heading,"270");
      if(s.phase==="hold"){
        assert.equal(s.u,taxiExits[0]);
        assert.ok(s.v-pivot>=e4.hold+1.99);
      }
      if(s.phase==="ready")assert.equal(readings(s).heading,"090");
      if(s.phase==="clearRunway"){
        assert.equal(s.u,taxiExits[2]);
        assert.equal(s.exitName,"E3");
        assert.ok(s.v+pivot-length>e4.hold+6);
      }
      s.command();
      if(s.phase==="push"){
        s.chooseRunway("27R");
        assert.equal(s.runway,"09L");
      }
    }
    s.step(.05,1,1);
    if(!s.height)onPavement(s);
    if(s.guide?.leg==="ridge" && s.bank>.25 && s.v< -500)northTurn=true;
    if(s.manual?.aligning && s.manual.flareActive && s.bank>0)flared=true;
    if(s.manual?.vacate.active && s.controls.reversers===1 && s.brakes.decel>0)braked=true;
  }
  assert.deepEqual(prompts,["Retract bridges","Push back","Start engines","Taxi to 09L","Line up",
    "Fly circuit","Taxi to B3","Shut down","Dock bridges","New flight"]);
  assert.ok(northTurn && flared && braked);
  assert.equal(s.u,b3.u);
  assert.equal(s.v,parkingNose-pivot);
  assert.ok(s.canVisit);
});

test("the guided 380 tracks all 22 wheels from B3 through E4, 27R and E2 back to B3 in the dry and wet",()=>{
  const dry=circuit(0),wet=circuit(1);
  assert.ok(dry>wet+300 && wet>bay.exit+100);
});

test("the 380 pilot sees the centreline ahead and the apron on the left when facing west",()=>{
  const f=new Circuit();
  f.command();f.step(9);f.command();f.step(82);
  assert.equal(readings(f).heading,"090");
  f.command();f.step(42);f.command();f.step(180);f.command();f.step(55);
  assert.equal(f.phase,"ready");
  assert.equal(readings(f).heading,"270");
  const [x,y]=relative(f,bay.exit,0);
  assert.ok(Math.abs(x)<.001 && y<0 && relative(f,b3.u,b3.stop)[0]<0);
  f.command();f.step(59);
  assert.equal(readings(f).flap,17);
  assert.equal(readings(f).slat,20);
  assert.ok(f.lever>.8 && readings(f).fpm>0 && readings(f).feet>0);
  f.step(600);
  assert.equal(readings(f).gear,"DOWN");
  assert.equal(f.phase,"clearRunway");
  f.cut(3);
  assert.ok(f.started.every(Boolean) && !f.parkBrake);
  f.command();f.step(140);
  assert.ok(f.parkBrake);
  f.cut(1);f.step(12);
  assert.ok(f.n1[1]<12 && f.n1[0]===21 && f.n1[2]===21 && f.n1[3]===21);
  assert.equal(String(f.phase),"parked");
  f.cut(2);f.cut(3);f.cut(0);
  f.command();f.step(15);
  assert.equal(f.bridge,0);
  assert.equal(String(f.phase),"shutdown");
  f.step(14);
  assert.equal(String(f.phase),"off");
  assert.ok(f.n1.every(n=>n===0));
});

test("380 windshields use independent two-speed drives and clear only the swept glass",()=>{
  const w=new Windshield(),s=w.state;
  const speeds=()=>s.motors.map(m=>m.cpm);
  w.advance(0,1,0,0);
  assert.deepEqual(speeds(),[83,83]);
  const group=new Group(),pose=forebody(group);
  const p=(group.getObjectByName("Windshield wipers") as Mesh).geometry.attributes.position;
  const parked=p.array.slice(),half=parked.length/2;
  w.selectors[1]="Stop";
  w.advance(.24,1,200,138);
  assert.deepEqual(speeds(),[125,0]);
  assert.ok(Math.abs(s.left-1)<1e-6 && s.right===0);
  pose(s,.24,0);
  assert.notDeepEqual(p.array.slice(0,half),parked.slice(0,half));
  assert.deepEqual(p.array.slice(half),parked.slice(half));
  assert.ok(s.leftFilm[121]<.05 && s.rightFilm.every(x=>x===1));
  w.selectors[0]="Stop";
  w.advance(.36,1,200,138);
  assert.ok(s.left>0 && s.left<1);
  w.advance(.68,1,200,138);
  pose(s,.68,0);
  assert.deepEqual(p.array,parked);
  assert.deepEqual(speeds(),[0,0]);
  w.selectors.fill("Auto");
  w.advance(1,1,1000,184);
  assert.deepEqual(speeds(),[0,0]);
  w.advance(4,0,0,140);
  assert.equal(s.water,0);
});

test("380 skin closes around the cockpit panes, APU intake and exhaust",()=>{
  const assembly=new Group();
  forebody(assembly);
  const hardware=model();
  tailCone(hardware,assembly,new MeshBasicMaterial());
  const edges=new Map<string,number>();
  const fuselage=[skin(1),skin(-1)];
  for(const g of [...fuselage,hardware.finish(),...assembly.children.map(child=>(child as Mesh).geometry)]){
    const p=g.attributes.position,idx=g.index;
    const vertices=Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e5)).join(","));
    for(let i=0;i<(idx?.count??p.count);i+=3){
      const ids=[0,1,2].map(j=>idx ? idx.getX(i+j):i+j);
      if(fuselage.includes(g))assert.equal(new Set(ids.map(id=>vertices[id])).size,3);
      for(let j=0;j<3;j++){
        const a=ids[j],b=ids[(j+1)%3];
        const key=[vertices[a],vertices[b]].sort().join("/");
        edges.set(key,1+(edges.get(key)??0));
      }
    }
  }
  const gaps=[...edges].filter(([,n])=>n===1);
  assert.deepEqual(gaps.slice(0,3),[]);
});

test("external zoom clears nose, engines and belly while leaving the low gear view available",()=>{
  const clear=exteriorEye();
  const target=new Vector3(0,6,0);
  const front=clear(new Vector3(-4,6,0),target);
  assert.ok(front.x < -pivot-.28);
  for(const engine of engines){
    const t=new Vector3(engine.x+4-pivot,engine.y,engine.z);
    const camera=clear(t.clone().add(new Vector3(-4,0,0)),t);
    assert.ok(camera.x<engine.x-pivot-.28);
    if(Math.abs(engine.z)<20){
      const behind=new Vector3(engine.x+10-pivot,engine.y,engine.z);
      assert.ok(clear(behind.clone(),t).equals(behind));
    }
  }
  const below=new Vector3(0,1,0);
  assert.ok(clear(below.clone(),target).equals(below));
});

test("380 level reverse orbit stays under the spar through a full aft quarter turn",()=>{
  const f=new Circuit(),clear=exteriorEye();
  f.practice();
  const centre=new Vector3(-10.05,3.08,-14.8);
  const axis=new Vector3(0,1,0);
  for(const distance of [4,6.81]){
    let previous:Vector3|undefined;
    for(let i=0;i<=90;i++){
      const raw=new Vector3(2.77,.48,-6.22).setLength(distance)
        .applyAxisAngle(axis,-i*Math.PI/180).add(centre);
      const eye=clear(raw.clone(),centre,f.controls,"engine");
      // After passing the axis, the camera approaches the lower root
      // fairing. At near zoom it also has to round the nacelle box.
      assert.ok(eye.y>(i<=66 ? 2.9:1.8) && eye.y<3.27);
      assert.ok(eye.distanceTo(centre)<Math.max(distance,Math.hypot(4.6,2.53))+.1);
      if(previous)assert.ok(previous.distanceTo(eye)<.21);
      previous=eye;
    }
  }
});

test("380 low gear orbit stays on the same side of the engine as the wing settles",()=>{
  const f=new Circuit(),clear=exteriorEye();
  const axis=new Vector3(0,0,1);
  for(const side of [-1,1]){
    f.practice(true);f.step(69.2);f.manual!.throttle=0;f.step(.8);
    const centre=new Vector3(1.5,1.84,side);
    let last:Vector3|undefined;
    for(let i=0;i<36;i++){
      // Shallow orbit used to jump out past the outboard nacelle when
      // the wing lowered by a few centimetres after spoiler deployment.
      const offset=new Vector3(-4.23,1.66,side*18.85);
      const raw=offset.applyAxisAngle(axis,f.gearState.pitch).add(centre);
      const eye=clear(raw.clone(),centre,f.controls,"gear");
      assert.ok(eye.x===raw.x && eye.z===raw.z && eye.y<=raw.y && eye.y>3);
      if(last)assert.ok(eye.distanceTo(last)<.08);
      last=eye;f.step(.05);
    }
  }
});

test("380 fixed camera lenses clear their housings and show the tires above the short-screen controls",()=>{
  const b=model();
  cameraPods(b);
  const pods=b.finish(),points=pods.getAttribute("position");
  for(const [name,[x,y,z,a,h,c,fov]] of Object.entries(exteriorViews)){
    const eye=new PerspectiveCamera(fov,568/320,.28,1000);
    eye.position.set(x+pivot,y,z);
    eye.lookAt(a+pivot,h,c);
    eye.updateMatrixWorld();
    let closest=Infinity;
    for(let i=0;i<points.count;i++){
      const p=new Vector3().fromBufferAttribute(points,i);
      const distance=p.distanceTo(eye.position);
      if(distance>2)continue;
      closest=Math.min(closest,distance);
      assert.ok(p.applyMatrix4(eye.matrixWorldInverse).z> -eye.near);
    }
    assert.ok(closest<.001);
    if(name==="Taxi cam"){
      for(const end of [-1,1]){
        const tire=new Vector3(noseGear+end*.63,0,.53).project(eye);
        assert.ok(Math.abs(tire.x)<.25 && tire.y>-.23 && tire.y<.1);
      }
    }else{
      const centre=new Vector3(-100,0,0).project(eye);
      assert.ok(centre.y>.2 && centre.y<.65);
    }
  }
  pods.dispose();
});
