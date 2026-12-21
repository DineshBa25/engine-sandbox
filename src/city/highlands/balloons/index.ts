import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {model} from "../../harbor/model";
import {brass,ink,white,walnut,oak,type House} from "../houseKit";
import {ring} from "../interiors/decor";
import {lodge} from "../route";
import {lawn,altitude,drifting,flightAt,fleetSize} from "./flight";
import {canopy,silk} from "./envelope";
import {wicker} from "./basket";

function field(h:House){
  const {x,z}=lawn,b=h.outside,m=h.inside;
  for(let i=0;i<9;i++)m.box("#dccdb2",[-24.39,.037,26.19+i*1.087],1.878,.021,1.056);
  for(let j=0;j<9;j++)m.box("#dccdb2",[-23.347+1.147*j,.037,35.416],1.108,.021,1.791);
  b.add(new T.CylinderGeometry(5.34,5.36,.132,56),walnut,[x,.007,z]);
  for(let j=-17;j<=17;j++){
    const r=Math.abs(j)*.295+.145;
    m.box(j%3 ? oak:"#b17d49",[x+j*.295,.079,z],.289,.014,2*Math.sqrt(5.32**2-r*r));
  }
  for(const r of [3.18,4.84,5.22])ring(m,r===3.18 ? white:brass,[x,.084,z],r,.026);
  for(let j=0;j<14;j++){
    const a=j*Math.PI/7,u=x+4.969*Math.cos(a),v=z+4.969*Math.sin(a);
    m.add(new T.CylinderGeometry(.156,.161,.032,10),ink,[u,.098,v]);
    h.glow.add(new T.CylinderGeometry(.126,.13,.021,10),"#ffe3ae",[u,.122,v]);
  }
  h.solid(x,z,2.991,2.85,1.54);
  const u=x+2.664,v=z-3.044;
  m.box(ink,[u,.888,v],2.581,1.591,.169);
  for(const s of [-1,1]){
    m.box(brass,[u+1.19*s,.862,v],.109,1.721,.146);
    h.glow.box("#fff6c7",[u+1.19*s,1.697,v],.147,.053,.171);
  }
  h.solid(u,v,2.581,.17,1.72);
  const sign=new T.Mesh(new T.PlaneGeometry(2.272,1.242),new T.MeshBasicMaterial({map:canvasMap(768,420,c=>{
    c.fillStyle="#103c40";c.fillRect(0,0,768,420);
    c.strokeStyle="#ffbb62";c.lineWidth=4;c.strokeRect(11,11,746,398);
    c.textAlign="center";c.fillStyle="#ffce82";c.font="bold 25px sans-serif";c.fillText("A L D E R    A E R O N A U T S",384,73);
    c.fillStyle="#fff1cd";c.font="italic 123px Georgia, serif";c.fillText("Solstice",384,211);
    c.font="bold 37px sans-serif";c.fillText("LAKE  &  ESTATE  FLIGHT",384,294);
    c.font="bold 27px sans-serif";c.fillStyle="#ffce82";c.fillText("02 MIN    /    RETURN TO LAWN",384,367);
  })}));
  sign.position.set(u,.889,v-.086);
  sign.rotation.y=Math.PI;
  h.room.add(sign);
}

export function balloonField(h:House){
  field(h);
  const heat={value:0},craft=new T.Group();
  craft.name="Solstice / balloon";
  h.root.add(craft);
  const silkMesh=new T.Mesh(canopy(0),silk(h.lamps,heat));
  craft.add(silkMesh);
  const detail=wicker(h,craft);
  const cabin=model();
  cabin.box("#945533",[0,.416,0],1.934,1.075,2.423);
  cabin.box(ink,[0,.997,0],2.009,.15,2.54);
  for(const s of [-1,1])for(const t of [-1,1])
    cabin.span("#51453b",[s*.777,.816,t*1.019],[s*.986,3.604,t*.986],.091);
  const coarse=h.movable(craft,cabin,"Solstice / distant basket",new T.MeshLambertMaterial({vertexColors:true}));
  const others=Array.from({length:fleetSize},(_,i)=>{
    const b=new T.Group(),burn={value:0};
    b.add(new T.Mesh(canopy(i+1),silk(h.lamps,burn)),coarse.clone());
    b.name="Alder Aeronauts / "+(i+1);
    b.scale.setScalar(.91+.07*(i%3));
    h.root.add(b);
    return {b,burn};
  });
  let nearLawn=false,clock=0;
  function position(elapsed=0){
    const p=flightAt(elapsed);
    craft.position.set(p.x-lodge.x,p.height-altitude,p.z-lodge.z);
    craft.rotation.y=-p.heading;
    heat.value=.063+.93*T.MathUtils.smoothstep(Math.cos(clock*1.46),.19,.87);
    coarse.visible=!nearLawn && !elapsed;
    detail(p.height-altitude,heat.value,!coarse.visible);
  }
  function update(t:number,d:number){
    clock=t;
    nearLawn=d<128;
    position();
    others.forEach(({b,burn},i)=>{
      const {x,y,z,yaw}=drifting(i,t);
      b.position.set(x,y,z);
      b.rotation.y=yaw;
      burn.value=.12+.97*T.MathUtils.smoothstep(Math.sin(.84*t+i*1.94),.23,.97);
    });
  }
  return {update,position};
}
