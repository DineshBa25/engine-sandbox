import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {ports} from "../ferry/line";
import {pierJunctions} from "../junctions";
import {curbHeight,rampOffset} from "../paving";
import {halfRoad,harbor,pier,type Point} from "../plan";
import {pierVisitors} from "../architecture/pineLayout";
import type {City} from "../scenery";
import type {Encounter} from "../sidewalks";
import {fishStand} from "./booths";

const [union,library]=pierJunctions;
const z=library.z+halfRoad+4.34;
export const directory={x:-1026.35,z};
export const librarySeat={x:-1037.3,z};
const ramp=halfRoad+rampOffset;
const distance=Math.round(library.x-ramp-directory.x);

export function atDirectory(p:Point & {heading?:number}):Encounter|undefined{
  const d=z-p.z,offset=p.x-directory.x;
  if(d<0 || d>3.35 || Math.abs(offset)>1.12)return;
  // On a narrow phone the whole chart fits from across the sidewalk.
  // Offer it there only when looking at it, never while walking past.
  if(d>1.58 && (p.heading===undefined ||
    Math.cos(p.heading)*offset-Math.sin(p.heading)*d<.94*Math.hypot(d,offset)))return;
  return {...directory,name:"Harbor Pier",line:"Maple Place · Waterfront guide",
    action:"Read pier map",reply:"Cross at Library St, "+distance+" m south. Turn left on the promenade for the wheel and ferry."};
}

// North up. Project both real crossings, parking runs, the pier edge
// and the ferry gate onto the same chart as the dotted walking route.
function chart(){
  return canvasMap(960,800,c=>{
    const ink="#0b3542",cream="#fff3d2",gold="#ffbb58",sea="#227780",coral="#d44022";
    const east=(z:number)=>244+(library.z-z)*5;
    const south=(x:number)=>221+(x-union.x)*4.25;
    function rect(color:string,x:number,y:number,w:number,h:number){
      c.fillStyle=color;c.fillRect(x,y,w,h);
    }
    function disk(color:string,x:number,y:number,r:number){
      c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
    }
    function label(text:string,color:string,x:number,y:number,size:number,width:number){
      c.font="bold "+size+"px sans-serif";c.fillStyle=color;
      c.textAlign="center";c.fillText(text,x,y,width);
    }
    rect(ink,0,0,960,800);
    disk(gold,92,77,57);
    c.lineWidth=6;c.strokeStyle=ink;
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      c.beginPath();c.moveTo(92,77);c.lineTo(92+48*Math.cos(a),77+48*Math.sin(a));c.stroke();
    }
    c.beginPath();c.arc(92,77,45,0,Math.PI*2);c.stroke();
    disk(ink,92,77,10);
    label("HARBOR PIER",cream,521,91,91,714);
    label("P O R T   A L D E R     /     W A T E R F R O N T",gold,520,133,26,697);
    rect(sea,0,158,960,570);
    for(let i=0;i<11;i++)for(let j=0;j<10;j++)
      rect("#359099",333+i*62+13*(j%2),176+j*58,32,4);
    const edge=east(harbor),top=south(pier.x-pier.width/2),height=pier.width*4.25;
    rect(cream,0,158,edge,570);
    rect("#efd5a6",edge,top,pier.length*5,height);
    for(let i=0;i<2;i++){
      const y=south(i ? library.x:union.x);
      rect("#44616b",0,y-22,244,44);
      label(i ? "Library St":"Union Sq",cream,99,y+10,29,187);
    }
    rect("#44616b",204,158,80,570);
    for(const x of [union.x+ramp,library.x-ramp]){
      for(let i=0;i<8;i++)rect(cream,205+10*i,south(x)-12,7,24);
    }
    for(const {stalls} of pierVisitors)for(const b of stalls)
      rect(gold,east(b.z)-5,south(b.left)+2,10,south(b.right)-south(b.left)-4);
    c.save();c.translate(244,433);c.rotate(-Math.PI/2);
    label("HARBOR DR",cream,0,11,29,236);c.restore();
    for(let i=0;i<5;i++)disk("#79a066",66+58*(i%2),307+i*32,24);
    const x=east(directory.z),y=south(directory.x),corner=south(library.x-ramp);
    c.beginPath();c.moveTo(x,y);c.lineTo(x,corner);c.lineTo(299,corner);
    c.lineTo(299,south(pier.x));c.lineTo(416,south(pier.x));
    c.lineWidth=11;c.strokeStyle=cream;c.stroke();
    c.setLineDash([14,8]);c.strokeStyle=coral;c.lineWidth=8;c.stroke();c.setLineDash([]);
    disk(cream,x,y,20);disk(coral,x,y,15);
    label("YOU ARE",ink,84,y-3,28,144);label("HERE",coral,84,y+30,30,144);
    const ferry=ports[0];
    for(const [u,v,title] of [[pier.x,pier.wheelZ,"Wheel"],[fishStand.x,fishStand.z,"Salt & Fin"],
        [ferry.x,ferry.z,"Ferry"]] as const){
      const px=east(v),py=south(u);
      disk(ink,px,py,16);disk(gold,px,py,8);
      const dy=title==="Wheel" ? -48:52;
      rect(ink,px-90,py+dy-24,180,48);
      label(title,cream,px,py+dy+11,33,169);
    }
    label("N",cream,889,209,35,48);
    c.fillStyle=cream;c.beginPath();c.moveTo(889,219);c.lineTo(916,285);
    c.lineTo(889,269);c.lineTo(862,285);c.fill();
    label("Library St crossing   ·   "+distance+" m south",cream,480,778,39,903);
  });
}

export function visitorGuide(city:City){
  const {box,shade,solids,part}=city;
  const {x,z}=directory;
  const navy="#113840",teal="#156365",brass="#d6a35c",cedar="#a66132";
  const face=new T.Mesh(new T.PlaneGeometry(1.92,1.6),new T.MeshBasicMaterial({map:chart()}));
  face.name="Maple Place / Harbor Pier walking map";
  face.rotation.y=Math.PI;
  face.position.set(x,1.469,z-.119);
  city.world.add(face);
  box(navy,x,1.467,z,2.08,1.782,.202,true);
  for(const s of [-1,1]){
    const u=x+s*1.074;
    box(navy,u,.2,z,.233,.28,.325,true);
    box(teal,u,1.34,z,.146,2.18,.246,true);
    box(cedar,u,1.37,z-.127,.091,1.975,.017,true);
    box(brass,u,.369,z,.158,.063,.26,true);
    box(brass,x,1.469+s*.813,z-.107,1.964,.027,.022,true);
    box(brass,x+s*.974,1.469,z-.107,.028,1.6,.022,true);
  }
  box(teal,x,2.41,z-.051,2.445,.157,.63,true);
  box(brass,x,2.462,z-.052,2.482,.04,.661,true);
  part("light","#ffefc5",x,2.323,z-.226,1.926,.029,.109,true);
  solids.add(x,z,2.29,.325,2.49);
  shade.building(x,z,2.29,.324,2.46);
  shade.pool(x,z-.52,3.62,false,.81);

  // A pair of low, slatted flower troughs at the ends of the bench.
  // Even the inside dog walk passes on the street side of the planting.
  for(const side of [-1,1]){
    const u=librarySeat.x+side*1.964;
    box(navy,u,curbHeight+.193,z,1.363,.386,.801,true);
    box("#553627",u,.469,z,1.342,.049,.78,true);
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const y=.186+i*.109;
      box(i===1 ? "#c17b48":cedar,u,y,z+s*.426,1.399,.098,.051,true);
      box(cedar,u+s*.704,y,z,.052,.098,.801,true);
    }
    solids.add(u,z,1.46,.91,.808);
    shade.building(u,z,1.46,.91,.69);
    for(let j=-1;j<=1;j++){
      const a=u+j*.467,h=.641+.041*Math.sin(j+side);
      part("shrub",j ? "#82bb95":"#b4cf78",a,h,z,.72,.646,.811,true);
      for(const s of [-1,1])part("blossom",s*side>0 ? "#f3754d":"#ffe396",
        a+s*.128,h+.188,z+s*.114,.32,.22,.319,true);
    }
  }
}
