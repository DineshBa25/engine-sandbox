import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {Lighting} from "../lighting";
import type {obstacles,Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import {panel,saddle,tractorBody} from "./tractorBody";
import {headlamp,tractorLocal,tractorPoint,tractorSite,tractorYaw} from "./tractorSite";

// Paint the dials, nameplates and ribbed glass once. The lenses and
// the instrument backlight share this draw even when switched on.
function instruments(c:CanvasRenderingContext2D){
  const cream="#fff3cf",ink="#1c211e";
  function disk(x:number,y:number,r:number,color:string){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function line(color:string,width:number,x:number,y:number,u:number,v:number){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function text(t:string,x:number,y:number,color:string,h:number){
    c.font="bold "+h+"px sans-serif";c.fillStyle=color;c.textAlign="center";c.fillText(t,x,y);
  }
  c.fillStyle="#a3261a";c.fillRect(0,0,1024,512);
  function dial(x:number,y:number,r:number,title:string,labels:string[],rest:number){
    c.save();c.translate(x,y);c.scale(r/100,r/100);
    disk(1,5,103,"#65221b");disk(0,0,101,ink);disk(0,0,96,"#b9af96");disk(0,0,89,ink);
    disk(0,0,82,cream);disk(0,0,53,"#e4d6b8");
    const last=(labels.length-1)*5;
    for(let j=0;j<=last;j++){
      const a=4.12*j/last-2.06,u=Math.sin(a),v=-Math.cos(a),d=j%5 ? 70:64;
      line(j>last-4 ? "#a63325":ink,j%5 ? 1.7:3,79*u,79*v,d*u,d*v);
      if(!(j%5))text(labels[j/5],52*u,52*v+5,ink,15);
    }
    text(title,0,37,ink,14);
    if(r>100){
      c.fillStyle=ink;c.fillRect(-33,44,66,16);
      text("0 4 2 7",0,57,cream,14);
    }
    line("#9b2816",5,-13*Math.sin(rest),13*Math.cos(rest),71*Math.sin(rest),-71*Math.cos(rest));
    disk(0,0,9,ink);disk(0,0,4,"#dfbd80");c.restore();
  }
  dial(277,127,114,"RPM × 100",["0","5","10","15","20"],-2.06);
  dial(99,118,73,"OIL",["0","20","40","60"],-2.06);
  dial(457,118,73,"AMPS",["−20","0","+20"],0);
  text("ALDER",705,105,cream,70);text("UTILITY • 4",705,166,cream,42);
  for(const x of [130,391]){
    const tail=x===391;
    disk(x,383,127,tail ? "#7b170b":"#9d8e74");
    disk(x,383,115,tail ? "#d72d0f":"#f9e6b9");
    disk(x,383,89,tail ? "#cb2710":"#edce8f");
    disk(x,383,62,tail ? "#f64c1a":"#fff0bd");
    for(let i=-7;i<=7;i++){
      const h=Math.sqrt(114**2-(i*15)**2);
      line("#39150a47",4,x+i*15,383-h,x+i*15,383+h);
      line("#fff4c978",4,x+i*15+4,383-h,x+i*15+4,383+h);
    }
    line("#29190d6b",4,x-113,383,x+113,383);
  }
}

function lenses(root:T.Group){
  const position:number[]=[],uv:number[]=[],indices:number[]=[],role:number[]=[];
  type V=[number,number,number];
  function face(o:V,right:V,up:V,a:number,v:number,w:number,h:number,kind:number,rings=4){
    const base=role.length;
    function point(i:number,j:number){
      role.push(kind);
      for(let k=0;k<3;k++)position.push(o[k]+right[k]*i+up[k]*j);
      uv.push((a+i*w)/1024,1-(v-j*h)/512);
    }
    if(rings===4){
      point(-1,-1);point(1,-1);point(-1,1);point(1,1);
      indices.push(base,base+1,base+2,base+2,base+1,base+3);
    }else{
      point(0,0);
      for(let i=0;i<rings;i++){
        const angle=i*2*Math.PI/rings;
        point(Math.sin(angle),Math.cos(angle));
        indices.push(base,base+1+i,base+1+(i+1)%rings);
      }
    }
  }
  const {x,y,tilt}=panel;
  face([x,y,0],[0,0,-.214],[-.096*Math.sin(tilt),.096*Math.cos(tilt),0],278,127,274,122,0);
  for(const s of [-1,1]){
    face([headlamp.x-.009,headlamp.y,s*headlamp.z],[0,0,.074],[0,.074,0],130,383,125,125,1,24);
    face([-.406,1.117,s*.251],[.154*s,0,0],[0,.058,0],705,114,145,62,2);
  }
  face([1.426,1.041,.46],[0,0,-.048],[0,.048,0],391,383,125,125,1,16);
  const g=new T.BufferGeometry().setIndex(indices);
  // The city packs static colours before the first frame. The switch
  // and dusk transition must keep writing the uploaded float buffer.
  const color=new T.BufferAttribute(new Float32Array(position.length),3).setUsage(T.DynamicDrawUsage);
  g.setAttribute("position",new T.Float32BufferAttribute(position,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("color",color);
  const mat=new T.MeshBasicMaterial({map:canvasMap(1024,512,instruments),side:T.DoubleSide,vertexColors:true});
  const lens=new T.Mesh(g,mat);
  lens.name="Orchard Farm / tractor instruments and lenses";
  root.add(lens);
  let previous=-1;
  return (on:boolean,night:number)=>{
    const level=Number(on)*2+night;
    if(level===previous)return;
    previous=level;
    for(let i=0;i<role.length;i++){
      const k=role[i];
      const l=k===1 ? on ? 3.6:.49-.43*night:k===0 && on ? 1.22:.93-.84*night;
      color.setXYZ(i,l,l*(on && k===0 ? .82:1),l*(on && k===0 ? .59:1));
    }
    color.needsUpdate=true;
  };
}

// A parked utility tractor. The seat does not change the selected car.
// The visitor can turn on the lamps, descend and walk through both beams.
export function orchardTractor(root:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>){
  const {x,y,z}=tractorSite;
  const frame=new T.Group();
  frame.position.set(x,y,z);frame.rotation.y=tractorYaw;
  frame.name="Orchard Farm / utility tractor";
  root.add(frame);
  const {geometry,coarse}=tractorBody();
  const body=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.63,side:T.DoubleSide}));
  body.receiveShadow=true;frame.add(body);
  const illuminate=lenses(frame),lights={value:false};
  const near=geometry.index!.count;
  // Split the axles and engine so visitors can walk right up to a footboard.
  for(const [u,l,w,h] of [[.847,1.368,1.657,1.367],[-.262,.865,.843,1.381],[-1.017,.748,1.49,1.376]]){
    const p=tractorPoint(u,0),a=Math.cos(tractorYaw),b=Math.sin(tractorYaw);
    solids.add(p.x,p.z,l*a+w*b,w*a+l*b,y+h,y-.01,(px,pz,r)=>{
      const local=tractorLocal(px,pz);
      return Math.abs(local.x-u)<l/2+r && Math.abs(local.z)<w/2+r;
    });
  }
  const stool=tractorPoint(saddle.x,0),name="Orchard Farm";
  function service(){
    return {line:"Parked tractor",action:lights.value ? "Lights off":"Lights on",use:()=>{
      lights.value=!lights.value;
      return lights.value ? "Headlamps on.":"Headlamps off.";
    }};
  }
  function visit(px:number,pz:number,p?:Pose):Encounter|undefined{
    const d=(px-x)**2+(pz-z)**2;
    frame.visible=d<185**2;
    if(!frame.visible)return;
    // Hysteresis keeps the fine tread from flickering as the chase
    // camera follows the truck around the edge of the yard.
    const full=d<(geometry.drawRange.count===near ? 49:45)**2;
    geometry.setDrawRange(0,full ? near:coarse);
    illuminate(lights.value,light.lamps.value);
    if(!p || Math.abs(p.height-y-.09)>.22 || d>4**2)return;
    const a=tractorLocal(p.x,p.z);
    if(a.x<-.44 || a.x>1.53 || Math.abs(a.z)>1.85 || Math.abs(a.z)<.44)return;
    return {x,z,pickHeight:y+1.012,name,line:"Tractor seat",action:"Climb on",reply:"",
      place:{name,stool,heading:-tractorYaw,pitch:-.392,eyeHeight:1.652,minHorizontalFov:54,
        cup:{...tractorPoint(.312,.308),y:y+.524},service}};
  }
  return {lights,visit};
}
