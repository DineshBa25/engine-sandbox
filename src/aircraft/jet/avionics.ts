import type {DeckPrinting} from "./deckLighting";
import * as T from "three";
import {model} from "../../city/harbor/model";
import {canvasMap} from "../geometry";
import {feet} from "../flight";
import type {Jet} from "./flight";
import {mapRange,ranges,selectorAngle,type Pilot} from "./ranges";
import {finish,steel,type V} from "./shape";
import {label,line,type Brush} from "./glass";

type Builder=ReturnType<typeof model>;
const dark="#1f2732",pale="#e6e8df",silver="#a4adbc";
const width=800,height=320;
const efisCenter=.696,keyOffset=.019,keyX=-15.8,keyY=3.948;

const rangeY=3.9155;
const rangeZ=(seat:Pilot)=>(seat ? -efisCenter:efisCenter)-.0365;

// Test the faces in aircraft space so the hit regions follow pilot lean,
// aircraft roll and both zoomed and wide camera views.
export function efisControl(plane:T.Group,ray:T.Ray){
  const local=ray.clone().applyMatrix4(plane.matrixWorld.clone().invert());
  if(local.direction.x>=0)return;
  const hit=new T.Vector3();
  function face(x:number){
    return local.at((x-local.origin.x)/local.direction.x,hit);
  }
  // The director lever tips sit 18 mm above or below the pivot.
  // Stay inside the 44 mm gap to the adjacent A/T switch.
  face(-15.791);
  if(Math.abs(hit.y-3.915)<.033){
    if(Math.abs(hit.z-.445)<.021)return "leftFD";
    if(Math.abs(hit.z+.441)<.021)return "rightFD";
  }
  face(keyX);
  if(Math.abs(hit.y-keyY)<.012 && Math.abs(Math.abs(hit.z-keyOffset)-efisCenter)<.017)return "fpv";
  face(-15.782);
  const seat=hit.z>0 ? 0:1;
  const offset=hit.z-rangeZ(seat);
  if(Math.abs(hit.y-rangeY)<.018 && Math.abs(offset)<.029)return {seat,delta:offset>0 ? -1:1} as const;
}

// Both knurled collars use the same geometry. The centre TFC buttons stay
// level, while the white tabs sweep from 5 through 640 on their own axes.
function rangeCollars(root:T.Group){
  const b=model();
  b.addOwned(new T.CylinderGeometry(.013,.014,.009,24).rotateZ(-Math.PI/2),steel,[0,0,0]);
  for(let k=0;k<16;k++){
    const a=k*Math.PI/8;
    b.addOwned(new T.BoxGeometry(.008,.003,.002).rotateX(a),silver,
      [0,.013*Math.cos(a),.013*Math.sin(a)]);
  }
  b.box(dark,[.005,.013,0],.002,.009,.005);
  b.box("#fff8ca",[.0065,.013,0],.001,.008,.0025);
  const knobs=new T.InstancedMesh(b.finish(),new T.MeshBasicMaterial({vertexColors:true}),2);
  knobs.name="EFIS range selectors";
  root.add(knobs);
  const matrix=new T.Matrix4(),last=[0,0];
  return (s:Jet)=>{
    for(const seat of [0,1] as const){
      const range=mapRange(s,seat);
      if(last[seat]===range)continue;
      last[seat]=range;
      matrix.makeRotationX(-selectorAngle(range)).setPosition(-15.7915,rangeY,rangeZ(seat));
      knobs.setMatrixAt(seat,matrix);
      knobs.instanceMatrix.needsUpdate=true;
    }
  };
}
const digits=(n:number)=>String(Math.floor(n)%60).padStart(2,"0");
function elapsed(t:number){
  return t>=3600 ? digits(t/3600)+":"+digits(t/60) : digits(t/60)+":"+digits(t);
}

// The top counter pauses on the apron. The lower counter includes taxi
// and stops at the stand only when the session itself is paused.
function clock(c:Brush,s:Jet){
  c.save();
  c.translate(120,120);
  c.fillStyle="#111b2a";c.fillRect(-120,-120,240,240);
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30;
    c.save();c.rotate(a);
    line(c,0,-118,0,i%5 ? -111:-103,pale,i%5 ? 2:4);
    c.restore();
    if(!(i%10))label(c,String(i || 60),87*Math.sin(a),-87*Math.cos(a)+7,20,pale);
  }
  for(const [y,seconds,tag] of [[-23,s.airborneTime,"FLT"],[38,s.start==="hangar" ? 0:s.elapsed,"ET"]] as const){
    c.fillStyle="#05090e";c.fillRect(-49,y-18,98,34);
    label(c,tag+" "+(seconds<3600 ? "M S":"H M"),0,y-21,12,silver);
    label(c,elapsed(seconds),0,y+10,29,"#f9f6de");
  }
  c.restore();
}

function selectors(c:Brush){
  // Top left of this section is (250,0). Two canvas pixels per mm.
  c.save();c.translate(250,0);
  c.fillStyle="#455363";c.fillRect(0,0,526,190);
  const text=(s:string,x:number,y:number,size=13)=>label(c,s,x,y,size,pale);
  for(const x of [7,519])for(const y of [8,182]){
    c.fillStyle=dark;c.beginPath();c.arc(x,y,5,0,2*Math.PI);c.fill();
    line(c,x-3,y+2,x+3,y-2,silver,1.5);
  }
  text("MINS",82,16,16);text("BARO",444,16,16);
  text("RADIO",31,35);text("BARO",133,35);
  text("IN",402,35);text("HPA",493,35);
  for(const side of [-1,1]){
    const x=263+side*207;
    text("VOR "+(side<0 ? 1:2),x,98);
    text("ADF",x,144);
    text("OFF",x-side*33,121,11);
  }
  for(const [j,key] of ["WXR","STA","WPT","ARPT","DATA","POS","TERR"].entries()){
    const x=263+(j-3)*68;
    c.fillStyle="#17212e";c.fillRect(x-27,139,54,36);
    c.fillStyle=j===2 || j===3 ? "#a8e8bb":"#465463";
    c.fillRect(x-13,143,26,5);
    text(key,x,168,15);
  }
  for(const [j,key] of ["APP","VOR","MAP","PLN"].entries())text(key,120+35*j,70,12);
  for(const range of ranges){
    const a=selectorAngle(range),x=Math.sin(a),y=-Math.cos(a);
    line(c,336+32*x,102+32*y,336+38*x,102+38*y,pale,2);
    text(String(range),336+51*x,106+46*y,12);
  }
  for(const [j,key] of ["FPV","MTRS"].entries()){
    const x=225+76*j;
    c.fillStyle=dark;c.fillRect(x-28,21,56,31);
    text(key,x,42,15);
  }
  c.restore();
  for(const [i,key] of ["RST","STD","CTR","TFC"].entries()){
    const x=272+48*i;
    c.fillStyle="#3a434f";c.fillRect(x-20,206,40,30);
    label(c,key,x,226,15);
  }
}

export function deckCautions(s:Jet){
  const airborne=s.height>0;
  const engine=airborne && s.engines.some(e=>!e.enabled || !e.lit);
  const fuel=s.fuel<600; // kg, a simulation caution threshold
  const gear=airborne && s.gear<1 && s.climb<-.5 && s.height*feet<=500;
  const flight=s.warning || s.overspeed || s.stalled;
  return {engine,fuel,gear,flight,master:engine || fuel || gear || flight};
}

function warnings(c:Brush,f:ReturnType<typeof deckCautions>){
  c.fillStyle="#701e22";c.fillRect(0,244,74,74);
  label(c,"FIRE",37,268,15,pale);label(c,"WARN",37,285,15,pale);label(c,"BELL CUTOUT",37,305,10,pale);
  c.fillStyle=f.master ? "#ffb32a":"#744619";c.fillRect(80,244,74,74);
  const text=f.master ? "#231507":"#dcc09d";
  label(c,"MASTER",117,274,16,text);label(c,"CAUTION",117,294,15,text);
  const lamps=[["FLT CONT",f.flight],["FUEL",f.fuel],["ENG",f.engine],["GEAR",f.gear]] as const;
  for(const [j,[key,on]] of lamps.entries()){
    const x=205+j*100;
    c.fillStyle="#11161f";c.fillRect(x-48,252,96,33);
    label(c,key,x,274,17,on ? "#ffbd51":"#62696e");
  }
}

// Both sides share one backlit face atlas.
export function deckFaces(root:T.Group,board:T.Group,b:Builder,printed:DeckPrinting){
  let ctx!:Brush;
  const texture=canvasMap(width,height,c=>{ctx=c;selectors(c);});
  const collars=rangeCollars(root);
  const xyz:number[]=[],uv:number[]=[],index:number[]=[];
  function vertex(p:V,u:number,v:number){
    xyz.push(...p);uv.push(u/width,1-v/height);
  }
  function face(x:number,y:number,z:number,w:number,h:number,u:number,v:number,a:number,d:number){
    const n=xyz.length/3;
    for(const j of [0,1])for(const i of [0,1])vertex([x,y+(.5-j)*h,z+(.5-i)*w],u+a*i,v+d*j);
    index.push(n,n+2,n+1,n+2,n+3,n+1);
  }
  board.updateMatrix();
  const point=new T.Vector3();
  for(const side of [-1,1]){
    const z=.944*side;
    const disk=(u:number,v:number)=>{
      point.set(.0365,.034-v*.065,z-u*.065).applyMatrix4(board.matrix);
      vertex([point.x,point.y,point.z],120+u*120,120+v*120);
    };
    const center=xyz.length/3;
    disk(0,0);
    for(let k=0;k<=32;k++){
      const a=k*Math.PI/16;
      disk(Math.cos(a),Math.sin(a));
      if(k)index.push(center,center+k+1,center+k);
    }
    const mid=efisCenter*side;
    face(-15.812,3.919,mid,.263,.095,250,0,526,190);
    for(const [i,[u,v,r]] of [[82,55,17],[444,55,17],[173,102,13],[336,102,13]].entries()){
      const y=3.919+(.0475-v*.0005),axis=mid+.1315-u*.0005;
      // The inner pair sits lower and is shallower so the pilot can
      // still read the map keys underneath the range selector.
      const reach=i<2 ? .016:.009;
      const grip=-15.796+reach/2;
      for(const [x,radius,len,color] of [[-15.804,r+2,.016,dark],[grip,r,reach,steel],
        [-15.792+reach,r-4,.008,dark]] as const){
        if(i===3 && x===grip)continue;
        b.addOwned(new T.CylinderGeometry(radius*.001,(radius+1)*.001,len,16)
          .rotateZ(-Math.PI/2),color,[x,y,axis]);
      }
      if(i!==3)for(let k=0;k<12;k++){
        const a=k*Math.PI/6;
        b.addOwned(new T.BoxGeometry(reach*.92,.0035,.0025).rotateX(a),silver,
          [grip,y+.001*r*Math.cos(a),axis+.001*r*Math.sin(a)]);
      }
      face(-15.787+reach,y,axis,.017,.012,252+i*48,206,40,30);
    }
    for(const d of [-1,1]){
      const x=mid+d*keyOffset;
      b.box(dark,[keyX-.007,keyY,x],.013,.0155,.028);
      face(keyX,keyY,x,.028,.0155,250+(d===1 ? 197:273),21,56,31);
      b.box(dark,[-15.806,3.909,mid+.1035*d],.014,.012,.011);
      b.box(steel,[-15.793,3.909,mid+.1035*d],.02,.005,.007);
    }
    for(let j=-3;j<=3;j++){
      const axis=mid-j*.034;
      b.box(dark,[-15.806,3.888,axis],.016,.018,.027);
      face(-15.797,3.888,axis,.027,.018,486+j*68,139,54,36);
    }
    for(const j of [0,1])face(-15.767,3.927,side*(.882+j*.057),.043,.043,80*j,244,74,74);
    for(let i=0;i<4;i++)face(-15.776,3.945-i*.017,1.005*side,.049,.011,157+i*100,252,96,33);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  finish(root,g,printed(new T.MeshBasicMaterial({map:texture,toneMapped:false}),"efis"),"EFIS, timers and caution lamps");
  let last=-1,flight=-1,alerts=-1,fpv=false;
  return (s:Jet)=>{
    collars(s);
    const f=deckCautions(s);
    const next=Number(f.flight)+2*Number(f.fuel)+4*Number(f.engine)+8*Number(f.gear);
    const second=s.start==="hangar" ? 0:Math.floor(s.elapsed);
    const air=Math.floor(s.airborneTime);
    if(alerts===next && last===second && flight===air && fpv===s.flightPathVector)return;
    if(fpv!==s.flightPathVector){
      fpv=s.flightPathVector;
      // Both physical FPV keys sample the same face in the EFIS map.
      ctx.fillStyle=fpv ? "#a8e8bb":dark;
      ctx.fillRect(462,23,26,4);
    }
    if(last!==second || flight!==air)clock(ctx,s);
    flight=air;
    if(next!==alerts)warnings(ctx,f);
    alerts=next;last=second;texture.needsUpdate=true;
  };
}
