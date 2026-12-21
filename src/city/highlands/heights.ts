import * as T from "three";
import {model} from "../harbor/model";
import type { City } from "../scenery";
import { groundAt } from "./route";
import {plots,gardenKit} from "./estates/lots";
import {architecture} from "./estates/architecture";
import {forecourt} from "./estates/forecourt";
import {poolside} from "./estates/poolside";
import {coachHouse} from "./estates/coachHouse";
import {approach,level} from "../inside/addresses";
import {surveyCabins} from "./landing/quays";

// One circuit per room, rather than a separate light per sash. Bake the
// light gradient into the window vertices and share the city's sunset fade.
function estateGlazing(city:City) {
  const material=new T.MeshLambertMaterial({vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.uniforms.lamps=city.lamps;
    shader.vertexShader="attribute float circuit; varying float warmth;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\nwarmth=circuit;");
    shader.fragmentShader="uniform float lamps; varying float warmth;\n"+shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.572,.244)*lamps*warmth;");
  };
  city.cut.bind(material);
  const panes=model(),intensities:number[]=[];
  function pane(paint:string,at:[number,number,number],l:number,t:number,w:number,on:number) {
    const shape=new T.BoxGeometry(l,t,w).toNonIndexed(),p=shape.attributes.position;
    for(let i=0;i<p.count;i++)intensities.push(on*(.74+p.getY(i)/t*.62));
    panes.add(shape,paint,at);
  }
  function finish() {
    const g=panes.finish();
    g.setAttribute("circuit",new T.Float32BufferAttribute(intensities,1));
    intensities.length=0;
    return new T.Mesh(g,material);
  }
  return {pane,finish};
}

// Each lot occupies a level terrace between the two highway climbs.
export function estates(city:City) {
  const m=model();
  const homes=new T.Group();
  homes.name="Alder Heights / six estates";
  const paint=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const lights=model();
  const windows=estateGlazing(city);
  const cabinNames=["Reed","Elm","Snowcap","Osprey","Fir","Peony","Fireweed","Arbutus","Fawn","Granite","Bluebell","Shale"];
  surveyCabins().forEach(({x,y,z},i)=>{
    const yaw=-Math.PI/2;
    city.addresses.add({name:cabinNames[i]+" Cottage",x,z,yaw,accent:"#28615b",
      entry:approach(x-4.73,z,yaw,y),levels:[level("cabin",Math.max(y+.1,
        ...[-3,0,3].map(v=>groundAt(x+3.1,z+v)+.09)),3.35,8,7)]});
  });
  const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  city.cut.bind(paint);
  city.cut.bind(glow);
  plots.forEach(({side,z,d,levels,stone,wood,roof:copper,name},i)=>{
    const x=-1000+d*side,h=groundAt(x,z);
    const glass="#345367",trim="#293639";
    const kit=gardenKit(city,m,lights,i);
    const frame=i%2 ? trim:"#faf1d7";
    const front=x-side*12;
    const wing=(px:number,pz:number,l:number,w:number,floors:number,main=false)=>{
      const roof=h+floors*3.73;
      const garage=pz<z;
      if(garage)coachHouse(city,kit,roof);
      else m.box(stone,[px,(roof+h)/2,pz],l,roof-h,w);
      m.box(trim,[px,roof,pz],l+1,.32,w+1);
      m.box(frame,[px,roof-.189,pz],l+.529,.092,w+.529);
      if(!garage)m.box(copper,[px,h+.151,pz],l+.3,.302,w+.275);
      if(i%2===0) {
        const v=roof+(main ? 4.42:2.742),ridge=main ? w*.267:l*.297;
        for(const s of [-1,1]) {
          type Point=[number,number,number];
          const a:Point=[px-l/2-.582,roof+.159,pz+s*(w/2+.582)];
          const b:Point=[px+l/2+.582,roof+.159,pz+s*(w/2+.582)];
          const c:Point=[px+s*(l/2+.582),roof+.159,pz-w/2-.582];
          const e:Point=[c[0],c[1],pz+w/2+.582];
          const left:Point=main ? [px,v,pz-ridge]:[px-ridge,v,pz];
          const right:Point=main ? [px,v,pz+ridge]:[px+ridge,v,pz];
          const tip=s>0 ? right:left;
          m.faces(copper,main ? [a,b,tip,c,e,right,right,left,c]:[a,b,right,right,left,a,c,e,tip]);
          m.span(trim,main ? a:c,tip,.137);
          m.span(trim,main ? b:e,tip,.137);
          if(s===1)m.span(copper,left,right,.187);
        }
        if(main) {
          m.box(wood,[px+3.12,roof+3.16,pz+3.88],1.293,3.678,1.29);
          m.box(trim,[px+3.12,roof+4.985,pz+3.88],1.635,.237,1.613);
        }
      } else {
        for(const s of [-1,1]) m.box(copper,[px+s*l/2,roof+.42,pz],.19,.84,w);
        if(!main)m.box(trim,[px,roof+.88,pz],3.26,1.76,4.92);
      }
      for(const sign of [-1,1]) for(let j=0;j<floors;j++) {
        const a=h+1.9+3.73*j,face=px+sign*l/2;
        const n=main ? 5:2,spacing=(w-1)/n;
        const width=spacing*(i%2 ? .761:.588);
        if(garage && !j && sign===-side)continue;
        for(let u=0;u<n;u++) {
          const q=pz+spacing*(u-(n-1)*.5);
          if(main && !j && sign===-side && u===2) continue;
          m.box(frame,[face+sign*.051,a,q],.116,2.54,width+.224);
          const circuit=(i+3*u+2*j+sign+7+(main ? 1:0))%7;
          windows.pane((u+j)%3===1 ? "#476479":glass,[face+sign*.118,a,q],.066,2.328,width,
            circuit<3 ? 0:.19+.12*(circuit-3));
          for(const t of [-1,1]) {
            m.box("#8d9a97",[face+sign*.159,a-.283,q+t*width*.441],.019,1.753,width*.115);
            m.box(frame,[face+sign*.17,a,q+t*width*.251],.045,2.32,.044);
          }
          m.box(frame,[face+sign*.183,a,q],.048,2.41,.068);
          m.box(frame,[face+sign*.176,a+.617,q],.06,.053,width);
          m.box(frame,[face+sign*.168,a-1.274,q],.338,.127,width+.392);
          if(!j && i%2===0) {
            for(const t of [-1,1]) m.box(copper,[face+sign*.086,a,q+t*(width/2+.31)],.158,2.54,.33);
          }
        }
        if(j && sign===1) m.box(frame,[px,h+j*3.73,pz],l+.27,.172,w+.17);
        if(!main && (pz-z)*sign>0) for(let u=2;u<=l-1.73;u+=3.91) {
          if(garage && !j && (side===1 ? u:l-u)<9.85)continue;
          const v=px-l/2+u,edge=pz+sign*w/2;
          m.box(frame,[v,a,edge],2.908,2.471,.184);
          windows.pane(glass,[v,a,edge+sign*.106],2.658,2.202,.073,Math.sin(i+j+u)>0 ? .39:0);
          m.box(frame,[v,a,edge+sign*.163],.078,2.31,.064);
          m.box(frame,[v,a+.571,edge+sign*.163],2.75,.064,.067);
        }
      }
      if(!garage)city.solids.add(px,pz,l,w,roof+(i%2 ? 1.76:main ? 5.104:2.85));
    };
    const coaches=[1,2,2,1,1,3][i],annex=[2,2,1,2,1,1][i];
    wing(x,z,24,20,levels,true);
    wing(x-side*4,z-14.5,22,9,coaches);
    wing(x+side*3,z+14.5,18,9,annex);
    const yaw=-side*Math.PI/2;
    const rooms=Array.from({length:levels},(_,j)=>
      level("villa",h+.32+3.73*j,3.14,20,24,["Grand salon","Private suites","Music salon"][j]));
    rooms.push({...level(i%2 ? "winter":"loft",h+3.73*levels+.25,3.04,i%2 ? 6.84:13,i%2 ? 8.56:11,
      i%2 ? "Rooftop conservatory":"Dormer studio"),attic:!(i%2)});
    for(let j=0;j<annex;j++)rooms.push({...level(j ? "library":"gallery",h+.32+3.73*j,3.14,9,18,
      j ? "East library":"East gallery"),lateral:14.5*side,offset:-3});
    for(let j=0;j<coaches;j++)rooms.push({...level(j ? "studio":"garage",h+.17+3.73*j,3.34,9,j ? 22:14,
      j ? "Coach studio "+j:"Coach workshop"),lateral:-14.5*side,offset:j ? 4:0});
    const entry=approach(front-side*1.7,z,yaw,h);
    city.addresses.add({x,z,name,yaw,entry,levels:rooms,accent:wood,doors:[entry,
      approach(front+side*3,z-14.5+2.16*(i%2 ? -1:1),yaw,h)]});
    const portico=(c:string,a:number,y:number,v:number,l:number,t:number,w:number)=>
      m.box(c,[front-side*a,h+y,z+v],l,t,w);
    portico(frame,.071,1.71,0,.18,3.42,3.429);
    for(const s of [-1,1]) {
      portico(wood,.161,1.647,.772*s,.174,3.205,1.491);
      portico(frame,.259,.861,.772*s,.038,.817,1.098);
      portico(wood,.293,.861,.772*s,.039,.713,.986);
      windows.pane(glass,[front-side*.257,h+2.206,z+.771*s],.048,1.55,1.081,.43);
      portico(frame,.284,2.206,.771*s,.039,1.574,.047);
      portico(frame,.284,2.286,.771*s,.038,.043,1.091);
      portico("#d7ac64",.318,1.458,.18*s,.063,.634,.059);
      portico(frame,4.15,1.87,s*3.98,.52,3.74,.52);
      portico(stone,4.15,.61,s*3.98,.86,1.22,.86);
      portico(trim,4.15,3.419,s*3.98,.755,.249,.735);
      portico(wood,4.412,2.249,s*3.98,.097,2.11,.317);
      portico(trim,4.479,2.162,s*3.98,.172,1.042,.278);
      lights.box("#ffdc93",[front-4.583*side,h+2.162,z+3.98*s],.075,.816,.167);
      for(const q of [2.16,4.46]) {
        m.box(trim,[front-q*side,h+2.893,z+s*.836],.049,1.513,.052);
        m.box(wood,[front-q*side,h+2.343,z+s*.836],.384,.663,.384);
        lights.box("#ffe4a7",[front-q*side,h+2.341,z+s*.836],.388,.513,.388);
      }
      portico(frame,2.39,4.941,s*4.651,4.82,.099,.102);
      city.solids.add(front-side*4.15,z+s*3.98,.65,.65,h+3.74);
      for(let j=0;j<4;j++) {
        const v=s*(5.65+j*1.15);
        portico("#b49876",2.62,.288,v,.93,.575,1.08);
        m.add(new T.DodecahedronGeometry(.632),j%2 ? "#44643b":"#66864e",[front-2.62*side,h+.797,z+v]);
        for(let k=-1;k<=1;k++)m.add(new T.IcosahedronGeometry(.136),i%2 ? "#fbcd8d":"#db836c",
          [front-2.884*side,h+1.287-.058*k*k,z+v+.295*k]);
      }
    }
    portico(trim,2.43,3.753,0,5,.326,10);
    portico(wood,4.952,3.733,0,.147,.201,10.17);
    portico(frame,4.779,4.933,0,.106,.109,9.41);
    if(i%2===0) {
      for(let j=-10;j<=10;j++)portico(trim,4.779,4.396,j*.464,.075,1.049,.074);
      for(const s of [-1,1])for(let k=0;k<=10;k++)portico(trim,.236+.42*k,4.406,4.64*s,.074,1.024,.072);
    } else {
      portico("#446573",4.779,4.388,0,.081,1.021,9.313);
      for(let k=-3;k<=3;k++)portico(trim,4.784,4.412,k*1.55,.152,1.107,.065);
      for(const s of [-1,1]){
        portico("#446573",2.48,4.388,s*4.64,4.516,1.025,.077);
        for(let k=0;k<5;k++)portico(wood,.21,levels*1.82,s*(9.71+k*.171),.464,levels*3.642,.099);
      }
    }
    architecture(kit);
    forecourt(kit);
    poolside(kit);
    const place=new T.Mesh(m.finish(),paint);
    place.name="Alder Heights / "+name;
    homes.add(place);
    homes.add(windows.finish());
    homes.add(new T.Mesh(lights.finish(),glow));
  });
  city.world.add(homes);
  return homes;
}
