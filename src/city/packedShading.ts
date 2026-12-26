import { buildNow } from "./entry";
import { BufferAttribute, InstancedBufferAttribute, Mesh, StaticDrawUsage, type BufferGeometry, type Object3D } from "three";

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
  const indices:Pool = new Map(), positions:Pool = new Map(), normals:Pool = new Map();
  for (const geometry of seen) {
    const index = geometry.index;
    if (index && index.usage === StaticDrawUsage && index.itemSize === 1 && !index.normalized &&
        (index.array instanceof Uint16Array || index.array instanceof Uint32Array)) {
      geometry.setIndex(share(index, indices));
    }
    const position = geometry.attributes.position;
    if (position instanceof BufferAttribute && !(position instanceof InstancedBufferAttribute) &&
        position.usage === StaticDrawUsage && position.itemSize === 3 && !position.normalized &&
        !position.name && position.array instanceof Float32Array) {
      geometry.setAttribute("position", share(position, positions));
    }
    pack(geometry, "normal", normals);
    // Parking lamps update individual colors even when their initial paint matches.
    pack(geometry, "color");
    yield;
  }
}

type Pool = Map<number, BufferAttribute[]>;

// Pool each type of immutable data for one city lifetime. Two meshes can
// share normals even when their positions and triangle order are different.
function share(attribute: BufferAttribute, byCount: Pool) {
  const values = attribute.array;
  const candidates = byCount.get(attribute.count);
  if (!candidates) {
    byCount.set(attribute.count, [attribute]);
    return attribute;
  }
  for (const candidate of candidates) {
    const other = candidate.array;
    if (values.constructor !== other.constructor) continue;
    let i = 0;
    while (i < values.length && Object.is(values[i], other[i])) i++;
    if (i === values.length) return candidate;
  }
  candidates.push(attribute);
  return attribute;
}

function pack(geometry: BufferGeometry, name: "normal" | "color", pool?: Pool) {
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
  const attribute = new BufferAttribute(packed, 3, true);
  geometry.setAttribute(name, pool ? share(attribute, pool) : attribute);
}
