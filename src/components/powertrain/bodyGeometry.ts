import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type Point = [number, number, number];

export function box(parent: T.Object3D, material: T.Material, center: Point, size: Point, radius = 0) {
  const mesh = new T.Mesh(radius
    ? new RoundedBoxGeometry(...size, 2, radius)
    : new T.BoxGeometry(...size), material);
  mesh.position.set(...center);
  parent.add(mesh);
  return mesh;
}

// Successive cross-sections share vertices so highlights flow over the stamping.
export function surface(group: T.Group, material: T.Material, rows: Point[][]) {
  const geometry = new T.BufferGeometry();
  const count = rows[0].length;
  const indices: number[] = [];
  for (let j = 1; j < rows.length; j++) {
    for (let i = 1; i < count; i++) {
      const k = j * count + i;
      indices.push(k - count - 1, k - 1, k, k - count - 1, k, k - count);
    }
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(rows.flat(2), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const panel = new T.Mesh(geometry, material);
  group.add(panel);
  return panel;
}

export function line(group: T.Group, mat: T.Material, points: Point[], radius: number) {
  const path = new T.CurvePath<T.Vector3>();
  for (let i = 1; i < points.length; i++) {
    path.add(new T.LineCurve3(new T.Vector3(...points[i - 1]), new T.Vector3(...points[i])));
  }
  const tube = new T.TubeGeometry(path, Math.max(12, points.length * 3), radius, 6);
  group.add(new T.Mesh(tube, mat));
}

export function samples<T>(start: number, end: number, spans: number, map: (x: number) => T) {
  return Array.from({ length: spans + 1 }, (_, i) => map(start + (end - start) * i / spans));
}
