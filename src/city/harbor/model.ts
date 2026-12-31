import * as T from "three";

type V = [number,number,number];

// Painted blocks have the same 24 corners, face normals and triangle order.
// Copy only the attributes that placement can mutate. The winding is shared
// until join writes the finished object's own index buffer.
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

// A placed part owns its arrays. Consecutive axis-aligned boxes only need
// their dimensions, translation and linear RGB until the final write.
type Part = {position:T.TypedArray; normal:T.TypedArray; index:T.TypedArray|null; paint:T.Color};
const stride=9;
// Consecutive flat faces can share one normal calculation even when their
// paint changes. Each color record stores the end vertex and its linear RGB.
type Faces={triangles:number[];colors:number[]};
type Piece=Part | {boxes:number[]} | Faces;

// A cylinder cap uses a separate center for each triangle so its UVs
// can differ. Painted parts have no UVs. Only fold adjacent indexed
// vertices with the same position and normal, preserving creases.
function sameXYZ(a:T.TypedArray,i:number,j:number) {
  return Object.is(a[i],a[j]) && Object.is(a[i+1],a[j+1]) && Object.is(a[i+2],a[j+2]);
}

function foldRuns(part:Part) {
  const {position,normal,index}=part;
  if (!index) return;
  let count=0;
  let remap:Uint32Array|undefined;
  for(let i=0;i<position.length;i+=3) {
    const dest=count*3;
    if(dest && sameXYZ(position,i,dest-3) && sameXYZ(normal,i,dest-3)) {
      if(!remap) {
        remap=new Uint32Array(position.length/3);
        for(let j=0;j<count;j++)remap[j]=j;
      }
    } else {
      if(i!==dest) {
        position.copyWithin(dest,i,i+3);
        normal.copyWithin(dest,i,i+3);
      }
      count++;
    }
    if(remap)remap[i/3]=count-1;
  }
  if(!remap)return;
  part.position=position.subarray(0,count*3);
  part.normal=normal.subarray(0,count*3);
  part.index=index.slice();
  for(let i=0;i<index.length;i++)part.index[i]=remap[index[i]];
}

function join(pieces:Piece[],vertices:number,indexCount:number) {
  const position=new Float32Array(vertices*3);
  const normal=new Float32Array(vertices*3);
  const color=new Float32Array(vertices*3);
  const Index=vertices<65535 ? Uint16Array:Uint32Array;
  const indices=indexCount ? new Index(indexCount) : null;
  let vertex=0,at=0;
  for(const part of pieces) {
    if("boxes" in part) {
      unit??=new T.BoxGeometry();
      const corners=unit.attributes.position, normals=unit.attributes.normal.array;
      const winding=unit.index!.array, records=part.boxes;
      for(let i=0;i<records.length;i+=stride) {
        normal.set(normals,vertex*3);
        for(let j=0;j<winding.length;j++)indices![at++]=vertex+winding[j];
        for(let j=0;j<corners.array.length;j+=3) {
          const k=vertex*3+j;
          // BoxGeometry rounds each corner to float32 before translation.
          position[k]=Math.fround(corners.array[j]*records[i])+records[i+3];
          position[k+1]=Math.fround(corners.array[j+1]*records[i+1])+records[i+4];
          position[k+2]=Math.fround(corners.array[j+2]*records[i+2])+records[i+5];
          color[k]=records[i+6];
          color[k+1]=records[i+7];
          color[k+2]=records[i+8];
        }
        vertex+=corners.count;
      }
      continue;
    }
    if("triangles" in part) {
      const {triangles,colors}=part;
      const start=vertex*3,end=start+triangles.length;
      position.set(triangles,start);
      // Work directly in the final buffers. Preserve Three's float32
      // rounding and normal normalization from the old placement step.
      const g=new T.BufferGeometry()
        .setAttribute("position",new T.BufferAttribute(position.subarray(start,end),3))
        .setAttribute("normal",new T.BufferAttribute(normal.subarray(start,end),3));
      g.computeVertexNormals();
      g.translate(0,0,0);
      let k=start;
      for(let i=0;i<colors.length;i+=4) {
        const stop=start+3*colors[i];
        while(k<stop) {
          color[k++]=colors[i+1];
          color[k++]=colors[i+2];
          color[k++]=colors[i+3];
        }
      }
      if(indices)for(let i=vertex;i<end/3;i++)indices[at++]=i;
      vertex=end/3;
      continue;
    }
    const count=part.position.length/3;
    position.set(part.position,vertex*3);
    normal.set(part.normal,vertex*3);
    const {r,g,b}=part.paint;
    for(let i=vertex*3;i<(vertex+count)*3;i+=3) {
      color[i]=r;
      color[i+1]=g;
      color[i+2]=b;
    }
    if(indices) {
      const source=part.index;
      if(source) {
        for(let i=0;i<source.length;i++)indices[at++]=vertex+source[i];
      } else {
        for(let i=0;i<count;i++)indices[at++]=vertex+i;
      }
    }
    vertex+=count;
  }
  const result=new T.BufferGeometry()
    .setAttribute("position",new T.BufferAttribute(position,3))
    .setAttribute("normal",new T.BufferAttribute(normal,3))
    .setAttribute("color",new T.BufferAttribute(color,3));
  if(indices)result.setIndex(new T.BufferAttribute(indices,1));
  return result;
}

// Skip UVs and metadata that paint replaces. Snapshot all three components
// immediately, including normalized or interleaved source attributes.
function packedXYZ(source:T.BufferAttribute|T.InterleavedBufferAttribute) {
  return source instanceof T.BufferAttribute && source.array instanceof Float32Array &&
    source.itemSize===3 && !source.normalized;
}
function xyz(source:T.BufferAttribute|T.InterleavedBufferAttribute) {
  if(packedXYZ(source))return new T.BufferAttribute(source.array.slice(),3);
  const result=new T.BufferAttribute(new Float32Array(source.count*3),3);
  for(let i=0;i<source.count;i++)result.setXYZ(i,source.getX(i),source.getY(i),source.getZ(i));
  return result;
}

// Build each moving object once, baking its small parts and paint into a
// single geometry. Instance transforms then move boats, birds, and gondolas.
export function model() {
  const pieces:Piece[]=[];
  let vertices=0,indexCount=0,indexed=false;
  let boxes:number[]|undefined;
  function add(geometry:T.BufferGeometry,paint:string,at:V,rotation?:T.Quaternion) {
    if(geometry.index && !geometry.attributes.normal) {
      // Expand the triangles before computing a separate normal for each face.
      return append(geometry.toNonIndexed(),paint,at,rotation);
    }
    const {position,normal}=geometry.attributes;
    const g=new T.BufferGeometry().setAttribute("position",xyz(position));
    if(normal)g.setAttribute("normal",xyz(normal));
    if(geometry.index)g.setIndex(new T.BufferAttribute(geometry.index.array.slice(),1));
    append(g,paint,at,rotation);
  }
  // Transfer a freshly constructed part. Placement mutates its arrays and
  // holds them until finish(). Reusable templates must go through add().
  function addOwned(g:T.BufferGeometry,paint:string,at:V,rotation?:T.Quaternion) {
    const {position,normal}=g.attributes;
    if(!packedXYZ(position) || !packedXYZ(normal))return add(g,paint,at,rotation);
    append(g,paint,at,rotation);
  }
  function append(g:T.BufferGeometry,paint:string,at:V,rotation?:T.Quaternion) {
    boxes=undefined;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (rotation) g.applyQuaternion(rotation);
    g.translate(...at);
    const {position,normal}=g.attributes;
    const part={position:position.array,normal:normal.array,index:g.index?.array??null,paint:new T.Color(paint)};
    foldRuns(part);
    pieces.push(part);
    vertices+=part.position.length/3;
    indexed ||= !!g.index;
    indexCount+=g.index?.count ?? position.count;
  }
  function box(paint:string,at:V,l:number,h:number,w:number) {
    if(!(l>0 && h>0 && w>0))return append(block(l,h,w),paint,at);
    const c=new T.Color(paint);
    if(!boxes) {
      boxes=[];
      pieces.push({boxes});
    }
    boxes.push(l,h,w,at[0],at[1],at[2],c.r,c.g,c.b);
    vertices+=24;
    indexed=true;
    indexCount+=36;
  }
  function span(paint:string,a:V,b:V,width:number) {
    const diff=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const at=diff.clone().multiplyScalar(.5).add(new T.Vector3().fromArray(a));
    const shape=block(width,diff.length(),width);
    append(shape,paint,at.toArray(),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize()));
  }
  function faces(paint:string,points:V[]) {
    boxes=undefined;
    const previous=pieces[pieces.length-1];
    const batch:Faces=previous && "triangles" in previous ? previous:{triangles:[],colors:[]};
    if(batch!==previous)pieces.push(batch);
    for(const point of points)batch.triangles.push(point[0],point[1],point[2]);
    const c=new T.Color(paint);
    batch.colors.push(batch.triangles.length/3,c.r,c.g,c.b);
    vertices+=points.length;
    indexCount+=points.length;
  }
  function finish() {
    const combined=join(pieces,vertices,indexed ? indexCount:0);
    pieces.length=0;
    vertices=indexCount=0;
    boxes=undefined;
    indexed=false;
    return combined;
  }
  return { add, addOwned, box, span, faces, finish,
    get vertices(){return vertices;}, get drawCount(){return indexCount;} };
}

export function instances(parent:T.Object3D,geometry:T.BufferGeometry,n:number,material:T.Material) {
  const mesh=new T.InstancedMesh(geometry,material,n);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(mesh);
  return mesh;
}

// Moving fleets pack just the objects needed by the current camera and
// mirrors into a prefix of the original buffer. Never resize it on a pan.
export function submit(mesh:T.InstancedMesh,count:number) {
  mesh.visible=count>0;
  mesh.count=count;
  if(!count)return;
  const attr=mesh.instanceMatrix;
  attr.clearUpdateRanges();
  attr.addUpdateRange(0,count*16);
  attr.needsUpdate=true;
}
