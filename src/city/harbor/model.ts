import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type V = [number,number,number];

// Painted blocks have the same 24 corners, face normals and triangle order.
// Copy only the attributes that placement can mutate. The winding is shared
// until joinIndices writes the finished object's own index buffer.
let unit:T.BoxGeometry|undefined;
function block(l:number,h:number,w:number) {
  if(!(l>0 && h>0 && w>0))return new T.BoxGeometry(l,h,w);
  unit??=new T.BoxGeometry();
  const position=unit.attributes.position.clone();
  const a=position.array;
  for(let i=0;i<a.length;i+=3) {
    a[i]*=l;
    a[i+1]*=h;
    a[i+2]*=w;
  }
  return new T.BufferGeometry().setIndex(unit.index)
    .setAttribute("position",position).setAttribute("normal",unit.attributes.normal.clone());
}

// Three's mergeGeometries cannot mix indexed and unindexed parts. Write
// triangle references into one preallocated buffer and merge the attributes
// separately so we don't also allocate a large array of JS numbers.
function joinIndices(pieces:T.BufferGeometry[],vertices:number) {
  if (!pieces.some(g=>g.index)) return null;
  const count=pieces.reduce((sum,g)=>sum+(g.index?.count ?? g.attributes.position.count),0);
  const indices=vertices<65535 ? new Uint16Array(count):new Uint32Array(count);
  let at=0,offset=0;
  for(const g of pieces) {
    const n=g.attributes.position.count;
    const source=g.index?.array;
    if(source) {
      for(let i=0;i<source.length;i++)indices[at++]=offset+source[i];
      g.setIndex(null);
    } else {
      for(let i=0;i<n;i++)indices[at++]=offset+i;
    }
    offset+=n;
  }
  return new T.BufferAttribute(indices,1);
}

// Build each moving object once, baking its small parts and paint into a
// single geometry. Instance transforms then move boats, birds, and gondolas.
export function model() {
  const pieces:T.BufferGeometry[]=[];
  let vertices=0;
  function add(geometry:T.BufferGeometry,paint:string,at:V,rotation?:T.Quaternion) {
    // Callers can reuse the same part with different paint and placement.
    // Without authored normals each triangle needs its own flat normal.
    const g=geometry.index && !geometry.attributes.normal
      ? geometry.toNonIndexed() : new T.BufferGeometry().copy(geometry);
    append(g,paint,at,rotation);
  }
  // Parts created here belong to the builder and can be baked in place.
  function append(g:T.BufferGeometry,paint:string,at:V,rotation?:T.Quaternion) {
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
    append(block(l,h,w),paint,at);
  }
  function span(paint:string,a:V,b:V,width:number) {
    const diff=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const at=diff.clone().multiplyScalar(.5).add(new T.Vector3().fromArray(a));
    const shape=block(width,diff.length(),width);
    append(shape,paint,at.toArray(),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize()));
  }
  function faces(paint:string,points:V[]) {
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points.flat(),3));
    append(g,paint,[0,0,0]);
  }
  function finish() {
    const indices=joinIndices(pieces,vertices);
    const combined=mergeGeometries(pieces);
    if(indices)combined.setIndex(indices);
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
