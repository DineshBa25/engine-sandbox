import type {Point} from "../plan";
import type {City} from "../scenery";
import type {Encounter} from "../sidewalks";
import {station,stationBlock} from "../fuel";

// Metres from the canopy centre to the two garden walks. Keep the centre
// aisle of each pergola open from the forecourt to the park sidewalk.
export const garden={offset:27,z:stationBlock.z-5.8,span:13.8,depth:4.96,spacing:.6};
const floor=.018,stone="#d8cbb3",iron="#244542",cedar="#935334",oak="#be7c49",brass="#d69b46";
const gardens=[-1,1].map(s=>station.x+s*garden.offset);
const tables=gardens.flatMap(mid=>[-1,1].map(s=>mid+s*3.3));
const seats=tables.flatMap(x=>[-1,1].map(side=>({x,z:garden.z+side*.85,side})));

export function atMarketTable(p:Point):Encounter|undefined {
  if(Math.abs(p.z-garden.z)>2.8)return;
  const seat=seats.find(s=>{
    const across=Math.abs(p.x-s.x),behind=(p.z-s.z)*s.side;
    // Leave time to stop after the prompt appears, even at a brisk
    // walking pace. Don't offer the far seat across the tabletop.
    return behind>-.28 && (behind>.27 || across>1.08) && Math.hypot(Math.max(0,across-.84),behind)<1.92 && across<1.86;
  });
  if(!seat)return;
  const {x,z,side}=seat,name="Alder Market";
  return {x,z,name,line:"Garden tables",reply:"",action:"Sit at table",place:{
    name,stool:{x,z},heading:side*Math.PI/2,pitch:-.23,picnic:true,
    cup:{x:x+side*.21,y:floor+.76,z:garden.z+side*.16},
  }};
}

function picnicTable(city:City,x:number){
  const {box,solids,shade}=city,z=garden.z;
  // Inset the supports and shorten the seats so both ends of the top
  // have clear knee space. The centre of the table stays free of posts.
  for(const s of [-1,1]){
    const a=x+s*.58,b=z+s*.85;
    box(iron,a,floor+.056,z,.104,.105,2.08,true);
    box(iron,a,floor+.385,z,.12,.63,.155,true);
    box(iron,a,floor+.673,z,.103,.066,.803,true);
    for(const d of [-1,1]){
      box(iron,a,floor+.238,z+d*.85,.09,.335,.093,true);
      box(iron,a,floor+.373,z+d*.85,.08,.074,.498,true);
    }
    for(let i=-2;i<=2;i++)box(i%2 ? oak:"#af683e",x,floor+.435,b+i*.104,2.12,.05,.096,true);
    solids.add(x,b,2.12,.512,floor+.46);
    shade.building(x,b,2.12,.512,.46);
  }
  for(let i=-3;i<=3;i++)box(i%3 ? oak:"#b36c3c",x,floor+.733,z+i*.125,2.66,.054,.116,true);
  solids.add(x,z,2.66,.866,floor+.76);
  shade.building(x,z,2.66,.866,.76);
}

function bed(city:City,x:number,z:number,length:number,width:number,tint:string){
  const {box,part,solids,shade}=city;
  box("#866452",x,.218,z,length-.09,.4,width-.09,true);
  box(stone,x,.434,z,length,.091,width,true);
  box("#564032",x,.476,z,length-.252,.067,width-.252,true);
  solids.add(x,z,length,width,.71);
  shade.building(x,z,length,width,.75);
  const line=length>width,n=Math.floor(Math.max(length,width)/.65);
  for(let i=0;i<n;i++){
    const along=(i-(n-1)*.5)*.65;
    const a=x+(line ? along:0),b=z+(line ? 0:along);
    const h=.635+.074*Math.cos(i*2.48+x);
    part("shrub",i%3 ? "#789956":"#9cad53",a,h,b,1.04,.73,1.05);
    const bias=(i%2 ? 1:-1)*.284;
    part("blossom",i%4 ? tint:"#fff1ac",a+(line ? 0:bias),h+.23,b+(line ? bias:0),.5,.45,.5);
  }
}

export function marketGarden(city:City){
  const {box,part,solids,shade,beam,planting}=city;
  for(const mid of gardens){
    const {z,span,depth,spacing}=garden;
    // Open cedar trellises let the rain through. The two high headers
    // and all four feet are solid, leaving a full aisle between tables.
    for(const s of [-1,1]){
      const b=z+s*1.92;
      box(cedar,mid,2.96,b,span+.3,.282,.205);
      box(oak,mid,3.082,b,span+.34,.063,.231,true);
      solids.add(mid,b,span+.34,.231,3.12,2.819);
      for(const d of [-1,1]){
        const a=mid+d*6.23;
        box(cedar,a,1.446,b,.235,2.858,.235);
        box(iron,a,.242,b,.286,.448,.286,true);
        box(brass,a,.442,b,.301,.043,.301,true);
        box(iron,a,2.734,b,.261,.172,.261,true);
        beam(oak,[a,2.094,b],[a-d*.91,2.88,b],.138);
        beam(oak,[a,2.24,b],[a,2.98,b-s*.79],.119);
        solids.add(a,b,.3,.3,2.89);
        shade.building(a,b,.26,.26,2.88);
      }
      const u=mid+s*8.64;
      bed(city,u,z-.83,2.53,7.94,s>0 ? "#de6d52":"#f7a842");
      bed(city,mid+s*6.91,z+4.51,9.12,1.795,s>0 ? "#edab32":"#e9657e");
      planting.canopy(u,z-2.7,.35,s+.41,.944,.919);
      planting.canopy(mid+s*5.06,z+4.51,.35,s*2.13,.89,.844);
      // Warm suspended lanterns hang from the rafters over each table.
      for(const d of [-1,1]){
        const a=mid+s*3.3,c=z+d*.875;
        box(iron,a,2.956,c,.033,.31,.033,true);
        box(iron,a,2.798,c,.341,.063,.341,true);
        part("light","#ffe2a5",a,2.62,c,.22,.309,.22,true);
        box(iron,a,2.45,c,.289,.046,.289,true);
        for(const i of [-1,1])for(const j of [-1,1])
          box(iron,a+i*.113,2.62,c+j*.113,.021,.32,.021,true);
      }
      shade.pool(mid+s*3.3,z,7.7,false,.93);
      // Limit vehicle access without putting a rail across the approach.
      bed(city,mid+s*4.41,z-4.84,4.68,1.36,s>0 ? "#f48a54":"#e88f4a");
    }
    for(let i=0;i<24;i++){
      const a=mid+(i-11.5)*spacing;
      box(i%3 ? oak:"#af6e3f",a,3.216,z,.152,.203,depth,true);
      solids.add(a,z,.152,depth,3.318,3.114);
    }
  }
  for(const x of tables)picnicTable(city,x);
}
