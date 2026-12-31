import type {City} from "./scenery";
import type {Block} from "./plan";
import { pathTop } from "./paving";
import { centralAvenue } from "./central";
import { trailEntrance, type TrailGate } from "./architecture/greenway";

const timber="#a5653a",steel="#354842",chalk="#f6e7c5";

export function bench(city:City,x:number,z:number,side:number,ground=.15){
  for(const s of [-1,1])city.box(steel,x+.83*s,(.642+ground)/2,z,.107,.642-ground,.614,true);
  for(let i=-1;i<=1;i++)city.box(timber,x,.652,z+i*.19,2.46,.097,.168,true);
  for(let i=0;i<3;i++)city.box(timber,x,.793+i*.163,z+.272*side,2.46,.14,.085,true);
  city.solids.add(x,z,2.46,.68,1.2);
}

function court(city:City,x:number,z:number){
  const {box,part}=city;
  box("#485d60",x,.166,z,24,.074,12.5);
  box("#668f79",x,.206,z,22,.015,10.5,true);
  box(chalk,x,.219,z,.08,.01,10.5,true);
  for(const s of [-1,1]){
    box(chalk,x,.219,z+s*5.24,22,.01,.08,true);
    box(chalk,x+s*10.98,.219,z,.08,.01,10.52,true);
    box("#c37652",x+s*8.87,.22,z,4.13,.017,3.69,true);
    const u=x+s*11.51;
    part("column",steel,u,1.968,z,.159,3.69,.159,true);
    city.solids.add(u,z,.19,.19,3.8);
    box(steel,u-.48*s,3.44,z,1,.15,.12,true);
    box(chalk,u-.96*s,3.626,z,.104,1.201,2.024,true);
    box(steel,u-1.023*s,3.471,z,.062,.487,.732,true);
    box(chalk,u-1.061*s,3.47,z,.033,.375,.615,true);
    part("column","#e45128",u-1.377*s,3.224,z,.601,.065,.601,true);
    part("column",chalk,u-1.377*s,3.258,z,.497,.019,.497,true);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(chalk,u-1.377*s+Math.sin(a)*.214,3.018,z+Math.cos(a)*.214,.029,.378,.029,true);
    }
  }
  city.pavingTops.add(x,z,24,12.5,.215);
}

export function parterre(city:City,x:number,z:number,width:number,depth:number,accent:string,garden=false){
  const {box,part}=city;
  box("#bcaa90",x,.365,z,width,.48,depth,true);
  box("#574034",x,.593,z,width-.23,.079,depth-.23,true);
  const n=Math.ceil(width/(garden ? 1:1.6));
  for(let i=0;i<n;i++){
    const u=x+((i+.5)/n-.5)*width;
    if(garden){
      const h=.81+.13*Math.sin(i*2.75+x);
      part("shrub",i%2 ? "#e3d795":"#d5e9cf",u,.58+.38*h,z,width/n*1.52,h,depth-.06,true);
      for(const s of [-1,1])part("blossom",s>0 ? accent:"#ffe5c7",
        u+s*.24,.58+h*(i%2 ? .66:.73),z+s*depth*.19,.435,.289,.41,true);
      continue;
    }
    part("leaf",i%2 ? "#547846":"#6e8c4e",u,.875,z,width/n*1.33,.945,depth,true);
    for(const s of [-1,1])part("leaf",accent,u+s*.302,1.169,z+s*.273,.61,.449,.55,true);
  }
  city.solids.add(x,z,width,depth,1.1);
}

// Keep a clear east-west path between the two rows of private gardens.
// The six trees use the same four rolls each as the old scattered planting.
export function greenway(city:City,b:Block,reserve:number,gate?:TrailGate){
  const {x,z,length:l}=b;
  if(gate) trailEntrance(city,gate);
  else {
    city.box("#d6c7a8",x,.137,z,l-5,.033,2.54);
    city.pavingTops.add(x,z,l-5,2.54,pathTop);
  }
  for(let i=0;i<6;i++){
    let u=x+((i+.285+city.random()*.43)/6-.5)*(l-7);
    const v=z+(i%2 ? 1:-1)*Math.min(reserve-.53,2.86+city.random()*.43);
    // Keep the canopy off the timber roof without disturbing later seed rolls.
    if(gate && Math.abs(u-gate.x)<5.2)u=gate.x+gate.side*5.2;
    city.tree(u,v,7+city.random()*7,true);
  }
  if(reserve<8)return;
  const n=Math.floor((l-6)/31),span=(l-6)/n;
  for(const side of [-1,1]){
    const v=z+side*(reserve+3.6)/2;
    for(let i=0;i<n;i++){
      const u=x+span*(i+.5-n/2);
      const program=(i+side+Math.abs(Math.round(x+z)))%4;
      if(reserve>17 && !program)court(city,u,v);
      else{
        bench(city,u,v,side);
        for(const s of [-1,1]){
          if(program===1 || reserve<12)parterre(city,u+s*7,v,6,1.7,i%2 ? "#d88e71":"#efcc6c",gate?.street===centralAvenue);
          else{
            for(const t of [-1,1])city.tree(u+s*8,v+t*3.14,7.74,false,program===3 ? "#bb7044":"#789749");
          }
        }
      }
      if(reserve>25){
        for(const s of [-1,1])for(const t of [-1,1])
          city.tree(u+s*9,v+side*t*9,10.3+t*2,true,"#315f49");
        parterre(city,u,v+side*9,8.8,2.2,"#bf849a",gate?.street===centralAvenue);
        bench(city,u,v-side*9,side);
      }
    }
  }
}

// Public squares in the gaps in the commercial street wall. Keep the main
// approach open and the tree/colour sequence stable for the next building.
export function square(city:City,b:Block){
  const {x,z,length:l,width:w}=b;
  const {part,box,solids,random}=city;
  const pool=Math.round(x+z)%2===0;
  box("#ccbfaa",x,.126,z,l,.051,w);
  city.pavingTops.add(x,z,l,w,.152);
  for(let i=0;i<6;i++){
    const s=i%2 ? 1:-1;
    const u=x+s*(l/2-2-random()*.72),v=z+(Math.floor(i/2)-1)*(w/2-4)+random()-.5;
    city.tree(u,v,8+random()*4);
    if(!city.planting.surround(u,v,.152,Math.PI/2))box(steel,u,.166,v,1.65,.059,1.67,true);
    bench(city,u-s*2.11,v+s*2.32,s);
  }
  for(const s of [-1,1]){
    parterre(city,x,z+s*(w/2-4),l*.44,2.47,pool ? "#ce7b55":"#eac669");
    for(let i=-1;i<=1;i++)box("#8e8276",x,.157,z+s*(w*.245+i*.29),l-1.38,.012,.078,true);
  }
  if(!pool && l>=17 && w>36){
    const v=z;
    for(let i=-1;i<=1;i++){
      const u=x+i*3.33;
      for(const s of [-1,1])box(steel,u,1.78,v+s*2.23,.152,3.24,.152);
      box(steel,u,3.447,v,.189,.214,5.4,true);
    }
    for(let i=-6;i<=6;i++)box(timber,x,3.607,v+i*.397,8.72,.152,.258,true);
    for(const s of [-1,1])bench(city,x,v+s*1.73,s);
  }else{
    part("column",chalk,x,.513,z,6.53,.766,6.53);
    part("column","#4098a7",x,.912,z,6.07,.048,6.07);
    part("column",steel,x,1.341,z,1.044,1.017,1.044,true);
    part("column",chalk,x,1.906,z,3.17,.306,3.17,true);
    part("column","#82cddd",x,2.507,z,.189,1.23,.189,true);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      part("column","#80c9d4",x+1.55*Math.cos(a),1.34,z+1.55*Math.sin(a),.097,.854,.097,true);
    }
    solids.add(x,z,6.53,6.53,3);
  }
}
