import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {Jet} from "../../aircraft/jet/flight";
import {standPosition} from "../../aircraft/jet/taxi";
import {jetStand} from "../../aircraft/taxiways";
import type {City} from "../scenery";

const amber="#ffbe37",red="#ff4f41",green="#72ffad";
export function dockingCue(s?:Jet){
  const stand=s && standPosition(s);
  if(!s || !stand || s.failed || stand.remaining>36)return;
  const {remaining,aligned,offset,parked}=stand;
  if(s.tug && s.tug.phase!=="clear")return {text:"TOW",color:amber};
  if(remaining< -1.5)return {text:"PAST",color:red};
  if(parked)return {text:"OK",color:green};
  if(remaining<=1.5 && !aligned)return {text:"ALIGN",color:red};
  if(remaining<=.5)return {text:"STOP",color:red};
  const step=remaining<5 ? .1:remaining<15 ? .5:1;
  const distance=Math.round(remaining/step)*step;
  return {text:distance.toFixed(step<1 ? 1:0)+" m",color:amber,
    steer:Math.abs(offset)<.35 ? 0:-Math.sign(offset),
    bars:Math.min(12,Math.ceil(remaining*.8))};
}

// Twin supports on the service side of the apron. Keep it behind
// the swept cab and in the captain's forward view at the stop mark.
export function standDisplay(city:City){
  const x=jetStand.x,z=-125.5,y=5.78;
  const {box,part,solids}=city;
  const steel="#344052",iron="#151c23";
  for(const side of [-1,1]){
    const post=x+side*1.55;
    part("column",steel,post,2.5,z,.23,5,.23);
    solids.add(post,z,.48,.48,4.7);
    box("#687581",post,.21,z,.67,.42,.72);
    // Reveal the steel sleeve between reflective bands instead of
    // stacking four separate cylinders with coincident end caps.
    part("column",steel,post,.8925,z,.305,.94,.305,true);
    for(const y of [.54,1.01])part("column","#ffbd40",post,y,z,.31,.231,.31,true);
    box(steel,post,5.72,z-.22,.19,2.62,.28,true);
    for(const end of [-1,1])box(iron,x+side*2.4,y+end*.72,z+.31,.085,1.21,.4,true);
  }
  box(steel,x,4.56,z,3.45,.26,.32);
  box(iron,x,y,z,4.87,2.55,.42);
  box(steel,x,y+1.32,z+.14,5.06,.12,.95);
  solids.add(x,z,4.9,.8,2.7,4.47);
  const map=canvasMap(256,128,()=>{});
  const face=new T.Mesh(new T.PlaneGeometry(4.7,2.35),new T.MeshBasicMaterial({map,toneMapped:false}));
  face.name="J1 docking guidance";
  face.position.set(x,y,z+.22);
  city.world.add(face);
  const c=map.image.getContext("2d") as CanvasRenderingContext2D;
  let previous="";
  function update(s?:Jet){
    const cue=dockingCue(s);
    const arrow=cue?.steer,rows=cue?.bars;
    const key=cue ? cue.text+" "+arrow+" "+rows:"idle";
    if(key===previous)return;
    previous=key;
    c.fillStyle="#090f12";c.fillRect(0,0,256,128);
    c.fillStyle=amber;c.fillRect(3,3,70,44);
    c.textAlign="center";c.textBaseline="middle";
    c.fillStyle="#101416";c.font="900 44px sans-serif";c.fillText("J1",38,27);
    c.fillStyle="#fff1cb";c.font="bold 40px monospace";c.fillText("B738",165,27);
    if(cue){
      c.fillStyle=cue.color;
      c.font="bold 65px sans-serif";c.fillText(cue.text,128,86,arrow===undefined ? 224:148);
      if(arrow){
        c.save();c.translate(128+arrow*97,85);c.scale(arrow,1);
        c.beginPath();c.moveTo(20,0);c.lineTo(-13,-23);c.lineTo(-13,23);c.fill();c.restore();
      }
      if(rows)for(const edge of [5,241]){
        for(let i=0;i<rows;i++)c.fillRect(edge,120-i*6,10,4);
      }
    }else{
      c.fillStyle="#aebbc1";c.font="bold 36px monospace";c.fillText("PORT ALDER",128,88);
    }
    map.needsUpdate=true;
  }
  update();
  return update;
}
