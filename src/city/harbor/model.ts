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

// Consecutive axis-aligned blocks can go straight into one set of buffers.
// Each record stores dimensions, translation and linear RGB. Rotated spans
// and parts with custom vertices still follow Three's normal transform path.
const stride=9;
function blockRun(records:number[]) {
  unit??=new T.BoxGeometry();
  const corners=unit.attributes.position;
  const normals=unit.attributes.normal.array;
  const winding=unit.index!.array;
  const count=records.length/stride;
  const vertices=count*corners.count;
  const positions=new Float32Array(vertices*3);
  const normal=new Float32Array(vertices*3);
  const color=new Float32Array(vertices*3);
  const Index=vertices<65535 ? Uint16Array:Uint32Array;
  const indices=new Index(count*winding.length);
  for(let i=0;i<count;i++) {
    const offset=i*stride, start=i*corners.count;
    normal.set(normals,start*3);
    for(let j=0;j<winding.length;j++)indices[i*winding.length+j]=start+winding[j];
    for(let j=0;j<corners.array.length;j+=3) {
      const k=start*3+j;
      // A BoxGeometry rounds each corner to float32 before translation.
      positions[k]=Math.fround(corners.array[j]*records[offset])+records[offset+3];
      positions[k+1]=Math.fround(corners.array[j+1]*records[offset+1])+records[offset+4];
      positions[k+2]=Math.fround(corners.array[j+2]*records[offset+2])+records[offset+5];
      color[k]=records[offset+6];
      color[k+1]=records[offset+7];
      color[k+2]=records[offset+8];
    }
  }
  return new T.BufferGeometry().setIndex(new T.BufferAttribute(indices,1))
    .setAttribute("position",new T.BufferAttribute(positions,3))
    .setAttribute("normal",new T.BufferAttribute(normal,3))
    .setAttribute("color",new T.BufferAttribute(color,3));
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
  const boxes:number[]=[];
  function flushBoxes() {
    if(!boxes.length)return;
    pieces.push(blockRun(boxes));
    boxes.length=0;
  }
  function add(geometry:T.BufferGeometry,paint:string,at:V,rotation?:T.Quaternion) {
    // Callers can reuse the same part with different paint and placement.
    // Without authored normals each triangle needs its own flat normal.
    const g=geometry.index && !geometry.attributes.normal
      ? geometry.toNonIndexed() : new T.BufferGeometry().copy(geometry);
    append(g,paint,at,rotation);
  }
  // Parts created here belong to the builder and can be baked in place.
  function append(g:T.BufferGeometry,paint:string,at:V,rotation?:T.Quaternion) {
    flushBoxes();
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
    if(!(l>0 && h>0 && w>0))return append(block(l,h,w),paint,at);
    const c=new T.Color(paint);
    boxes.push(l,h,w,at[0],at[1],at[2],c.r,c.g,c.b);
    vertices+=24;
  }
  function span(paint:string,a:V,b:V,width:number) {
    const diff=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const at=diff.clone().multiplyScalar(.5).add(new T.Vector3().fromArray(a));
    const shape=block(width,diff.length(),width);
    append(shape,paint,at.toArray(),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize()));
  }
  function faces(paint:string,points:V[]) {
    const g=new T.BufferGeometry();
    const positions=new Float32Array(points.length*3);
    for(let i=0;i<points.length;i++)positions.set(points[i],i*3);
    g.setAttribute("position",new T.BufferAttribute(positions,3));
    append(g,paint,[0,0,0]);
  }
  function finish() {
    flushBoxes();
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
