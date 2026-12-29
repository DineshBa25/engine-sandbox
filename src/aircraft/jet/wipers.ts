import * as T from "three";
import {deckPoint} from "./body";
import {finish} from "./shape";
import {bladePair} from "../wiperBlades";
import {windshield,span,type WiperSelection} from "./windshield";
import {wetGlass} from "./wetGlass";

// Coordinates on the No. 1 pane. The shell flares towards the outer
// post. Follow that curve so the blade never takes a chord through it.
function point(a:number,r:number,w:number,h:number){
  const u=r*Math.cos(a)-w*Math.sin(a),v=r*Math.sin(a)+w*Math.cos(a);
  return deckPoint(-16.69+.41*u+.48*Math.max(0,u-.53)+.81*v,.13+1.21*u,1,-h);
}

export function wipers(plane:T.Group){
  const pair=bladePair(point,span,2,new T.Sphere(new T.Vector3(-16.2,4.4,0),1.6),true);
  const advance=windshield();
  const mesh=finish(plane,pair.g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),"Windshield wipers");
  mesh.castShadow=mesh.receiveShadow=false;
  let pane:ReturnType<typeof wetGlass>|undefined;
  return (elapsed:number,rain:number,selection:WiperSelection={},pilot=false,ias=0,night=0)=>{
    const state=advance(elapsed,rain,ias,selection);
    pair.set(state.left,state.right);
    const show=pilot && state.water>0;
    if(show)pane??=wetGlass(plane,pair.axis);
    if(pane)pane(show,state,elapsed,night);
    return state.motors;
  };
}
