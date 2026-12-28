import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {model} from "../../harbor/model";
import {ink,brass,linen,white,type House} from "../houseKit";
import {turn,type Builder} from "../interiors/decor";
import {court,angle,jets} from "./plan";
import {basin} from "./water";

const {x,y,z,jet}=court;
const nozzle=.544;
function stone(h:House,b:Builder){
  const basalt="#3a4a4b";
  turn(b,basalt,[x,0,z],[[2.024,.035],[2.024,.148],[2.072,.168],[2.072,.442],[2.12,.49],[2.12,.549]],64);
  turn(b,linen,[x,0,z],[[2.094,.519],[2.161,.547],[2.164,.597],[2.117,.637],[1.894,.637],[1.854,.594],[1.854,.488]],64);
  for(const height of [.199,.416,.572]) {
    const r=height>.5 ? 2.165:2.078;
    turn(b,brass,[x,height,z],[[r,-.013],[r,.013]],64);
  }
  for(let i=0;i<48;i++) {
    const a=i*Math.PI/24;
    b.add(new T.BoxGeometry(.216,.142,.023).rotateY(a),["#486760","#45635e","#354f4e"][i%3],
      [x+2.073*Math.sin(a),.305,z+2.073*Math.cos(a)]);
  }
  turn(b,basalt,[x,0,z],[[.466,.515],[.466,.584],[.314,.667],[.314,.782],[0,.782]],32);
  turn(b,brass,[x,.678,z],[[.324,0],[.324,.046]],32);
  for(let i=0;i<jets;i++){
    const a=angle(i),dx=Math.cos(a),dz=Math.sin(a);
    turn(b,brass,[x+nozzle*dx,y,z+nozzle*dz],[[.092,-.023],[.079,.047],[.058,.084],[0,.084]]);
    const u=x+(jet+.181)*dx,v=z+(jet+.181)*dz;
    h.glow.add(new T.CylinderGeometry(.054,.053,.017,10),"#fff6c4",[u,y+.001,v]);
  }
  h.solid(x,z,4.14,4.11,.64);
}

// A bronze sun and a pair of swifts in the negative space, inlaid on
// both sides so the sculpture also reads from the boathouse approach.
function solstice(h:House,b:Builder){
  const sun=1.751;
  for(const [r,t,c] of [[.925,.041,"#c4853c"],[1.018,.067,"#e2ab5b"],[1.13,.017,"#ae6b3b"]] as const)
    b.add(new T.TorusGeometry(r,t,9,56).rotateY(Math.PI/2),c,[x,sun,z]);
  for(let i=0;i<36;i++){
    const a=i*Math.PI/18;
    const p=(r:number):[number,number,number]=>[x,sun+r*Math.cos(a),z+r*Math.sin(a)];
    b.span(brass,p(.932),p(1.124),i%3 ? .017:.036);
    if(i%3===0)h.glow.add(new T.IcosahedronGeometry(.037),"#ffdb87",p(1.129));
  }
  for(const [dy,dz,r,t] of [[.232,-.216,.89,.366],[-.215,.207,.654,-.199]]) {
    const shape=new T.Shape();
    shape.moveTo(-.691,.209);
    for(const [u,v] of [[-.335,.197],[-.051,.038],[.155,.228],[.653,.304],[.243,.104],[.071,-.059],
      [.134,-.212],[.001,-.134],[-.145,-.209],[-.079,-.064],[-.347,.099]])shape.lineTo(u,v);
    const bird=new T.ExtrudeGeometry(shape,{depth:.049,bevelSegments:1,bevelSize:.011,bevelThickness:.012});
    b.add(bird.scale(r,r,1).rotateZ(t).rotateY(Math.PI/2),"#ffd488",[x-.022,sun+dy,z+dz]);
    b.span(ink,[x,sun+dy,z+dz],[x,sun-.97,z+dz],.012);
  }
}

function path(h:House,b:Builder) {
  for(let i=0;i<5;i++) {
    const u=1.903+i*.951;
    b.box(white,[u,.062,z+.169],.881,.054,1.06);
    b.box("#bba78b",[u+.347,.092,z+.169],.032,.008,1.059);
    if(i===0)for(let j=0;j<4;j++)b.box(linen,[u,.062,z+1.167+j*.874],.921,.055,.81);
  }
  for(const u of [5.65,12.35])for(const v of [z-.96,z+.979]) {
    b.box(ink,[u,.133,v],.306,.19,.306);
    h.glow.box("#ffda8e",[u,.384,v],.189,.327,.189);
    for(const dx of [-.108,.108])for(const dz of [-.108,.108])
      b.box(brass,[u+dx,.389,v+dz],.025,.352,.025);
    b.box(ink,[u,.579,v],.31,.054,.31);
    b.add(new T.ConeGeometry(.211,.137,4).rotateY(.785),brass,[u,.671,v]);
    h.solid(u,v,.307,.307,.72);
  }
}

function arcs(h:House,clock:T.IUniform<number>){
  const tubes=[];
  for(let i=0;i<jets;i++) {
    const a=angle(i),points=[];
    for(let j=0;j<=24;j++) {
      const t=j/24,r=nozzle+(jet-nozzle)*t;
      points.push(new T.Vector3(r*Math.cos(a),.067*(1-t)+t*(1-t)*(i%2 ? 3.96:5.06),r*Math.sin(a)));
    }
    tubes.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),32,.027,6));
  }
  const mesh=new T.Mesh(mergeGeometries(tubes),new SceneShader({
    uniforms:{clock,night:h.lamps},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 v;
      uniform float clock,night;
      void main(){
        float t=v.x-clock*.89;
        float streak=sin(t*46.+sin(t*114.))+.68*sin(12.57*v.y+1.5*sin(t*34.));
        float foam=smoothstep(.764,1.,v.x);
        float light=smoothstep(-1.,1.,streak);
        vec3 col=mix(vec3(.113,.458,.58),vec3(.916,1.,1.),.19+.58*light+.2*foam);
        col*=1.-.29*night;
        gl_FragColor=vec4(col,.47+.31*light+.211*foam);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  mesh.position.set(x,y,z);
  mesh.name="Sculpture court / water arcs";
  mesh.visible=false;
  h.room.add(mesh);
  return mesh;
}

export function fountain(h:House) {
  const b=model();
  stone(h,b);
  path(h,b);
  h.decor(b,"Sculpture court / travertine");
  solstice(h,b);
  const bronze=new T.MeshStandardMaterial({vertexColors:true,metalness:.33,roughness:.38,side:T.DoubleSide});
  bronze.onBeforeCompile=shader=>{
    shader.uniforms.night=h.lamps;
    shader.fragmentShader="uniform float night;\n"+shader.fragmentShader.replace("#include <color_fragment>",
      `#include <color_fragment>
       totalEmissiveRadiance+=diffuseColor.rgb*night*vec3(.84,.51,.2);`);
  };
  h.decor(b,"Sculpture court / Solstice",bronze);
  const water=basin(h,court),streams=arcs(h,water.clock);
  const pump=h.action(6.12,-22.9,1.88,"Sculpture court","Start fountain","Stop fountain",on=>{
    streams.visible=on;
    water.flow.value=on ? 1:0;
    return on ? "Solstice / the water jets are running.":"The fountain is off.";
  });
  return {animate(time:number){water.clock.value=time;},get active(){return pump.active;}};
}
