import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { model, instances } from "../harbor/model";
import type { City } from "../scenery";
import { airframe, dimensions, propeller } from "./airframe";
import { flightLine, type Track } from "./pattern";

export const stands=[-60,-95,-132,-170,-204,-276,-312,-348,-385,-420,-455,-492];
const row=-100;

function lamps(high:boolean) {
  const set=model();
  const {wing,span}=dimensions(high ? "trainer":"sport");
  for(const d of [-1,1]) {
    const y=wing+(high ? .17:.54);
    set.add(new T.SphereGeometry(.089,8,5),d>0 ? "#ff252f":"#0affa8",[-.699,y,d*span]);
  }
  set.box("#fffaf1",[4.93,1.49,0],.114,.11,.11);
  set.box("#ffebe2",[-2.728,high ? 1.22:1.09,0],.146,.122,.145);
  return set.finish();
}

export function airTraffic(city:City) {
  const {world,solids}=city;
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.436,side:T.DoubleSide,metalness:.145});
  const lit=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const blades=propeller(),n=flightLine.length;
  const prop=instances(world,blades,n,material);
  const tips=[lamps(false),lamps(true)].map(g=>instances(world,g,n/2,lit));
  const strobe=instances(world,new T.SphereGeometry(.148,8,5),n,new T.MeshBasicMaterial({color:"#ff3618"}));
  const propBlur=instances(world,new T.CircleGeometry(.925,28).rotateY(Math.PI/2),n,
    new T.MeshBasicMaterial({color:"#2f353b",side:T.DoubleSide,opacity:.18,transparent:true,depthWrite:false}));
  for(const batch of [prop,strobe,propBlur,...tips]) batch.frustumCulled=false;

  const silhouette=model();
  silhouette.box("#ffffff",[.38,0,0],6.85,.001,.83);
  silhouette.box("#ffffff",[-.235,0,0],1.4,.001,10.43);
  silhouette.box("#ffffff",[4.09,0,0],.8,.001,3.61);
  const shade=instances(world,silhouette.finish(),n+stands.length,new T.MeshBasicMaterial({
    color:"#172537",opacity:.43,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
  }));
  shade.frustumCulled=false;
  const matrix=new T.Matrix4(),spin=new T.Matrix4();
  const object=new T.Object3D();
  const planes=flightLine.map((livery,i)=>{
    const shape=airframe(livery);
    const plane=new T.Mesh(shape,material);
    plane.name=livery.tail;
    world.add(plane);
    const label=new T.MeshBasicMaterial({map:canvasMap(256,64,ctx=>{
      ctx.fillStyle="#fefcf4";
      ctx.font="bold italic 54px sans-serif";
      ctx.textAlign="center";
      ctx.fillText(livery.tail,128,52,249);
    }),transparent:true,depthWrite:false});
    for(const s of [-1,1]) {
      const tag=new T.Mesh(new T.PlaneGeometry(1.14,.238),label);
      // Follow the taper on both sides, not just the port side.
      tag.position.set(2.87,1.378,.313*s);
      tag.rotation.y=(s>0 ? 0:Math.PI)+s*.131;
      plane.add(tag);
    }
    const parked=instances(world,shape,stands.length/n,material);
    const stopped=instances(world,blades,stands.length/n,material);
    const {hub}=dimensions(livery.kind);
    for(let j=i;j<stands.length;j+=n) {
      const x=stands[j];
      object.position.set(x,0,row);
      object.rotation.set(0,Math.PI/2,0);
      object.updateMatrix();
      parked.setMatrixAt(Math.floor(j/n),object.matrix);
      shade.setMatrixAt(j,object.matrix.clone().setPosition(x,.012,row));
      matrix.makeRotationX(j*1.626).setPosition(-2.87,hub,0).premultiply(object.matrix);
      stopped.setMatrixAt(Math.floor(j/n),matrix);
      solids.add(x,row,1.53,8.12,2.53);
      solids.add(x,row+.29,10.98,1.75,livery.kind==="trainer" ? 2.74:1.69);
      solids.add(x,row-4.09,3.86,.95,1.69);
    }
    return plane;
  });
  return (tracks:Track[],time:number)=>{
    let flashes=0,low=stands.length;
    for(const p of tracks) {
      const {id,x,z,height,heading,pitch,bank}=p;
      const plane=planes[id];
      const {high,hub}=dimensions(flightLine[id].kind);
      plane.position.set(x,height,z);
      plane.rotation.set(-bank,-heading,-pitch,"YZX");
      plane.updateMatrix();
      tips[+high].setMatrixAt(Math.floor(id/2),plane.matrix);
      matrix.makeTranslation(-2.87,hub,0).premultiply(plane.matrix);
      propBlur.setMatrixAt(id,matrix);
      matrix.multiply(spin.makeRotationX(14*time+3.2*Math.sin(time+p.id)));
      prop.setMatrixAt(id,matrix);
      if((time+.31*id)%1.28<.145) {
        strobe.setMatrixAt(flashes++,matrix.makeTranslation(4.643,3.087,0).premultiply(plane.matrix));
      }
      if(height<38) {
        shade.setMatrixAt(low++,matrix.makeRotationY(-heading).setPosition(x+height*.5,.014,z-height*.418));
      }
    }
    strobe.count=flashes;
    shade.count=low;
    for(const batch of [prop,propBlur,strobe,shade,...tips]) batch.instanceMatrix.needsUpdate=true;
  };
}
