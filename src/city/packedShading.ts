import { buildNow } from "./entry";
import { BufferAttribute, Mesh, StaticDrawUsage, type BufferGeometry, type Object3D } from "three";

/** Pack completed city meshes before their first upload. Keep positions, UVs,
 * indices and custom shader inputs in their original formats. WebGL normalizes
 * these three-component attributes before the vertex shader runs. */
export const packCityShading=buildNow(buildPackCityShading);

export function* buildPackCityShading(world: Object3D) {
  const seen = new Set<BufferGeometry>();
  world.traverse(object => {
    if (!(object instanceof Mesh)) return;
    const geometry: BufferGeometry = object.geometry;
    seen.add(geometry);
  });
  for(const geometry of seen) {
    pack(geometry, "normal");
    pack(geometry, "color");
    yield;
  }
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
