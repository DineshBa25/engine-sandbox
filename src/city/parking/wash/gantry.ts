import * as T from "three";
import {instances,model} from "../../harbor/model";
import {soft} from "../../highlands/interiors/decor";
import {seeded} from "../../plan";
import {bridgeU,colors,duration} from "./plan";

const dark="#142530",steel="#95b9c9";
const jets=[-2.03,-1.49,-.93,-.43,0,.43,.93,1.49,2.03];

function bridge(root:T.Group){
  const b=model(),lit=model();
  soft(b,"#76b4bd",[0,3.11,0],.824,.685,5.56,.136);
  soft(b,dark,[0,2.789,0],.549,.155,4.98,.065);
  for(const s of [-1,1]){
    b.box(dark,[0,3.398,s*2.868],1.052,.53,.617);
    b.box(steel,[0,3.628,s*2.868],1.126,.116,.649);
    lit.box("#f2faff",[0,3.115,s*2.877],.732,.03,.352);
    b.box(dark,[s*.413,3.115,0],.032,.319,4.767);
    lit.box("#ffffff",[s*.438,3.132,0],.034,.092,4.614);
    for(let j=-1;j<=1;j++){
      const v=s*(1.21+j*.714);
      b.add(new T.CylinderGeometry(.306,.306,.212,24),dark,[0,3.531,v]);
      b.add(new T.CylinderGeometry(.247,.277,.088,24),steel,[0,3.676,v]);
      for(let i=-2;i<=2;i++)b.box(dark,[i*.06,3.722,v],.03,.017,.341);
    }
  }
  for(const v of jets) {
    b.add(new T.CylinderGeometry(.116,.084,.143,12),steel,[0,2.684,v]);
    b.add(new T.CylinderGeometry(.107,.067,.086,12),dark,[0,2.577,v]);
    lit.box("#ffffff",[0,2.526,v],.103,.021,.112);
  }
  root.add(new T.Mesh(b.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.29})));
  const lamps=new T.MeshBasicMaterial({vertexColors:true});
  root.add(new T.Mesh(lit.finish(),lamps));
  return lamps;
}

export function gantry(parent:T.Group) {
  const group=new T.Group();
  group.name="Studio East / Moving bridge";
  parent.add(group);
  const lamps=bridge(group);
  group.position.x=bridgeU(0);
  const spray=new T.Group();
  spray.name="Studio East / Spray";
  spray.visible=false;
  group.add(spray);

  // Soft fan edges and a transparent far end let the body occlude each
  // stream at its actual roofline without a per-vehicle proxy mesh.
  const sheet=new T.PlaneGeometry(1,1,8,7);
  const pos=sheet.attributes.position;
  const tint=new T.BufferAttribute(new Float32Array(pos.count*4),4);
  for(let i=0;i<pos.count;i++){
    const t=.5-pos.getY(i),x=pos.getX(i);
    tint.setXYZW(i,1,1,1,(1-x*x*4)*(.33+.67*Math.sqrt(1-t))*(i<9 ? 0:1));
    pos.setXYZ(i,0,2.525-2.508*t,x*(.1+1.397*t));
  }
  sheet.setAttribute("color",tint);
  const water=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false});
  water.forceSinglePass=true;
  const fans=instances(spray,sheet,jets.length,water);
  const transform=new T.Matrix4();
  jets.forEach((v,i)=>fans.setMatrixAt(i,transform.makeTranslation(0,0,v)));
  const particles=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
  particles.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 beadNormal;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nbeadNormal=mat3(viewMatrix*modelMatrix)*normal;");
    shader.fragmentShader="varying vec3 beadNormal;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 q=normalize(beadNormal);
      float glint=smoothstep(.82,1.,dot(q,vec3(-.42,.5,.76)));
      diffuseColor.a*=.26+.46*(1.-q.z)+glint;
      outgoingLight+=vec3(glint);
      #include <opaque_fragment>`);
  };
  const rand=seeded(4828);
  const seeds=Array.from({length:864},(_,i)=>({v:jets[i%jets.length],x:rand()-.5,z:rand()-.5,
    t:rand(),speed:1.94+rand(),r:.008+rand()*.024}));
  const drops=instances(spray,new T.IcosahedronGeometry(1,0),seeds.length,particles);
  drops.frustumCulled=false;
  return (time:number)=>{
    if(time<=0) {
      spray.visible=false;
      group.position.x=bridgeU(0);
      lamps.color.set("#dfffff");
      return;
    }
    const pass=time/duration,phase=Math.floor(pass);
    const foam=phase===1,dry=phase===3;
    group.position.x=bridgeU(time);
    spray.visible=true;
    const color=foam ? colors.foam:dry ? "#ffe296":colors.idle;
    lamps.color.set(color);
    water.color.set(color);
    water.opacity=foam ? .46:dry ? .055:.29;
    particles.color.set(foam ? "#fff7fe":dry ? "#ffedcf":"#d9faff");
    particles.opacity=foam ? .93:dry ? .29:.71;
    for(let i=0;i<seeds.length;i++){
      const {x,z,v,t,speed,r}=seeds[i];
      const step=(t+time*speed*(foam ? .49:1))%1;
      const h=step*(.68+.32*step);
      const spread=h*(dry ? 2.79:1.19);
      const size=foam ? 1.43*r:dry ? .33*r:.53*r;
      transform.makeScale(size,foam ? size:r*(dry ? 6:3.66),size);
      transform.setPosition(x*spread,2.52-h*2.47,v+z*spread);
      drops.setMatrixAt(i,transform);
    }
    drops.instanceMatrix.needsUpdate=true;
  };
}
