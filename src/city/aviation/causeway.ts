import * as T from "three";
import {causeway,crossingZ,island,laneWidth,roadAt,type Cab,type Track} from "../../aircraft/jet/causeway";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {wetPavement} from "../weather/pavement";
import {surface,type Batch} from "./bayPavement";
import {lenses,type Lamp} from "./bayLights";

type V=[number,number,number];
type Node=Track["points"][number];
type Position=Pick<Node,"x"|"z"|"y"|"heading">;
const concrete="#889595",steel="#a4b6ba",dark="#304454",white="#ecead9",amber="#ffbd43";
const half=laneWidth/2;
function at(p:Position,side:number,h:number):V{
  return [p.x-Math.sin(p.heading)*side,p.y+h,p.z+Math.cos(p.heading)*side];
}
function quad(b:Batch,color:string,a:V,c:V,d:V,e:V){
  b.faces(color,[a,c,d,a,d,e]);
}

// Paint and the guide sample a common centreline. Draw continuous ribbons
// through the bends so the wheels, barrier and double yellow never drift.
function section(p:Node,q:Node,b:Batch,paint:Batch,frame:Batch,lamp:Lamp,i:number){
  const terminal=p.section==="Terminal B" && p.x<407 && p.z<187 && p.z>=-187 && q.z>p.z;
  if(terminal)return; // The kerb lane is part of the existing pickup deck.
  function strip(target:Batch,color:string,l:number,r:number,y:number){
    quad(target,color,at(p,l,y),at(p,r,y),at(q,r,y),at(q,l,y));
  }
  const onSpan=p.section==="Sound Bridge" || p.section==="West Viaduct";
  const town=p.x< -900 && p.z<2450;
  const right=town ? 2.18:2.74;
  const merge=(a:Node)=>a.x<435 && a.z>=187 && a.z<365 && Math.sin(a.heading)>.9 ?
    10.39*Math.min(1,(365-a.z)/77):0;
  const a=merge(p),c=merge(q);
  quad(b,"#494f54",at(p,-half-a,0),at(p,right,0),at(q,right,0),at(q,-half-c,0));
  strip(paint,white,half-.113,half,.022);
  if(!a && !c)strip(paint,p.split ? white:amber,-half+.064,-half+.18,.022);
  else if(i%2)for(const s of [-1.73,-5.1,-8.48])if(Math.abs(s)<half+Math.min(a,c))
    strip(paint,white,s-.061,s+.061,.022);
  const rail=onSpan || p.y>1.84 || (p.section==="Terminal B" && p.z>187);
  if(rail){
    quad(frame,concrete,at(p,right,0),at(p,right,-.81),at(q,right,-.81),at(q,right,0));
    quad(frame,dark,at(p,-half-a,-.81),at(q,-half-c,-.81),at(q,right,-.81),at(p,right,-.81));
    for(const h of [.37,.93]){
      const y=h===.37 ? 0:.79;
      quad(frame,h===.37 ? concrete:steel,at(p,2.55,y),at(p,2.55,h),at(q,2.55,h),at(q,2.55,y));
      strip(frame,steel,2.55,2.72,h);
    }
    frame.span(steel,at(p,2.65,.15),at(p,2.65,.94),.14);
    if(p.split && !a && !c){
      quad(frame,concrete,at(p,-half,0),at(p,-half,.62),at(q,-half,.62),at(q,-half,0));
      strip(frame,steel,-half,-half+.15,.62);
    }
    if(i%5===0 && p.y>1.72)frame.box("#839190",at(p,0,-p.y/2-2.5),1.38,p.y+3.52,1.38);
  }else if(!town){
    quad(frame,concrete,at(p,right,0),at(p,right,-.4),at(q,right,-.4),at(q,right,0));
  }
  if(i%4===1){
    frame.box("#f8e3aa",at(p,1.745,.034),.13,.027,.13);
    if(!p.split)frame.box(amber,at(p,-1.615,.037),.12,.03,.12);
  }
  if(i%11===0 && !town && p.z>365 && Math.abs(p.z-(island-1120))>40 && Math.abs(p.x)>110){
    const base=at(p,2.62,0),top=at(p,2.62,7.8);
    const head=at(p,.49,8.28);
    frame.span(steel,base,top,.148);
    frame.span(dark,top,head,.124);
    frame.box(steel,head,.85,.127,.43);
    lamp(-head[2],head[0],head[1]-.09,"#ffe4b9",1.26);
  }
}

// Cable stays sit outside both shoulders. The approach-light line passes
// between columns of the low viaduct, well away from the high towers.
function crossing(root:T.Group,lamp:Lamp){
  const b=model();
  for(const x of [-465,-706]){
    for(const side of [-1,1]){
      const z=crossingZ+side*5.48;
      b.box("#52666c",[x,1.9,z],6.52,13,3.56);
      b.span("#d8d7c8",[x,7.2,z],[x,55,z+side*1.2],2.34);
      b.span("#155b64",[x+.89,8,z],[x+.89,53,z+side*1.2],.74);
      b.box("#d6d9d1",[x,54.9,z+side*1.2],3.5,1.6,3.5);
      lamp(-z-side*1.2,x,55.93,"#ff5235",1.78);
      for(let j=0;j<10;j++)for(const dir of [-1,1]){
        const anchor=x+dir*(16+j*10.45);
        b.span("#da7a49",[x,27+j*2.88,z+side*(.48+j*.075)],[anchor,7,z-side*.77],.158);
        b.box("#a8aaaa",[anchor,6.98,z-side*.74],1.12,.83,.83);
        lamp(-z+side*.74,anchor,7.48,"#ffbf63",.55);
      }
    }
    b.box(steel,[x,46.4,crossingZ],2,2.44,13);
    b.box("#5b6d71",[x,5.4,crossingZ],6,1.74,16);
    b.box("#b6bec1",[x,1.7,crossingZ],7.24,4.3,16.4);
  }
  surface(root,b);
}

export function lettering(root:T.Group,pos:V,heading:number,w:number,h:number,label:string,sub:string,color="#13555a"){
  const map=canvasMap(768,256,c=>{
    c.fillStyle=color;c.fillRect(0,0,768,256);
    c.lineWidth=6;c.strokeStyle="#daeee6";c.beginPath();c.roundRect(10,10,748,236,15);c.stroke();
    c.textAlign="center";c.fillStyle="#fafdf3";c.font="bold 96px sans-serif";c.fillText(label,384,117,685);
    c.fillStyle="#ffdd84";c.font="bold 61px sans-serif";c.fillText(sub,384,204,670);
  });
  map.anisotropy=4;
  const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
  sign.rotation.y=-heading-Math.PI/2;
  sign.position.set(...pos);
  root.add(sign);
}
function signs(root:T.Group,track:Track){
  const b=model();
  for(const [d,label,sub] of [
    [155,"Gannet Bay","↑   Quay St   /   Ferry"],
    [766,"Airport Road","↑   Waterfront    5 km"],
    [2130,"West Viaduct","↑   Sound Bridge"],
    [3450,"Gannet Sound","↑   Ferry Pier"],
    [track.pier-978,"Quay Street","↑   Public Market"],
    [track.pier-123,"Ferry Pier","↑   Taxi stand"],
    [track.pier+627,"Airport","↑   Terminal B"],
    [track.pier+2345,"West Viaduct","↑   Gannet Bay Intl"],
    [track.length-1660,"Terminal B","↑   Arrivals"],
    [track.length-600,"Arrivals","↑   Taxis   /   Pick-up"],
  ] as const){
    const p=roadAt(d),x=p.x,z=p.z;
    const pole=d===155 ? 2.75:p.section==="Ferry Pier" || p.section==="Quay St" ? 3.85:2.65;
    b.span(steel,at(p,pole,0),at(p,pole,7.38),.22);
    b.span(dark,at(p,-2.31,6.75),at(p,pole,6.75),.19);
    const blank=new T.BoxGeometry(4.76,1.7,.142).rotateY(-p.heading-Math.PI/2);
    b.addOwned(blank,dark,at(p,0,6.72));
    lettering(root,[x-.078*Math.cos(p.heading),p.y+6.72,z-.078*Math.sin(p.heading)],p.heading,4.68,1.62,label,sub);
  }
  surface(root,b);
}

// Project left and right dipped beams in the moving cab's frame on the
// actual road ribbons. This follows the grade without extra shadow passes.
export function roadLighting(light:Lighting){
  const pose={value:new T.Vector4()},powered={value:0},stop={value:0};
  function shade(m:T.MeshStandardMaterial){
    wetPavement(m,light.front);
    const base=m.onBeforeCompile;
    m.customProgramCacheKey=()=>"wet-causeway";
    m.onBeforeCompile=(shader,renderer)=>{
      base.call(m,shader,renderer);
      Object.assign(shader.uniforms,{cab:pose,powered,stop,night:light.lamps});
      shader.fragmentShader="uniform vec4 cab; uniform float powered,stop,night;\n"+shader.fragmentShader
        .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        if(night>.0){
          // Warm pools match the 24 m quay poles and 66 m airport lights.
          float town=step(abs(pavement.x+932.),5.)*step(1471.,pavement.y)*step(pavement.y,2450.);
          float airport=step(abs(pavement.x-468.),5.)*step(665.,pavement.y)*step(pavement.y,2440.);
          float lateral=abs(pavement.x+(town>.0?932.:-468.));
          float pool=town*exp(-pow(abs(mod(pavement.y-1462.,24.)-12.)*.134,2.));
          pool+=airport*exp(-pow(abs(mod(pavement.y-4.,66.)-33.)*.1,2.));
          totalEmissiveRadiance+=vec3(.044,.032,.018)*pool*night*(.5+wet*.5)*(1.+.1*lateral);
        }
        vec2 delta=pavement-cab.xy;
        if(powered>0. && dot(delta,delta)<3600.) {
          float x=dot(delta,cab.zw);
          float y=dot(delta,vec2(-cab.w,cab.z));
          float d=abs(abs(y)-.656);
          float r=max(.0,x-2.1);
          float w=.26+r*.168;
          float low=exp(-d*d/(w*w))*smoothstep(0.,2.7,r)*(1.-smoothstep(8.,49.,r-.62*y));
          float tail=exp(-d*d/.157-abs(x+2.87)*.91)*smoothstep(1.92,2.61,-x);
          totalEmissiveRadiance+=vec3(.159,.189,.205)*low*night*(1.+wet*.37);
          totalEmissiveRadiance+=vec3(.42,.018,.003)*tail*(night*.065+stop*.72)*(.63+wet);
        }`);
    };
  }
  function update(car?:Cab){
    powered.value=car ? 1:0;
    if(!car)return;
    const {x,z,heading}=car.pose;
    pose.value.set(x,z,Math.cos(heading),Math.sin(heading));
    stop.value=car.accel<-.6 ? 1:0;
  }
  return {shade,update};
}

export function buildCauseway(root:T.Group,light:Lighting,beams:ReturnType<typeof roadLighting>){
  const track=causeway();
  const {lamp,finish}=lenses(root,light,.09);
  for(let start=0;start<track.points.length-1;start+=200){
    const b=model(),paint=model(),frame=model();
    for(let i=start;i<Math.min(start+200,track.points.length-1);i++)
      section(track.points[i],track.points[i+1],b,paint,frame,lamp,i);
    if(b.vertices){
      const pavement=surface(root,b);
      beams.shade(pavement.material);
      surface(root,paint,1);
      if(frame.vertices)surface(root,frame);
    }
  }
  const fence=airportRoad(root);
  crossing(root,lamp);
  signs(root,track);
  finish();
  return (x:number,z:number)=>{
    fence.visible=Math.abs(x-468)<395 && z>170 && z<2880;
  };
}

// Airside fences on either side of the access road. The connector at
// 1120 m has its own supports and work lights. Keep its opening clear.
function airportRoad(root:T.Group){
  const b=model(),fence=model();
  for(const side of [-1,1]){
    const x=468+side*11;
    for(let z=675;z<2400;z+=12){
      if(Math.abs(z-965)<35)continue;
      b.box("#8b917a",[x,.003,z],12,.15,12);
      // Seat the parapet on top of the verge. The ends of the two
      // precast pieces then share only their horizontal edge.
      b.box("#7a8785",[x,.4515,z],.28,.747,12);
      for(const h of [1.12,1.67,2.18])fence.box(steel,[x,h,z],.047,.045,12);
      for(const k of [-4,0,4])fence.box(dark,[x,1.14,z+k],.088,2.32,.088);
      if(z>1050 && z<2120 && (z+side*12)%48===15){
        const a=x+side*5.5;
        b.box("#7a5d47",[a,1.9,z],.39,3.98,.43);
        b.addOwned(new T.DodecahedronGeometry(3.5).scale(1,1.26,1),
          side===1 ? "#628144":"#64854d",[a,5,z]);
      }
    }
    for(let j=0;j<4;j++){
      const z=1166+j*156,x=468+side*(j%2 ? 93:74);
      const h=(j+side+2)%3===0 ? 17:11;
      b.box("#95a1a4",[x,h/2,z],88,h,124);
      b.box("#e6e2ce",[x,h,z],89,.78,126);
      b.box("#27485c",[x-side*44,h-2.58,z],.33,3.27,123.34);
      for(let k=-48;k<=48;k+=16){
        b.box("#687983",[x-side*44,2.8,z+k],.34,5.6,11.84);
        b.box("#d19946",[x-side*44.9,5.86,z+k],2,.25,11.94);
        b.box("#f1ead1",[x-side*44-.2*side,4.37,z+k],.12,.75,11.24);
      }
      b.box(steel,[x,h+2,z+18],11,4.7,21);
      b.box("#414c4e",[x-side*48,-.027,z],8,.19,121);
    }
  }
  surface(root,b);
  return surface(root,fence);
}
