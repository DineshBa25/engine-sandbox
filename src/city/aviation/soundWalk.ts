import * as T from "three";
import {arcades,lanterns,soundGate,soundZ} from "../../aircraft/jet/landing";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {surface,type Batch} from "./bayPavement";
import {luminous} from "./boardingBridge";
import {lettering} from "./causeway";
import {lenses} from "./bayLights";

const cream="#fff0ce",steel="#233f4a",teal="#006466",orange="#db582b",timber="#ae7145";
function guard(b:Batch,from:number,to:number,v:number,along=true){
  const width=to-from;
  for(let u=from;u<to;u+=2.83)
    b.box(steel,[along ? u:v,.54,along ? v:u],.12,1.08,.12);
  for(let i=0;i<4;i++){
    const u=(from+to)*.5;
    b.box(i===3 ? timber:steel,[along ? u:v,.27*(i+1),along ? v:u],along ? width:.094,i===3 ? .12:.051,along ? .094:width);
  }
}

export function soundWalk(parent:T.Group,light:Lighting){
  const root=new T.Group();
  parent.add(root);
  root.position.set(0,1.8,soundZ);
  const b=model(),glow=model(),lights=lenses(root,light,.16);
  for(let j=0;j<369;j++)
    b.box(["#a37655","#ad8059","#b98d67","#b7825d","#a97756"][j%5],[-880.84+j*.32,-.018,0],.316,.036,35);
  // Rail and ramp openings stay clear of the assisted walk to the vessel.
  guard(b,-17.25,17.25,-763.28,false);
  guard(b,-881,-763.28,-17.22);
  guard(b,-881,soundGate.x-1.86,17.22);
  guard(b,soundGate.x+1.86,-763.28,17.22);
  for(let i=-11;i<=11;i++){
    b.box("#c9baa2",[-886.6,-.016,i*5.82],11.2,.032,5.8);
    for(const s of [-1,1])b.box("#8e7b68",[-886.6,.004,i*5.82+s*2.76],11.2,.008,.1);
  }
  for(const s of [-1,1]){
    guard(b,17.25*s+(s<0 ? -50:0),17.25*s+(s>0 ? 50:0),-881.26,false);
    b.box("#e9ba70",[-822,.013,s*16.49],117,.026,.17);
    b.box("#705747",[-822,.012,s*4.23],117,.024,.66);
    b.box(cream,[-822,.027,s*4.23],117,.012,.061);
    for(const u of lanterns){
      b.box(steel,[u,.62,14.4*s],.34,1.24,.34);
      b.box(steel,[u,4,14.4*s],.8,.16,.8);
      glow.box("#ffdf94",[u,4.54,14.4*s],.54,.94,.54);
      b.addOwned(new T.ConeGeometry(.63,.62,8),teal,[u,5.31,14.4*s]);
      for(const k of [-1,1])b.box(steel,[u+k*.29,4.52,s*14.4],.053,1.07,.55);
      b.box(u%2 ? teal:orange,[u,2.9,13.58*s],.073,2.18,1.52);
      for(const k of [-1,1])b.span(cream,[u,3.27,13.58*s],[u,2.72,13.58*s+k*.51],.14);
    }
    for(const u of arcades){
      b.box(steel,[u,.36,s*7],.83,.72,.83);
      b.box(cream,[u,3.73,s*7],.61,1.58,.61);
      for(let j=-8;j<=8;j+=4){
        b.box("#5f7373",[u+j,4.98,s*7],.14,.21,5.42);
        glow.box("#ffdd96",[u+j,4.845,s*7],.12,.07,4.74);
        lights.lamp(-s*7,u+j,4.8,"#ffc06b",1.43);
      }
      b.box(timber,[u,4.88,s*9.51],19,.36,.24);
    }
    // Two ticket offices beyond the wheel's rotating envelope.
    const v=36*s;
    b.box(s>0 ? orange:teal,[-897.6,2.15,v],9,4.3,8.1);
    b.box(steel,[-897.6,4.54,v],10,.48,9);
    b.box(steel,[-893,2.1,v],.14,2.35,6.48);
    for(let j=-3;j<=3;j++)b.box(cream,[-892.86,2.1,v+j],.14,2.49,.093);
    b.box(timber,[-892.42,1.15,v],1.46,.2,6.88);
    for(let j=0;j<12;j++)
      b.addOwned(new T.BoxGeometry(2.72,.15,.72).rotateZ(-.29),j%2 ? cream:teal,[-891.92,3.68,v+(j-5.5)*.72]);
    glow.box("#ffdba6",[-892.7,3.25,v],.23,.073,6.44);
    lettering(root,[-892.47,4.91,v],Math.PI,7.5,1.61,s>0 ? "Ride tickets":"Information","GANNET BAY",steel);
    b.box(steel,[-892.4,4.92,v],.12,1.68,7.59);
    for(const u of [-881.4,-821]){
      b.box(steel,[u,4,s*4.05],.23,1.94,.22);
      b.span(steel,[u,4.99,s*4],[u+(u< -850 ? 4:-4),5.11,s*5.56],.171);
    }
  }
  for(const [u,title,sub] of [[-821,"Sound Landing","GANNET BAY   /   04"],[-881.4,"Observation Wheel","Boarding   ↑"]] as const){
    b.box(steel,[u,3.98,0],.24,1.86,8.12);
    lettering(root,[u+.142,3.98,0],Math.PI,8.04,1.78,title,sub,teal);
    lettering(root,[u-.142,3.98,0],0,8.04,1.78,"Sea Lark","↑   Ferry Pier   /   Taxis",steel);
  }
  for(const k of [-1,1]){
    b.box(steel,[-892,2.1,k*2.58],.21,4.2,.26);
    glow.box("#ffc281",[-891.84,2.11,k*2.58],.1,3.98,.15);
  }
  b.box(steel,[-892,4.5,0],.27,1.46,5.55);
  lettering(root,[-891.83,4.5,0],Math.PI,5.5,1.39,"Sound Wheel","32 CABINS",steel);
  b.box("#e9b15d",[-891.6,.023,0],.4,.046,134);
  const deck=surface(root,b);
  deck.material.onBeforeCompile=shader=>{
    shader.uniforms.night=light.lamps;
    shader.vertexShader="varying vec3 deck;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ndeck=position;");
    shader.fragmentShader="varying vec3 deck;uniform float night;\n"+shader.fragmentShader
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        vec2 q=vec2(mod(deck.x+877.5,19.)-9.5,abs(deck.z)-14.4);
        float pool=exp(-.046*dot(q,q));
        float e=abs(deck.z)-7.;
        float roof=exp(-.062*e*e)*step(-878.,deck.x)*step(deck.x,-820.);
        totalEmissiveRadiance+=night*diffuseColor.rgb*vec3(.72,.53,.32)*(.23+pool+roof);
      `);
  };
  luminous(root,glow);
  lights.finish();
  return root;
}
