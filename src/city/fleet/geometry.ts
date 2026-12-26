import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Preserve the source triangle order and split normals. Flat faces with
// no normals still need three independent vertices before lighting.
export function copyPart(source:T.BufferGeometry) {
  const {position,normal}=source.attributes;
  if (source.index && !normal) {
    const flat=source.toNonIndexed();
    for (const attr of Object.keys(flat.attributes)) if (attr!=="position") flat.deleteAttribute(attr);
    return flat;
  }
  const part=new T.BufferGeometry().setIndex(source.index);
  part.setAttribute("position",position.clone());
  if (normal) part.setAttribute("normal",normal.clone());
  return part;
}

// Some batches mix indexed coachwork with unindexed trim. Write one
// offset index for the whole batch, including consecutive trim vertices.
// Only the temporary copies from copyPart lose their individual indices.
export function mergeParts(parts:T.BufferGeometry[]) {
  if (!parts.some(p=>p.index)) return mergeGeometries(parts);
  let vertices=0, elements=0;
  for (const part of parts) {
    vertices+=part.attributes.position.count;
    elements+=part.index?.count ?? part.attributes.position.count;
  }
  const index=vertices>65535 ? new Uint32Array(elements) : new Uint16Array(elements);
  let start=0, offset=0;
  for (const part of parts) {
    const count=part.attributes.position.count;
    if (part.index) {
      const source=part.index;
      for (let i=0;i<source.count;i++) index[offset++]=start+source.getX(i);
      part.setIndex(null);
    } else {
      for (let i=0;i<count;i++) index[offset++]=start+i;
    }
    start+=count;
  }
  return mergeGeometries(parts).setIndex(new T.BufferAttribute(index,1));
}
