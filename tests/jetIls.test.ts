import {test} from "node:test";
import assert from "node:assert/strict";
import {feet,strip} from "../src/aircraft/flight";
import {bay} from "../src/aircraft/gannet";
import {rad} from "../src/aircraft/jet/engines";
import {advanceJet,beginGoAround,jetAlert,jetFlight,jetLandingCue,sticks} from "../src/aircraft/jet/flight";
import {aimPoint,establishedManually,landingSignal,pathHeight,receiveApproach} from "../src/aircraft/jet/ils";
import {flightPathAngles} from "../src/aircraft/jet/primary";
import {pilotEye,pivot} from "../src/aircraft/jet/shape";
import {alderPapi} from "../src/aircraft/approach";

test("runway 36 practice starts on path and stays trimmed after an early manual handoff",()=>{
  const [,low,high]=alderPapi.angles;
  for(const guide of [true,false]){
    const s=jetFlight("final"),c=sticks();
    assert.ok(Math.abs(receiveApproach(s)!.glide!)<1e-6);
    advanceJet(s,c,.3);
    s.auto=guide;
    const trim=s.trim;
    // The pilot sits forward of the pitch pivot. On a wings-level
    // final the eye crosses the threshold ahead of the wheel reference.
    while(s.x>=strip.start && s.elapsed<45){
      assert.ok(Math.abs(receiveApproach(s)!.glide!)<.3);
      const cos=Math.cos(s.pitch),sin=Math.sin(s.pitch),dy=pilotEye[1]-pivot;
      const d=s.x-strip.start+pilotEye[0]*cos+dy*sin;
      const h=s.height+pivot+dy*cos-pilotEye[0]*sin;
      const gradient=(h-alderPapi.height)/(d+alderPapi.station-alderPapi.offset);
      assert.ok(gradient>Math.tan(low*rad)+.00036 && gradient<Math.tan(high*rad)-.00036);
      advanceJet(s,c,.05);
    }
    assert.ok(s.x<strip.start && s.height*feet>36 && s.height*feet<42);
    assert.equal(s.auto,guide);
    assert.equal(s.trim,trim);
  }
});

function inbound(east:boolean,d=2500,offset=0){
  return {...jetFlight("final"),auto:false,leg:"Descent" as const,
    x:east ? bay.x-offset:strip.start+d,z:east ? bay.z+d:offset,
    heading:east ? Math.PI/2:0,height:pathHeight(d,east),gannet:east};
}

for(const east of [false,true]){
  const name=east ? "09L":"36";
  test(name+" landing display follows the localizer over the threshold and loses the glide pointer",()=>{
    const s={...inbound(east,-150,4),height:5};
    const a=landingSignal(s);
    assert.ok(a && a.loc>0 && a.glide===undefined);
    assert.equal(landingSignal({...s,height:0}),undefined);
    assert.equal(landingSignal({...inbound(east,-4100),height:20}),undefined);
  });
  test(name+" fly-to needles use the right runway axis, threshold width and three-degree path",()=>{
    for(const d of [0,400,6000,15000]){
      const s=inbound(east,d),a=receiveApproach(s);
      assert.equal(a?.runway,name);
      assert.ok(a && Math.abs(a.loc)<1e-9 && Math.abs(a.glide!)<1e-9);
      for(const side of [-1,1]){
        const abeam=receiveApproach(inbound(east,0,side*350/feet))!;
        assert.ok(Math.abs(abeam.loc-side)<1e-8);
        const height=(d+aimPoint(east))*Math.tan((3-side*.7)*rad);
        assert.ok(Math.abs(receiveApproach({...s,height})!.glide!-side)<1e-9);
      }
    }
    assert.ok(receiveApproach(inbound(east,1500,50))!.loc>receiveApproach(inbound(east,4000,50))!.loc);
  });

  test(name+" suppresses back courses, false slopes, far signals, rollout and go-around",()=>{
    const s=inbound(east);
    for(const state of [inbound(east,-1),inbound(east,33000),inbound(east,20000,7000),
      {...s,heading:s.heading+Math.PI},{...s,height:0},{...s,failed:"Out of fuel"}]){
      assert.equal(receiveApproach(state),undefined);
    }
    for(const state of [inbound(east,20000),inbound(east,3000,1000),{...s,height:320}]){
      const a=receiveApproach(state);
      assert.ok(a && a.glide===undefined);
    }
    assert.ok(beginGoAround(s));
    assert.equal(receiveApproach(s),undefined);
  });

  test(name+" established manual track arms the flare without changing power or steering",()=>{
    const s=inbound(east);
    assert.ok(establishedManually(s));
    for(const state of [{...s,gearDown:false},{...s,flapAngle:15},{...s,climb:1},
      {...s,heading:s.heading+.14},{...s,ias:190},inbound(east,2500,220)]){
      assert.ok(!establishedManually(state));
    }
    const c=sticks();
    advanceJet(s,c,.1);
    assert.equal(s.leg,"Final");
    assert.ok(!s.auto && !s.aileron && !s.elevator && s.throttle===.337);
    const late={...s,x:east ? bay.x:0,z:east ? bay.z-50:0,height:10};
    assert.equal(jetLandingCue(late),"Idle · Flare");
    const miss=east ? {...late,x:bay.x+32}:{...late,z:strip.halfWidth+2};
    assert.equal(jetLandingCue(miss),undefined);
    assert.equal(jetAlert(miss),"Go around");
  });
}

test("a crab into wind keeps a centered ground track eligible",()=>{
  const s={...inbound(false),heading:8*rad};
  assert.ok(!establishedManually(s));
  s.windZ=Math.sqrt(s.speed**2-s.climb**2)*Math.sin(s.heading);
  assert.ok(establishedManually(s));
});

test("flight path vector reads drift across north independently of pitch and bank",()=>{
  const s={...inbound(false),heading:357*rad,pitch:.04,bank:.08};
  s.windZ=Math.sqrt(s.speed**2-s.climb**2)*Math.sin(s.heading);
  const {drift,path}=flightPathAngles(s);
  assert.ok(Math.abs(drift-3)<1e-6 && Math.abs(path+3)<.01);
  assert.deepEqual(flightPathAngles({...s,pitch:-.15,bank:-.12}),{drift,path});
  assert.ok(Math.abs(flightPathAngles({...s,windZ:0,slip:rad}).drift+1)<1e-6);
});
