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
export function assemble(part:T.Group,keepSeparate?:T.Material) {
  const batches=new Map<T.Material,T.BufferGeometry[]>();
  for(const mesh of part.children.slice()) {
    if (!(mesh instanceof T.Mesh) || mesh instanceof T.InstancedMesh || mesh.material.transparent || mesh.name ||
        mesh.material===keepSeparate) continue;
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

// These lenses never move relative to one another. Keep one contiguous
// range per optical circuit so changing the switch doesn't add draws.
export function frontLenses(group:T.Group,m:import("./surfaces").Finishes) {
  const sources=[m.led,m.projector,m.fogLamp].map(finish=>
    group.children.find(child=>child instanceof T.Mesh && child.material===finish) as T.Mesh<T.BufferGeometry>);
  const [strip,projector]=sources;
  const geometry=mergeGeometries(sources.map(part=>part.geometry));
  const tint=new T.BufferAttribute(new Float32Array(geometry.attributes.position.count*3),3);
  geometry.setAttribute("color",tint);
  const start=strip.geometry.attributes.position.count;
  const split=start+projector.geometry.attributes.position.count;
  function fill(from:number,to:number,c:T.Color) {
    for(let i=from;i<to;i++)tint.setXYZ(i,c.r,c.g,c.b);
  }
  fill(0,start,m.led.color);
  group.remove(...sources);
  m.led.color.set(0xffffff);
  m.led.vertexColors=true;
  const glass=new T.Mesh(geometry,m.led);
  glass.name=strip.name;
  group.add(glass);
  const color=new T.Color(),glow=new T.Color();
  let previous=-1,lower=-1;
  function show() {
    const a=m.projector.emissiveIntensity,b=m.fogLamp.emissiveIntensity;
    if(a===previous && b===lower)return;
    previous=a;
    lower=b;
    fill(start,split,color.copy(m.projector.color).multiplyScalar(.3).add(glow.copy(m.projector.emissive).multiplyScalar(a)));
    fill(split,tint.count,color.copy(m.fogLamp.color).multiplyScalar(.3).add(glow.copy(m.fogLamp.emissive).multiplyScalar(b)));
    tint.needsUpdate=true;
  }
  show();
  return show;
}
