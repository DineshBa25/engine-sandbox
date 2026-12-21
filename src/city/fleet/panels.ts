import * as T from "three";
export type P=[number,number,number];
export type M=T.MeshStandardMaterial|T.MeshBasicMaterial;
export const circle = (n:number,at:(c:number,s:number)=>P) => Array.from({length:n},(_,i) =>
  at(Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n)));

// Accumulate directly into indexed material batches. Only the painted skin
// shares normals across panel boundaries; trim has its own hard cut edges.
export function panels() {
  const parts = new Map<M,{points:number[]; faces:number[]; weld:Map<string,number>}>();
  let bilateral = true;
  function surface(m:M,rows:P[][],closed=false,cap=false) {
    let part = parts.get(m);
    if (!part) parts.set(m,part={points:[],faces:[],weld:new Map()});
    const {points,faces,weld}=part;
    const n=rows[0].length;
    for (const sign of bilateral ? [1,-1] : [1]) {
      const ids:number[]=[];
      for (const row of rows) for (const [x,y,z] of row) {
        const key=m.name==="paint" ? [x,y,sign*z].map(v=>Math.round(1e6*v)).join("/") : "";
        let id=key ? weld.get(key) : undefined;
        if (id===undefined) {
          id=points.length/3;
          points.push(x,y,sign*z);
          if (key) weld.set(key,id);
        }
        ids.push(id);
      }
      function triangle(i:number,j:number,k:number) {
        const a=ids[i],b=ids[j],c=ids[k];
        if (a===b || b===c || c===a) return;
        if (sign===1) faces.push(a,b,c);
        else faces.push(a,c,b);
      }
      if (cap) for (let i=2;i<n;i++) triangle(0,i-1,i);
      for (let j=0;j<rows.length-1;j++) for (let i=0;i<(closed ? n : n-1);i++) {
        const a=j*n+i, b=j*n+(i+1)%n;
        triangle(a,b,a+n);
        triangle(b,b+n,a+n);
      }
    }
  }
  const face=(m:M,outline:P[])=>surface(m,[outline],false,true);
  function solid(m:M,sections:P[][]) {
    surface(m,sections,true);
    face(m,sections[0].slice().reverse());
    face(m,sections[sections.length-1]);
  }
  function box(m:M,x:number,y:number,z:number,l:number,h:number,w:number) {
    const row=(v:number):P[]=>[[x-l/2,v,z-w/2],[x-l/2,v,z+w/2],[x+l/2,v,z+w/2],[x+l/2,v,z-w/2]];
    const a=row(y-h/2), b=row(y+h/2);
    face(m,a.slice().reverse());
    face(m,b);
    for (let i=0;i<4;i++) surface(m,[[a[i],a[(i+1)%4]],[b[i],b[(i+1)%4]]]);
  }
  function rod(m:M,a:P,b:P,r:number,end=r,n=6) {
    const d=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const axis=Math.abs(d.y)>.9 ? new T.Vector3(0,0,1) : new T.Vector3(0,1,0);
    const u=axis.cross(d).normalize();
    const v=d.clone().cross(u);
    const ring=(p:P,k:number)=>circle(n,(c,s)=>new T.Vector3(...p).addScaledVector(u,k*c).addScaledVector(v,k*s).toArray());
    solid(m,[ring(a,r),ring(b,end)]);
  }
  function build(parent:T.Group) {
    for (const [material,{points,faces}] of parts) {
      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
      geo.setIndex(faces);
      geo.computeVertexNormals();
      parent.add(new T.Mesh(geo,material));
    }
  }
  // Panels meeting on a crease share coordinates, not lighting normals.
  function crease(m:M) { parts.get(m)?.weld.clear(); }
  return {surface,face,solid,box,rod,build,crease,single:()=>{bilateral=false;}};
}
