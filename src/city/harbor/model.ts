import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type V = [number,number,number];

// Build each moving object once, baking its small parts and paint into a
// single geometry. Instance transforms then move boats, birds, and gondolas.
export function model() {
  const pieces:T.BufferGeometry[]=[];
  let vertices=0;
  function add(geometry:T.BufferGeometry,paint:string,at:V,rotation?:T.Quaternion) {
    const g=geometry.index ? geometry.toNonIndexed():geometry;
    g.deleteAttribute("uv");
    if (!g.attributes.normal) g.computeVertexNormals();
    if (rotation) g.applyQuaternion(rotation);
    g.translate(...at);
    const color=new T.Color(paint);
    const count=g.attributes.position.count;
    const rgb=new Float32Array(count*3);
    for (let i=0;i<count;i++) color.toArray(rgb,i*3);
    g.setAttribute("color",new T.BufferAttribute(rgb,3));
    pieces.push(g);
    vertices+=count;
  }
  function box(paint:string,at:V,l:number,h:number,w:number) {
    add(new T.BoxGeometry(l,h,w),paint,at);
  }
  function span(paint:string,a:V,b:V,width:number) {
    const diff=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const at=diff.clone().multiplyScalar(.5).add(new T.Vector3().fromArray(a));
    const shape=new T.BoxGeometry(width,diff.length(),width);
    add(shape,paint,at.toArray(),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize()));
  }
  function faces(paint:string,points:V[]) {
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points.flat(),3));
    add(g,paint,[0,0,0]);
  }
  function finish() {
    const combined=mergeGeometries(pieces);
    pieces.length=0;
    vertices=0;
    return combined;
  }
  return { add, box, span, faces, finish, get vertices(){return vertices;} };
}

export function instances(parent:T.Object3D,geometry:T.BufferGeometry,n:number,material:T.Material) {
  const mesh=new T.InstancedMesh(geometry,material,n);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(mesh);
  return mesh;
}
