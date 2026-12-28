import * as T from "three";
import {model} from "../../city/harbor/model";
import {canvasMap} from "../geometry";
import {detents,leadingTarget,type Jet} from "./flight";
import {dial,label,line,white,amber,green,type Brush} from "./glass";
import {finish,steel,ringX} from "./shape";

// Space the detents around the dial and interpolate between them using
// measured trailing-edge travel. The flap selector can move ahead of it.
export function flapNeedle(deg:number){
  const index=detents.findIndex(v=>v>=deg);
  if(index<0)return detents.length-1;
  if(index===0)return 0;
  const start=detents[index-1];
  return index-1+(deg-start)/(detents[index]-start);
}

export function leadingLight(s:Jet){
  if(s.leading!==leadingTarget(s.flapAngle))return "TRANSIT";
  return s.leading===0 ? "OFF":"EXT";
}

const bearing=(index:number)=>Math.PI*(-.80+index*.192);
const pitch=.208/256;
const centre=.021,axis=centre+(128-47)*pitch;
export const gearColumn=-.1865;
const off="#535e69";

function paint(c:Brush,state:ReturnType<typeof leadingLight>,gear:string){
  c.fillStyle="#1d2530";c.fillRect(0,0,96,256);
  const glass=c.createRadialGradient(43,30,4,48,47,44);
  glass.addColorStop(0,"#18212a");glass.addColorStop(.81,"#090d14");glass.addColorStop(1,"#030609");
  c.fillStyle=glass;c.beginPath();c.arc(48,47,44,0,2*Math.PI);c.fill();
  dial(c,48,47,41,0,2*Math.PI,"#505963",.7);
  for(const [i,angle] of detents.entries()){
    const a=bearing(i),dx=Math.cos(a),dy=Math.sin(a);
    line(c,48+22*dx,47+22*dy,48+26*dx,47+26*dy,white,1.65);
    label(c,angle ? String(angle):"UP",48+33*dx,50.6+33*dy,10.5);
  }
  label(c,"FLAPS",24,51,8.4);
  function lamp(text:string,x:number,y:number,w:number,colour:string){
    c.fillStyle="#05080c";c.fillRect(x-w/2-1,y-11,w+2,23);
    c.fillStyle="#10171e";c.fillRect(x-w/2,y-10,w,20);
    c.fillStyle="#35404a";c.fillRect(x-w/2,y-10,w,1);
    c.save();
    if(colour!==off){
      c.shadowColor=colour;c.shadowBlur=8;
      c.fillStyle=colour+"20";c.fillRect(x-w/2+1,y-9,w-2,18);
    }
    label(c,text,x,y+4,text.length>12 ? 9.4:11,colour);
    c.restore();
  }
  lamp("LE FLAPS TRANSIT",48,107,92,state==="TRANSIT" ? amber:off);
  lamp("LE FLAPS EXT",48,132,92,state==="EXT" ? green:off);
  label(c,"LANDING GEAR",48,164,11);
  lamp("NOSE",48,185,44,gear);
  lamp("LEFT",24,210,43,gear);
  lamp("RIGHT",72,210,43,gear);
  label(c,"UP",48,247,11);
}

// A dedicated face lets the glass displays update without uploading the
// gauge artwork. The two needles share travel until we model asymmetry.
export function flapIndicator(board:T.Group,b:ReturnType<typeof model>){
  let ctx!:Brush;
  const map=canvasMap(288,768,c=>{ctx=c;ctx.scale(3,3);});
  const face=finish(board,new T.PlaneGeometry(.078,.208),
    new T.MeshBasicMaterial({map,toneMapped:false}),"Flap and gear indicators");
  face.rotation.y=Math.PI/2;
  face.position.set(.028,centre,gearColumn);
  b.addOwned(ringX(.0358,.0019,48),"#303c47",[.030,axis,gearColumn]);
  for(const d of [-1,1])for(const e of [-1,1]){
    const y=axis+.033*d,z=gearColumn+.034*e;
    b.addOwned(new T.CylinderGeometry(.0025,.003,.0026,8).rotateZ(-Math.PI/2),steel,[.029,y,z]);
    b.box("#15202c",[.0304,y,z],.0003,.0007,.004);
  }
  const hand=model();
  hand.box("#8598a1",[0,0,-.006],.0006,.0034,.022);
  hand.box(white,[.0008,0,-.005],.0006,.0024,.019);
  hand.faces(white,[[.0011,.0012,-.0145],[.0011,-.0012,-.0145],[.0011,0,-.018]]);
  hand.addOwned(new T.CylinderGeometry(.004,.004,.0025,20).rotateZ(-Math.PI/2),"#647283",[.001,0,0]);
  hand.addOwned(new T.CylinderGeometry(.003,.003,.0015,20).rotateZ(-Math.PI/2),"#0a1018",[.0024,0,0]);
  const needle=finish(board,hand.finish(),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),"Flap position needles");
  needle.position.set(.029,axis,gearColumn);
  let previous="",lastGear="";
  return {face,update(s:Jet){
    needle.rotation.x=-bearing(flapNeedle(s.flapAngle));
    const state=leadingLight(s),gear=s.gear===1 ? green:s.gear===0 ? off:"#ff725c";
    if(state===previous && gear===lastGear)return;
    previous=state;
    lastGear=gear;
    paint(ctx,state,gear);
    map.needsUpdate=true;
  }};
}
