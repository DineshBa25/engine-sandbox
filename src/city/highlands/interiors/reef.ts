import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {model} from "../../harbor/model";
import {seeded} from "../../plan";
import {upper} from "../floors";
import {walnut,brass,ink,type House} from "../houseKit";
import {leaf,type Builder} from "./decor";

// One reef behind the north sofa. All fish use a single draw and turn
// through the depth of the tank at the ends of their individual circuits.
export function reef(h:House,b:Builder) {
  const {sin,cos}=Math,rand=seeded(32);
  const x=17.8,y=upper+1.421,z=-4.795;
  b.box(ink,[x,y+.905,-4.987],5.626,1.987,.052);
  h.solid(x,-4.738,5.729,.506,y+1.936,upper);
  b.box(walnut,[x,upper+.71,z],5.786,1.42,.402);
  for(const d of [-1,1]) {
    b.box(walnut,[x,y+.853+d*.997,z],5.77,.24,.454);
    b.box(brass,[x,y+.85+d*.906,z+.209],5.76,.047,.064);
    b.box(walnut,[x+d*2.798,y+.842,z],.172,1.926,.463);
  }
  h.glow.box("#8ef3ee",[x,y+1.714,z+.073],5.368,.042,.22);
  h.glass.box("#3dc8dc",[x,y+.885,z+.215],5.452,1.785,.021);
  const water=new T.Mesh(new T.PlaneGeometry(5.553,1.86),new SceneShader({
    uniforms:{time:{value:0}},
    vertexShader:`varying vec2 p;
      void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      uniform float time;
      void main() {
        float u=42.*p.x-p.y*4.+sin(p.y*2.6+time);
        float glint=pow(abs(.47*sin(u+sin(time+u*1.7))+.53*sin(u*1.3+time*.32)),3.);
        float v=.236+.664*p.y*p.y+.34*glint*p.y+.067*sin(p.x*13.+p.y*2.);
        gl_FragColor=vec4(mix(vec3(.002,.021,.058),vec3(.012,.523,.582),v),1.);
        #include <colorspace_fragment>
      }`,
  }));
  water.position.set(x,y+.861,z-.15);
  h.room.add(water);
  for(let j=0;j<140;j++) {
    const d=rand()-.5,u=x+5.267*d,t=y+.036+rand()*.079;
    b.add(new T.IcosahedronGeometry(.109+rand()*.061).scale(1,.77,.75),
      j%5===0 ? "#cb9161":"#58645d",[u,t,z+.03]);
    if(j%4===0)for(let k=0;k<6;k++)
      leaf(b,[u,t+.052,z],k*3.14,.046+rand()*.166,.097+rand()*(.242+Math.abs(d)*1.08),
        .058,j%3 ? "#519950":"#a55743");
  }
  const shape=model();
  shape.add(new T.SphereGeometry(.106,8,5).scale(1,.698,.252),"#ffffff",[0,0,0]);
  for(const s of [-1,1]){
    shape.faces("#ffd78c",[
      [-.051,.025*s,0],[-.106,.119*s,0],[.053,.029*s,0],
      [-.081,.013*s,0],[-.186,.085*s,0],[-.157,0,0],
    ]);
    shape.add(new T.IcosahedronGeometry(.01),ink,[.066,.013,.021*s]);
  }
  const fish=new T.InstancedMesh(shape.finish(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),19);
  fish.name="Sky lounge / shoal";fish.position.set(x,y+.92,z);
  const paths=Array.from({length:fish.count},(_,i)=>{
    fish.setColorAt(i,new T.Color(["#ff8f39","#d5eaff","#fdd441","#5ec6ec"][i%4]));
    return {y:rand()*.866-.408,s:.476+rand()*.684,rate:.182+rand()*.156,r:1.469+rand()*1.029};
  });
  fish.boundingSphere=new T.Sphere(new T.Vector3(),3.1);
  h.room.add(fish);
  const pose=new T.Object3D();
  return (time:number)=>{
    water.material.uniforms.time.value=time;
    paths.forEach((p,i)=>{
      const a=time*p.rate+i*2.399;
      pose.position.set(p.r*sin(a),p.y+.093*cos(2*a)+.017*cos(7*a),.038+.071*cos(a));
      pose.rotation.set(0,Math.atan2(.081*sin(a),p.r*cos(a))+.121*sin(time*6+i),.084*cos(5*a));
      pose.scale.setScalar(p.s);pose.updateMatrix();fish.setMatrixAt(i,pose.matrix);
    });
    fish.instanceMatrix.needsUpdate=true;
  };
}
