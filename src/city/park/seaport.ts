import {curbHeight,walkWidth} from "../paving";
import {halfRoad,type Point} from "../plan";
import {pierJunctions} from "../junctions";
import type {Encounter} from "../sidewalks";
import type {City} from "../scenery";
import type {Kit} from "../parking/kit";
import {salmonRun} from "./salmon";

const library=pierJunctions[1].x+halfRoad+walkWidth,harbor=pierJunctions[1].z+halfRoad+walkWidth;
const name="Seaport Garden",iron="#23454a",brass="#c69454";
export const casting={x:library+3.22,z:harbor+2.03};
export const gardenSeat={x:library+7.5,z:harbor+7.4};

export function atSeaport(p:Point):Encounter|undefined{
  if(p.x<library || p.x>gardenSeat.x+2.5 || p.z<harbor || p.z>gardenSeat.z)return;
  if(Math.abs(p.x-gardenSeat.x)<1.04 && p.z>gardenSeat.z-1.78){
    return {...gardenSeat,name,line:"Harbor overlook",action:"Sit on bench",reply:"",
      place:{name,stool:gardenSeat,picnic:true,heading:Math.PI/2,pitch:.036,
        cup:{x:gardenSeat.x+.76,y:curbHeight+.456,z:gardenSeat.z}}};
  }
  if(Math.abs(p.x-casting.x)<1.28 && Math.abs(p.z-casting.z)<1.97)
    return {...casting,name,line:"Salmon Run",action:"Read plaque",reply:"",
      use:()=>"Chinook salmon • Look for dark spots on the back and both lobes of the tail."};
}

// One atlas tile shared by the plaques on the road and garden sides.
export function gardenPlaques({g,sign}:Kit){
  for(const s of [-1,1])
    sign(casting.z-g.z+s*.549,.555,g.x-casting.x,1.753,.404,s*Math.PI/2,"SALMON RUN","SEAPORT GARDEN",brass);
}

function seat(city:City){
  const {x,z}=gardenSeat;
  function board(paint:string,u:number,h:number,v:number,w:number,d:number,l:number){
    city.box(paint,x+u,curbHeight+h,z+v,w,d,l,true);
  }
  // The 2.18 m bench leaves a full-height clear space at each end.
  for(const s of [-1,1]){
    const u=s*.866;
    board(iron,u,.052,0,.157,.105,.526);
    board(iron,u,.245,0,.092,.37,.347);
    board(iron,u,.39,0,.15,.077,.51);
    board(iron,u,.663,.276,.071,.596,.068);
    board(iron,u,.558,-.184,.048,.247,.05);
    board(brass,u,.697,0,.082,.046,.519);
    board(iron,u,.468,.254,.068,.085,.069);
  }
  for(let i=-2;i<=2;i++){
    const wood=i%2 ? "#ae6537":"#924925";
    board(wood,0,.43,i*.109,2.18,.052,.094);
    board(wood,0,.722+i*.097,.238,2.18,.082,.043);
    for(const s of [-1,1])board(brass,s*.866,.722+i*.097,.214,.019,.018,.008);
  }
  city.solids.add(x,z,2.18,.612,curbHeight+.961);
}

function bollard(city:City,x:number,z:number){
  function band(color:string,y:number,w:number,h:number,glow=false){
    city.part(glow ? "light":"box",color,x,y,z,w,h,w,true);
  }
  band("#4f514d",.106,.328,.15);
  band(iron,.487,.205,.62);
  band(brass,.792,.223,.039);
  band("#ffdfa1",.897,.168,.184,true);
  band(iron,1.014,.304,.071);
  band(brass,1.069,.25,.039);
  for(const a of [-1,1])for(const c of [-1,1])city.box(iron,x+a*.088,.899,z+c*.088,.019,.193,.019,true);
  city.solids.add(x,z,.33,.33,1.09);
  city.shade.pool(x,z,4.8,false,.76);
}

export function seaportGarden(city:City,right:number,end:number){
  // The whole corner is one continuous level landing. Cut the lawn into
  // adjoining pieces, so there is no second surface under the brickwork.
  function piece(a:number,b:number,c:number,d:number,turf=false){
    const x=library+(a+b)/2,z=harbor+(c+d)/2,h=turf ? .045:curbHeight;
    city.part(turf ? "turf":"trail",turf ? "#869c54":"#d3bd99",x,h-.095,z,b-a,.19,d-c);
    city.pavingTops.add(x,z,b-a,d-c,h);
  }
  const side=right-library;
  piece(0,6.1,0,3.6,true);
  piece(6.1,8.9,0,3.6);
  piece(8.9,side,0,3.6,true);
  piece(0,5,3.6,4.01,true);
  piece(0,5,4.01,6.59);
  piece(0,5,6.59,8.42,true);
  piece(5,10,3.6,8.42);
  piece(10,side,3.6,8.42,true);
  piece(0,side,8.42,end-harbor,true);
  city.planting.sculpture("Seaport Garden / Salmon Run",salmonRun(),casting.x,casting.z);
  city.solids.add(casting.x,casting.z,2.72,1.24,2.82);
  city.shade.building(casting.x,casting.z,2.72,1.24,.89);
  city.shade.pool(casting.x,casting.z,4.6,true,.86);
  seat(city);
  for(const s of [-1,1]){
    bollard(city,gardenSeat.x+1.79*s,harbor+3.08);
    bollard(city,gardenSeat.x+2.84*s,gardenSeat.z);
  }
  function plant(x:number,z:number,i:number){
    city.part("shrub",i%2 ? "#729489":"#a4b469",x,.204,z,.82,.52+.113*Math.cos(i*2),.74);
    if(i%4!==0)city.part("blossom",["#fff5c3","#ff9265","#ffd579"][i%3],x,.424+.07*Math.sin(i),z,.364,.313,.335);
  }
  for(let i=0;i<11;i++){
    plant(gardenSeat.x+(i-5)*.57,harbor+8.81+.095*Math.cos(i),i);
    if(i<7)plant(gardenSeat.x+3.04+.086*Math.cos(i),harbor+3.6+i*.545,i);
  }
  for(let i=0;i<22;i++){
    const a=i*2*Math.PI/22;
    plant(casting.x+2.21*Math.cos(a),casting.z+1.212*Math.sin(a),i);
  }
  for(let i=0;i<7;i++)plant(library+1+i*.554,harbor+7.2+.12*Math.sin(i*2),i);

  // Frame the surveyed maple behind the seat and stagger the rest of
  // the walk along Library. Leave a clear strip between the two rows.
  const rear=harbor+11.63;
  city.planting.hedge(gardenSeat.x,rear,1);
  city.solids.add(gardenSeat.x,rear,6.6,1.18,.91);
  for(const [u,v,h] of [[3.12,12.91,6.65],[11.97,14.12,8.42],[5.47,25,9.16],
    [10.26,36,10.41],[4.1,48,8.22],[10.77,59,11.72],[5.28,70,9.02],[9.14,81,8.49],[4.23,97,10.21]]){
    const x=library+u,z=harbor+v;
    city.tree(x,z,h,false,h>9 ? "#609655":"#b1ab59",{ground:.045,spread:Math.min(h,9.35)});
    for(let i=0;i<9;i++){
      const a=i*2.4+v,r=.631+.069*i;
      city.part("shrub",i%3 ? "#92ae7f":"#72a788",x+r*Math.cos(a),.248,z+.78*r*Math.sin(a),1.05,.66+.11*Math.cos(a),1.02);
    }
  }
}
