import {test} from "node:test";
import assert from "node:assert/strict";
import {chartViewBox, onChart} from "../src/city/MapChart";

test("map zoom centers on the current position without changing the chart proportions",()=>{
  for (const position of [{x:0,z:0},{x:-1234.5,z:-133.25},{x:266.75,z:6213.5}]) {
    for (const highlands of [true,false]) {
      const wide=chartViewBox(position,highlands,false);
      assert.equal(wide,highlands ? "-6960 -2850 8640 3750" : "-1410 -2850 3060 3750");
      const [, , w,h]=wide.split(" ").map(Number);
      const [left,top,width,height]=chartViewBox(position,highlands,true).split(" ").map(Number);
      assert.equal(left+width/2,-position.z || 0);
      assert.equal(top+height/2,position.x);
      assert.equal(w/width,highlands ? 6 : 3);
      assert.equal(h/height,w/width);
    }
  }
});

test("flight overviews include the jet symbol and the original regional bounds",()=>{
  for (const p of [{x:2420,z:0},{x:-4000,z:-2900},{x:-1000,z:7100},{x:0,z:0}]) {
    const ridge=p.z>1268;
    const [left,top,w,h]=chartViewBox(p,ridge,false,true).split(" ").map(Number);
    assert.ok(left<=-p.z-129 && top<=p.x-129);
    assert.ok(left+w>=-p.z+129 && top+h>=p.x+129);
    assert.ok(left<=(ridge?-6960:-1410) && top<=-2850);
    assert.ok(left+w>=(ridge?1680:1650) && top+h>=900);
    assert.ok(Math.abs(w/h-(ridge?8640:3060)/3750)<1e-9);
    assert.equal(chartViewBox(p,ridge,true,true),chartViewBox(p,ridge,true));
  }
});

test("a plane past the edge of the drawn map can still use the overview",()=>{
  assert.ok(onChart({x:-1540,z:0}));
  assert.ok(onChart({x:0,z:6872}));
  for (const [x,z] of [[-4001,0],[2501,0],[0,7101],[0,-2901],[NaN,0]]) {
    assert.equal(onChart({x,z}),false);
  }
});
