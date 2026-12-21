import * as T from "three";
import {seeded} from "../../plan";
import {groundAt} from "../route";
import type {Builder} from "../interiors/decor";

type Cabin={x:number;y:number;z:number;tip:number;peak:number;i:number};
const wood="#905842",pine="#754f32",trim="#f7dcb0",ink="#273137";

export function surveyCabins(){
  const random=seeded(84);
  const result:Cabin[]=[];
  for(let i=0;i<18;i++) {
    if(i%4===1 || i===10 || i===11) continue;
    const z=1572+i*15+random()*6;
    let x=-690;
    while(x< -496 && groundAt(x,z)<10.2)x++;
    const y=groundAt(x,z)+.38;
    let tip=x-15;
    // Both ends of the T head must float, not just the centre.
    while(tip> -730 && [-3.53,0,3.53].some(v=>groundAt(tip+1.5,z+v)>8.5))tip--;
    result.push({x,y,z,tip,i,peak:y+5.96+random()*1.67});
  }
  return result;
}

export function ramp({x,z,y,tip}:Cabin){
  const first=x-5.94,end=tip+1.393;
  const spans=Math.ceil((first-end)/3.1);
  return Array.from({length:spans+1},(_,j)=>{
    const a=first+(end-first)*j/spans;
    return {x:a,y:j===0 ? y:j===spans ? 9.448:Math.max(9.448,groundAt(a,z-1)+.257,groundAt(a,z+1)+.257)};
  });
}

export function privatePier(b:Builder,lit:Builder,cabin:Cabin){
  const {x,z,y,tip,i}=cabin,colour=i%2 ? "#b98751":"#ad7449";
  // Follow the bank all the way to the floating dock. Ramps have
  // overlapping ends, so no crack opens when the grade changes.
  const points=ramp(cabin);
  let u=x-5.94,h=y;
  for(let j=1;j<points.length;j++){
    const {x:a,y:high}=points[j];
    const pitch=Math.atan((h-high)/(u-a)),l=Math.hypot(h-high,u-a);
    b.add(new T.BoxGeometry(l+.069,.235,1.91).rotateZ(pitch),colour,[(a+u)/2,(h+high)/2-.112,z]);
    for(const side of [-1,1]){
      const v=z+.947*side;
      b.span(pine,[a,high-.131,v],[u,h-.131,v],.181);
      b.box(wood,[a,high-1.789,v],.175,4.37,.189);
      (j%3===0 ? lit:b).box(trim,[a,high+.401,v],.21,.114,.217);
    }
    u=a;h=high;
  }
  b.box(pine,[tip,9.239,z],2.79,.238,7.24);
  b.box(colour,[tip,9.398,z],2.813,.101,7.253);
  for(const side of [-1,1]){
    b.box(wood,[tip-1.216,8.492,z+side*3.338],.265,3.397,.273);
    b.box(ink,[tip-1.216,10.183,z+side*3.338],.287,.154,.291);
    lit.box("#ffba63",[tip-1.216,10.354,z+side*3.338],.233,.215,.229);
    b.box(ink,[tip-1.216,10.491,z+side*3.338],.295,.075,.299);
    b.box(wood,[tip+.344,9.728,z+side*1.377],.476,.156,2.101);
    b.box(pine,[tip+.464,9.589,z+side*1.377],.135,.285,1.783);
    b.box(wood,[tip+.538,10.019,z+side*1.377],.104,.469,2.101);
  }
  if(i%3===0)return;
  const red=i%4 ? "#d65328":"#279396";
  for(const t of [-1,1]){
    const a=tip-2.204,v=z+t*2.114;
    b.span(red,[a-.38,9.201,z],[a,9.363,v],.172);
    b.span(red,[a+.38,9.201,z],[a,9.363,v],.172);
    b.faces("#75432f",[[a-.38,9.197,z],[a+.38,9.197,z],[a,9.356,v]]);
    b.span(trim,[a,9.253,z+t*.6],[a,9.347,v],.252);
  }
  b.box(ink,[tip-2.204,9.318,z],.731,.103,.251);
}
