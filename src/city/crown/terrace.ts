import type {Point} from "../plan";
import type {City} from "../scenery";
import type {Encounter} from "../sidewalks";
import {curbHeight as ground} from "../paving";
import {courts} from "./visit";

const iron="#273f42",brass="#be8d51",stone="#d6c7ac";
const name="Crown Center";
export const benches=courts.flatMap(c=>[-1,1].map(d=>({
  stool:{x:c.x+d*3.24,z:c.z+6.61},heading:Math.PI/2-d*.37,
})));

export function atTerrace(eye:Point):Encounter|undefined{
  const seat=benches.find(({stool:s})=>{
    const dx=Math.abs(eye.x-s.x),dz=eye.z-s.z;
    return dx<1.78 && dz<.71 && dz> -1.56 && (dz<0 || dx>1.18);
  });
  if(!seat)return;
  const {stool,heading}=seat;
  return {...stool,name,line:"Fountain terrace",action:"Sit on bench",reply:"",place:{
    name,stool,heading,picnic:true,pitch:.057,cup:{x:stool.x+.72,z:stool.z,y:ground+.46},
  }};
}

// The timber surface is 460 mm above the paving. Leave a full clear
// bay beside each 550 mm deep seat, plus the 2.5 m sidewalk behind it.
export function terrace(city:City){
  const {box,part,solids,shade,planting}=city;
  for(const {stool:{x,z}} of benches){
    for(const s of [-1,1]){
      const u=x+s*.86;
      box(iron,u,ground+.042,z,.119,.084,.536,true);
      box(iron,u,ground+.239,z,.086,.308,.142,true);
      box(iron,u,ground+.378,z,.089,.063,.54,true);
      box(iron,u,ground+.667,z+.294,.073,.643,.054,true);
      box(iron,u,ground+.57,z-.207,.042,.265,.042,true);
      box(iron,u,ground+.696,z+.012,.052,.041,.481,true);
      box(brass,u,ground+.717,z+.012,.053,.012,.477,true);
    }
    for(let i=0;i<6;i++){
      box(i%3 ? "#af693c":"#965830",x,ground+.435,z+(i-2.5)*.094,2.21,.05,.082,true);
      box(i%2 ? "#ae6435":"#bd7a44",x,ground+.524+i*.084,z+.239,2.21,.073,.047,true);
    }
    solids.add(x,z,2.21,.647,ground+.99);
    shade.building(x,z,2.21,.64,.79);
  }

  function blooms(x:number,z:number,y:number,width:number,d:number,accent:string){
    const count=Math.round(width/.34);
    for(let i=0;i<count;i++){
      const u=x+width*((i+.5)/count-.5),v=z+.12*Math.sin(i*3);
      const h=y+.066*Math.sin(13.8*u);
      part("leaf",i%2 ? "#568045":"#41623c",u,h,v,.572,.446,d,true);
      for(const s of [-1,1]){
        const a=i+s*7;
        part("leaf",i%5 ? accent:"#fff3d2",u+.11*Math.cos(a),h+.161+.036*Math.sin(a*17),
          v+s*d*.219,.187,.171,.197,true);
      }
    }
  }
  for(const {x,z,side} of courts){
    for(const d of [-1,1]){
      const u=x+6.73*d,v=z+6.41;
      box(iron,u,.253,v,2.17,.392,1.32);
      box(brass,u,.431,v,2.205,.043,1.355,true);
      box(stone,u,.485,v,2.24,.066,1.39,true);
      box("#59422d",u,.523,v,2.02,.067,1.19,true);
      solids.add(u,v,2.24,1.39,.81);
      planting.canopy(u,v,.439,d*1.92+side,.79,.89);
      blooms(u,v,.638,1.91,.925,d===side ? "#eb7951":"#edb241");
      shade.pool(u,v,4,false,.48);
      part("light","#ffdfa1",u,.31,v+.665,1.82,.044,.035,true);
    }
    // The old solid stone plinth on either side of the tower held
    // three bare trunks. Keep the footprint and plant into real beds.
    const u=x+16*side,v=z-6;
    box("#a09075",u,.224,v,12.84,.375,15.84);
    box(stone,u,.448,v,13,.131,16);
    box("#688348",u,.52,v,12.11,.08,15.11);
    solids.add(u,v,13,16,.56);
    for(let i=-1;i<=1;i++){
      const tx=u+(i%2 ? side:-side)*2.8,tz=v+4.53*i;
      planting.canopy(tx,tz,.43,.83*i+side,1.17,1.08+.1*i);
    }
    for(const d of [-1,1]){
      blooms(u+d*3.1,v+6.64,.628,5.24,1.06,d===side ? "#f09953":"#cc6e91");
      for(let i=-3;i<=3;i++)
        part("leaf",i%2 ? "#476d46":"#668644",u+d*5.03,.767,v-1+i*1.89,1.75,1.27,2.28,true);
    }
  }
}
