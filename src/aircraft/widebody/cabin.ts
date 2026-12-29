import * as T from "three";
import {model,instances} from "../../city/harbor/model";
import {canvasMap,loft} from "../geometry";
import {navy,silver,teal,type V} from "../jet/shape";
import {cabinHalfWidth,floorLevel,windowPitch,windowStation} from "./dimensions";
import {cabinSeats} from "./cabinSeats";
import {cabinPanes} from "./cabinPane";
import {pivot} from "./taxiPath";
import type {Circuit} from "./circuit";

export const cabinViews=["Main deck","Upper deck","Wing seat"] as const;
export type CabinView=typeof cabinViews[number];
const white="#eff1ed",trim="#c6d0d8",shade="#65758b";
const front=windowStation(16)-windowPitch/2,back=windowStation(30)+windowPitch/2;
const aisle=1.31,mid=(front+back)/2,length=back-front;

// Section between the second and third main-deck doors. Across the
// aircraft is X, floor to ceiling is Y and station aft of the nose is Z.
function cabinShell(parent:T.Object3D,paint:T.Material,upper:boolean,half:number){
  const b=model(),lights=model(),ceiling=upper ? 2.21:2.36;
  const glass=cabinPanes();
  const liner=(y:number)=>half-(upper ? .44*(y-1.08)+.145*(y-1.08)**2:.065*(y-1.08)**2);
  const wall=(y:number,side:number,z:number):V=>[side*liner(y),y,z];
  const along=(pairs:number[][],side:number,col:string,z=mid,depth=length)=>{
    const g=loft([z-depth/2,z+depth/2].map(station=>pairs.map(([x,y]):V=>[x*side,y,station])));
    b.addOwned(g,col,[0,0,0]);
  };
  b.box("#314356",[0,-.034,mid],half*2,.072,length);
  b.box(white,[0,ceiling+.034,mid],3.1,.068,length);
  for(const z of [front,back]){
    b.box(trim,[0,1.183,z],half*2+.64,2.44,.06);
    b.box(navy,[0,1.001,z],2,2,.12);
    b.box(teal,[0,1.96,z],2,.038,.146);
    b.box("#091823",[0,1.42,z],1.54,.911,.28);
  }
  const exit=new T.MeshBasicMaterial({map:canvasMap(256,80,c=>{
    c.fillStyle="#c43423";c.fillRect(0,0,256,80);
    c.fillStyle="white";c.textAlign="center";c.font="bold 62px sans-serif";
    c.fillText("EXIT",128,63);
  }),toneMapped:false});
  const signs=instances(parent,new T.PlaneGeometry(.363,.114),2,exit);
  signs.instanceMatrix.setUsage(T.StaticDrawUsage);
  for(const side of [-1,1]){
    // Gathered curtain in the forward cross aisle. The illuminated
    // legends sit below the centre bins on either side of the screen.
    const x=side*aisle;
    const folds=Array.from({length:35},(_,i):V=>[x+(i-17)*.021,0,front+.11+.029*Math.sin(i*1.78)]);
    b.addOwned(loft([.058,1.912].map(y=>folds.map(([x,,z]):V=>[x,y,z]))),upper ? "#986d51":"#264969",[0,0,0]);
    b.box(navy,[x,1.927,front+.143],.728,.239,.102);
    signs.setMatrixAt(side>0 ? 1:0,new T.Matrix4().makeTranslation(x,1.925,front+.195));
    b.box(shade,[side*2.036,1.073,front+.036],.746,1.96,.074);
    for(const y of [.551,1.547]){
      b.box(white,[side*2.036,y,front+.092],.69,.937,.06);
      b.box(shade,[side*1.81,y,front+.13],.097,.166,.021);
      b.box(trim,[side*1.81,y,front+.158],.048,.114,.037);
    }
    const bandX=upper ? 1.83:2.2;
    const bin=upper ? 1.6:1.81,h=ceiling;
    for(const sign of [-1,1])b.box("#829ead",[side*aisle+sign*.212,.006,mid],.018,.005,length);
    along([[1.5,h],[bin,h-.021],[bandX,h-.17],[liner(1.54),1.54]],side,trim);
    along([0,.4,.62].map(y=>[liner(y),y]),side,silver);
    if(upper){
      b.box(trim,[side*(half+.082),.319,mid],.411,.638,length);
      b.box(white,[side*(half+.082),.65,mid],.42,.026,length);
    }
    lights.box(upper ? "#ffdca4":"#c8f1ff",[side*(bin-.021),h-.062,mid],.077,.045,length);
    lights.box("#fff2d5",[side*.88,h-.183,mid],.041,.07,length);
    for(let i=16;i<=30;i++){
      const z=windowStation(i);
      // Recessed reveals share the spacing and centre heights of the livery.
      const near=(i===18 || i===26) && side===(upper ? 1:-1);
      const steps=near ? 16:5;
      const contour=(w:number,height:number,r:number,offset:number)=>{
        const ring:V[]=[];
        for(let j=0;j<4;j++)for(let k=0;k<=steps;k++){
          const a=Math.PI/2*(j+k/steps);
          const y=1.08+(j<2 ? 1:-1)*(height-r)+r*Math.sin(a);
          const q=z+(j===0 || j===3 ? 1:-1)*(w-r)+r*Math.cos(a);
          const p=wall(y,side,q);
          p[0]+=side*offset;ring.push(p);
        }
        ring.push(ring[0]);
        return ring;
      };
      const outside=contour(windowPitch/2,.46,.001,0),rim=contour(.234,.309,.175,-.018);
      const well=contour(.217,.295,.168,-.032),lip=contour(.171,.241,.139,.102);
      const pane=contour(.164,.229,.143,.124),opening=contour(.156,.221,.134,.142);
      const strip=(a:V[],d:V[],col:string)=>b.addOwned(loft([a,d]),col,[0,0,0]);
      strip(outside,rim,white);strip(rim,well,silver);
      if(near){
        // The recessed lining, protective cover and the two glazing
        // seals are most visible with the eye close to the reveal.
        const bevel=contour(.179,.249,.143,.077);
        b.addOwned(loft([well,contour(.201,.279,.159,-.014),bevel,lip]),trim,[0,0,0]);
        const cover=contour(.169,.236,.142,.107);
        const inner=contour(.161,.225,.139,.127);
        const spacer=contour(.16,.225,.137,.137);
        strip(lip,cover,"#8296a7");strip(cover,pane,"#344457");
        strip(pane,inner,"#9badb8");strip(inner,spacer,"#202b37");strip(spacer,opening,"#496172");
      }else{
        strip(well,lip,trim);strip(lip,pane,shade);strip(pane,opening,"#192c40");
      }
      glass.add(opening,[side*(half+.142),1.08,z]);
      b.box(trim,[side*(half-.029),1.344,z],.05,.027,.117);
      if(upper)b.box(shade,[side*(half-.038),.666,z],.027,.012,.144);
      const end=z+windowPitch/2;
      b.span(trim,wall(.62,side,end),wall(1.54,side,end),.012);
      // Curved overhead doors, hand rails and passenger service units.
      const d=windowPitch-.011;
      along([[0,h-.428],[.62,h-.428],[.786,h-.391],[.926,h-.302],[.96,h-.15],[.9,h]],side,white,z,d);
      along([[bin,h-.022],[bin+.025,h-.303],[bin+.112,h-.415],[bin+.31,h-.501],
        [bandX+.157,h-.501],[liner(1.54),1.54]],side,white,z,d);
      b.box(shade,[side*.933,h-.245,z],.037,.047,.229);
      b.box(shade,[side*(bin+.036),h-.258,z],.045,.036,.243);
      b.box(trim,[side*(bin+.024),h-.252,z],.052,.015,.147);
      b.box(shade,[side*(bin+.133),h-.397,z+.23],.032,.063,.187);
      for(const j of [0,1,2])
        b.box(j===1 ? teal:trim,[side*(bin+.113),h-.396,z+.187+j*.044],.022,.021,.028);
      b.box(trim,[side*.583,h-.438,z],.347,.031,.615);
      for(const j of [-1,1]){
        b.addOwned(new T.CylinderGeometry(.048,.044,.023,10),shade,[side*.619,h-.462,z+j*.142]);
        lights.box("#fff2cc",[side*.528,h-.457,z+j*.142],.062,.014,.049);
      }
      lights.box("#ffb852",[side*.998,.01,z],.022,.01,.097);
    }
  }
  const lamps=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  parent.add(new T.Mesh(b.finish(),paint),new T.Mesh(lights.finish(),lamps));
  return {lamps,exit,panes:glass.finish(parent,upper)};
}

export function cabin(upper:boolean){
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(61,1,.012,22);
  const fill=new T.HemisphereLight(0xf0f7ff,0xb4c2d2),key=new T.DirectionalLight(0xfff2df);
  key.position.set(-2.5,3.5,.7);
  const wash=new T.DirectionalLight(upper ? 0xffc686:0x8abfff);
  wash.position.set(.5,.1,-.8);
  scene.add(fill,key,wash);
  const half=cabinHalfWidth(upper);
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const {lamps,exit,panes}=cabinShell(scene,paint,upper,half);
  const screens=cabinSeats(scene,paint,upper,front);
  // Reuse this same 15-window shell aft of the upper deck second door.
  // Local windows 16–30 line up with 40–54, clear of both exits.
  const station=windowStation(18);
  const shift=24*windowPitch;
  const offset=new T.Vector3(-pivot,floorLevel(upper,station),0);
  const rest=new T.Vector3();
  const listener={x:0,y:0,z:0,yaw:0};
  let wing=false,seated=false,pan=0,tilt=0,short=0;
  function syncListener(){
    listener.x=eye.position.x;
    listener.y=eye.position.y+offset.y;
    listener.z=eye.position.z+(wing ? shift:0);
    listener.yaw=eye.rotation.y;
  }
  function aim(){
    const portrait=T.MathUtils.clamp(1-eye.aspect,0,.61);
    if(seated){
      const side=upper ? 1:-1;
      const sitBack=T.MathUtils.smoothstep(pan*side,.28,1.42);
      // Sit slightly aft of the reveal when looking forward over the flaps.
      const wide=T.MathUtils.smoothstep(eye.aspect,.7,1.48);
      const seat=wing ? windowStation(26)+.082+.026*wide:station-.074;
      // Lean slightly towards the pane to see the trailing edge on
      // approach. On short screens keep the tip inboard of the flap
      // selector and the moving covers above the centre controls.
      const lean=wing ? wide:0;
      eye.position.set(side*(half-.133+.039*lean-.25*sitBack),1.102,seat+.038*sitBack);
      const yaw=wing ? -1.299+(.109-.125*short)*wide:-1.864*side;
      eye.rotation.set((wing ? -.159-(.068+.023*short)*wide:upper ? -.232:-.117)+tilt,yaw+pan,0,"YXZ");
      eye.fov=44+portrait*71+lean*short*6;
    }else{
      eye.position.set(-aisle,1.572,back-.42);
      eye.rotation.set(-.112+tilt,-.196+pan,0,"YXZ");
      eye.fov=61+portrait*52;
    }
    eye.updateProjectionMatrix();
    offset.x=(wing ? shift:0)-pivot;
    offset.y=floorLevel(upper,wing ? windowStation(50):station);
    rest.copy(eye.position);
    syncListener();
    screens.cull(eye);
  }
  return {scene,eye,offset,listener,
    ride(s:Circuit,enabled:boolean){
      eye.position.copy(rest);
      if(seated && enabled){
        eye.position.x+=s.ride.right;
        eye.position.y+=s.ride.up(rest.z+(wing ? shift:0));
        eye.position.z+=s.ride.aft;
      }
      syncListener();
    },
    look(aft=false){pan=tilt=0;wing=aft;seated=wing;aim();},
    resize(aspect:number,height=480){
      eye.aspect=aspect;
      short=1-T.MathUtils.smoothstep(height,320,460);
      aim();
    },
    drag(x:number,y:number){
      const look=pan+x*1.96;
      const side=upper ? 1:-1;
      pan=seated ? side*T.MathUtils.clamp(side*look,wing ? -1.29:-.66,wing ? 1.46:2.14):T.MathUtils.clamp(look,-1.22,1.42);
      tilt=T.MathUtils.clamp(tilt-y*1.63,-.69,.58);aim();
    },
    tap(){seated=!seated;pan=tilt=0;aim();},
    update(renderer:T.WebGLRenderer,s:Circuit,night:number){
      fill.intensity=2.39-night*1.66;key.intensity=1.15-night*1.094;
      wash.intensity=.26+.71*night;
      lamps.color.setScalar(1-.57*night);exit.color.setScalar(1-.38*night);
      panes(s.windshield.panes,night);
      screens.update(s,night);
      renderer.autoClear=false;
      renderer.clearDepth();renderer.render(scene,eye);
      renderer.autoClear=true;
    }
  };
}
