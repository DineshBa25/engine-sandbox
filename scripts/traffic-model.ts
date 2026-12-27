import assert from "node:assert/strict";
import * as T from "three";
import { MeshoptSimplifier as simplify } from "meshoptimizer/simplifier";

// Bake only the local part transforms. Wheel origins stay in metres so the
// same odometer, steering and lamp instances work on every traffic model.
export async function trafficModel(source:T.Group) {
  await simplify.ready;
  source.updateMatrixWorld(true);
  const car=new T.Group();
  const wheels=new Map<T.Object3D,T.Group>();
  const materials=new Map<string,T.Material>();
  let triangles=0;
  source.traverse(child=>{
    if (child.name==="wheel" || /^(Front|Rear)(Left|Right)Wheel$/.test(child.name)) {
      const wheel=new T.Group();
      wheel.name="wheel";
      child.getWorldPosition(wheel.position);
      wheels.set(child,wheel);
      car.add(wheel);
    }
    // Omit individual tread blocks, grille pins and interior stitches.
    if(!(child instanceof T.Mesh) || child instanceof T.InstancedMesh) return;
    if(child.parent?.name==="Hood" && child.name!=="Hood_paint") return;
    const name=child.material.name;
    if(["Piping","stitch"].includes(name)) return;
    let pivot:T.Group|undefined, interior=false;
    for(let p=child.parent;p;p=p.parent) {
      if(p.name==="Cargo") return;
      if(wheels.has(p)) pivot=wheels.get(p);
      if(p.name==="Interior" || p.name.endsWith("DoorCard")) interior=true;
    }
    if(pivot && name==="seal") return;
    // The Integra also uses vertex colours for its batched front optics.
    const tag=child.material.vertexColors && name!=="led" ? "cabin":
      name==="tail" || name==="tailLamp" ? "brake" :
      name==="leftSignal" || name==="rightSignal" ? "signal":name;
    if(!materials.has(tag)) {
      const mat=child.material.clone();
      if(tag==="cabin") {
        mat.vertexColors=false;
        mat.color.setHex(0x282930);
      }
      mat.name=tag;
      materials.set(tag,mat);
    }
    const geo=child.geometry.clone() as T.BufferGeometry;
    geo.deleteAttribute("uv");
    geo.applyMatrix4(child.matrixWorld);
    if(pivot) geo.translate(-pivot.position.x,-pivot.position.y,-pivot.position.z);
    // Absolute error in metres. Bias the budget toward the silhouette, glass
    // and headlights rather than parts only visible through tinted windows.
    const lens=["signal","brake","stopLamp","led","reverseLamp"].includes(tag);
    const error=interior ? .019:pivot ? .007:tag==="paint" || tag==="glass" || lens ? .0016:.006;
    const pos=geo.attributes.position, normal=geo.attributes.normal;
    const indices=geo.index ? new Uint32Array(geo.index.array) : Uint32Array.from({length:pos.count},(_,i)=>i);
    const [reduced]=simplify.simplifyWithAttributes(indices,pos.array as Float32Array,3,
      normal.array as Float32Array,3,[.001,.001,.001],null,Math.min(indices.length,24),error,
      ["Permissive","ErrorAbsolute","Prune"]);
    if(!reduced.length) return;
    triangles+=reduced.length/3;
    const [remap,count]=simplify.compactMesh(reduced);
    const result=new T.BufferGeometry();
    for(const [key,attr] of [["position",pos],["normal",normal]] as const) {
      const packed=new T.BufferAttribute(new Float32Array(count*3),3);
      for(let i=0;i<remap.length;i++) if(remap[i]<count) packed.copyAt(remap[i],attr,i);
      result.setAttribute(key,packed);
    }
    assert.ok(count<=65535);
    result.setIndex(new T.Uint16BufferAttribute(reduced,1));
    if(pivot && name==="Tires") {
      // Extend the casing to the original rolling radius after dropping tread.
      const v=result.getAttribute("position");
      let radius=0;
      for(let i=0;i<v.count;i++) radius=Math.max(radius,Math.hypot(v.getX(i),v.getY(i)));
      const r=pivot.position.y/radius;
      result.scale(r,r,1);
    }
    (pivot??car).add(new T.Mesh(result,materials.get(tag)));
  });
  console.log(source.name,triangles,"traffic triangles");
  assert.equal(wheels.size,4);
  assert.ok(triangles<25000);
  for(const tag of ["paint","brake","stopLamp","led","signal","glass"]) assert.ok(materials.has(tag));
  return car;
}
