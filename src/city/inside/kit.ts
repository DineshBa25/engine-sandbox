import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

type Stamp={matrix:T.Matrix4;color:string;motion?:()=>number;axis?:T.Vector3};
type Shape="box"|"round"|"ball"|"ring"|"glass"|"lit"|"padded";
export type Kit=ReturnType<typeof kit>;

// Only occupied rooms and connected stairwells are built. Fittings share one draw
// per primitive, with transforms baked into the individual instances.
export function kit(root:T.Group) {
  const stamps=new Map<Shape,Stamp[]>();
  const frame=new T.Matrix4(),part=new T.Object3D();
  const changes:((force:boolean)=>void)[]=[];
  let motion:Stamp["motion"],axis:Stamp["axis"];
  // Tie a run of stamps to the same local sliding track. Moving these
  // instances does not require another material or draw call per window.
  function track(dx=0,dy=0,travel?:()=>number){
    motion=travel;
    axis=travel ? new T.Vector3(dx,dy,0).applyMatrix4(frame).sub(new T.Vector3().setFromMatrixPosition(frame)):undefined;
  }
  function local(x=0,z=0,yaw=0,sx=1,sz=1){
    frame.makeRotationY(yaw).scale(new T.Vector3(sx,1,sz)).setPosition(x,0,z);
  }
  function stamp(kind:Shape) {
    return (color:string,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0,ry=0)=>{
      part.position.set(x,y,z);
      part.scale.set(w,h,d);
      part.rotation.set(rx,ry,rz);
      part.updateMatrix();
      if(!stamps.has(kind))stamps.set(kind,[]);
      stamps.get(kind)!.push({color,matrix:new T.Matrix4().multiplyMatrices(frame,part.matrix),motion,axis});
    };
  }
  function attach(node:T.Object3D,x:number,y:number,z:number,yaw=0){
    node.position.set(x,y,z);
    node.rotation.y=yaw;
    node.applyMatrix4(frame);
    root.add(node);
  }
  const box=stamp("box"),lit=stamp("lit"),round=stamp("round"),ball=stamp("ball");
  // Keep furnishings beyond a closed partition at the end of each
  // instance buffer. A view from the other side can use the full batch.
  function finish(partition?:{furnish:()=>void;hidden:(camera:T.Camera)=>boolean}){
    const limits=partition && new Map([...stamps].map(([shape,batch])=>[shape,batch.length] as const));
    partition?.furnish();
    const paint=new T.MeshLambertMaterial();
    const dimmer={value:1};
    root.userData.dimmer=dimmer;
    // Warm bounce and a contact gradient keep night interiors legible
    // without changing the city's sun or allocating per-fixture lights.
    paint.onBeforeCompile=shader=>{
      shader.vertexShader="varying vec3 roomP;\n"+shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\nroomP=(instanceMatrix*vec4(transformed,1.)).xyz;");
      shader.uniforms.dimmer=dimmer;
      shader.fragmentShader="varying vec3 roomP;uniform float dimmer;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
        float pool=0.5+0.5*cos(roomP.z*1.64);
        vec3 bounce=vec3(.52,.43,.34)+vec3(.27,.18,.09)*pool/(1.+.13*roomP.x*roomP.x);
        float sunFalloff=0.66+0.34*smoothstep(.0,.48,roomP.y+.13);
        float plaster=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        float weave=sin(dot(roomP,vec3(97.,3.,83.))+sin(roomP.y*12.));
        float nearField=1.-smoothstep(.003,.026,length(fwidth(roomP)));
        float textureValue=.97+.06*plaster+nearField*.036*weave;
        outgoingLight=(outgoingLight*.54+diffuseColor.rgb*bounce*dimmer)*sunFalloff*textureValue;
        #include <opaque_fragment>`);
    };
    for(const [shape,batch] of stamps) {
      const geo=shape==="ball" ? new T.SphereGeometry(.5,12,9):
        shape==="padded" ? new RoundedBoxGeometry(1,1,1,2,.16):
        shape==="round" ? new T.CylinderGeometry(.5,.5,1,18):
        shape==="ring" ? new T.TorusGeometry(.45,.05,7,32):new T.BoxGeometry();
      const material=shape==="lit" ? new T.MeshBasicMaterial({toneMapped:false}):
        shape==="glass" ? new T.MeshBasicMaterial({transparent:true,opacity:.125,depthWrite:false}):paint;
      const mesh=new T.InstancedMesh(geo,material,batch.length);
      const front=limits?.get(shape)??0,full=batch.length;
      if(partition && front<full){
        const hidden=partition.hidden;
        mesh.onBeforeRender=(_renderer,_scene,camera)=>{mesh.count=hidden(camera) ? front:full;};
      }
      mesh.name="Interior / "+shape;
      const color=new T.Color();
      const moved=new T.Matrix4();
      batch.forEach(({matrix,color:c,motion,axis},i)=>{
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(c));
        if(!motion || !axis)return;
        let last=0;
        changes.push(force=>{
          const value=motion();
          if(!force && value===last)return;
          last=value;
          moved.copy(matrix);
          moved.elements[12]+=axis.x*value;
          moved.elements[13]+=axis.y*value;
          moved.elements[14]+=axis.z*value;
          mesh.setMatrixAt(i,moved);
          mesh.instanceMatrix.addUpdateRange(i*16,16);
          mesh.instanceMatrix.needsUpdate=true;
        });
      });
      root.add(mesh);
    }
    stamps.clear();
    for(const change of changes)change(true);
  }
  function update(){for(const change of changes)change(false);}
  return {local,box,lit,round,ball,padded:stamp("padded"),ring:stamp("ring"),glass:stamp("glass"),attach,finish,track,update};
}
