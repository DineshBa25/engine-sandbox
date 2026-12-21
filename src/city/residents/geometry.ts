import * as T from "three";
import type { City } from "../scenery";
import { canopy } from "../weather/umbrellas";

type Ring=[height:number,depth:number,halfWidth:number,forward:number];

// A closed ring loft, facing +X. The cheeks, chin, shoulders and hem have
// actual profiles, but each part can still be drawn in a single instance.
function loft(rings:Ring[],sides=12) {
  const points:number[]=[],indices:number[]=[];
  for(const [j,[y,rx,rz,x]] of rings.entries()) {
    for(let i=0;i<sides;i++) {
      const a=i*2*Math.PI/sides;
      points.push(x+rx*Math.cos(a),y,rz*Math.sin(a));
      const k=j*sides+i, next=j*sides+(i+1)%sides;
      if(j) indices.push(k-sides,k,next,next,next-sides,k-sides);
    }
  }
  const last=(rings.length-1)*sides;
  for(let i=1;i<sides-1;i++) indices.push(0,i,i+1,last,last+i+1,last+i);
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(points,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

const coat:Ring[]=[
  [-.046,.124,.168,.004],[-.027,.143,.196,.002],[.034,.146,.197,0],
  [.17,.129,.17,.004],[.335,.14,.188,.007],[.437,.124,.215,0],
  [.49,.097,.199,-.004],[.521,.089,.136,-.012],[.54,.071,.082,-.009],
];
const face:Ring[]=[
  [-.14,.049,.048,.053],[-.12,.081,.073,.033],[-.066,.105,.094,.015],
  [-.025,.116,.106,.012],[.009,.114,.104,.01],[.046,.118,.105,.01],
  [.085,.106,.099,.001],[.116,.088,.082,-.003],[.138,.058,.061,-.006],[.151,.023,.028,-.008],
];

export function characters({world,shade}:City,interior=false) {
  const material=new T.MeshLambertMaterial();
  if(interior){
    material.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>",
        "#include <color_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.82,.51,.33);");
    };
  } else shade.receive(material,.64);
  const palette=new Map<string,T.Color>();
  const root=new T.Matrix4(), matrix=new T.Matrix4();
  const v=new T.Vector3(), direction=new T.Vector3(), up=new T.Vector3(0,1,0);
  const rotation=new T.Quaternion(), scale=new T.Vector3();
  const batches:T.InstancedMesh[]=[];
  function batch(name:string,geometry:T.BufferGeometry,count:number,finish:T.Material=material) {
    const m=new T.InstancedMesh(geometry,finish,interior ? Math.min(360,count):count);
    m.name=name;
    m.frustumCulled=false;
    m.count=0;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    world.add(m);
    batches.push(m);
    return m;
  }
  const box=batch("Clothing details",new T.BoxGeometry(),2600);
  const ball=batch("Accessories",new T.DodecahedronGeometry(.5),3400);
  const tube=batch("Joints",new T.CylinderGeometry(.446,.5,1,8),4000);
  const head=batch("Faces",loft(face,16),360);
  const torso=batch("Jackets",loft(coat),360);
  const band=batch("Knitted stripes",loft([[0,.144,.194,.007],[.017,.144,.194,.007]]),360);
  const fabric=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  if(!interior)shade.receive(fabric);
  const umbrellas=batch("Pedestrian umbrellas",canopy(),240,fabric);
  const shadows=batch("Footprints",new T.CircleGeometry(.5,10).rotateX(-Math.PI/2),450,
    new T.MeshBasicMaterial({transparent:true,opacity:.29,depthWrite:false}));
  function push(m:T.InstancedMesh,c:string) {
    if (m.count===m.instanceMatrix.count) return;
    matrix.premultiply(root);
    m.setMatrixAt(m.count,matrix);
    let color=palette.get(c);
    if(!color) {
      color=new T.Color(c);
      palette.set(c,color);
    }
    m.setColorAt(m.count++,color);
  }
  function part(m:T.InstancedMesh,c:string,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0) {
    if(tilt) matrix.makeRotationZ(tilt).scale(scale.set(w,h,d));
    else matrix.makeScale(w,h,d);
    matrix.setPosition(x,y,z);
    push(m,c);
  }
  function limb(c:string,x:number,y:number,z:number,u:number,b:number,w:number,r:number) {
    direction.set(u-x,b-y,w-z);
    const length=direction.length();
    rotation.setFromUnitVectors(up,direction.normalize());
    matrix.compose(v.set((x+u)/2,(y+b)/2,(z+w)/2),rotation,scale.set(r,length+.005,r));
    push(tube,c);
  }
  function begin() { for(const m of batches) m.count=0; }
  function finish() {
    for(const m of batches) {
      m.visible=m.count>0;
      if(!m.visible) continue;
      for(const a of [m.instanceMatrix,m.instanceColor!]) {
        a.setUsage(T.DynamicDrawUsage);
        a.clearUpdateRanges();
        a.addUpdateRange(0,a.itemSize*m.count);
        a.needsUpdate=true;
      }
    }
  }
  function anchor(x:number,y:number,z:number,yaw:number,size:number) {
    root.makeRotationY(-yaw).scale(scale.set(size,size,size)).setPosition(x,y,z);
  }
  return {box,ball,tube,head,torso,band,umbrellas,shadows,anchor,root,part,limb,batch,begin,finish};
}
export type Characters=ReturnType<typeof characters>;
