import * as T from "three";
import {model} from "../harbor/model";
import type {Purchase} from "../inside/shopping";
import {ripeApples} from "./ripeApple";
import {tomato} from "./tomato";
import {grapes} from "./grapes";
import {unitsPerMetre,vehicleLayout} from "../../components/powertrain/layout";
import type {Seat} from "../cafe/plan";

// A small ventilated picking basket. The wire handle pivots at the two
// studs and rests outside the rim so it never cuts through the crop.
function basket(){
  const b=model(),brass="#c59648",pine="#e6b46f",green="#1b5546";
  const angle=Math.PI/12;
  const boards=["#c18b4a",pine,"#dba05d","#d09a5d","#f1c181"];
  for(let i=0;i<24;i++){
    b.addOwned(new T.CylinderGeometry(.118,.101,.076,1,1,true,i*angle,angle-.012),
      boards[i%boards.length],[0,.042,0]);
  }
  b.addOwned(new T.CylinderGeometry(.101,.101,.008,24,1,true),"#885126",[0,.004,0]);
  // Give the floor a few radial divisions for soft contact under each
  // apple. Only update these colors when the bottom layer changes.
  const floor=b.vertices;
  b.addOwned(new T.RingGeometry(0,.102,24,6).rotateX(-Math.PI/2),"#a56b38",[0,.008,0]);
  const end=b.vertices;
  function hoop(y:number,r:number,h:number,paint:string){
    b.addOwned(new T.CylinderGeometry(r+.001,r,h,24,1,true),paint,[0,y,0]);
  }
  hoop(.016,.106,.011,green);
  hoop(.066,.117,.018,green);
  hoop(.067,.118,.002,brass);
  b.addOwned(new T.TorusGeometry(.117,.0043,6,36).rotateX(Math.PI/2),pine,[0,.08,0]);
  for(const s of [-1,1]){
    b.addOwned(new T.CylinderGeometry(.007,.007,.012,8).rotateZ(Math.PI/2),brass,[s*.12,.067,0]);
  }
  const wire=new T.TorusGeometry(.123,.0019,5,24,Math.PI).rotateX(1.81);
  b.addOwned(wire,"#7a7c72",[0,.067,0]);
  b.addOwned(new T.CylinderGeometry(.009,.009,.072,10).rotateZ(Math.PI/2),"#814833",[0,.038,.118]);
  const wood=b.finish();
  const {color,position}=wood.attributes,base=new T.Color("#a56b38");
  let previous=-1;
  function shade(count:number){
    const layers=Math.min(count,3);
    if(previous===layers)return;
    previous=layers;
    for(let i=floor;i<end;i++){
      const x=position.getX(i),z=position.getZ(i);
      let light=1-39*(x*x+z*z);
      for(let k=0;k<layers;k++){
        const a=angleAt(k),dx=x-radius*Math.sin(a),dz=z-radius*Math.cos(a);
        light*=.13+.87*T.MathUtils.smoothstep(dx*dx+dz*dz,.00023,.0036);
      }
      color.setXYZ(i,base.r*light,base.g*light,base.b*light);
    }
    color.needsUpdate=true;
  }
  const crate=new T.Mesh(wood,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74}));
  return {crate,shade};
}

const radius=.059;
const angleAt=(i:number)=>i*Math.PI*2/3+(i<3 ? Math.PI:0);

export function orchardBasket(){
  const {crate,shade}=basket(),apples=ripeApples(6,true);
  const tomatoes=new T.InstancedMesh(tomato(),new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.39}),6);
  tomatoes.name="Alder Valley / picked tomatoes";
  const bunches=new T.InstancedMesh(grapes(),tomatoes.material,6);
  bunches.name="Alder Ridge / picked grapes";
  crate.name="Orchard Farm / picking basket";
  apples.name="Orchard Farm / picked apples";
  crate.add(apples,tomatoes,bunches);
  const ring=new T.CircleGeometry(.147,24).rotateX(-Math.PI/2);
  const rgba=new Float32Array(ring.attributes.position.count*4);
  rgba[3]=.87;
  ring.setAttribute("color",new T.BufferAttribute(rgba,4));
  const shadow=new T.Mesh(ring,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
  shadow.visible=false;
  shadow.position.y=.0015;
  crate.add(shadow);
  // In hand, the basket follows the camera. On the boards it shares
  // the table's frame, including when the seated player looks away.
  function place(camera:T.PerspectiveCamera,spot?:Seat["basket"]){
    shadow.visible=!!spot;
    if(!spot)return;
    crate.quaternion.copy(camera.quaternion).invert();
    const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
    crate.position.set(spot.x*unitsPerMetre,ground+spot.y*unitsPerMetre,spot.z*unitsPerMetre)
      .sub(camera.position).applyQuaternion(crate.quaternion);
    crate.rotateY(spot.x>camera.position.x/unitsPerMetre ? -Math.PI/2:Math.PI/2);
  }
  // A zero-count first frame still compiles the same instancing shader.
  // The basket lives on the camera. A wider eye angle can expose any
  // part of it, including when the first piece of fruit drops in.
  const crops=[apples,tomatoes,bunches];
  for(const mesh of crops){
    mesh.setColorAt(0,new T.Color());
    mesh.frustumCulled=false;
    mesh.count=0;
  }
  const matrix=new T.Matrix4(),scale=new T.Vector3(),color=new T.Color(),rotation=new T.Euler();
  let first:Purchase|undefined,last:Purchase|undefined,bright:boolean|undefined,animating=false;
  function fill(items:Purchase[],lit:boolean,fall:number){
    const recent=items[items.length-1];
    if(!animating && fall===1 && items[0]===first && recent===last && bright===lit)return;
    first=items[0];last=recent;bright=lit;animating=fall<1;
    crate.material.color.setScalar(lit ? 1:.22);
    // Display the current six in eating order. Keep every additional
    // fruit in the same inventory as the rest of the market purchases.
    let n=0;
    for(const mesh of crops)mesh.count=0;
    for(const item of items){
      const fruit=item.picked;
      if(!fruit)break;
      const turn=angleAt(n);
      const t=item===recent ? fall:1;
      if(t>0){
        const height=(n<3 ? .008:.075)+fruit.size*.053;
        rotation.set(.12-.24*(n%2),turn+.43,.15*Math.cos(n*4),"YXZ");
        matrix.makeRotationFromEuler(rotation).scale(scale.setScalar(fruit.size));
        matrix.setPosition(radius*Math.sin(turn),height+.115*(1-t),radius*Math.cos(turn));
        const kind=item.item[3];
        const mesh=kind==="grapes" ? bunches:kind==="tomato" ? tomatoes:apples;
        const index=mesh.count++;
        if(mesh===apples)apples.geometry.attributes.orin.setX(index,fruit.orin ? 1:0);
        mesh.setMatrixAt(index,matrix);
        mesh.setColorAt(index,color.set(fruit.tint).multiplyScalar(lit ? 1:.22));
        n++;
      }
      if(n===6)break;
    }
    shade(n);
    apples.geometry.attributes.orin.needsUpdate=true;
    for(const mesh of crops){
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor!.needsUpdate=true;
    }
  }
  function dispose(){
    crate.removeFromParent();
    shadow.geometry.dispose();shadow.material.dispose();
    crate.geometry.dispose();crate.material.dispose();
    apples.geometry.dispose();apples.material.map!.dispose();apples.material.dispose();
    apples.dispose();
    tomatoes.geometry.dispose();tomatoes.material.dispose();tomatoes.dispose();
    bunches.geometry.dispose();bunches.dispose();
  }
  return {crate,apples,tomatoes,bunches,fill,place,dispose};
}
