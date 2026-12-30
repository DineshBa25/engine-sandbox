import * as T from "three";
import type {City} from "../scenery";
import {bays,flank,frontOpenings,garageOffset,surround} from "./homeBays";
import {garageBay,garageFloor,frontDoor} from "./garage";
import {patioDoor} from "./patio";
import {approach,faceYaw,level} from "../inside/addresses";
import {pineHillsGarden} from "./gardenTrees";

const quarter=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);
const reverse=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
const walnut="#70422b",cream="#f6ead6",oak="#a16341",iron="#303a41",glass="#34526a";

export function house(city:City,x:number,z:number,side:number,h:number,color:string,roof:string,style:number) {
  const {box,part,solids}=city;
  const porch=style===0 || style===2, modern=style===3;
  const planted=pineHillsGarden(x,z);
  const foliage=planted ? "shrub":"leaf",bloom=planted ? "blossom":"leaf";
  const shades=planted ? ["#a6c9bd","#ebedb3","#c0dda7"]:["#325d43","#7b9341","#48703c"];
  const front=z+side*7.5;
  const length=porch ? 12.2:3.87;
  const rise=[3.12,2.68,3.66,.71,3.46][style];
  const trim=modern ? iron:cream;
  const door=[oak,"#923829","#204340","#975833","#354f67"][style];
  const detail=(c:string,u:number,a:number,d:number,l:number,t:number,w:number)=>
    box(c,x+u,a,front+d*side,l,t,w,true);
  // The home shader owns every main-wall pane, including at long range.
  // Rotate the actual front to the street, not just its porch and entrance.
  part("home",color,x,h/2,z,14,h,15,false,side<0 ? reverse:undefined);
  const gable=(u:number,y:number,v:number,l:number,t:number,w:number)=>{
    part("roof",roof,x+u,y+t/2,v,l,t,w);
    const edge=v+side*(w/2+.014);
    part("roof",color,x+u,y+t*.47,edge,l*.94,t*.94,.041,true);
    for(const sign of [-1,1]) {
      const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-sign*Math.atan2(t,l/2));
      part("box",trim,x+u+sign*l/4,y+t*.5,edge,Math.hypot(l/2,t)+.14,.181,.166,true,tilt);
    }
  };
  if(style===1) {
    part("hip",roof,x,h+rise/2,z,15.36,rise,16.32);
    box(iron,x,h+rise,z,6.95,.142,.228,true);
  }
  else if(style===2) part("roof",roof,x,h+rise/2,z,16.2,rise,15.28,false,quarter);
  else if(modern) {
    box(iron,x,h+.184,z,15.4,.337,16.74);
    box("#b08056",x,h+.426,z,15.13,.17,16.42);
    detail(oak,-6.33,h*.52,.195,.918,h,.481);
    for(let i=0;i<6;i++) detail(iron,-6.69+.149*i,h*.52,.45,.041,h,.087);
    for(let j=-1;j<=1;j++) detail("#284555",j*2.91,h+.572,-7.35,2.84,.107,6.24);
  } else {
    gable(0,h,z,15.12,rise,16.17);
    if(style===4) {
      for(const [radius,c,d] of [[.86,trim,.646],[.708,glass,.704]] as const)
        part("column",c,x,h+1.314,front+d*side,radius*2,.108,radius*2,true,
          new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2));
      detail(trim,0,h+1.314,.783,.078,1.398,.077);
      detail(trim,0,h+1.314,.783,1.398,.078,.077);
    } else {
      detail(trim,0,h+1.22,.645,1.61,1.12,.068);
      detail(iron,0,h+1.22,.685,1.42,.943,.042);
      for(let j=0;j<6;j++) detail(trim,0,h+.847+j*.147,.727,1.38,.066,.071);
      for(const s of [-1,1]) for(let i=0;i<4;i++) {
        const u=1.36+i*.657;
        detail(trim,s*u,h+(rise-.16-u*.422)/2,.679,.104,rise-.16-u*.422,.134);
      }
    }
  }
  box(trim,x,h-.082,z,14.94,.22,16.02);
  box(iron,x,h+.029,z,15.017,.092,16.108,true);
  box(style===0 ? "#947159":"#8b8179",x,.28,z,14.163,.56,15.205,true);
  box(trim,x,.566,z,14.231,.099,15.242,true);
  if(h>6 && !modern) {
    // A hollow belt course so that no solid slab crosses the staircase.
    for(const s of [-1,1]){
      box(trim,x,3.777,z+s*7.523,14.181,.172,.147,true);
      box(trim,x+s*7.02,3.777,z,.141,.172,14.911,true);
      box("#686356",x,3.669,z+s*7.52,14.138,.052,.135,true);
      box("#686356",x+s*7.02,3.669,z,.098,.052,14.905,true);
    }
  }
  // The porch roof projects 2.2 m beyond the front wall.
  solids.add(x,z,14,15,h+rise).overhang=side*1.75;
  const garage=x+garageOffset,depth=flank.garageEnd-flank.garageStart;
  const garageZ=front-side*(15-flank.garageEnd+depth/2);
  const yaw=faceYaw(side);
  const levels=[level("house",.63,h>6 ? 2.92:3.44,14,15)];
  if(h>6)levels.push(level("house",3.9,h-4.14,14,15,"Bedrooms & study"));
  if(style!==3 && style!==1)levels.push({...level("loft",h+.16,rise-.16,style===2 ? 12:5.3,style===2 ? 5.4:12,"Attic atelier"),attic:true});
  const name=["Craftsman","Bay House","Orchard Cottage","Courtyard Modern","Gable House"][style];
  const entry=approach(x,front+side*1.4,yaw);
  const garden=approach(x+4,z-side*8.62,faceYaw(-side));
  const home=city.addresses.add({name,x,z,yaw,accent:door,entry,doors:[entry,garden],levels,style});
  home.patio=city.homes.opening(x+4,z-side*7.56,-side,false);
  patioDoor(city,home.patio,trim,door);
  const workshop=city.addresses.add({name:name+" / Garage",x:garage,z:garageZ,yaw,accent:door,style,
    entry:approach(garage,front+side*.55,yaw),levels:[level("garage",garageFloor,3,5.14,depth)]});
  garageBay(city,city.homes.register(workshop,side),color,trim,style);
  frontDoor(city,city.homes.register(home,side),trim,door,modern);
  if(style%2===0) gable(garageOffset,3.299,garageZ,6,1.42,8.65);
  else box(roof,garage,3.478,garageZ,6,.47,8.6);
  detail(roof,0,3.104,1.074,length,.244,2.247);
  detail(trim,0,2.934,1.084,length-.062,.146,2.216);
  detail(oak,0,.219,.984,length,.213,2.01);
  detail("#b3ab96",0,.17,2.193,2.82,.108,.47);
  detail("#715346",0,.333,.691,1.239,.022,.63);
  city.shade.pool(x,front+side*1.56,6,false,.79);
  part("light","#ffe4aa",x,2.831,front+side*1.43,.38,.077,.24,true);
  if(style===4 || style===0) gable(0,3.219,front+side*.951,3.84,.767,2.57);
  if(style===2) {
    gable(-4,h-.14,front-side*1.94,5.6,2.49,5.1);
    detail(cream,-4,h+.68,.681,1.97,.835,.099);
    detail(glass,-4,h+.68,.749,1.76,.645,.052);
    detail(trim,-4,h+.68,.791,.081,.65,.041);
  }
  for(const s of [-1,1]) {
    const post=s*(length/2-.256),u=s*bays.pitch;
    detail(trim,post,1.584,1.844,.19,2.604,.19);
    detail(style===0 ? "#907464":trim,post,.732,1.844,.409,.861,.409);
    detail(iron,1.192*s,2.047,.13,.219,.53,.211);
    part("light","#ffdfa7",x+1.192*s,2.061,front+side*.255,.159,.36,.054,true);
    if(porch) {
      for(const y of [.51,1.158]) detail(trim,u,y,1.84,3.63,.099,.136);
      for(let j=-3;j<=3;j++) detail(trim,u+j*.476,.83,1.84,.072,.613,.084);
      detail(trim,2.19*s,1.58,1.839,.149,2.605,.149);
      detail(style===0 ? "#947159":cream,2.19*s,.717,1.839,.36,.864,.36);
      for(const a of [2.19,5.794]) detail(trim,s*a,2.746,1.84,.392,.281,.37);
      // A suspended planter under the porch beam.
      detail(iron,4.897*s,2.63,1.916,.028,.485,.028);
      part("column",walnut,x+s*4.897,2.29,front+side*1.916,.576,.269,.576,true);
      part(foliage,planted ? "#bfdda3":"#42603a",x+s*4.897,2.48,front+side*1.916,.852,.471,.811,true);
    } else if(!modern) {
      for(const d of [-1,1]) detail(roof,u+d*1.719,bays.low,.069,.443,1.84,.143);
    }
    detail(trim,s*6.91,h*.49,.045,.185,h*.963,.15);
    if(style===1 || style===4) {
      detail(walnut,u,.709,.26,3.21,.32,.461);
      for(let j=0;j<5;j++) {
        part(foliage,planted ? shades[j%3]:j%2 ? "#446534":"#668544",x+u-1.17+j*.58,.878,front+.279*side,.794,.312,.516,true);
        part(bloom,j%2 ? "#fba681":"#ffe5bd",x+u-1.17+j*.58,.921,front+.449*side,.338,.144,.218,true);
      }
    }
    const bed=porch ? 2.861:1.361;
    detail("#785a46",u,.184,bed,4.806,.134,1.355);
    for(let i=0;i<6;i++) {
      const t=Math.sin(i*4.19+x);
      part(foliage,shades[i%3],x+u-1.89+.76*i,.443+.111*t,
        front+side*(bed+t*.138),1.15,.809+t*.276,1.08,true);
      if(!modern && i%2===0) part(bloom,style===4 ? "#ecdaba":"#cb7458",
        x+u-1.784+.76*i,.737+t*.189,front+side*(bed+.184),.403,.235,.333,true);
    }
    detail(trim,s*6.696,h/2,.089,.086,h-.21,.093);
  }
  const balcony=h>6 && (style===1 || modern);
  for(const {x:u,y:a} of frontOpenings(h)) {
    const french=balcony && u===0;
    detail(trim,u,a-surround.sill,.084,3.052,.104,french ? .129:.265);
    detail(trim,u,a+surround.head,.074,3.01,.091,.166);
    for(const s of [-1,1]) {
      detail(trim,u+s*surround.jamb,a,.059,.132,1.809,.16);
      if(a===bays.high && style===4 && u!==0)
        detail(roof,u+s*1.74,a,.083,.456,1.836,.134);
    }
    if(modern) detail(oak,u,a+1.044,.353,3.031,.091,.778);
  }
  if(balcony) {
    // Continue the centre bay down to the balcony deck as paired doors.
    // Keep the original glazing and its centre stile, not a second pane.
    const deck=4.026,split=bays.high-surround.sill;
    detail(iron,0,deck-.084,.698,modern ? 11.93:3.71,.168,1.53);
    detail(trim,0,(deck+split)/2,.065,2*surround.jamb+.132,split-deck,.143);
    for(const s of [-1,1]) {
      detail(modern ? oak:door,s*.675,(deck+split)/2,.147,1.27,split-deck-.146,.043);
      detail("#dbac69",s*.104,split+.076,.219,.043,.214,.052);
    }
    const w=modern ? 11.6:3.51;
    detail(trim,0,4.874,1.358,w,.085,.093);
    const bars=modern ? 20:10;
    for(let j=0;j<=bars;j++) detail(iron,(j/bars-.5)*w,4.434,1.358,.043,.854,.057);
    for(const s of [-1,1]) detail(trim,s*w/2,4.874,.689,.074,.085,1.391);
  }
  if(!modern) {
    const brick=style<2 ? "#98624e":iron;
    box(brick,x+3.56,h+1.5,z-3.99,1.25,4,1.2,true);
    box(iron,x+3.56,h+3.58,z-3.99,1.37,.21,1.32,true);
  }
  return home;
}
