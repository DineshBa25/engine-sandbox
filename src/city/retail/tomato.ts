import * as T from "three";
import {model} from "../harbor/model";

// A slightly flattened beefsteak with lobed shoulders and six curved
// sepals. The same geometry and tint travel from the vine to the basket.
export function tomato(){
  const b=model();
  const skin=new T.SphereGeometry(.062,12,8).scale(1,.842,1);
  const p=skin.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
    const r=Math.hypot(x,z),rib=1+.032*Math.cos(6*Math.atan2(z,x));
    p.setXYZ(i,x*rib,y*high(r),z*rib);
  }
  function high(radius:number){return .77+.23*T.MathUtils.smoothstep(radius,0,.029);}
  skin.computeVertexNormals();
  b.addOwned(skin,"#ee381b",[0,0,0]);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,x=Math.cos(a),z=Math.sin(a);
    b.faces("#629739",[[0,.054,0],[.018*x-.008*z,.053,.018*z+.008*x],[.037*x,.044,.037*z],
      [0,.054,0],[.037*x,.044,.037*z],[.018*x+.008*z,.053,.018*z-.008*x]]);
  }
  b.span("#587229",[0,.042,0],[.006,.068,-.002],.008);
  return b.finish();
}
