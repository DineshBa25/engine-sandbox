import assert from "node:assert/strict";
import {test} from "node:test";
import {bay} from "../src/aircraft/gannet";
import {Circuit,guidedHeight} from "../src/aircraft/widebody/circuit";
import {approachSignal,touchdownStation} from "../src/aircraft/widebody/ils";

test("widebody practice and guided 27R agree on a three-degree path in a crosswind",()=>{
  const s=new Circuit();
  s.practice(true,10);
  const start=approachSignal(s)!;
  assert.equal(start.runway,"27R");
  assert.ok(Math.abs(start.loc)<1e-6 && Math.abs(start.glide!)<1e-6);
  assert.ok(Math.abs(s.height-guidedHeight(40000,start.d+touchdownStation))<1e-6);
  s.step(53);
  const short=approachSignal(s)!;
  // With no pilot input the crab costs a little groundspeed. Stay
  // inside a quarter dot vertically at one kilometre, without a servo.
  assert.ok(short.d>900 && short.d<1100 && Math.abs(short.loc)<.01 && Math.abs(short.glide!)<.125);
  s.manual=undefined;
  s.phase="final";
  s.u=bay.length;
  s.height=guidedHeight(40000,touchdownStation);
  assert.ok(s.height>15 && s.height<15.5 && Math.abs(approachSignal(s)!.glide!)<1e-6);
  s.u-=150;
  s.height=guidedHeight(40000,touchdownStation-150);
  s.phase="flare";
  const over=approachSignal(s)!;
  assert.ok(over.d<0 && Math.abs(over.loc)<.01 && over.glide===undefined);
  s.height=0;
  assert.equal(approachSignal(s),undefined);
});

test("each parallel and reciprocal approach gives the correct fly-to sense",()=>{
  const s=new Circuit();
  s.practice(true);
  for(const west of [true,false])for(const south of [true,false]){
    s.yaw=(west ? 1:-1)*Math.PI/2;
    s.u=west ? bay.length+1200:-1200;
    const axis=south ? bay.separation:0;
    for(const side of [1,-1]){
      s.v=axis+side*(west ? 40:-40);
      s.height=78-side*9;
      const signal=approachSignal(s)!;
      assert.equal(signal.runway,west ? (south ? "27L":"27R"):(south ? "09R":"09L"));
      assert.equal(signal.d,1200);
      assert.ok(signal.loc*side>0 && signal.glide!*side>0);
    }
  }
});

test("approach indications drop out between strips, on a go-around and flying outbound",()=>{
  const s=new Circuit();
  s.practice(true);
  s.v=bay.separation/2;
  assert.equal(approachSignal(s),undefined);
  s.v=0;
  s.height*=2;
  assert.equal(approachSignal(s)!.glide,undefined);
  s.height/=2;
  s.manual!.throttle=1;
  assert.equal(approachSignal(s),undefined);
  s.manual!.throttle=.42;
  s.yaw=-Math.PI/2;
  assert.equal(approachSignal(s),undefined);
});
