import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Bake trim colors into two passes per rigid assembly, retaining paint,
// glazing and named parts such as the live mirrors as independent materials.
export function upholstery(group:T.Group) {
  const leather=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.58,vertexColors:true});
  const metal=new T.MeshStandardMaterial({side:T.DoubleSide,metalness:.69,roughness:.28,vertexColors:true});
  leather.name="leather";
  metal.name="satin";
  for(const mesh of group.children) {
    if(!(mesh instanceof T.Mesh) || mesh.name || mesh.material.transparent || mesh.material.name==="paint") continue;
    const {color,metalness}=mesh.material;
    const geo=mesh.geometry;
    const tint=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3);
    for(let i=0;i<tint.count;i++) tint.setXYZ(i,color.r,color.g,color.b);
    geo.setAttribute("color",tint);
    mesh.material=metalness>.4 ? metal:leather;
  }
  assemble(group);
}

// Batch rigid parts only: neither the cutaway nor the wheel animation
// should have to update a vertex buffer. Keep glass separate for sorting.
export function assemble(part:T.Group) {
  const batches=new Map<T.Material,T.BufferGeometry[]>();
  for(const mesh of part.children.slice()) {
    if (!(mesh instanceof T.Mesh) || mesh instanceof T.InstancedMesh || mesh.material.transparent || mesh.name) continue;
    mesh.updateMatrix();
    const g=mesh.geometry.clone() as T.BufferGeometry;
    g.applyMatrix4(mesh.matrix);
    g.deleteAttribute("uv");
    if(!g.index) g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
    const batch=batches.get(mesh.material) ?? [];
    batch.push(g);
    batches.set(mesh.material,batch);
    part.remove(mesh);
  }
  for(const [material,batch] of batches) {
    const geometry=mergeGeometries(batch);
    const mesh=new T.Mesh(geometry,material);
    mesh.name=part.name+"_"+material.name;
    part.add(mesh);
  }
}
