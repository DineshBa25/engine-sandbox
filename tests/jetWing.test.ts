import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {model} from "../src/city/harbor/model";
import {trailingEdge} from "../src/aircraft/jet/wing";
import {jetFlight,detents,type Jet} from "../src/aircraft/jet/flight";

// Look down through both flap leaves at each track. This exercises the
// actual triangles and nested transforms, including the change of sweep.
test("738 track housings stay below the flaps through deployment",()=>{
  const s=jetFlight("runway");
  const root=new T.Group(),fixed=model(),controls:((s:Jet)=>void)[]=[];
  for(const side of [-1,1])trailingEdge(root,fixed,side,false,controls);
  const fairings:T.Mesh[]=[];
  root.traverse(o=>{if(o instanceof T.Mesh && o.name==="Track fairing")fairings.push(o);});
  assert.equal(fairings.length,6);
  const ray=new T.Raycaster();
  ray.ray.direction.set(0,-1,0);
  for(const flap of [...detents,7.5,19,35,0]){
    s.flapAngle=flap;
    for(const pose of controls)pose(s);
    root.updateMatrixWorld(true);
    for(const housing of fairings){
      const box=new T.Box3().setFromObject(housing,true);
      const center=box.getCenter(new T.Vector3());
      const mid=housing.parent!.getObjectByName("Main flap skin")!;
      const aft=housing.parent!.getObjectByName("Aft flap skin")!;
      for(const skin of [mid,aft]){
        let samples=0;
        for(let i=0;i<44;i++){
          const x=box.min.x+(box.max.x-box.min.x)*(i+.5)/44;
          ray.ray.origin.set(x,6,center.z);
          const top=ray.intersectObject(skin,false)[0];
          if(!top)continue;
          const pod=ray.intersectObject(housing,false)[0];
          if(!pod)continue;
          assert.ok(pod.distance>top.distance,JSON.stringify({flap,x,z:center.z,part:skin.name}));
          samples++;
        }
        assert.ok(samples>=2,"missing track under "+skin.name+" at "+flap);
      }
    }
  }
});
