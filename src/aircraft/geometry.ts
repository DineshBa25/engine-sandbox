import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type Point = [number, number, number];
export const paint = (color: string, metalness = 0.1, roughness = 0.38) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide });

export function mesh(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: Point = [0, 0, 0]) {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(...at);
  parent.add(obj);
  return obj;
}

// Only immutable vertex buffers belong to the assembly. Every placement
// gets its own mesh, material choice and transform. Keep this map local so
// a second aircraft never reuses geometry owned by a disposed renderer.
export function sharedShapes() {
  const geometries = new Map<string, T.BufferGeometry>();
  function geometry(key:string, build:()=>T.BufferGeometry) {
    let shape = geometries.get(key);
    if (!shape) {
      shape = build();
      geometries.set(key, shape);
    }
    return shape;
  }
  function box(parent: T.Object3D, material: T.Material, at: Point, size: Point, rounding = 0) {
    const shape = geometry(`box:${size}:${rounding}`, () => rounding
      ? new RoundedBoxGeometry(...size, 2, rounding) : new T.BoxGeometry(...size));
    return mesh(parent, shape, material, at);
  }
  function oval(parent: T.Object3D, material: T.Material, at: Point, radii: Point) {
    const sphere = geometry("sphere", () => new T.SphereGeometry(1, 28, 16));
    const obj = mesh(parent, sphere, material, at);
    obj.scale.set(...radii);
    return obj;
  }
  function rod(parent: T.Object3D, material: T.Material, a: Point, b: Point, radius: number) {
    const start = new T.Vector3(...a);
    const delta = new T.Vector3(...b).sub(start);
    const length = delta.length();
    const cylinder = geometry(`rod:${radius}:${length}`, () => new T.CylinderGeometry(radius, radius, length, 16));
    const obj = mesh(parent, cylinder, material);
    obj.position.copy(start).addScaledVector(delta, 0.5);
    obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
    return obj;
  }
  return { box, oval, rod };
}

export type Shapes = ReturnType<typeof sharedShapes>;

function drawingSurface(width:number,height:number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function configureCanvas<TMap extends T.Texture>(map:TMap) {
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// A regular Texture starts at version zero, so the opening view skips
// its upload until the painter marks the completed canvas ready.
export function pendingCanvasMap() {
  return configureCanvas(new T.Texture(drawingSurface(1,1)));
}

export function canvasMap(width:number,height:number,draw:(ctx:CanvasRenderingContext2D)=>void) {
  const canvas=drawingSurface(width,height);
  draw(canvas.getContext("2d")!);
  return configureCanvas(new T.CanvasTexture(canvas));
}

/** Keep the canvas local until every layer is painted. An interrupted
 * builder never exposes a half-painted texture to the renderer. */
export function* buildCanvasMap(width:number,height:number,draw:(ctx:CanvasRenderingContext2D)=>Generator<void>) {
  const canvas=drawingSurface(width,height);
  yield* draw(canvas.getContext("2d")!);
  return configureCanvas(new T.CanvasTexture(canvas));
}

// Stitch successive cross sections. Duplicate the seam to keep the texture
// coordinates independent on each side of the airframe.
// A mirrored section needs opposite winding. Retain its original diagonal
// and vertex order for attachment coordinates, openings and texture seams.
export function loft(rows: Point[][], uv?: (point: Point) => [number, number], flip=false) {
  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const width = rows[0].length;
  rows.forEach((row, i) => row.forEach((p, j) => {
    positions.push(...p);
    if (uv) uvs.push(...uv(p));
    if (!i || !j) return;
    const k = i * width + j;
    if (flip) indices.push(k - width - 1, k, k - width, k - width - 1, k - 1, k);
    else indices.push(k - width - 1, k - width, k, k - width - 1, k, k - 1);
  }));
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  if (uv) geo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
