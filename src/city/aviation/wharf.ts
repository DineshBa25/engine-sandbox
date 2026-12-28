import * as T from "three";
import type {Passenger} from "../../aircraft/jet/arrivals";
import {island,pierZ as z0} from "../../aircraft/jet/causeway";
import {cafeShell,coffeeShop} from "./roasters";
import {canopyFeet,roasters,wharfLights,wharfSeats,wharfStalls,wharfTrees} from "../../aircraft/jet/pier";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {seeded} from "../plan";
import {surface,type Batch} from "./bayPavement";
import {lenses,type Lamp} from "./bayLights";
import {luminous} from "./boardingBridge";
import {lettering} from "./causeway";

const ink="#183840",rail="#47646b",timber="#aa6942",ivory="#f1e6c8",teal="#177574",rust="#b8462c";
const glass="#355763",pi=Math.PI;
const paint=[teal,rust,"#db993d","#425978","#8c4743","#538c79","#b06546","#817a5b"];

// The sea wall, deck, roofline and moored vessel are silhouettes from the
// aircraft too. Work in the same coordinates as the two quay road lanes.
export function quay(parent:T.Group){
  const b=model();
  b.box("#827b70",[-932,1.05,1936],54,1.06,1130);
  b.addOwned(new T.CylinderGeometry(9.8,9.8,.22,40),"#bbb9ab",[-932,1.69,z0-152]);
  b.addOwned(new T.CylinderGeometry(9.4,9.4,.26,40),"#4d7c44",[-932,1.7,z0-152]);
  b.box("#a9aaa3",[-948,1.13,1980],23.94,1.34,1018);
  b.box("#aba595",[-904.52,1.25,1980],46.9,1.1,1018);
  b.box("#685443",[-814.25,1.52,z0],133.5,.52,35);
  for(let i=0;i<12;i++){
    const x=-878+i*11.55;
    b.box(rail,[x,1.12,z0],.74,.41,35.1);
    for(const side of [-16,-6,6,16])b.box("#625344",[x,-.73,z0+side],.78,3.74,.78);
  }
  for(const s of [-1,1]){
    b.addOwned(new T.BoxGeometry(58,.2,7.03).rotateX(.299*s),teal,[-849,8.04,z0+s*3.35]);
    b.box("#e0e2d2",[-849,7.01,z0+s*6.76],58,.23,.28);
  }
  for(const [i,[x,z,w,d]] of wharfStalls.entries()){
    if(wharfStalls[i]===roasters)cafeShell(b);
    else b.box(paint[i],[x,3.88,z],w,4.18,d);
    for(const s of [-1,1])
      b.addOwned(new T.BoxGeometry(6.37,.2,d+.96).rotateZ(-s*.35),ink,[x+s*2.96,6.94,z]);
    for(const s of [-1,1])
      b.faces(ivory,[[x-5.4,5.92,z+s*8],[x,7.96,z+s*8],[x+5.4,5.92,z+s*8]]);
  }
  const random=seeded(8501);
  for(let i=0;i<41;i++){
    const z=1484+i*24,h=6.3+Math.floor(random()*6)*3.2;
    b.box(paint[(i*3)%8],[-951,1.3+h/2,z],18,h,23.91);
    b.box("#d6c6aa",[-951,h+1.56,z],18.94,.58,24);
    b.box(rail,[-950,h+2.28,z-5],7,1.45,4);
  }
  ferry(b);
  surface(parent,b);
}

function ferry(b:Batch){
  const x=-779,z=z0-26;
  b.box("#174358",[x,-.28,z],56,3.74,14);
  b.box("#f49935",[x,1.61,z],56.2,.37,14.1);
  b.box(ivory,[x,1.99,z],56.6,.48,14.25);
  for(const side of [-1,1]){
    for(let j=-26;j<28;j+=6)b.box("#293035",[x+j,1,z+side*7.25],.74,2.56,.63);
    for(let i=0;i<2;i++){
      const deck=2.25+3.14*i;
      if(side>0)b.box("#e6ede9",[x,deck+1.46,z],49-6*i,3.13,12-i);
      b.box(ink,[x,deck+1.55,z+side*(6.04-i*.5)],46-6*i,1.68,.16);
      for(let j=-22+i*3;j<=22-i*3;j+=2.4)
        b.box("#d9e7de",[x+j,deck+1.55,z+side*(6.14-i*.5)],.23,1.85,.13);
      if(side>0)b.box("#e0e4db",[x,deck+3,z],54-4*i,.32,14-1.24*i);
      for(let j=-25+2*i;j<26-i*2;j+=2)
        b.box(rail,[x+j,deck+.55,z+side*(6.95-.64*i)],.065,1.1,.07);
      b.box(rail,[x,deck+1.09,z+side*(6.95-.64*i)],51-4*i,.075,.087);
    }
    for(const j of [-1,1]){
      b.span("#507476",[x+j*23,2.87,z+side*6.83],[x+j*28,1.82,z+side*7.04],.17);
    }
    b.box("#f19b30",[x-11,10.15,z+side*3.61],4.56,3.5,2.38);
    b.box(ink,[x-11,12.03,z+side*3.61],4.62,.95,2.43);
  }
  b.box(ivory,[x+15,9.28,z],9,1.86,11);
  b.box("#254357",[x+15,10.72,z],9.8,1.3,11.8);
  b.box(ivory,[x+15,11.53,z],10.55,.35,12.52);
  b.box("#d7d9cf",[x+10,13,z],.32,8,.34);
  b.box(ink,[x+10,15.66,z],.21,.24,5);
  b.box(ivory,[x+12,12.07,z],2.8,.48,.76);
}

function tree(b:Batch,x:number,z:number,i:number){
  b.box("#626959",[x,.22,z],2.32,.44,2.32);
  b.box("#738747",[x,.45,z],2.09,.16,2.09);
  b.addOwned(new T.CylinderGeometry(.11,.23,4.04,7),"#725744",[x,2.41,z]);
  for(const s of [-1,1]){
    b.span("#725744",[x,2.39,z],[x+s*1.4,4.9,z+.68*s],.17);
    b.addOwned(new T.IcosahedronGeometry(2.17,0).scale(1,1.14,.98),
      s>0 ? "#51804b":"#658842",[x+s*1.06,4.93,z+s*.67]);
  }
  b.addOwned(new T.DodecahedronGeometry(2.55),i%3 ? "#799447":"#9da149",[x,6.12+.41*(i%3),z]);
}

function shopfronts(b:Batch,glow:Batch,root:T.Group){
  const labels=["Oyster Bar","Ferry Tickets","Market Hall","Bay Roasters","Chandlery","Tide Books","Quay Kitchen","Bayside"];
  for(const [i,[x,z]] of wharfStalls.entries()){
    if(wharfStalls[i]===roasters)continue;
    for(const side of [-1,1]){
      const a=x+side*5.42;
      b.box(glass,[a,1.62,z],.09,2.31,14.8);
      for(let j=-7;j<=7;j+=2)b.box(ivory,[a+side*.07,1.63,z+j],.17,2.79,.12);
      b.box(timber,[a+side*.08,.59,z],.18,.19,14.89);
      for(let j=0;j<20;j++){
        b.addOwned(new T.BoxGeometry(1.76,.1,.78).rotateZ(-side*.27),j%2 ? ivory:paint[i],
          [a+side*.74,2.95,z+(j-9.5)*.78]);
      }
      glow.box("#ffc477",[a+side*.13,2.64,z],.09,.085,14.85);
    }
    b.box(ink,[x-5.51,3.79,z],.22,1.27,5.61);
    lettering(root,[x-5.63,3.79,z],0,5.54,1.24,labels[i],"GANNET BAY",ink);
    for(const s of [-1,1]){
      b.box(ink,[x,1.52,z+s*8.04],8.1,2.41,.16);
      for(const j of [-3,-1,1,3])b.box(glass,[x+j,1.54,z+s*8.15],1.91,2.31,.085);
      b.box(ivory,[x,2.85,z+s*8.4],9,.14,1.6);
    }
  }
}

function promenade(b:Batch,glow:Batch,root:T.Group,lamp:Lamp){
  for(const [i,[x,z]] of wharfTrees.entries())tree(b,x,z,i);
  for(const [x,z,w,d] of wharfSeats){
    const along=w>d,side=along ? Math.sign(z-z0):1;
    for(let k=-2;k<=2;k++){
      const v=k*.131;
      b.box(timber,[x+(along ? 0:v),.47,z+(along ? v:0)],along ? w:.114,.087,along ? .114:d);
    }
    for(const a of [-1.31,1.31]){
      b.box(ink,[x+(along ? a:0),.228,z+(along ? 0:a)],along ? .09:.63,.45,along ? .63:.09);
      b.box(ink,[x+(along ? a:-.33),.67,z+(along ? -side*.33:a)],.085,.79,.086);
    }
    for(const h of [.77,.963])
      b.box(timber,[x+(along ? 0:-.31),h,z+(along ? -side*.31:0)],along ? w:.093,.157,along ? .093:d);
  }
  for(const [x,z] of wharfLights){
    b.box(ink,[x,2.22,z],.14,4.44,.14);
    b.box(rail,[x,.56,z],.32,1.09,.32);
    glow.box("#ffe3a1",[x,4.43,z],.35,.73,.35);
    b.addOwned(new T.ConeGeometry(.49,.38,6),ink,[x,4.98,z]);
    lamp(-z,x,4.45,"#ffbb68",2);
  }
  for(const [x,z] of canopyFeet){
    b.box(rail,[x,3.01,z],.44,6.02,.44);
    b.span(ivory,[x,3.76,z],[x,6.53,z0],.26);
    b.box(ink,[x,5.03,z0],.25,.34,12.26);
  }
  for(let x=-878;x<=-820;x+=2.9)
    for(const s of [-1,1])b.span(ink,[x,5.02,z0+s*6.71],[x,7.08,z0],.13);
  for(let x=-873;x<=-822;x+=6){
    b.box(rail,[x,5.88,z0],.05,2.61,.05);
    b.addOwned(new T.CylinderGeometry(.2,.58,.4,12),ink,[x,4.61,z0]);
    glow.box("#ffd793",[x,4.39,z0],.75,.075,.69);
    lamp(-z0,x,4.3,"#ffce81",2.8);
  }
  b.box(ink,[-876.27,4.53,z0],.42,2,11.92);
  lettering(root,[-876.52,4.53,z0],0,11.78,1.94,"GANNET BAY","Ferry Pier   •   03");
  b.box(ink,[-821.72,4.5,z0],.46,1.74,11.93);
  lettering(root,[-821.45,4.5,z0],pi,11.8,1.71,"Quay Street","↑  Public Market   /   Taxis",ink);
  lettering(root,[-764,9.1,z0-20.42],-pi/2,8.5,1.3,"SEA LARK","GANNET SOUND",teal);
}

function walkDeck(b:Batch){
  for(let j=0;j<445;j++){
    const x=-880.85+j*.3;
    const color=["#a67852","#b18b64","#b68961","#ab8059","#b5875e"][(j*7)%5];
    b.box(color,[x,-.032,z0],.295,.064,35);
  }
  for(const s of [-1,1]){
    const z=z0+s*17.26;
    for(let x=-880;x<=-748;x+=3)b.box(ink,[x,.55,z],.123,1.1,.123);
    for(let j=0;j<=3;j++){
      const h=.2+.295*j;
      b.box(j===3 ? timber:rail,[-814.25,h,z],133.5,j===3 ? .115:.039,.079);
      if(s>0)b.box(j===3 ? timber:rail,[-748,h,z0],.079,j===3 ? .115:.039,34.55);
      b.box(rail,[-881.41,h,z+s*(s>0 ? 83:32)],.075,.08,s>0 ? 166:64);
    }
    for(let x=-868;x<-750;x+=42){
      b.box(ivory,[x,.77,z-s*.11],.37,.78,.17);
      b.addOwned(new T.TorusGeometry(.318,.085,6,20),"#f16829",[x,.83,z-s*.236]);
    }
  }
  for(let j=-15;j<=15;j+=3)b.box(ink,[-748,.55,z0+j],.123,1.1,.123);
  for(let j=-3;j<=3;j++)b.box("#b99469",[-904.46,.006,z0+j*2],46.88,.012,.135);
}

function street(hub:T.Group,light:Lighting,first:number){
  const root=new T.Group();
  root.position.set(0,1.8,-island);
  hub.add(root);
  const b=model(),glow=model(),random=seeded(8501);
  const {lamp,finish}=lenses(root,light,.14);
  for(let i=0;i<41;i++){
    const z=1484+i*24,h=5.8+Math.floor(random()*6)*3.2;
    if(i<first || i>=first+10 && first<30)continue;
    // Project clerestories, sills and awnings from the same shop footprints.
    b.box(ink,[-941.9,1.76,z],.28,3.51,22.75);
    for(let j=-10;j<=10;j+=2){
      b.box(j===0 ? rail:glass,[-941.73,1.76,z+j],.15,2.96,1.88);
      if((i+j)%5===0)glow.box("#e6ac68",[-941.62,3.17,z+j],.12,.091,1.8);
    }
    b.box(ivory,[-941.8,3.64,z],.78,.34,23.94);
    for(const side of [-1,1]){
      b.addOwned(new T.BoxGeometry(2.37,.13,9.92).rotateZ(-.25),paint[(i+2)%8],[-941,3.17,z+side*5.72]);
      b.box(ivory,[-941.43,1.87,z+side*11.42],.51,3.76,.53);
    }
    for(let y=4.98;y<h;y+=3.2){
      for(let j=-10;j<=10;j+=2.5){
        b.box((i*11+j+y*100)%7<1 ? "#967854":glass,[-941.94,y,z+j],.21,1.64,1.74);
      }
      b.box(ivory,[-941.86,y-.87,z],.39,.15,23.93);
    }
    for(const sign of [-1,1]){
      const x=-932+sign*5.46;
      b.box(rail,[x,3.31,z-10],.19,6.62,.19);
      b.span(rail,[x,6.58,z-10],[x-sign*2.25,7.35,z-10],.13);
      glow.box("#ffe596",[x-sign*2.25,7.32,z-10],.9,.15,.47);
      lamp(10-z,x-sign*2.25,7.2,"#ffcf85",1.44);
    }
    tree(b,-939,z,i);
    if(z>z0+186){
      tree(b,-924,z,i+1);
      tree(b,-887,z,i);
      b.box("#6e8b50",[-902,.015,z],22,.03,22.6);
      for(const k of [-6,5])tree(b,-902,z+k,i+k);
      b.box(rail,[-881.41,.64,z],.12,.1,24);
      b.box(rail,[-881.41,1.15,z],.12,.11,24);
      for(let k=-11;k<12;k+=3)b.box(ink,[-881.4,.58,z+k],.12,1.16,.12);
    }
  }
  if(!first){
    tree(b,-932,z0-152,0);
    // The grass behind the turnaround sits 1.1 m below the promenade.
    // Carry the tree beds down to it, flush with the raised paving.
    b.box("#8e9185",[-927,-.56,z0-184],76,1.12,6.2);
    b.box("#607648",[-927,.005,z0-184],75,.01,5.54);
    for(let i=0;i<13;i++)tree(b,-963+i*6,z0-184,i);
  }
  surface(root,b);luminous(root,glow);finish();
  return (p?:Passenger)=>{
    root.visible=!!p && p.phase==="walking" && Math.hypot(p.x+932,p.z-1604-first*24)<650;
  };
}

// The west ramp lands behind the waterfront promenade. Keep its trees
// outside the swept bend and the near-only railings out of flight draws.
function westRamp(hub:T.Group,light:Lighting){
  const root=new T.Group();
  root.position.set(0,1.8,-island);
  hub.add(root);
  const b=model(),glow=model();
  const {lamp,finish}=lenses(root,light,.13);
  const start=2489,end=3078,mid=(start+end)/2,len=end-start;
  b.box("#aaa69a",[-904.5,-.58,mid],46.8,1.14,len);
  b.box("#718453",[-903,.021,mid],24,.065,len);
  b.box("#a48a6e",[-919,.02,mid],5,.048,len);
  b.box(ivory,[-916.48,.052,mid],.2,.04,len);
  b.box("#888577",[-883.1,.027,mid],4,.074,len);
  for(const y of [.61,1.14])b.box(rail,[-881.4,y,mid],.094,.1,len);
  for(let z=start;z<end;z+=4)b.box(rail,[-881.4,.58,z],.11,1.16,.11);
  // Two beds on either side of the descending carriageway.
  b.box("#84837a",[-953,-.62,mid],29,1.24,len);
  b.box("#587942",[-953,.014,mid],23,.034,len);
  for(let i=0;i<24;i++){
    const z=start+10+i*24;
    tree(b,-953,z,i);
    if(z<2940){
      tree(b,-905,z+4,i+1);
      if(i%2===0)tree(b,-898,z-3,i);
    }
    const x=-887;
    b.box(rail,[x,2.37,z],.17,4.74,.17);
    glow.box("#ffe4ad",[x,4.82,z],.52,.63,.52);
    b.box(teal,[x,5.2,z],.72,.17,.72);
    lamp(-z,x,4.91,"#ffcd8d",1.22);
    if(i%3===0){
      for(let k=0;k<6;k++)b.box(k%2===0 ? timber:"#c68d59",[-889+k*.122,.49,z+4],.106,.083,3);
      for(const s of [-1,1])b.box(rail,[-888.7,.23,z+4+s],.65,.46,.14);
    }
  }
  for(let i=0;i<5;i++){
    const z=2522+i*77;
    b.box(ink,[-941,5.54,z],.18,11.08,.18);
    b.box(rail,[-942,10.9,z],2.12,.11,.14);
    b.box(i%2 ? teal:rust,[-942,8.24,z],1.9,5.14,.1);
    for(const side of [-1,1]){
      const face=z+side*.068;
      b.span(ivory,[-942.74,7.54,face],[-942,8.05,face],.16);
      b.span(ivory,[-942,8.05,face],[-941.26,7.54,face],.16);
      b.box(ivory,[-942,6.84,face],1.5,.12,.052);
    }
  }
  surface(root,b);luminous(root,glow);finish();
  return (p?:Passenger)=>{
    root.visible=!!p && p.phase==="walking" && Math.hypot(p.x+926,p.z-mid)<1110;
  };
}

// Detail is local to the pedestrian/road session. A flyover never has to
// allocate the shop signs, furniture, deck boards or street trees.
export function wharf(hub:T.Group,light:Lighting){
  const root=new T.Group();
  root.position.set(0,1.8,-island);
  hub.add(root);
  const b=model(),glow=model();
  const {lamp,finish}=lenses(root,light,.12);
  const blocks=[0,10,20,30].map(start=>street(hub,light,start));
  blocks.push(westRamp(hub,light));
  let shop:ReturnType<typeof coffeeShop>|undefined;
  walkDeck(b);
  shopfronts(b,glow,root);
  promenade(b,glow,root,lamp);
  finish();luminous(root,glow);
  // Evaluate illumination on the boards in pier coordinates. At night the
  // interior row of pendants and two outer lamp rows pick out the walkway.
  const deck=surface(root,b);
  deck.material.onBeforeCompile=shader=>{
    shader.uniforms.night=light.lamps;
    shader.vertexShader="varying vec3 local;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nlocal=position;");
    shader.fragmentShader="varying vec3 local;uniform float night;\n"+shader.fragmentShader
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        vec2 q=local.xz-vec2(-873.,${z0}.);
        float row=mod(q.x+3.,6.)-3.;
        float side=mod(q.x+10.5,19.)-9.5;
        float edge=abs(q.y)-14.55;
        float pool=exp(-.074*(row*row+q.y*q.y))*step(-4.,q.x)*step(q.x,52.);
        pool+=exp(-.059*(side*side+edge*edge))*step(-6.,q.x);
        totalEmissiveRadiance+=diffuseColor.rgb*night*vec3(.69,.48,.28)*(.15+pool);
      `);
  };
  return (p?:Passenger)=>{
    if(p?.phase==="walking" && Math.hypot(p.x-roasters[0],p.z-roasters[1])<152)
      shop??=coffeeShop(root,light);
    shop?.(p);
    for(const block of blocks)block(p);
    root.visible=!!p && p.phase==="walking" && Math.hypot(p.x+855,p.z-z0)<1040;
  };
}
