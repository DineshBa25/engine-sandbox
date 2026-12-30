import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import type {RoadUser} from "../fleet/footprint";
import type {obstacles,Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {Lamp} from "./bayLights";
import {surface} from "./bayPavement";
import {gate} from "./sunflowerPlot";
import {farmFinishes} from "./farmFinishes";
import {gateLamp,illuminateGate,pathLamp,pathOffset,postPitch,railPosts,step} from "./fieldLamps";
import type {Lighting} from "../lighting";

const half=gate.span/2,travel=gate.span+.18,offset=gate.offset;
const cedar="#945934",oak="#c18b54",iron="#313735",enamel="#225448",brass="#d2a457";
function plaque(){
  const map=canvasMap(768,192,c=>{
    c.fillStyle="#163f37";c.fillRect(0,0,768,192);
    c.lineWidth=4;c.strokeStyle="#eabc63";c.strokeRect(9,9,750,174);
    c.textAlign="center";c.font="bold 32px sans-serif";c.fillStyle="#ffcf72";
    c.fillText("O R C H A R D   F A R M",425,66,530);
    c.fillStyle="#fff0cc";c.font="bold 68px Georgia, serif";c.fillText("Sunflower Walk",425,143,553);
    c.translate(86,96);
    for(let j=0;j<17;j++){
      c.rotate(2*Math.PI/17);c.fillStyle=j%2 ? "#ffc22c":"#ffde65";
      c.beginPath();c.ellipse(36,0,24,8,0,0,2*Math.PI);c.fill();
    }
    c.fillStyle="#783719";c.beginPath();c.arc(0,0,25,0,2*Math.PI);c.fill();
  });
  map.anisotropy=4;
  const sign=new T.Mesh(new T.PlaneGeometry(1.5,.375),new T.MeshLambertMaterial({map}));
  sign.rotation.y=-Math.PI/2;sign.position.set(-.096,.917,0);
  return sign;
}

// Stow the entire panel in a guarded pocket behind the fixed fence.
// Account for the rear overhang of a pickup even after the driver gets out.
function occupied(p?:RoadUser){
  if(!p)return false;
  const a=p.footprint,dx=p.x-gate.x-offset,dz=p.z-gate.z;
  if(!a)return Math.abs(dx)<.54 && Math.abs(dz)<half+.43;
  const centre=(a.front+a.rear)*.5,end=(a.rear-a.front)*.5;
  return Math.abs(dx+centre*a.c)<Math.abs(end*a.c)+a.radius+.21 &&
    Math.abs(dz+centre*a.s)<Math.abs(end*a.s)+a.radius+half+.16;
}

export function fieldGate(root:T.Group,solids:ReturnType<typeof obstacles>,lamp:Lamp,light:Lighting,slide:{value:number}){
  const fence=new T.Group(),panel=new T.Group();
  fence.name="Orchard Farm / Sunflower Walk";
  panel.name="Orchard Farm / sliding gate";
  fence.position.set(gate.x,gate.height-.09,gate.z);root.add(fence);
  panel.position.x=offset;fence.add(panel);
  const fixed=model(),moving=model();
  for(const side of [-1,1]){
    const count=side===-1 ? railPosts:2;
    for(let i=0;i<=count;i++){
      const z=side*(half+i*postPitch),height=i===0 ? 1.48:1.18,w=i===0 ? .227:.168;
      fixed.box(cedar,[0,height/2-.06,z],w,height+.12,w);
      fixed.box(iron,[0,height+.024,z],w+.03,.048,w+.03);
      fixed.box(oak,[0,height+.064,z],w-.016,.032,w-.016);
      if(i===0){
        for(const y of [.34,1.18])fixed.box(iron,[0,y,z],.24,.071,.24);
        fixed.box("#c74720",[-.117,1.31,z],.03,.116,.078);
        fixed.box(iron,[0,1.59,z],.184,.054,.19);
        fixed.box("#ffd688",[0,gateLamp,z],.138,.183,.14);
        fixed.box(iron,[0,1.82,z],.239,.052,.24);
        fixed.addOwned(new T.ConeGeometry(.167,.112,4).rotateY(Math.PI/4),iron,[0,1.902,z]);
        lamp(-(gate.z+z),gate.x,gate.height-.09+gateLamp,"#ffdc8e",.81);
      }else if(side<0 && i%step===0){
        fixed.box(iron,[.116,1.098,z],.089,.163,.142);
        fixed.box(iron,[pathOffset,1.168,z],.184,.049,.229);
        fixed.box("#ffd688",[pathOffset,pathLamp,z],.089,.081,.152);
        lamp(-(gate.z+z),gate.x+pathOffset,gate.height-.09+pathLamp,"#ffcc84",.44);
      }
      for(const y of [.29,.657,1.023]){
        if(i>0)fixed.box(i%3 ? oak:"#a87141",[0,y,z-postPitch*.5*side],.074,.132,postPitch-.139);
        fixed.box(iron,[-w/2,y,z],.023,.03,.031);
      }
    }
    solids.add(gate.x,gate.z+side*(half+count*postPitch*.5),.21,postPitch*count+.21,gate.height+1.17);
    moving.box(enamel,[0,.66,side*half],.086,1.16,.086);
    moving.box(enamel,[0,.66,side*.71],.058,1.079,.048);
    moving.span(enamel,[.014,.135,side*(half-.045)],[.014,1.16,0],.052);
    for(const y of [.17,1.13])moving.box(iron,[0,y,side*half],.103,.099,.1);
    moving.addOwned(new T.CylinderGeometry(.094,.094,.062,12).rotateZ(Math.PI/2),iron,[0,.096,side*1.8]);
    moving.addOwned(new T.CylinderGeometry(.04,.04,.072,10).rotateZ(Math.PI/2),brass,[0,.096,side*1.8]);
  }
  // Fixed rollers and the pocket stay out of the moving rails.
  fixed.box(iron,[.399,.75,-half-travel/2],.059,.078,travel);
  for(const z of [-half,-half-travel/2,-half-travel]){
    fixed.box(iron,[.399,.463,z],.084,1.04,.084);
    fixed.box(iron,[offset+.102,.956,z],.082,.174,.171);
  }
  solids.add(gate.x+offset,gate.z-half-travel/2,.47,travel+.12,gate.height+1.1);
  for(const y of [.12,.38,.643,.912,1.2]){
    const h=y===.12 || y===1.2 ? .082:.054;
    moving.box(enamel,[0,y,0],h,h,gate.span-.082);
  }
  moving.box(cedar,[-.063,.917,0],.058,.428,1.563);
  moving.box(enamel,[0,.66,1.825],.061,1.036,.079);
  moving.box(brass,[-.088,.893,1.825],.032,.303,.046);
  for(const y of [.75,1.037])moving.box(iron,[-.057,y,1.825],.061,.048,.056);
  const posts=surface(fence,fixed),bars=surface(panel,moving),plate=plaque();
  panel.add(plate);
  farmFinishes(posts,light);
  illuminateGate(posts.material,light,"posts",slide);
  illuminateGate(bars.material,light,"panel",slide);
  illuminateGate(plate.material,light,"plate",slide);

  let open=false,previous=0;
  // Register the swept area once. Only the current moving edge collides.
  solids.add(gate.x+offset,gate.z-travel/2,.17,gate.span+travel+.1,gate.height+1.14,-Infinity,
    (_x,z,r)=>Math.abs(z-gate.z-panel.position.z)<half+.05+r);
  return (x:number,z:number,seconds:number,walker?:Pose,driver?:RoadUser):Encounter|undefined=>{
    const dx=x-gate.x,dz=z-gate.z;
    fence.visible=dx*dx+dz*dz<240**2;
    const dt=T.MathUtils.clamp(seconds-previous,0,.1);
    previous=seconds;
    const obstruction=occupied(walker)||occupied(driver);
    if(!open && panel.position.z<0 && obstruction)open=true;
    panel.position.z=T.MathUtils.clamp(panel.position.z+(open ? -1:1)*dt*2.36,-travel,0);
    slide.value=panel.position.z;
    if(walker && Math.abs(dx)<2.72 && Math.abs(dz)<3.08 && Math.abs(walker.height-gate.height)<.41){
      return {x:gate.x,z:gate.z,name:"Orchard Farm",line:"Sunflower Walk",
        action:open ? "Close field gate":"Open field gate",reply:"",
        use(){
          if(open && obstruction)return "Move clear of the gate first.";
          open=!open;
          return open ? "Gate opening":"Gate closing";
        }};
    }
  };
}
