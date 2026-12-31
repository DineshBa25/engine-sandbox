import {pineAvenue} from "../junctions";
import {halfRoad,type Point} from "../plan";
import {lawnHeight,walkWidth} from "../paving";
import type {City} from "../scenery";
import type {Encounter} from "../sidewalks";
import {ranks} from "../taxi/routes";

const stand=ranks.find(r=>r.name==="Pine Hills")!;
const front=pineAvenue-halfRoad-walkWidth;
export const landing={x:stand.x+.48,z:front-1.87,width:6.44,depth:3.74};
const stool={x:landing.x-.4,z:landing.z-.51};
const spruce="#193f3c",cedar="#ac6738",trim="#efe0bd",slate="#3b5456",stone="#ad9881";

export function atPineStop(p:Point):Encounter|undefined{
  const dz=p.z-stool.z;
  if(dz<0 || dz>1.72 || Math.abs(p.x-stool.x)>1.26)return;
  const name="Pine Hills";
  return {...stool,name,line:"Pine Avenue · Taxi stand",action:"Sit on bench",reply:"",
    place:{stool,name,picnic:true,heading:-Math.PI/2,pitch:.015,
      cup:{x:stool.x+1.026,z:stool.z+.012,y:.796}}};
}

// A recessed waiting area in the gap between the garden hedge and
// the next property. The full width of the through sidewalk stays open.
export function pineStop(city:City){
  const {x,z,width,depth}=landing;
  const {part,box,beam,solids,shade}=city;
  part("trail","#d1bf9e",x,.014,z,width,2*(lawnHeight-.014),depth);
  for(const side of [-1,1]){
    const u=x+side*1.986;
    for(const v of [z-1.21,z+1.155]){
      box(stone,u,.315,v,.322,.38,.322,true);
      box(trim,u,.515,v,.362,.068,.362,true);
      box(spruce,u,1.574,v,.158,2.072,.158,true);
      box(cedar,u,1.546,v+.083,.101,1.94,.014,true);
      solids.add(u,v,.36,.36,2.62);
      beam(spruce,[u,2.05,v],[u-side*.57,2.61,v],.098);
      shade.building(u,v,.21,.21,2.58);
    }
    box(spruce,u,2.66,z,.177,.19,3.14,true);
    box(cedar,x,2.715,z+side*1.235,4.54,.162,.143,true);
    box(trim,x,2.779,z+side*1.52,4.79,.157,.123,true);
    box(trim,x+side*2.35,2.779,z,.116,.157,2.94,true);
    // Stone retainers flank the open ends. Leave a wheelchair space
    // between the short end of the seat and the southern posts.
    // The dog on the inside walk can reach 2.65 m from the curb.
    // Keep its full width clear of the planting and the stone returns.
    const bed=x+side*2.652,centre=z-.19;
    box(stone,bed,.304,centre,.99,.354,2.81,true);
    box("#664234",bed,.484,centre,.835,.046,2.647,true);
    solids.add(bed,centre,.99,2.81,.74);
    for(let j=-2;j<=2;j++){
      const v=centre+.511*j;
      const y=.79+.09*Math.cos(j+side);
      part("shrub",j%2 ? "#c5e0a4":"#aed9c4",bed,y-.14,v,.96,.67,.932,true);
      for(const s of [-1,1])part("blossom",s*side>0 ? "#ea9557":"#fff4d0",
        bed+.185*s,y+.161,v+.101*s,.39,.27,.382,true);
    }
  }
  // Open timber screen behind the seat and a pitched shingle canopy.
  for(let j=-10;j<=10;j++)box(j%2 ? cedar:"#825239",x+j*.177,1.26,z-1.213,.124,1.72,.066,true);
  for(const y of [.39,2.14])box(spruce,x,y,z-1.233,3.964,.106,.122,true);
  solids.add(x,z-1.213,3.96,.131,2.193);
  part("hip",slate,x,3.265,z,4.931,.841,3.292);
  box(spruce,x,3.693,z,2.346,.069,.134,true);
  solids.add(x,z,4.93,3.29,3.726,2.56);
  for(let i=-3;i<=3;i++)box(cedar,x+i*.537,2.806,z,.087,.09,2.98,true);
  box(spruce,x,2.692,z+.325,1.475,.13,.319,true);
  part("light","#ffedc1",x,2.61,z+.325,1.36,.054,.235,true);
  shade.pool(x,z+.325,5.35,false,.84);

  const a=stool.x,b=stool.z;
  for(const s of [-1,1]){
    const u=a+s*.931;
    box(spruce,u,.32,b,.088,.39,.555,true);
    box(spruce,u,.646,b-.244,.08,.824,.073,true);
    box(spruce,u,.644,b+.179,.07,.252,.064,true);
    box(cedar,u,.77,b+.012,.1,.052,.493,true);
  }
  box(cedar,a+1.074,.77,b+.012,.202,.052,.296,true);
  for(let i=-2;i<=2;i++)box(i%2 ? cedar:"#9c532c",a,.548,b+i*.103,2.254,.066,.093,true);
  for(let j=0;j<3;j++)box(cedar,a,.71+j*.148,b-.199,2.254,.121,.063,true);
  solids.add(a,b,2.285,.597,1.088);
  shade.building(a,b,2.254,.514,.59);
}
