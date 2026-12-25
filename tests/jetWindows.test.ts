import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { shell } from "../src/aircraft/jet/body";
import { flightDeckWindows } from "../src/aircraft/jet/livery";
import { arcs, nose, pilotEye, tail } from "../src/aircraft/jet/shape";

function throughPane(x:number,arc:number) {
  return flightDeckWindows.some(pane=>{
    let inside=false;
    for(let i=0,j=pane.length-1;i<pane.length;j=i++) {
      const [a,b]=pane[i], [c,d]=pane[j];
      if((b>arc)!==(d>arc) && x<a+(arc-b)*(c-a)/(d-b))inside=!inside;
    }
    return inside;
  });
}

// Intersect the actual loft, then read the same texture coordinates as
// the cutouts. The captain sits closer to the left side.
function windowView(side:number) {
  const wall=new T.Mesh(shell(side),new T.MeshBasicMaterial({side:T.DoubleSide}));
  const origin=new T.Vector3(...pilotEye);
  return (bearing:number,elevation:number)=>{
    const yaw=bearing*Math.PI/180;
    const direction=new T.Vector3(-Math.cos(yaw), Math.tan(elevation*Math.PI/180), side*Math.sin(yaw)).normalize();
    const [hit]=new T.Raycaster(origin,direction).intersectObject(wall);
    assert.ok(hit?.uv);
    return throughPane(nose+hit.uv.x*(tail-nose), (1-hit.uv.y)*arcs);
  };
}

test("the 738 pilot can see the horizon and nearby ground through both side windows",()=>{
  for(const side of [-1,1]) {
    const visible=windowView(side);
    for(const yaw of [70,75,78.5,82,85,90,95]) {
      for(const pitch of [5,0,-6,-8]) {
        assert.ok(visible(yaw,pitch),JSON.stringify({side,yaw,pitch}));
      }
      if(side===1)assert.ok(visible(yaw,-18),String(yaw));
    }
    const aft=side===1 ? 125:110;
    assert.ok(visible(aft,0) && visible(aft,-7));
  }
});

test("the side frames retain a solid lower wall and a pillar between the panes",()=>{
  for(const side of [-1,1]) {
    const visible=windowView(side);
    for(const yaw of [70,78.5,90,95]) {
      assert.equal(visible(yaw,side===1 ? -35:-20),false);
    }
  }
  assert.equal(throughPane(-14.48,2),false);
  assert.equal(throughPane(-14.7,3.05),false);
});
