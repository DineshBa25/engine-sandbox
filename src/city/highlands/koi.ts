import {SceneShader} from "../../SceneShader";
import * as T from "three";
import {instances,model} from "../harbor/model";
import {seeded} from "../plan";
import {rooftop} from "./floors";
import type {House} from "./houseKit";

// Coordinates relative to the water surface. Keep the schools inside the
// open water, clear of the stones, and bring them to the near feeding ledge.
export const basin={x:17.22,z:-5.28,length:7.35,width:5.342,surface:rooftop+.627};
const {x,z,length,width,surface}=basin;
const ledge=1.319;

function carp() {
  const b=model();
  type V=[number,number,number];
  // A broad head tapering into a flexible caudal peduncle.
  const sections=[[.292,.019],[.255,.058],[.166,.082],[.054,.09],[-.063,.078],[-.178,.051],[-.271,.019]];
  const point=(i:number,j:number):V=>{
    const [a,r]=sections[i],t=j*Math.PI/6;
    return [a,Math.cos(t)*r*.908,Math.sin(t)*r];
  };
  const cream="#fff5df",vermillion="#ff5724";
  for(let i=0;i<sections.length;i++)for(let j=0;j<12;j++) {
    const a=point(i,j),p=point(i,j+1);
    if(!i || i===sections.length-1)b.faces(cream,[a,p,[a[0],0,0]]);
    if(!i)continue;
    const d=point(i-1,j),e=point(i-1,j+1);
    const red=(i===2 && (j>=9 || j<2)) || (i===4 && (j>=11 || j<4)) || (i===5 && j>=8);
    b.faces(red ? vermillion:cream,[a,p,d,p,e,d]);
  }
  for(const s of [-1,1]){
    b.add(new T.IcosahedronGeometry(.012),"#151918",[.218,.034,.062*s]);
    b.faces("#ffe7bc",[
      [.131,0,.054*s],[.013,.017,.183*s],[-.015,0,.153*s],
      [.131,0,.054*s],[-.015,0,.153*s],[.028,-.016,.056*s],
      [-.219,.019,0],[-.389,.025,.121*s],[-.33,.011,0],
    ]);
  }
  b.faces(vermillion,[[.089,.068,0],[-.118,.124,0],[-.163,.047,0]]);
  return b.finish();
}

function water(h:House,clock:{value:number},feeding:{value:number}) {
  const plane=new T.Mesh(new T.PlaneGeometry(length,width).rotateX(-Math.PI/2),new SceneShader({
    uniforms:{clock,feeding,night:h.lamps},transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      uniform float clock,feeding,night;
      float ripple(vec2 v,float phase) {
        float r=length(v);
        return (1.-smoothstep(.12,1.14,r))*pow(.5+.5*sin(42.*r-phase),14.);
      }
      void main(){
        vec2 q=p+vec2(sin(8.*p.y+clock),cos(7.*p.x+clock))*.022;
        float light=sin(12.*q.x+2.*q.y+clock)*sin(25.*q.y-clock)+.38*cos(37.*q.y+clock);
        float spark=pow(max(0.,light*.72),6.);
        float ring=ripple(q-vec2(.0,-1.97),clock*11.);
        ring+=feeding*(ripple(q-vec2(.3,${ledge}),clock*8.)+ripple(q-vec2(-.47,1.35),clock*9.));
        float edge=smoothstep(1.64,2.84,length(p*vec2(.72,1.)));
        vec3 color=mix(vec3(.017,.28,.304),vec3(.006,.091,.086),edge);
        gl_FragColor=vec4((color+vec3(.75,.92,.91)*(spark+ring*.79))*(1.-night*.62),
          clamp(.225+edge*.228+spark*.39+ring*.37,.16,.81));
        #include <colorspace_fragment>
      }`,
  }));
  plane.name="Koi garden / ripples";
  plane.position.set(x,surface,z);
  h.room.add(plane);
}

export function koi(h:House) {
  const time={value:0},feed={value:0};
  water(h,time,feed);
  const skin=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.46,emissive:0x371810});
  skin.onBeforeCompile=shader=>{
    shader.uniforms.seconds=time;
    shader.vertexShader="uniform float seconds;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float tail=smoothstep(-.07,.389,-position.x);
      transformed.z+=.084*tail*sin(seconds*6.1+instanceMatrix[3].x+position.x*13.);
    `);
  };
  const school=instances(h.room,carp(),9,skin);
  school.name="Koi garden / butterfly carp";
  school.position.set(x,surface,z);
  school.boundingSphere=new T.Sphere(new T.Vector3(),4);
  for(let i=0;i<school.count;i++)school.setColorAt(i,new T.Color(["#ffd577","#ffffff","#ffa042","#fff6d4"][i%4]));
  const food=instances(h.room,new T.IcosahedronGeometry(.022),26,new T.MeshBasicMaterial({color:"#ffc274"}));
  food.position.set(x,surface,z+ledge);
  food.name="Koi garden / feed";
  food.boundingSphere=new T.Sphere(new T.Vector3(),1.8);
  food.visible=false;
  let active=false,last=0;
  h.action(x,z+width/2+.44,1.883,"Water garden / koi","Feed koi","Stop feeding",on=>{
    active=on;
    return on ? "The koi swim up to the ledge.":"The koi drift back under the lilies.";
  },rooftop);
  const rand=seeded(98);
  const crumbs=Array.from({length:food.count},()=>[rand()*1.416-.708,rand()*.92-.46,rand()]);
  const pose=new T.Object3D();
  const {sin,cos}=Math;
  return (seconds:number)=>{
    const dt=Math.max(0,seconds-last);last=seconds;time.value=seconds;
    const t=feed.value=T.MathUtils.damp(feed.value,active ? 1:0,.98,dt);
    for(let i=0;i<school.count;i++){
      // Keep minimum spacing even after hours of running. Three smaller
      // fish take the inner route; the outer six travel the other way.
      const inner=i%3===0,order=inner ? i/3:Math.floor(i*2/3);
      const phase=order*2*Math.PI/(inner ? 3:6);
      const beat=.68*seconds+i*4.51,drift=.439*seconds+i*2.61;
      const speed=inner ? -.458:.276;
      const a=seconds*speed+phase+.13*sin(beat);
      const omega=speed+.0884*cos(beat);
      const r=inner ? 1.22:2.568,d=inner ? .823:1.726;
      const pull=inner ? -.682:-1.154,shrink=inner ? -.473:-.998;
      const radius=r+pull*t+.148*sin(drift),depth=d+shrink*t+.086*cos(drift);
      const rate=.98*(Number(active)-t);
      const dx=-radius*omega*sin(a)+(pull*rate+.065*cos(drift))*cos(a);
      const dz=depth*omega*cos(a)+(shrink*rate-.038*sin(drift))*sin(a)+ledge*rate;
      pose.position.set(radius*cos(a),-.251+.108*t+.024*sin(beat),depth*sin(a)+ledge*t);
      pose.rotation.y=Math.atan2(-dz,dx);
      pose.scale.setScalar((inner ? .613:.846)+.115*cos(i*2.4));
      pose.updateMatrix();school.setMatrixAt(i,pose.matrix);
    }
    school.instanceMatrix.needsUpdate=true;
    food.visible=active;
    if(!active)return;
    crumbs.forEach(([a,b,c],i)=>{
      const t=(c+seconds*.447)%1;
      pose.scale.setScalar(1-t*t);
      pose.position.set(a,.012+.71*Math.max(0,1-t*3)**2,b+1.129*Math.max(0,1-t*3));
      pose.updateMatrix();food.setMatrixAt(i,pose.matrix);
    });
    food.instanceMatrix.needsUpdate=true;
  };
}
