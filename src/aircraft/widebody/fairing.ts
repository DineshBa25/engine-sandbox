import type {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {paint,type V} from "../jet/shape";
import {pylonHeight} from "./pylon";

// A380 ATA 51. The forward fairing blends into the box above the fan
// doors. A narrow waist passes between the sliding half-cowls. The
// heat shield runs back from the fixed nozzle under the rear fairing.
// Stations, panel cuts and sections are fitted to the simulator wing.
export function fairing(b:ReturnType<typeof model>,at:V){
  const roof=pylonHeight(at[2])-at[1];
  const rows=[
    [.87,1.74,1.91,.07],[1.14,1.75,1.98,.107],[1.52,1.71,2.052,.18],
    [2.11,1.62,2.128,.253],[2.93,1.46,2.212,.326],[3.01,1.06,2.22,.332],
    [3.74,1.06,Math.min(2.30,roof+.095),.359],[4.27,1.06,Math.min(2.39,roof+.125),.397],[4.65,1.06,roof+.153,.433],
    [5.15,1.026,roof+.235,.465],[5.45,.994,roof+.268,.481],[5.8,.842,roof+.29,.49],
    [6.1,.798,roof+.306,.5],[6.35,.862,roof+.317,.5],[6.56,.896,roof+.324,.499],[7.19,.947,roof+.33,.489],
    [7.61,1.03,roof+.33,.473],[8.24,1.145,roof+.325,.441],
    [9.63,roof-.886,roof+.273,.28],[10.44,roof-.529,roof+.134,.134],
    [11.16,roof-.31,roof,.036],
  ].map(([x,low,high,r])=>{
    const neck=Math.max(low+.11*r,Math.min(high-r*.62,1.956-.219*Math.max(0,x-4.65)));
    const w=Math.min(r*.86,x<=6.1 ? neck*.122:r*.8);
    const h=Math.min(w*.94,low*.117);
    const half:V[]=[[x,high,0],[x,high-r*.036,r*.46],[x,high-r*.149,r*.842],
      [x,high-r*.324,r*.986],[x,high-r*.51,r],[x,neck,w],
      [x,low+.065*r,h],[x,low+.016*r,h*.75],[x,low,0]];
    return half.concat(half.slice(0,-1).reverse().map(([u,v,z]):V=>[u,v,-z]));
  });
  const start=b.vertices;
  b.addOwned(loft(rows),paint,at);
  return start;
}

// Unwrap each half from the crown down to the centre of the shield.
// Panel seams, fasteners and grilles use the cowl atlas. Nothing floats
// above the surface or crosses onto the translating sleeve.
export const fairingHeight=160;
export const fairingScale=66;
export function fairingV(y:number,z:number){
  // Keep the shield level through the sharp change in section above
  // the nozzle. Add width on the crown so the joints wrap over it.
  return 12+fairingScale*(2.74-y+.39*Math.abs(z));
}
export function paintFairing(c:CanvasRenderingContext2D,y:number){
  c.save();
  c.translate(0,y);
  c.fillStyle="#d4dde4";c.fillRect(0,0,768,fairingHeight);
  c.translate(0,12);c.scale(fairingScale,1);
  // Use pixel coordinates for the height across each curved section.
  const strip=(x:number,v:number,w:number,h:number,col:string)=>{
    c.fillStyle=col;c.fillRect(x,v,w,h);
  };
  const edge="#717e8a",pale="#eaf0f4",metal="#9faeb9";
  strip(0,65,11.5,83,"#b7c3cd");
  strip(5.18,99,6.3,49,"#847e78");
  strip(5.18,101,6.3,6,"#b5afa7");
  strip(5.18,109,6.3,39,"#8b8886");
  for(const v of [65,99]){
    const x=v===99 ? 5.18:1.43;
    strip(x,v,11.5-x,1.36,edge);strip(x,v+1.36,11.5-x,1,pale);
    for(let a=x+.06;a<10.97;a+=.108)strip(a,v-3,.019,1.46,edge);
  }
  for(const x of [1.53,2.935,4.27,5.18,6.35,7.61,8.92,10.44]){
    strip(x,-12,.022,165,edge);strip(x+.024,-12,.014,165,pale);
    for(let v=3;v<110;v+=8)strip(x-.047,v,.018,1.46,edge);
  }
  for(const [x,v,w] of [[3.12,48,.37],[3.64,46,.41],[4.46,38,.52],[5.42,34,.38]]){
    strip(x,v,w,58-v,edge);strip(x+.019,v+1.25,w-.038,55.5-v,"#c6d1dc");
    strip(x+w/2-.06,53,.12,3,metal);strip(x+w/2-.044,54,.088,1.6,edge);
  }
  strip(5.946,34,.271,23,metal);
  for(let i=0;i<5;i++){
    strip(5.962,35+i*4.2,.234,2.3,"#3e4c5a");
    strip(5.962,37.3+i*4.2,.234,1.27,pale);
  }
  c.restore();
}
