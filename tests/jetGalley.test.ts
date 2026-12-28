import assert from "node:assert/strict";
import test from "node:test";
import {Triangle,Vector3} from "three";
import {fuselageWidth} from "../src/aircraft/jet/body";
import {stabilizerSkin} from "../src/aircraft/jet/surfaces";
import {advanceJet,jetFlight,sticks} from "../src/aircraft/jet/flight";
import {cart,cartMotion,pedalAngle,toggleCart} from "../src/aircraft/jet/galleyCart";
import {commandTug} from "../src/aircraft/jet/pushback";
import {aftDoor,cabinRows,seatRows} from "../src/aircraft/jet/shape";

test("the aft cross passage stays clear when all 180 passenger seats and the five carts are fitted",()=>{
  assert.equal(seatRows.length*6,180);
  assert.equal(cabinRows.length,32);
  assert.ok(seatRows.at(-1)!+.47<11.83);
  assert.ok(13.396<aftDoor-.875/2);
  assert.ok(cart.front-.132>aftDoor+.875/2);
  assert.ok(cart.front+cart.depth<15.077);
  assert.ok(cart.front-cart.stroke-.079>13.396);
});

test("restraint and pedal release precede travel and the wheels stop under brake",()=>{
  assert.deepEqual(cartMotion(0),{travel:0,turn:0,roll:0,pedal:0});
  assert.equal(cartMotion(.16).turn,Math.PI/2);
  assert.equal(cartMotion(.21).travel,0);
  assert.equal(cartMotion(.22).pedal,1);
  const middle=cartMotion(.56);
  assert.ok(Math.abs(middle.travel-cart.stroke/2)<1e-8);
  assert.equal(middle.roll*cart.radius,middle.travel);
  const redHeight=(progress:number)=>.063+.069*Math.sin(pedalAngle(cartMotion(progress).pedal));
  assert.ok(redHeight(0)<.063 && redHeight(.56)>.063 && redHeight(1)<.063);
  assert.equal(cartMotion(1).travel,cart.stroke);
  assert.ok(cartMotion(1).pedal<1e-8);
});

test("pushback from either stand waits for stowage and a new flight starts secured",()=>{
  for(const start of ["stand","b2"] as const){
    const s=jetFlight(start);
    assert.ok(toggleCart(s));
    advanceJet(s,sticks(),2.5);
    assert.equal(s.cart.progress,1);
    assert.ok(commandTug(s));
    assert.equal(toggleCart(s),false);
    advanceJet(s,sticks(),2.3);
    assert.equal(s.tug!.distance,0);
    assert.ok(s.cart.progress>0);
    advanceJet(s,sticks(),.5);
    assert.equal(s.cart.progress,0);
    assert.ok(s.tug!.distance>0);
  }
  for(const start of ["runway","city","final","gannet"] as const)
    assert.equal(toggleCart(jetFlight(start)),false);
});

test("the cart reverses smoothly during inspection, then stows on loss of gate clearance",()=>{
  for(const start of ["stand","b2","hangar"] as const){
    const s=jetFlight(start);
    toggleCart(s);
    advanceJet(s,sticks(),1.2);
    const half=s.cart.progress;
    assert.ok(Math.abs(half-.5)<1e-8);
    toggleCart(s);
    assert.equal(s.cart.progress,half);
    advanceJet(s,sticks(),.25);
    assert.ok(s.cart.progress<half);
    if(start!=="hangar"){
      toggleCart(s);
      s.engines[1].enabled=true;
      advanceJet(s,sticks(),1.2);
      assert.equal(s.cart.progress,0);
      assert.equal(toggleCart(s),false);
    }
  }
});

test("both fixed stabilizers terminate inside the shell without entering the cabin liner",()=>{
  for(const side of [-1,1]){
    const g=stabilizerSkin(side);
    const p=g.getAttribute("position");
    for(let j=0;j<=44;j++){
      const depth=fuselageWidth(p.getX(j),p.getY(j))-side*p.getZ(j);
      assert.ok(depth>.029 && depth<.031);
    }
    const tri=new Triangle(),q=new Vector3();
    const index=g.getIndex()!;
    for(let i=0;i<index.count;i+=3){
      tri.setFromAttributeAndIndices(p,index.getX(i),index.getX(i+1),index.getX(i+2));
      assert.ok(tri.getArea()>1e-10);
      for(let a=0;a<=4;a++)for(let b=0;b<=4-a;b++){
        q.copy(tri.a).multiplyScalar(a/4).addScaledVector(tri.b,b/4).addScaledVector(tri.c,1-(a+b)/4);
        if(q.x<15.18)assert.ok(Math.abs(q.z)>fuselageWidth(q.x,q.y)-.05);
      }
    }
    g.dispose();
  }
});
