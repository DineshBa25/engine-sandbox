import * as T from "three";
import {bay} from "../../aircraft/gannet";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import type {Lamp} from "./bayLights";

// FAA AC 150/5345-27F, §§3.2, 3.5 and Fig 5-3, size 2 on an L-807.
// The taper, frame length and cloth response are visual estimates.
const height=4.8,length=3.75,throat=.45,ribs=18,sides=16;
const tau=Math.PI*2;
function foundation(){
  const b=model();
  b.addOwned(new T.RingGeometry(6.4,7,48).rotateX(-Math.PI/2),"#f2f1d6",[0,-.048,0]);
  b.addOwned(new T.CircleGeometry(1.45,18).rotateX(-Math.PI/2),"#949487",[0,-.038,0]);
  b.box("#777973",[0,.06,0],.82,.2,.82);
  b.addOwned(new T.CylinderGeometry(.058,.102,height-.2,10),"#f05216",[0,height/2+.05,0]);
  b.box("#495054",[0,.39,0],.265,.49,.22);
  for(const y of [.71,2.36,height-.15]){
    b.addOwned(new T.CylinderGeometry(.125,.125,.13,10),"#b3b4af",[0,y,0]);
  }
  b.addOwned(new T.CylinderGeometry(.06,.06,.83,8),"#595950",[0,height+.33,0]);
  b.addOwned(new T.CylinderGeometry(.088,.088,.13,8),"#ef361e",[0,height+.8,0]);
  return new T.Mesh(b.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.83}));
}

function fabric(){
  const shape=new T.BufferGeometry();
  const points=new T.BufferAttribute(new Float32Array(3*(ribs+1)*sides),3);
  const normals=new T.BufferAttribute(new Float32Array(points.array.length),3);
  const ring=Array.from({length:sides},(_,j)=>{
    const phi=tau*j/sides;
    return {y:Math.cos(phi),z:Math.sin(phi),peak:Math.sin(5*phi),valley:Math.cos(5*phi)};
  });
  const colors=new T.BufferAttribute(new Float32Array(points.array.length),3);
  const index:number[]=[];
  for(let i=0;i<=ribs;i++){
    const hem=i===0 || i===ribs;
    for(let j=0;j<sides;j++){
      const k=i*sides+j,n=i*sides+(j+1)%sides;
      colors.setXYZ(k,hem ? .68:1,hem ? .037:.128,.005);
      if(i<ribs)index.push(k,n,k+sides,n,n+sides,k+sides);
    }
  }
  shape.setAttribute("position",points.setUsage(T.DynamicDrawUsage));
  shape.setAttribute("normal",normals.setUsage(T.DynamicDrawUsage));
  shape.setAttribute("color",colors);
  shape.setIndex(index);
  shape.boundingSphere=new T.Sphere(new T.Vector3(),length+throat);
  const cloth=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.89,emissive:0xff3c01});
  const cone=new T.Mesh(shape,cloth);
  const frame=model();
  for(const x of [.12,.12+3*length/ribs]){
    frame.addOwned(new T.TorusGeometry(throat,.018,5,sides).rotateY(Math.PI/2),"#beb9a9",[x,0,0]);
  }
  for(const side of [-1,1]){
    frame.box("#95988d",[.36,side*throat,0],.75,.033,.034);
  }
  cone.add(new T.Mesh(frame.finish(),new T.MeshStandardMaterial({vertexColors:true})));
  let hanging=false;
  function bend(time:number,fill:number,light:number){
    cloth.emissiveIntensity=.52*light;
    if(hanging && !fill)return;
    hanging=!fill;
    let x=.12,y=0;
    for(let i=0;i<=ribs;i++){
      // The first three hoops stay on the frame. Integrate along
      // the centre of the tube so slack bends it without stretching it.
      const t=Math.max(0,(i-3)/(ribs-3));
      const wave=fill ? Math.sin(8.8*time-7*t)+.48*Math.sin(14*time-11*t):0;
      const angle=Math.min(1,t*3)*1.52*(1-fill**1.32)+wave*t*.1*fill;
      const a=Math.sin(angle),b=Math.cos(angle);
      if(i){x+=length/ribs*b;y-=length/ribs*a;}
      const z=t*t*.085*fill*Math.sin(6*time-t*8);
      const sn=Math.sin(wave),cs=Math.cos(wave);
      const scale=1-t*(.46-.45*fill);
      const taper=t ? .46*throat/(length*(1-3/ribs)):0;
      for(let j=0;j<sides;j++){
        const p=ring[j];
        const r=throat*(1-.46*t)*(1+t*.035*(p.peak*cs+p.valley*sn));
        const h=r*p.y*scale;
        points.setXYZ(i*sides+j,x+a*h,y+b*h,z+r*p.z);
        // Shade the bent elliptical tube directly. This keeps the
        // seam smooth and avoids rebuilding normals from every triangle.
        const up=p.y/scale;
        const inv=1/Math.sqrt(up*up+p.z*p.z+taper*taper);
        normals.setXYZ(i*sides+j,(a*up+b*taper)*inv,(b*up-a*taper)*inv,p.z*inv);
      }
    }
    points.needsUpdate=normals.needsUpdate=true;
  }
  return {cone,bend};
}

export function runwayWind(root:T.Group,light:Lighting,lamp:Lamp){
  // All four sleeves use the same deforming buffer. Each mast and
  // sleeve can still be culled separately on the far side of the field.
  const post=foundation(),{cone,bend}=fabric();
  const stations:{group:T.Group;sleeve:T.Mesh}[]=[];
  for(const u of [300,bay.length-300])for(const v of [-155,bay.separation+155]){
    const group=new T.Group();
    group.position.set(v,0,-u);
    const sleeve=cone.clone();
    group.add(post.clone(),sleeve);
    sleeve.position.y=height;
    group.visible=false;
    lamp(u,v,height+.84,"#ff402a",.83);
    root.add(group);
    stations.push({group,sleeve});
  }
  let last=-1,angle=0,fill=0;
  return (x:number,z:number,time:number)=>{
    let visible=false;
    for(const {group:g} of stations){
      g.visible=(g.position.x-x)**2+(g.position.z-z)**2<1300**2;
      visible ||= g.visible;
    }
    if(!visible){last=-1;return;}
    if(time===last)return;
    const {wind}=light.front;
    const speed=Math.hypot(wind.x,wind.z)*3600/1852;
    const dt=last<0 || time<last ? Infinity:time-last;
    last=time;
    if(speed>=3){
      const error=Math.atan2(-wind.z,wind.x)-angle;
      angle+=Math.atan2(Math.sin(error),Math.cos(error))*-Math.expm1(-3*dt);
    }
    fill+=(Math.min(1,speed/15)-fill)*-Math.expm1(-4*dt);
    if(fill<.001)fill=0;
    bend(time,fill,light.lamps.value);
    for(const {group,sleeve} of stations)if(group.visible)sleeve.rotation.y=angle+.043*fill*Math.sin(4*time);
  };
}
