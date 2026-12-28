import * as T from "three";
import {SceneShader} from "../../SceneShader";
import {sailingLength,hullAt,cruise} from "../../aircraft/jet/ferry";
import type {Passenger} from "../../aircraft/jet/arrivals";
import {model} from "../harbor/model";
import {surface,type Batch} from "./bayPavement";
import {luminous} from "./boardingBridge";
import {lettering} from "./causeway";
import type {Lighting} from "../lighting";

const ivory="#f1e6c8",ink="#163942",teal="#15706f",rail="#46656f",orange="#f19b30";

function vessel(b:Batch){
  const x=0,z=0;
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
      for(let j=-25+2*i;j<26-i*2;j+=2)if(i || side<0 || Math.abs(j)>1)
        b.box(rail,[x+j,deck+.55,z+side*(6.95-.64*i)],.065,1.1,.07);
      if(i || side<0)b.box(rail,[x,deck+1.09,z+side*(6.95-.64*i)],51-4*i,.075,.087);
      else for(const s of [-1,1])b.box(rail,[s*13.66,deck+1.09,6.95],23.68,.075,.087);
    }
    for(const j of [-1,1]){
      b.span("#507476",[x+j*23,2.87,z+side*6.83],[x+j*28,1.82,z+side*7.04],.17);
    }
    // Twin wheelhouses, a common engine casing and a clear foredeck at
    // either end. The upper viewing rail is below a standing eye.
    b.box(orange,[0,10.15,side*3.61],4.56,3.5,2.38);
    b.box(ink,[0,12.03,side*3.61],4.62,.95,2.43);
    b.box(ivory,[side*14,9.28,0],9,1.86,11);
    b.box("#254357",[side*14,10.72,0],9.8,1.3,11.8);
    b.box(ivory,[side*14,11.53,0],10.55,.35,12.52);
    b.box("#d7d9cf",[side*10,13,0],.32,8,.34);
    b.box(ink,[side*10,15.66,0],.21,.24,5);
    b.box(ivory,[side*12,12.07,0],2.8,.48,.76);
    b.box(teal,[side*24.9,8.74,0],.18,.62,12.75);
    for(let j=-6;j<=6;j+=2){
      b.box(rail,[side*24.9,9.34,j],.079,.64,.079);
      b.box(ivory,[side*18.96,10.72,j*.91],.16,1.42,.13);
    }
    for(const h of [9.28,9.67]){
      b.box(rail,[side*24.9,h,0],.1,.088,12.63);
      for(const k of [-1,1])b.box(rail,[side*21.78,h,k*6.28],6.26,.088,.1);
    }
    b.box(teal,[0,3.64,side*6.21],3.71,2.77,.21);
    for(const k of [-1,1]){
      b.box("#243e49",[k*.86,3.72,side*6.34],1.45,2.33,.09);
      b.box(teal,[side*21.78,8.74,k*6.28],6.26,.62,.17);
      for(let j=19;j<25;j+=2)b.box(rail,[side*j,9.34,k*6.28],.08,.64,.08);
    }
  }
}

// Wake ribbons diverge and fade behind the active stern. Animate the
// surface in ship coordinates, with zero foam on the berth.
function wake(parent:T.Group,light:Lighting){
  const mat=new SceneShader({
    uniforms:{power:{value:0},clock:{value:0},dusk:light.lamps},transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 p;
      uniform float power,clock,dusk;
      void main(){
        float d=24.-p.x;
        float a=abs(p.y);
        float sheet=sin(p.x*2.+clock*4.+sin(p.y*3.1))+cos(p.y*4.7+p.x+clock*6.);
        float bow=abs(a-6.9-.178*d-sheet*.58);
        float edge=1.-smoothstep(.2,1.8+d*.026,bow);
        float churn=smoothstep(49.,54.,d)*(1.-smoothstep(3.,9.+sheet,a));
        float alpha=max(edge,churn)*(.45+.14*sheet)*smoothstep(0.,8.,d)*(1.-smoothstep(50.,124.,d));
        vec3 foam=mix(vec3(.68,.87,.91),vec3(.039,.079,.125),dusk);
        gl_FragColor=vec4(foam,alpha*power);
        #include <colorspace_fragment>
      }`
  });
  const strip=new T.Mesh(new T.PlaneGeometry(124,70).translate(-38,0,0),mat);
  strip.rotation.order="YXZ";strip.rotation.x=-Math.PI/2;strip.position.y=-1.937;
  parent.add(strip);
  return (home:boolean,speed:number,t:number)=>{
    strip.rotation.y=home ? Math.PI:0;
    strip.visible=speed>.2;
    mat.uniforms.power.value=speed/cruise;
    mat.uniforms.clock.value=t;
  };
}

function outfit(boat:T.Group,light:Lighting){
  const b=model(),lit=model();
  const gangway=model();
  gangway.box("#727367",[0,0,1],3.43,.129,2);
  for(const s of [-1,1]){
    gangway.box(orange,[s*1.68,.52,1],.096,.087,2);
    for(const d of [.1,1.9])gangway.box(ivory,[s*1.68,.26,d],.08,.5,.09);
    for(const j of [-1,1]){
      for(let v=-4;v<=4;v+=2)b.box(ivory,[s*14+v,10.72,j*5.93],.12,1.34,.12);
      b.addOwned(new T.TorusGeometry(.37,.102,7,16).rotateY(Math.PI/2),"#ed642f",[s*24.72,8.99,j*3.8]);
      b.box(teal,[s*14,9.24,j*5.57],8.51,1.62,.12);
      lettering(boat,[s*14,9.24,j*5.66],-j*Math.PI/2,8.43,1.55,"SEA LARK","GANNET SOUND",teal);
      lit.box(j*s>0 ? "#45ffac":"#ff4938",[s*18,11.64,j*6.23],.44,.32,.24);
    }
    for(const j of [-1,1])for(let i=0;i<2;i++){
      const y=2.25+i*3.14;
      lit.box("#ffe7b3",[j*11.6,y+2.34,s*(6.13-.5*i)],19.36-i*3,.128,.085);
    }
    lit.box("#ffe6ce",[s*10,17.19,0],.24,.42,.24);
    for(let deck=0;deck<2;deck++){
      const y=2.24+3.14*deck,end=s*(24.53-3*deck),edge=s*(28.09-1.39*deck);
      for(const j of [-4,-2,2,4]){
        b.box(ink,[end,y+1.6,j],.11,1.66,1.75);
        b.box(rail,[end+s*.077,y+1.6,j],.04,.064,1.75);
        b.box("#e4e4d9",[edge,y+.53,1.5*j],.119,1.06,.12);
      }
      b.box(teal,[end,y+1.29,0],.142,2.59,1.89);
      b.box(ink,[end+s*.085,y+1.68,0],.085,1.52,1.49);
      for(const h of [.32,.72,1.06])b.box(rail,[edge,y+h,0],.089,.09,13.86-deck*.5);
      b.box(teal,[s*(27-deck*2),y+2.91,0],.13,.33,14.14-deck*1.18);
      for(const k of [-1,1]){
        b.box(ivory,[s*(25.95-deck*2),y+1.49,k*(6.83-deck*.67)],.22,3.01,.21);
        b.box(rail,[edge,y+.53,k*6.78],.12,1.08,.12);
        b.box(ink,[s*26.36,y+.24,k*4.58],.64,.48,.67);
      }
    }
    for(let j=-5;j<6;j++)b.box("#966744",[s*21.98,8.565,j*.99],5.69,.02,.965);
    b.box(ivory,[s*1.03,13.1,3.61],.59,1.28,.62);
    lettering(boat,[s*24.66,4.95,0],s>0 ? Math.PI:0,6,.76,"SEA LARK","GANNET BAY",ink);
  }
  surface(boat,b);
  const lamps=luminous(boat,lit);
  const ramp=surface(boat,gangway);
  ramp.position.set(0,2.148,6.91);
  return (raised:number)=>{
    ramp.rotation.x=.212-raised*1.77;
    lamps.visible=light.lamps.value>.08;
  };
}

export function seaLark(parent:T.Group,light:Lighting){
  const boat=new T.Group(),b=model();
  boat.name="Sea Lark";
  parent.add(boat);
  vessel(b);
  surface(boat,b);
  const market=hullAt(0),landing=hullAt(sailingLength);
  let close:ReturnType<typeof outfit>|undefined;
  let foam:ReturnType<typeof wake>|undefined;
  return (p:Passenger|undefined,t:number)=>{
    const trip=p?.sailing;
    const at=trip?.pose??(p?.landing ? landing:market);
    boat.position.set(at.x,0,at.z);
    boat.rotation.y=at.angle;
    if(p?.shore)close??=outfit(boat,light);
    if(trip)foam??=wake(boat,light);
    close?.(Math.min(1,(trip?.speed??0)/.56));
    foam?.(!!trip?.home,trip?.speed??0,t);
  };
}
