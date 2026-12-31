import * as T from "three";
import {model} from "../harbor/model";

// The same bunch hangs from a spur, falls into the basket and travels
// to the picnic table. A slight twist keeps the fruit from lining up.
export function grapes(){
  const b=model(),berry=new T.SphereGeometry(.0136,6,4).scale(1,1.11,1);
  const hues=["#502967","#582c64","#775184","#644274","#472e60"];
  for(const [ring,n] of [7,6,5,4,2,1].entries()){
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n+ring*1.7,r=(n-1)*.0049;
      b.add(berry,hues[(i*3+ring)%hues.length],
        [r*Math.sin(a),.042-ring*.019+.002*Math.cos(i*5),r*Math.cos(a)]);
    }
  }
  berry.dispose();
  b.span("#886535",[0,.004,0],[0,.066,0],.005);
  b.span("#879235",[0,.064,0],[-.038,.087,0],.005);
  for(const s of [-1,1])b.span("#918438",[0,.061,0],[.01,.039,s*.027],.003);
  return b.finish();
}
