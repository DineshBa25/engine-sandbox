import {garden} from "../architecture/marketGarden";
import {marketGreen} from "../fuel";
import {lawnHeight as floor} from "../paving";
import type {City} from "../scenery";

const iron="#153e3c",gold="#d8a558",cedar="#995b37";
const {x,z}=marketGreen;

export function parkBorders(city:City,sign:(x:number,z:number,face:number)=>void){
  const {part,box,shade,solids}=city;
  function lamp(a:number,b:number){
    box(iron,a,1.79,b,.099,3.35,.099,true);
    box(iron,a,.405,b,.214,.558,.214,true);
    box(gold,a,.68,b,.218,.059,.218,true);
    box(iron,a,3.366,b,.365,.113,.365,true);
    part("light","#ffdc96",a,3.65,b,.265,.473,.265,true);
    for(const i of [-1,1])for(const j of [-1,1])
      box(iron,a+i*.14,3.657,b+j*.14,.033,.481,.033,true);
    box(iron,a,3.93,b,.448,.102,.448,true);
    box(gold,a,4.04,b,.096,.147,.096,true);
    shade.pool(a,b,11,false,.98);
    solids.add(a,b,.214,.214,4.12);
  }
  function border(a:number,b:number,along:boolean,n:number,pink:boolean){
    // Low stone edging around two staggered rows of perennial flowers.
    const l=along ? n*.58:1.41,w=along ? 1.41:n*.58;
    box("#aa8569",a,floor+.099,b,l,.198,w,true);
    box("#ddc4a1",a,floor+.22,b,l+.042,.091,w+.042,true);
    box("#533c2c",a,floor+.258,b,l-.193,.065,w-.193,true);
    solids.add(a,b,l,w,floor+.626);
    shade.building(a,b,l,w,.735);
    for(let i=0;i<n;i++){
      const d=.58*(i-(n-1)/2),t=.258*Math.cos(i*3.4);
      const u=a+(along ? d:t),v=b+(along ? t:d);
      const h=.594+.097*Math.sin(i*2.07+a);
      part("shrub",i%3 ? "#789c49":"#56904a",u,h,v,1.12,.77,1.16);
      const tint=i%4 ? pink ? "#df5481":"#fda433":"#fff7ce";
      part("blossom",tint,u,h+.228,v,.482,.447,.513);
    }
  }
  for(const s of [-1,1]){
    const trail=x+s*garden.offset;
    for(const t of [-1,1]){
      const a=trail+s*4.9,b=z+t*16.92;
      // The two-sided name boards share the market's lettering atlas.
      for(const dir of [-1,1]){
        box(cedar,a+dir*1.426,.89,b,.156,1.525,.156,true);
        sign(a,b+dir*.112,dir);
      }
      box(iron,a,1.356,b,3.276,.53,.214,true);
      box(gold,a,1.624,b,3.35,.057,.258,true);
      solids.add(a,b,3.35,.277,1.655);
      border(a,b+t*1.033,true,10,s===t);
      border(trail-s*2.98,z+t*13.11,false,15,s!==t);
      lamp(trail-s*2.56,z+t*18.21);
      border(x+s*10.969,z+t*2.816,true,14,s!==t);
      border(x+s*2.877,z+t*9.66,false,10,s===t);
      lamp(x+s*16.22,z+t*2.538);
      lamp(x+s*2.54,z+t*14.86);
    }
    lamp(trail+s*2.57,z-s*3.81);
    lamp(x+s*38.5,z+s*2.55);
    border(x+s*34.39,z-s*2.98,true,13,s===1);
  }
}
