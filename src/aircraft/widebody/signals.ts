import * as T from "three";
import {SceneShader} from "../../SceneShader";
import type {model} from "../../city/harbor/model";
import {mint,shadow,signal,silver,type V} from "../jet/shape";
import type {Circuit} from "./circuit";
import {beaconX,length,scanStations,span} from "./dimensions";
import {inspectionPower} from "./inspection";
import {forwardLenses,forwardPower,rootLights} from "./forwardLights";
import {WingBend} from "./wingPlan";

// Airbus AC A380 §2-10-0. Stations are estimates from the three views.
type Batch=ReturnType<typeof model>;
const roof=10.64,keel=1.83,shoulder=.82;
const tip=span/2;
const tailNav:V=[length-.12,8.97,0],tailFlash:V=[length-.12,8.09,0];
const beacons:V[]=[[beaconX,roof,shoulder],[beaconX,roof,-shoulder],[beaconX,keel,0]];

function dome(b:Batch,center:V,color:string,x:number,y:number,z:number){
  b.addOwned(new T.SphereGeometry(1,10,6).scale(x,y,z),color,center);
}
export function bodySignals(b:Batch){
  for(const [x,y,z] of beacons){
    const side=z ? 1:-1;
    dome(b,[x,y,z],shadow,.214,.069,.157);
    dome(b,[x,y+side*.045,z],"#b12319",.143,.097,.113);
  }
  for(const [x,y,z] of [tailNav,tailFlash]){
    dome(b,[x-.065,y,z],silver,.205,.106,.117);
    dome(b,[x+.064,y,z],"#adbfca",.108,.078,.084);
  }
}

export function wingSignals(b:Batch,side:number){
  rootLights(b,side);
  // All three parts share the bending wing box. The strobe faces
  // forward and the coloured position lens wraps around the fence.
  dome(b,[47.035,6.412,side*(tip-.128)],silver,.342,.116,.148);
  dome(b,[47.018,6.412,side*(tip-.109)],shadow,.304,.098,.15);
  dome(b,[46.985,6.412,side*(tip-.023)],side>0 ? "#bd2018":"#007b57",.196,.073,.086);
  for(const x of [46.94,47.045])dome(b,[x,6.418,side*(tip+.043)],side>0 ? signal:mint,.041,.048,.023);
  dome(b,[46.784,6.41,side*(tip-.132)],"#e5f6ff",.115,.068,.078);
}

// Both wingtips flash twice. The tail and all three red beacons share
// only the first pulse. Keep this clock at real speed in accelerated
// playback so the exterior lights don't flash ten times per second.
export function flashState(s:Circuit,seconds:number){
  const t=seconds%1.12;
  const pulse=(start:number,width:number)=>t<start ? 0:1-T.MathUtils.smoothstep(t-start,width*.36,width);
  const running=s.phase==="push" || s.phase==="release" || s.phase==="start" || s.n1.some(n=>n>0);
  const airborne=s.height>0;
  const tail=airborne ? pulse(0,.125):0;
  const wing=airborne ? tail+pulse(.225,.125):0;
  return {beacon:running ? pulse(0,.19):0,wing,tail};
}

export function signalLights(root:T.Group){
  const positions:V[]=[],channels:number[]=[];
  const moving:{index:number;frame:WingBend}[]=[];
  const add=(group:number,p:V)=>{
    positions.push(p);
    channels.push(group);
    if(group<2)moving.push({index:positions.length-1,frame:new WingBend(p[2])});
  };
  for(const side of [-1,1]){
    add(0,[46.94,6.418,side*(tip+.073)]);
    add(1,[46.661,6.41,side*(tip-.132)]);
    for(const x of scanStations)add(2,[x,5.46,side*3.52]);
  }
  add(3,[length+.06,tailNav[1],0]);
  add(4,[length+.06,tailFlash[1],0]);
  for(const [x,y,z] of beacons)add(5,[x,y+(z ? .152:-.152),z]);
  forwardLenses(add);
  const geo=new T.BufferGeometry();
  const points=new T.Float32BufferAttribute(positions.flat(),3);
  geo.setAttribute("position",points);
  geo.setAttribute("channel",new T.Float32BufferAttribute(channels,1));
  const pulse=new T.Uniform(new T.Vector4()),lenses=new T.Vector4();
  const forward=new T.Uniform(new T.Vector4());
  const exposure=new T.Uniform(new T.Vector2());
  const material=new SceneShader({
    uniforms:{pulse,exposure,forward},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float channel;
      uniform vec4 pulse;
      uniform vec4 forward;
      uniform vec2 exposure;
      varying vec3 tint;
      void main(){
        vec3 p=position;
        vec4 view=modelViewMatrix*vec4(p,1.);
        vec3 eye=normalize(-view.xyz*mat3(modelViewMatrix));
        float front=-eye.x/max(.001,length(eye.xz));
        float outward=sign(p.z)*eye.z;
        float power=1.,size=.84;
        tint=vec3(.91,.95,1.);
        if(channel<.5){
          // The left and right navigation sectors meet straight ahead.
          tint=p.z>0.?vec3(1.,.018,.006):vec3(.012,1.,.33);
          power=smoothstep(-.43,-.27,front)*smoothstep(-.06,.025,outward);
        }else if(channel<1.5){
          power=pulse.x*1.85;
          size=2.18;
        }else if(channel<2.5){
          power=pulse.y*smoothstep(.04,.85,outward)*smoothstep(-.5,.25,eye.x);
          tint=vec3(1.,.91,.79);
          size=.92;
        }else if(channel<3.5){
          power=smoothstep(.27,.41,-front);
        }else if(channel<4.5){
          power=pulse.z*2.1*smoothstep(-.13,.36,eye.x);
          size=2.15;
        }else if(channel<5.5){
          power=pulse.w*1.85;
          tint=vec3(1.,.018,.005);
          size=2.42;
        }else{
          bool turn=channel>8.5;
          float onState=channel<6.5?forward.x:channel<7.5?forward.y:turn?forward.w:forward.z;
          float incidence=turn ? -.802*eye.x+.597*outward:-eye.x;
          power=onState*(.21*smoothstep(.28,.92,incidence)+.83*smoothstep(.88,1.,incidence));
          tint=vec3(1.,.958,.857);
          size=channel<7.5?.84:.55;
          // Keep the luminous centre just in front of the bevel at
          // oblique angles. Preserve normal occlusion by the airframe.
          view.xyz-=normalize(view.xyz)*.06;
        }
        float px=exposure.x*projectionMatrix[1][1]/max(1.,-view.z);
        gl_PointSize=clamp(size*max(px,10.),6.,70.);
        tint*=power*mix(.57,1.,exposure.y);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float d=dot(uv,uv);
        gl_FragColor=vec4(tint*(3.6*exp(-102.*d)+.69*exp(-11.*d)+.16*exp(-4.5*d)),1.);
      }`
  });
  const glows=new T.Points(geo,material);
  glows.name="Navigation, scan and anti-collision lights";
  glows.frustumCulled=false;
  root.add(glows);
  let clock=0,port=NaN,starboard=NaN;
  return (s:Circuit,dt:number,height:number,night:number)=>{
    clock+=dt;
    const flash=flashState(s,clock);
    const levels=inspectionPower(s,night);
    if(port!==s.controls.tip(1) || starboard!==s.controls.tip(-1)){
      port=s.controls.tip(1);starboard=s.controls.tip(-1);
      for(const {index,frame} of moving){
        const [x,y,z]=positions[index];
        frame.set(z>0 ? port:starboard);
        const h=frame.y(y),w=frame.z(y);
        points.setXYZ(index,x,h,w);
        if(channels[index]===0){
          if(z>0){lenses.x=h;lenses.y=w;}
          else{lenses.z=h;lenses.w=-w;}
        }
      }
      points.needsUpdate=true;
    }
    exposure.value.set(height,night);
    pulse.value.set(flash.wing,levels.scan,flash.tail,flash.beacon);
    return {night,...levels,...flash,lenses,forward:forwardPower(s,forward.value)};
  };
}
export type ExteriorLights=ReturnType<ReturnType<typeof signalLights>>;
