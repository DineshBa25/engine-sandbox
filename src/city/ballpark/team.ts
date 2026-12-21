import * as T from "three";
import { kits, pitch, play, type Match } from "./shootout";

const white="#fbf4dc", coal="#162737", yellow="#ffbc1f";
const skin=["#d29263","#f6c9a3","#734032","#ac654d"];

// Joint positions are in pitch metres. Batch all kits, cleats and faces by
// shape rather than making a hierarchy of draw calls for every substitute.
export function players(root:T.Group) {
  const matte=new T.MeshLambertMaterial();
  function batch(g:T.BufferGeometry,count:number,m:T.Material=matte) {
    const batch=new T.InstancedMesh(g,m,count);
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.frustumCulled=false;
    root.add(batch);
    return batch;
  }
  const ball=batch(new T.DodecahedronGeometry(.5),220);
  const jersey=batch(new T.BoxGeometry(),260);
  const legs=batch(new T.CylinderGeometry(.48,.5,1,9),340);
  const shadows=batch(new T.CircleGeometry(.5,16).rotateX(-Math.PI/2),32,
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.34}));
  const meshes=[ball,jersey,legs,shadows];
  const frame=new T.Matrix4(),matrix=new T.Matrix4(),tint=new T.Color();
  const axis=new T.Vector3(), up=new T.Vector3(0,1,0);
  const vector=new T.Vector3(), dims=new T.Vector3(), rotation=new T.Quaternion();
  function emit(m:T.InstancedMesh,color:string) {
    m.setMatrixAt(m.count,matrix.premultiply(frame));
    m.setColorAt(m.count++,tint.set(color));
  }
  function part(m:T.InstancedMesh,color:string,x:number,y:number,z:number,w:number,h:number,d:number) {
    matrix.makeScale(w,h,d).setPosition(x,y,z);
    emit(m,color);
  }
  function limb(color:string,x:number,y:number,z:number,a:number,b:number,c:number,r:number) {
    axis.set(a-x,b-y,c-z);
    const length=axis.length();
    rotation.setFromUnitVectors(up,axis.normalize());
    matrix.compose(vector.set((x+a)/2,(y+b)/2,(z+c)/2),rotation,dims.set(r,length+.04,r));
    emit(legs,color);
  }
  function shadow(x:number,z:number,w:number,d:number) {
    frame.identity();
    part(shadows,"#142832",x,pitch.y+.015,z,w,1,d);
  }

  const football=new T.Mesh(new T.IcosahedronGeometry(.113,2),new T.MeshStandardMaterial({color:white}));
  football.name="Match ball";
  root.add(football);
  const patches=new T.InstancedMesh(new T.CircleGeometry(.035,5),new T.MeshLambertMaterial({color:coal}),12);
  const vertices=new T.IcosahedronGeometry(1).attributes.position;
  const polygon=new T.Object3D();
  const used=new Set<string>();
  for(let i=0;i<vertices.count;i++) {
    axis.fromBufferAttribute(vertices,i);
    const key=axis.toArray().join(",");
    if(used.has(key)) continue;
    polygon.position.copy(axis).multiplyScalar(.1119);
    polygon.lookAt(axis);
    polygon.updateMatrix();
    patches.setMatrixAt(used.size,polygon.matrix);
    used.add(key);
  }
  football.add(patches);

  return (time:number,m:Match)=>{
    for(const mesh of meshes) mesh.count=0;
    const action=play(m);
    const {shooter,keeper,ball:b}=action;
    football.position.set(b.x,b.y,b.z);
    football.rotation.z=-Math.max(0,Math.min(m.elapsed,1.24))*19;
    shadow(b.x,b.z,.32,.26);
    for(let i=0;i<22;i++) {
      const shooting=i===0,keeping=i===1;
      const team=i<2 ? Number(keeping===m.home):i%2;
      const id=i<2 ? m.index+Number(keeping)*3:i;
      const shirt=keeping ? yellow : kits[team], pants=team || keeping ? coal:white, face=skin[id%4];
      const x=shooting ? shooter.x : keeping ? keeper.x : 2.4-Math.floor((i-2)/2)*1.29;
      const z=shooting ? shooter.z : keeping ? keeper.z : (team ? -4:4)+Math.sin(i)*.51;
      const cheering=shooting ? m.result && m.goal : !keeping && m.result && m.cheer===(team===0);
      const wave=Math.sin(time*8+i*4);
      const lift=keeping ? keeper.lift:cheering ? .19*Math.abs(wave):0;
      const gait=shooting && shooter.running ? Math.sin(m.elapsed*13) : 0;
      shadow(x,z,.83,.73);
      frame.makeRotationY(keeping ? Math.PI:shooting ? 0:Math.atan2(z,x-48)+Math.PI)
        .setPosition(x,pitch.y+lift,z);
      const lean=keeping ? -keeper.lean:0;
      const hip=.898+.035*Math.abs(gait)-Math.abs(lean)*.34;
      const shoulder=hip+.52-.26*Math.abs(lean);
      limb(shirt,0,hip,0,0,shoulder,lean*.46,.405);
      part(ball,shirt,0,shoulder-.09,lean*.4,.39,.368,.559);
      part(jersey,pants,0,hip,0,.324,.21,.404);
      const head=shoulder+.236;
      part(ball,face,.024,head,lean*.61,.322,.393,.327);
      part(ball,coal,-.024,head+.132,lean*.61,.353,.226,.364);
      part(ball,face,.172,head-.022,lean*.61,.082,.096,.083);
      if(!keeping) {
        part(jersey,white,-.202,hip+.3,.038,.023,.209,.045);
        part(jersey,white,-.201,hip+.385,-.005,.025,.042,.122);
      }
      for(const s of [-1,1]) {
        part(ball,coal,.166,head+.021,lean*.61+.062*s,.029,.031,.033);
        const swing=shooting && s>0 ? shooter.swing:0;
        const ankle=keeping ? s*.37-lean*.39:s*.155;
        const stride=s*.313*gait+swing*.49;
        const knee=stride*.43+.072;
        const depth=hip*.51+Math.max(0,swing)*.12;
        const sole=.07+.177*Math.abs(swing)+.123*Math.max(0,-s*gait);
        limb(pants,0,hip,s*.119,knee,depth,s*.16,.193);
        limb(keeping ? yellow:shirt,knee,depth,s*.16,stride,sole,ankle,.133);
        part(jersey,coal,stride+.041,sole,ankle,.265,.128,.149);
        part(jersey,white,stride+.045,sole-.047,ankle,.271,.037,.149);
        const elbow=shoulder+(cheering ? .25:keeping ? .067:-.226);
        const reach=keeping ? .52:.31;
        const hand=keeping ? .62-(m.dive===0 ? .54*keeper.block:0):cheering ? .59:.34;
        const wrist=keeping ? keeper.gloves+(s*.13) : cheering ? shoulder+.48+.1*wave : hip+.086+.084*wave;
        const forward=keeping ? .156:cheering ? .14:.097-s*gait*.25;
        limb(shirt,0,shoulder-.035,lean*.46+s*.16,forward*.31,elbow,lean*.57+s*reach,.145);
        limb(face,forward*.31,elbow,lean*.57+s*reach,forward,wrist,lean*.69+s*hand,.108);
        const r=keeping ? .218:.138;
        part(ball,keeping ? white:face,forward,wrist,lean*.69+s*hand,r,r,r);
      }
    }
    for(const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
    }
  };
}
