import {SceneShader} from "../../SceneShader";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Pose } from "../plan";
import { clearAt, walkTime, type Call } from "./dispatch";

function parts() {
  const pieces:T.BufferGeometry[]=[];
  function part(g:T.BufferGeometry,color:string,x:number,y:number,z:number,tilt=0) {
    const c=new T.Color(color);
    const colors=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3) c.toArray(colors,i);
    g.setAttribute("color",new T.BufferAttribute(colors,3));
    pieces.push(g.rotateX(tilt).translate(x,y,z));
  }
  function box(color:string,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0) {
    part(new T.BoxGeometry(w,h,d),color,x,y,z,tilt);
  }
  function mesh() {
    const m=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true}));
    pieces.length=0;
    m.castShadow=m.receiveShadow=true;
    return m;
  }
  return {part,box,mesh};
}

function sceneKit() {
  const {part,box,mesh}=parts();
  const black="#242934",white="#fff4d2",red="#f53813";
  // Retroreflective triangle and its two folding feet.
  for(let i=0;i<3;i++) {
    const a=i*2*Math.PI/3;
    box(red,-3.76,.34-.159*Math.cos(a),.159*Math.sin(a),.056,.069,.579,-a);
    box(white,-3.792,.34-.159*Math.cos(a),.159*Math.sin(a),.012,.022,.457,-a);
  }
  for(const s of [-1,1]) box(black,-3.76,.087,.185*s,.43,.164,.046);
  const warning=mesh();
  for(const x of [-5.2,-3.25,-1.3]) {
    box(black,x,.031,-1.49,.39,.062,.39);
    let y=.062,r=.159;
    for(const [h,color] of [[.21,"#ff5b07"],[.115,white],[.10,"#ff5b07"],[.082,white],[.092,"#ff5b07"]] as const) {
      const top=r-h*.21;
      part(new T.CylinderGeometry(top,r,h,12),color,x,y+h/2,-1.49);
      r=top;
      y+=h;
    }
  }
  const cones=mesh();
  box(black,0,.123,0,.39,.2,.285);
  box("#e73615",0,.25,0,.405,.075,.293);
  for(const s of [-1,1]) {
    box(black,s*.08,.322,0,.022,.084,.031);
    box(white,s*.12,.205,.147,.045,.062,.014);
  }
  box(black,0,.36,0,.18,.029,.033);
  const kit=mesh();
  box(black,0,.16,0,.298,.283,.185);
  box("#ffd024",0,.19,0,.247,.18,.196);
  box(black,0,.218,.103,.153,.085,.016);
  for(const s of [-1,1]) {
    const color=s===1 ? "#d52819":"#171a20";
    part(new T.CylinderGeometry(.022,.022,.05,8),color,.097*s,.31,0);
    part(new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(.097*s,.323,0),new T.Vector3(.08*s,.33,-.18),
      new T.Vector3(-.08,.178,-.265),new T.Vector3(-.55,.054,-.362),
      new T.Vector3(-.86,.12,-.57+.12*s),new T.Vector3(-1,.9,-.6+.12*s),
    ]),24,.012,6),color,0,0,0);
  }
  const pack=mesh();
  box("#8aff72",0,.217,.113,.116,.035,.001);
  return {cones,warning,kit,pack,display:mesh()};
}

// Soft-edged camera-facing puffs. Time and the parked car dimensions drive
// the plume in both views without sending individual particles over the wire.
export function equipment(world:T.Group) {
  const group=new T.Group();
  const {cones,warning,kit,pack,display}=sceneKit();
  const steam=new T.InstancedMesh(new T.PlaneGeometry(),new SceneShader({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 tex;
      varying float fade;
      void main() {
        tex=uv;
        fade=instanceMatrix[2].z;
        vec4 centre=modelViewMatrix*instanceMatrix[3];
        centre.xy+=position.xy*instanceMatrix[0].x*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      varying vec2 tex;
      varying float fade;
      void main(){
        float density=1.-smoothstep(0.,.5,distance(tex,vec2(.5)));
        gl_FragColor=vec4(.8,.87,.92,fade*density);
        #include <colorspace_fragment>
      }`,
  }),24);
  steam.frustumCulled=false;
  group.add(steam,cones,warning,kit,pack,display);
  world.add(group);
  const m=new T.Matrix4();
  return (call:Call|undefined,eye:Pose,time:number)=>{
    group.visible=!!call && Math.hypot(call.site.x-eye.x,call.site.z-eye.z,eye.height)<145;
    if(!call || !group.visible) return;
    const {site,work}=call;
    const left=clearAt-work;
    group.position.set(site.x,.016,site.z);
    group.rotation.y=site.dir<0 ? Math.PI:0;
    warning.visible=left>0;
    cones.visible=work>2.3 && left>2-walkTime;
    const deployed=work>walkTime-.5 && left>-.5;
    kit.visible=deployed && site.fault==="cooling";
    pack.visible=deployed && site.fault==="battery";
    display.visible=pack.visible && left<5;
    if(deployed) {
      const gear=kit.visible ? kit:pack;
      gear.position.set(site.shape.length/2+.94,0,.92);
      display.position.copy(gear.position);
    }
    steam.visible=left>0 && site.fault==="cooling";
    if(!steam.visible) return;
    for(let i=0;i<steam.count;i++) {
      const t=(time*.37+i/steam.count)%1;
      const diameter=.34+1.31*t;
      const fade=.37*(1-t)*Math.min(1,left/5);
      m.makeScale(diameter,diameter,fade).setPosition(
        site.shape.length*.389-.65*t*t+Math.sin(i*3.56+t*4)*.193,
        site.shape.height*.62+t*2.58,Math.cos(i*1.48+t*6)*(.21+.25*t));
      steam.setMatrixAt(i,m);
    }
    steam.instanceMatrix.needsUpdate=true;
  };
}
