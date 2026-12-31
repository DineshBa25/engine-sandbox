import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {seeded} from "../plan";
import type {cityView} from "../visibility";

// A single pinnate leaf, tapering toward the tip. One pair of alternating
// leaflets per station, with a raised ridge on the upper side.
function frond(c:CanvasRenderingContext2D){
  const rand=seeded(45957);
  c.fillStyle="#c7bf5b";
  c.beginPath();c.moveTo(60,512);c.lineTo(64,9);c.lineTo(68,512);c.fill();
  for(let i=0;i<24;i++)for(const side of [-1,1]){
    const t=i/24,y=461-427*t+side*4.1;
    const w=(33+20*Math.sin(t*Math.PI))*(1-Math.pow(t,4))*(.91+.17*rand());
    const rise=14+14*t+rand()*6,thick=6.6-2.6*t;
    c.save();c.translate(64,y);c.scale(side,1);
    c.fillStyle=i%3 ? "#78a33f":"#809c30";
    c.beginPath();c.moveTo(0,0);
    c.quadraticCurveTo(w*.39,thick,w,-rise);
    c.quadraticCurveTo(w*.62,-rise*.92-thick*1.26,5,-thick*1.1);
    c.lineTo(2,-thick*2);c.fill();
    c.fillStyle=side>0 ? "#aac047":"#8fb145";
    c.beginPath();c.moveTo(3,-thick*.54);
    c.quadraticCurveTo(w*.63,-rise*.32,w,-rise);
    c.quadraticCurveTo(w*.62,-rise*.92-thick*1.26,5,-thick*1.1);c.fill();
    c.restore();
  }
}

// Three curved segments on each of fourteen fronds. The outer leaves
// droop at the tip, the smaller new shoots stand upright in the middle.
function rosette(){
  const p:number[]=[],normal:number[]=[],uv:number[]=[],color:number[]=[],index:number[]=[];
  const rand=seeded(231131);
  for(let i=0;i<14;i++){
    const a=i*2.4+rand()*.19,x=Math.cos(a),z=Math.sin(a);
    const age=i/14,length=(1-.22*age)*(.87+.23*rand());
    const reach=length*(.93-.81*age),rise=length*(.32+.63*age);
    const bow=length*(.34-.23*age);
    for(let j=0;j<=3;j++){
      const t=j/3,r=.033+reach*t*(.41+.59*t),y=(rise+4*bow*(1-t))*t;
      const lit=.18+(.65+.22*age)*Math.sqrt(t);
      const v=p.length/3;
      for(const side of [-1,1]){
        const width=length*.128*side;
        p.push(r*x-width*z,y+width*.24*Math.sin(i),r*z+width*x);
        normal.push(x*(1-t)*.75,.76,z*(1-t)*.75);
        uv.push(.5+.5*side,t);
        color.push(lit*.77,lit,lit*.81);
      }
      if(j)index.push(v-2,v,v-1,v-1,v,v+1);
    }
  }
  const geometry=new T.BufferGeometry().setIndex(index);
  for(const [key,data,size] of [["position",p,3],["normal",normal,3],["color",color,3],["uv",uv,2]] as const)
    geometry.setAttribute(key,new T.Float32BufferAttribute(data,size));
  return geometry;
}

export function swordFerns(root:T.Group,plants:T.Matrix4[],view?:ReturnType<typeof cityView>){
  const texture=canvasMap(128,512,frond);
  const material=new T.MeshLambertMaterial({map:texture,side:T.DoubleSide,alphaTest:.48,vertexColors:true});
  const mesh=new T.InstancedMesh(rosette(),material,plants.length);
  mesh.name="Hay Ridge / western sword ferns";
  mesh.receiveShadow=true;
  root.add(mesh);
  if(!view){
    plants.forEach((m,i)=>mesh.setMatrixAt(i,m));
    return;
  }
  const batch=view.batch(mesh);
  const base=new T.Vector3();
  const near=(eye:T.Vector3)=>eye.distanceToSquared(base)<36*36;
  return (visible:boolean)=>{
    mesh.visible=visible;
    if(!visible)return;
    const list=batch.candidates;
    list.length=0;
    for(const transform of plants){
      base.setFromMatrixPosition(transform);
      if(view.fromCamera(near))list.push(transform);
    }
    batch.draw(true);
  };
}
