import { buildNow } from "./entry";
import { BufferAttribute, Mesh, StaticDrawUsage, type BufferGeometry, type Object3D } from "three";

/** Finish city meshes before their first upload. WebGL normalizes the packed
 * lighting and paint. Positions, UVs and custom shader inputs stay intact. */
export const packCityShading=buildNow(buildPackCityShading);

export function* buildPackCityShading(world: Object3D) {
  const seen = new Set<BufferGeometry>();
  world.traverse(object => {
    if (!(object instanceof Mesh)) return;
    const geometry: BufferGeometry = object.geometry;
    seen.add(geometry);
  });
  const indices = new Map<number, BufferAttribute[]>();
  for(const geometry of seen) {
    shareStaticIndex(geometry, indices);
    pack(geometry, "normal");
    pack(geometry, "color");
    yield;
  }
}

// Repeated floor plans and stretches of highway have different vertices
// but often the same triangle order. Share only within one city lifetime.
// Room visibility rewrites its dynamic indices and must keep its own buffer.
function shareStaticIndex(geometry: BufferGeometry, byCount: Map<number, BufferAttribute[]>) {
  const index = geometry.index;
  if (!index || index.usage !== StaticDrawUsage || index.itemSize !== 1 || index.normalized) return;
  const values = index.array;
  if (!(values instanceof Uint16Array || values instanceof Uint32Array)) return;

  const candidates = byCount.get(index.count);
  if (!candidates) {
    byCount.set(index.count, [index]);
    return;
  }
  for (const candidate of candidates) {
    const other = candidate.array;
    if (values.constructor !== other.constructor) continue;
    let i = 0;
    while (i < values.length && values[i] === other[i]) i++;
    if (i === values.length) {
      geometry.setIndex(candidate);
      return;
    }
  }
  candidates.push(index);
}

function pack(geometry: BufferGeometry, name: "normal" | "color") {
  const source = geometry.attributes[name];
  if (!(source instanceof BufferAttribute) || source.itemSize !== 3 ||
      source.usage !== StaticDrawUsage || source.normalized || !(source.array instanceof Float32Array)) return;

  const signed = name === "normal";
  const values = source.array;
  const packed = signed ? new Int16Array(values.length) : new Uint16Array(values.length);
  const min = signed ? -1 : 0;
  const scale = signed ? 32767 : 65535;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    // Some terrain colors intentionally exceed 1. Never clip those highlights.
    if (!(v >= min && v <= 1)) return;
    packed[i] = Math.round(v * scale);
  }
  geometry.setAttribute(name, new BufferAttribute(packed, 3, true));
}
