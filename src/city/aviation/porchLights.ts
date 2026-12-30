import * as T from "three";
import type {Batch} from "./bayPavement";

export const sconceX=1.118;
export const sconceGlass="#e7dfbe",pendantGlass="#ddd8bd";
const iron="#283333",bronze="#775033",brass="#c29652",edge="#ab763e";
type Point=[number,number,number];

// A folded hipped cap, divided glass and a drain rim. Scale the same
// metalwork for the larger lamp above the steps. All three fixtures
// belong to the one shared porch mesh.
export function porchLights(b:Batch){
  function lamp(x:number,y:number,z:number,scale:number,wall:boolean){
    const at=(u:number,h:number,v:number):Point=>[x+scale*u,y+scale*h,z+scale*v];
    function box(tone:string,h:number,width:number,height:number,depth=width){
      b.box(tone,at(0,h,0),width*scale,height*scale,depth*scale);
    }
    box(wall ? sconceGlass:pendantGlass,0,.168,.26);
    for(const i of [-1,1]){
      for(const j of [-1,1])
        b.box(iron,at(i*.084,0,j*.084),.018*scale,.259*scale,.018*scale);
      box(iron,i*.131,.204,.022);
      box(edge,i*.146,.199,.009);
    }
    box(bronze,.063,.18,.012);
    box(iron,.16,.261,.023);
    box(bronze,-.161,.155,.024);
    // Four flat faces preserve the crease between neighbouring folds.
    for(const s of [-1,1]){
      const a=at(-s*.13,.17,s*.13),c=at(s*.13,.17,s*.13);
      const d=at(s*.03,.242,s*.03),e=at(-s*.03,.242,s*.03);
      b.faces(iron,[a,c,d,d,e,a]);
      const f=at(s*.13,.17,-s*.13),g=at(s*.03,.242,-s*.03);
      b.faces(iron,[c,f,g,g,d,c]);
    }
    box(brass,.247,.065,.012);
    box(iron,.263,.052,.022);
    if(wall){
      // The clapboard face sits at -4.8. The bracket reaches the lamp
      // under the glass and leaves the cap clear of the wall.
      b.box(iron,[x,y,-4.823],.169,.473,.056);
      b.box(bronze,[x,y,-4.855],.139,.436,.02);
      b.box(iron,[x,y-.172,-4.994],.052,.044,.31);
      b.span(bronze,[x,y-.191,-4.899],[x,y-.141,z],.028);
      for(const k of [-1,1])
        b.addOwned(new T.CylinderGeometry(.015,.015,.016,8).rotateX(Math.PI/2),brass,[x+k*.046,y+.171,-4.87]);
      b.addOwned(new T.SphereGeometry(.029,8,5),brass,[x,y+.28,z]);
    }else{
      b.box(iron,[x,3.137,z],.036,.217,.036);
      b.box(brass,[x,3.11,z],.103,.033,.1);
      b.box(iron,[x,3.161,z],.198,.08,.198);
    }
  }
  for(const side of [-1,1])lamp(side*sconceX,2.35,-5.108,1,true);
  lamp(0,2.756,-6.87,1.22,false);
}
