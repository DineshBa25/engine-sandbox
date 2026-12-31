import {orchardFruit} from "../retail/orchardFruit";
import type {Batch} from "./bayPavement";

// Nest the short ends of two stacks under the sign. Keep the runners
// inside the corner posts of the crate below, clear of the lamp footing.
export const fieldCrates=[
  {u:-.079,v:-.598,count:2},
  {u:-.094,v:.574,count:1}
];
export const crateHeight=.319;
export const crateFoot={width:.49,depth:.684};
const pine="#d39e60",dark="#74452b",cedar="#ad7040",iron="#493c34";
const apple=orchardFruit("apple");

function slats(m:Batch,x:number,y:number,z:number){
  const box=(paint:string,u:number,h:number,v:number,w:number,t:number,d:number)=>
    m.box(paint,[x+u,y+h,z+v],w,t,d);
  // Open handholds, four corner cleats, and a planked floor.
  for(let i=-2;i<=2;i++)box(i%2 ? cedar:"#b17b46",0,.04,.128*i,.438,.023,.125);
  for(const s of [-1,1]){
    box(dark,s*.151,.015,0,.058,.034,.625);
    for(const e of [-1,1]){
      box(cedar,s*.203,.185,e*.305,.029,.268,.028);
      for(const h of [.093,.19,.288])
        box(iron,s*.243,h,e*.296,.007,.012,.012);
    }
    for(const i of [0,1,2]){
      const h=.09+.094*i;
      box(i===1 ? "#c18b56":pine,.229*s,h,0,.021,.081,.683);
      if(i<2)box(i ? cedar:pine,0,h,.33*s,.436,.081,.022);
      else{
        box(pine,0,.305,.33*s,.436,.026,.022);
        for(const end of [-1,1])box(pine,.156*end,.265,.33*s,.124,.054,.022);
      }
    }
    // Painted packing-house bands along the long faces.
    box("#295548",s*.24,.185,-.118,.005,.075,.148);
    for(const i of [-1,0,1])box("#e4c68b",s*.244,.186,-.118+.032*i,.004,.047,.014);
  }
}

export function harvestCrates(m:Batch,u:number,y:number,v:number,timber:(start:number)=>void){
  for(const c of fieldCrates){
    const x=u+c.u,z=v+c.v;
    const first=m.vertices;
    for(let layer=0;layer<c.count;layer++)slats(m,x,y+layer*crateHeight,z);
    timber(first);
    if(c.count===1)continue;
    const rim=y+c.count*crateHeight;
    // The top layer rests on the apples below the slat line.
    m.box("#832f17",[x,rim-.123,z],.416,.189,.535);
    const tones=["#bb3616","#d94a1e","#b92c16","#e29534","#c62a1b"];
    for(let i=-1;i<=1;i++)for(let j=-2;j<=2;j++){
      const a=i*1.9+j*2.4;
      apple(m,x+.134*i+.005*Math.cos(a),rim+.019+.004*Math.sin(a),
        z+.125*j,tones[(7+2*i+j)%5],Math.sin(1.7*a));
    }
  }
}
