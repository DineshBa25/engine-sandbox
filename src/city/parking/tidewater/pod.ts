import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {model,instances} from "../../harbor/model";
import {seeded} from "../../plan";

// Elliptical body sections, from the tail stock to the melon. The last
// coordinate is the angle of the white flanking patch from the belly.
const sections=[
  [-3.5,.05,.061,.01,0],[-3.15,.092,.169,.006,0],[-2.5,.163,.251,.02,0],
  [-2.06,.319,.341,.043,0],[-1.68,.447,.499,.086,.44],[-1.31,.567,.598,.098,1.312],
  [-.96,.674,.712,.127,1.01],[-.65,.707,.784,.141,.49],[-.22,.722,.839,.158,.44],
  [.4,.737,.886,.153,.51],[1.02,.731,.853,.123,.694],[1.59,.664,.773,.082,.94],
  [2.06,.565,.626,.05,1.01],[2.4,.47,.492,.012,1.037],[2.61,.374,.358,-.044,1.17],
  [2.76,.261,.235,-.135,1.24],[2.889,.149,.116,-.18,1.33],[2.924,.04,.035,-.185,1.543],
];

function orca(){
  const b=model(),ink="#07142a",pearl="#edffff";
  const skin=new T.LatheGeometry(sections.map(([z,r])=>new T.Vector2(r,z)),48).rotateX(Math.PI/2);
  const v=skin.getAttribute("position");
  for(let i=0;i<v.count;i++){
    const [z,r,h,y,angle]=sections[i%sections.length];
    const j=Math.floor(i/sections.length),side=Math.min(j,48-j);
    const w=Math.max(.025,angle);
    const a=side<=6 ? w*side/6:w+(Math.PI-w)*(side-6)/18;
    v.setXYZ(i,(j>24 ? -1:1)*Math.sin(a)*r,y-Math.cos(a)*h,z);
  }
  skin.computeVertexNormals();
  // Split the colour boundary at the ribs; keep the smooth surface normals.
  const body=skin.toNonIndexed(),pos=body.getAttribute("position"),rgb=[];
  for(let i=0;i<pos.count;i+=3){
    const strip=Math.floor(i/(6*(sections.length-1)));
    const white=strip<6 || strip>=42;
    for(let j=i;j<i+3;j++){
      const z=pos.getZ(j);
      const saddle=z<-.27 && z>-1.5 && pos.getY(j)>.585 && Math.abs(pos.getX(j))>.26;
      const c=new T.Color(z>=-1.68 && white ? pearl:saddle ? "#667f91":ink);
      rgb.push(c.r,c.g,c.b);
    }
  }
  body.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
  // Tapered dorsal, rounded pectorals and swept horizontal flukes.
  function foil(length:number,span:number,rake:number,base:[number,number,number],rx:number,rz:number){
    const fin=new T.LatheGeometry([[.01,-.31],[.48,-.071],[.49,.061],[.345,.306],[.203,.566],
      [.124,.809],[.069,.972],[0,1]].map(([r,y])=>new T.Vector2(r,y)),16);
    const p=fin.getAttribute("position");
    for(let i=0;i<p.count;i++){
      const t=p.getY(i);
      p.setXYZ(i,p.getX(i)*.31,t*span,p.getZ(i)*length-rake*t*(1.5-.5*t));
    }
    fin.computeVertexNormals();
    b.add(fin.rotateX(rx).rotateZ(rz),ink,base);
  }
  foil(1.36,1.48,.489,[0,.866,.037],0,0);
  for(const d of [-1,1]){
    foil(1.22,1.214,.32,[.45*d,-.294,1.044],-.47,-2.118*d);
    foil(.976,1.298,.633,[.031*d,.029,-3.057],0,-1.63*d);
    b.add(new T.SphereGeometry(1,20,12).scale(.113,.186,.46).rotateX(.235).rotateY(-.246*d),
      pearl,[d*.62,.21,1.6]);
    b.add(new T.SphereGeometry(.039,9,7),"#020f19",[d*.526,.014,2.19]);
    b.span(ink,[d*.392,-.169,2.536],[d*.116,-.198,2.912],.019);
  }
  return [body,b.finish()];
}

function school(){
  const b=model();
  b.add(new T.SphereGeometry(1,9,6).scale(.084,.156,.371),"#9ce2ec",[0,0,0]);
  b.faces("#ffc373",[[0,0,-.229],[0,.149,-.491],[0,-.149,-.491]]);
  b.faces("#4ba0c0",[[0,.086,-.187],[0,.113,.201],[0,.228,-.185]]);
  for(const d of [-1,1])b.add(new T.OctahedronGeometry(.024),"#02132b",[.062*d,.03,.206]);
  return b.finish();
}

export function pod(root:T.Group,time:T.IUniform<number>){
  const light=new SceneShader({
    uniforms:{clock:time},vertexColors:true,side:T.DoubleSide,
    vertexShader:`
      varying vec3 tone;
      uniform float clock;
      void main(){
        vec3 p=position;
        float flex=smoothstep(.28,3.54,-p.z);
        p.y+=flex*.593*sin(clock*2.49+p.z*.82+instanceMatrix[3].x);
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        vec3 q=(instanceMatrix*vec4(p,1.)).xyz;
        float bands=.5+.5*sin(q.z*5.+q.x*3.+2.5*sin(q.x*4.-q.y*5.+clock)+clock*.69);
        float top=max(n.y,0.);
        vec3 sun=vec3(.54,.87,1.)*(.62+.41*top);
        tone=color*sun+vec3(.019,.39,.458)*top*top*(.328+.479*pow(bands,5.));
        tone=mix(tone,vec3(.015,.254,.406),smoothstep(16.,27.,q.x)*.73);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
      }`,
    fragmentShader:`
      varying vec3 tone;
      void main(){
        gl_FragColor=vec4(tone,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const whales=orca().map(geometry=>instances(root,geometry,3,light));
  const rand=seeded(199),fish=Array.from({length:105},()=>[rand(),rand(),rand()]);
  const shoal=instances(root,school(),fish.length,light);
  for(const mesh of [...whales,shoal])mesh.frustumCulled=false;
  whales[0].name="Tidewater / Pod";
  const o=new T.Object3D();
  return (t:number)=>{
    for(const [i,size] of [1,.546,.78].entries()){
      const a=Math.PI+(t-3)*.246-i*.578,rx=3.593-i*.86;
      o.position.set(21.261+rx*Math.cos(a),[1.86,.927,2.863][i]+.492*Math.sin(a*2+i),8.958*Math.sin(a));
      o.rotation.set(-.116*Math.cos(a*2+i),Math.atan2(-rx*Math.sin(a),8.958*Math.cos(a)),.158*Math.sin(a+i),"YXZ");
      o.scale.setScalar(size);
      o.updateMatrix();
      for(const batch of whales)batch.setMatrixAt(i,o.matrix);
    }
    for(const [i,[r,s,u]] of fish.entries()){
      const group=i%3;
      const a=t*.334+r*.681+group*2.294;
      o.position.set(21+Math.cos(a)*4.3+s*2.1,1.6+1.51*Math.sin(a*2)+.81*u,10*Math.sin(a)+.404*u);
      o.rotation.set(-.283*Math.cos(a*2),Math.atan2(-4.3*Math.sin(a),10*Math.cos(a))+.157*Math.sin(t*7+i),0,"YXZ");
      o.scale.setScalar(.29+s*.41);
      o.updateMatrix();shoal.setMatrixAt(i,o.matrix);
    }
    for(const mesh of whales)mesh.instanceMatrix.needsUpdate=true;
    shoal.instanceMatrix.needsUpdate=true;
  };
}
