import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {flowers,soft,turn} from "../../highlands/interiors/decor";
import {cedar,gold,ivory,type Kit} from "../kit";
import {seeded} from "../../plan";
import {heater} from "./plan";

const pine="#c38854",slate="#283132",plank="#915c3b",amber="#ffb356";

function stove({root,b,lit,sign}:Kit){
  const x=-8.58,z=-2.97,rand=seeded(97);
  b.box(slate,[x,.479,z],1.061,.958,1.093);
  for(const s of [-1,1]) {
    for(let j=-5;j<=5;j++){
      b.box(gold,[x+.54*s,.533,z+j*.089],.031,.892,.032);
      b.box(gold,[x+j*.089,.533,z+.556*s],.032,.892,.031);
    }
    for(const i of [-1,1]) {
      b.box(cedar,[x+s*.633,.511,z+i*.622],.066,1.022,.065);
      for(const y of [.669,.941]) {
        b.box(cedar,[x+s*.632,y,z],.089,.082,1.35);
        b.box(cedar,[x,y,z+s*.63],1.35,.086,.088);
      }
    }
    sign(x,.503,z+s*.583,.916,.27,s>0 ? 0:Math.PI,"C E D A R","STEAM  /  08");
  }
  for(let i=0;i<92;i++){
    const a=(rand()-.5)*.899,t=(rand()-.5)*.904;
    const r=.057+rand()*.069;
    b.add(new T.DodecahedronGeometry(r),["#4e5555","#2b3034","#1a2020"][i%3],[x+a,1.036+rand()*.089-.177*(a*a+t*t),z+t]);
  }
  for(let j=-4;j<=4;j++)
    lit.box("#ff7e45",[x+j*.101,.987,z],.031,.024,1.06);
  turn(b,pine,[heater.x+.531,.029,heater.z-.134],[[.202,0],[.238,.32],[.206,.321],[.177,.19],[0,.19]]);
  for(const d of [.052,.251])turn(b,gold,[heater.x+.531,d,heater.z-.134],[[.241,0],[.241,.027],[.204,.027]]);
  b.span(cedar,[-8.942,.309,-4.16],[-9.149,.821,-4.309],.042);
  turn(b,pine,[-9.128,.765,-4.291],[[.061,0],[.103,.099],[.079,.089],[.032,.04]]);
  const count=22;
  const haze=new T.InstancedMesh(new T.PlaneGeometry(1,1),new SceneShader({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 point;
      varying float fade;
      void main(){
        point=uv*2.-1.;
        vec4 origin=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        float w=instanceMatrix[0][0];
        fade=instanceMatrix[1][1];
        gl_Position=projectionMatrix*(origin+vec4(w*position.x,w*position.y*1.68,0.,0.));
      }`,
    fragmentShader:`varying vec2 point; varying float fade;
      void main(){
        gl_FragColor=vec4(1.,.91,.76,fade*pow(max(0.,1.-dot(point,point)),2.));
        #include <colorspace_fragment>
      }`,
  }),count);
  haze.position.set(x,1.054,z);
  haze.name="Cedar sauna / rising steam";
  haze.frustumCulled=false;
  root.add(haze);
  const m=new T.Matrix4();
  return (time:number,power:number)=>{
    haze.visible=power>.01;
    if(!haze.visible)return;
    for(let i=0;i<count;i++){
      const t=(i/count+.458*time)%1;
      m.makeScale(.511+1.398*t,.143*power*Math.sin(t*Math.PI),1);
      m.setPosition(.324*Math.sin(i*4.721+time+t*4),2.676*t,.259*Math.cos(i*2.66+t*3));
      haze.setMatrixAt(i,m);
    }
    haze.instanceMatrix.needsUpdate=true;
  };
}

export function sauna(k:Kit){
  const {b,lit,sign}=k;
  b.box(plank,[-12.98,2,0],.22,4.25,24);
  b.box(cedar,[-10.35,3.457,0],5.076,.131,23.97);
  for(let j=0;j<98;j++){
    const z=-11.784+j*.243;
    b.box(j%4 ? plank:cedar,[-10.329,.019,z],5,.038,.237);
    b.box(plank,[-10.319,3.371,z],5,.054,.132);
  }
  for(let j=0;j<25;j++)b.box(j%3===0 ? pine:"#b17845",[-12.829,.069+.134*j,0],.103,.126,23.8);
  for(let i=0;i<3;i++){
    const x=-11.213-.657*i,y=.36+i*.329;
    b.box(cedar,[x,y/2,0],.626,y,20.506);
    for(let j=-2;j<=2;j++) {
      b.box(pine,[x+.123*j,y,0],.118,.061,20.503);
      for(const d of [-1,1]) b.box(pine,[-10.336,y,d*(10.644+.123*j)],4.91,.054,.116);
    }
    lit.box(amber,[x+.317,y-.045,0],.024,.044,20.417);
  }
  for(const s of [-1,1]){
    b.box(cedar,[-10.31,.49,s*11.019],4.995,.977,1.523);
    sign(-10.33,2.316,s*11.804,2.423,.635,s>0 ? Math.PI:0,"C E D A R","DRY HEAT    /    78 C");
    lit.box(amber,[-12.722,1.233+.986*(s+1),0],.046,.054,22.104);
  }
  for(const z of [-8.068,-4.449,.082,3.958,8.041]){
    for(const x of [-12.06,-8.338])lit.add(new T.CylinderGeometry(.076,.113,.049,16),amber,[x,3.293,z]);
    soft(b,ivory,[-12.411,1.029,z],.562,.041,1.553,.02);
    soft(b,"#eee0be",[-12.411,1.119,z-.523],.514,.123,.274,.053);
    b.box("#ffe6ac",[-12.71,2.239,z],.112,.649,.373);
    lit.box(amber,[-12.639,2.241,z],.052,.644,.359);
    for(let j=-3;j<=3;j++)b.box(plank,[-12.608,2.244+j*.097,z],.062,.032,.395);
  }
  soft(b,plank,[-9.32,.387,8.47],1.107,.714,2.473,.079);
  for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)
    b.add(new T.CylinderGeometry(.112,.112,.45,16).rotateZ(Math.PI/2),i%2 ? ivory:"#ede1c2",
      [-9.385,.862+i*.197,7.623+j*.234+i*.117]);
  flowers(b,-9.197,.767,9.215,.161,slate);
  return stove(k);
}
