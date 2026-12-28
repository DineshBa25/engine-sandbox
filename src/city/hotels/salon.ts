import {SceneShader} from "../../SceneShader";
import * as T from "three";
import type {Suite} from "./kit";
import {gold,charcoal,ivory} from "../parking/kit";
import {sofa} from "../highlands/interiors/furnishings";
import {flowers,ring,rug,turn,volumes,soft,planter} from "../highlands/interiors/decor";
import {luminaire,landscape,type LobbyPrints} from "../parking/salonArt";

function hearth(k:Suite,x:number){
  const {b,lit,solid,colors:{wood,oak,dark,stone},room}=k;
  b.box(dark,[x,2.62,18.047],4.94,5.176,.886);
  solid(x,17.889,5.74,1.297);
  b.box(wood,[x,.243,17.863],5.811,.37,1.341);
  b.box(stone,[x,.463,17.83],5.817,.124,1.427);
  for(const s of [-1,1]){
    b.box(stone,[x+s*2.219,2.87,17.492],.504,4.807,.209);
    for(let j=0;j<9;j++){
      const u=x+s*(2.613+.163*j);
      b.box(wood,[u,2.6,18.256],.128,5.2,.501);
      b.box(oak,[u,2.61,17.98],.067,5.2,.091);
    }
    lit.box(ivory,[x+s*2.497,2.693,17.919],.053,4.219,.088);
  }
  b.box("#1a1c1b",[x,1.076,17.539],4.08,1.135,.225);
  b.box(wood,[x,1.671,17.35],4.971,.184,.695);
  b.box(gold,[x,1.666,16.996],4.88,.026,.022);
  for(let j=0;j<21;j++){
    const arc=new T.TorusGeometry(.45+.033*j,.021,6,50,Math.PI*1.627);
    b.add(arc.rotateZ(.179*j),j%3 ? gold:stone,[x,3.338,17.492-j*.003]);
  }
  const fire=k.feature(x,17.17,2.54,"Hearth","Light fireplace","Extinguish fire");
  fire.active=true;
  const flames=new T.Group();
  room.add(flames);
  for(let i=0;i<3;i++) {
    const f=new T.Mesh(new T.PlaneGeometry(3.706,.819),new SceneShader({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{time:{value:0}},
      vertexShader:"varying vec2 p;void main(){ p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader:`
        varying vec2 p;uniform float time;
        void main(){
          float x=p.x*69.+p.y*sin(16.*p.x-time*3.);
          float h=.38+.21*sin(.84*x+time*3.)+.09*cos(4.*x-time*5.)+.16*sin(1.91*x+time*1.3);
          float t=clamp((h-p.y)*4.,0.,1.);
          gl_FragColor=vec4(1.,.11+.41*t*t,.024,t*smoothstep(0.,.087,p.y)*.66);
        }`}));
    f.position.set(x,.938,17.331-.067*i);
    f.rotation.y=Math.PI;
    flames.add(f);
    k.effects.push(time=>{f.material.uniforms.time.value=time+i*.91;});
  }
  k.effects.push(()=>{flames.visible=fire.active;});
}

function cocktail(k:Suite,x:number) {
  const {b,lit,colors:{oak,wood,stone,dark,fabric},solid}=k;
  b.box(dark,[x,2.61,18.232],8.433,5.19,.531);
  solid(x,18.06,8.47,.853);
  for(let j=-2;j<=2;j++) {
    b.box(oak,[x+j*1.583,.642,17.871],1.548,1.143,.31);
    b.box(gold,[x+j*1.583,.963,17.697],.719,.039,.032);
  }
  for(let i=0;i<3;i++){
    const y=1.237+.848*i;
    b.box(wood,[x,y,17.731],7.906,.091,.653);
    lit.box("#ffcb79",[x,y+.049,17.927],7.742,.127,.075);
    for(let j=-12;j<=12;j++) {
      const u=x+.298*j;
      const c=["#83412a","#304836","#bd7144","#31404a","#677743"][(j*43+97*10+i)%5];
      const h=.32+.067*Math.cos(j*1.344+i*4);
      turn(b,c,[u,y+.046,17.713],[[.095,0],[.092,h],[.042,h+.056],[.037,h+.19],[0,h+.19]],8);
      b.add(new T.CylinderGeometry(.094,.094,.113,8),j%2 ? ivory:gold,[u,y+.19,17.713]);
    }
  }
  for(const s of [-1,1])for(let i=0;i<4;i++)
    b.box(oak,[x+s*(3.986+.135*i),2.601,17.731],.077,5.18,.451);
  b.box(wood,[x,.593,15.623],6.28,1.076,1.31);
  b.box(stone,[x,1.171,15.623],6.606,.101,1.624);
  solid(x,15.623,6.61,1.634,1.227);
  for(let j=-20;j<=20;j++)b.box(j%3 ? oak:gold,[x+.149*j,.613,14.921],.091,.978,.134);
  lit.box(ivory,[x,1.064,14.851],6.189,.047,.042);
  for(let i=-2;i<=2;i++){
    const u=x+1.174*i;
    turn(b,gold,[u,.064,14.259],[[.284,0],[.269,.073],[.043,.114],[.04,.631],[.246,.652]]);
    ring(b,gold,[u,.393,14.259],.207,.017);
    soft(b,fabric,[u,.798,14.259],.647,.201,.608,.098);
    soft(b,fabric,[u,1.052,14.01],.654,.51,.162,.077,-.16);
    solid(u,14.259,.62,.689,1.33);
  }
  flowers(b,x+2.496,1.223,15.671,.201,dark);
  for(let i=0;i<4;i++) {
    const u=x-2.71+.353*i;
    turn(b,"#afd2d3",[u,1.225,15.295],[[.086,0],[.011,.022],[.009,.138],[.091,.209],[.108,.338],[0,.338]],10);
    ring(b,gold,[u,1.552,15.295],.108,.006);
  }
  k.sign(x,4.124,17.944,3.452,.81,Math.PI,"NIGHTCAP",k.hotel.name.toUpperCase());
}

export function salon(k:Suite,print:LobbyPrints) {
  const {b,lit,solid,colors:{fabric,dark,stone,wood,velvet},hotel,half}=k;
  const a=half*.47;
  hearth(k,-a);
  cocktail(k,a);
  luminaire(b,lit,hotel.style,0,12.2);
  luminaire(b,lit,hotel.style,-a,12.14);
  luminaire(b,lit,hotel.style,a,9.382);
  landscape(k.room,b,lit,hotel.style,-half+.07,wood,print);
  rug(k,-a,12.268,8.351,6.651,.086,fabric,dark);
  sofa(k,b,-a,.089,10.107,4,1,stone,gold,[velvet,fabric,dark]);
  for(const s of [-1,1]){
    sofa(k,b,-a+s*1.641,.089,14.143,2,-1,fabric,stone,[ivory,velvet]);
    planter(b,-a+s*3.726,9.557,.451,.071);
    solid(-a+s*3.726,9.557,.973,.951,2.19);
    planter(b,3.042*s,18.93,.484,.071);
    solid(3.042*s,18.93,.928,.95,2.43);
  }
  turn(b,wood,[-a,.071,12.157],[[.661,0],[.711,.131],[.365,.394],[1.021,.453],[1.021,.524],[0,.524]],32);
  solid(-a,12.157,1.836,1.75,.61);
  ring(b,gold,[-a,.56,12.157],1.026,.013);
  flowers(b,-a-.24,.603,12.285,.154,velvet);
  volumes(b,-a+.413,.604,12.013);
  // Leave a serving aisle between the dining chairs and the bar stools.
  turn(b,wood,[a,.062,9.382],[[.79,0],[.777,.116],[.37,.217],[.506,.649],[1.843,.689],[1.843,.79],[0,.79]],40);
  solid(a,9.382,4.991,5,.942);
  ring(b,gold,[a,.784,9.382],1.845,.026);
  flowers(b,a,.854,9.382,.215,dark);
  for(let j=0;j<8;j++){
    const t=j*Math.PI*.25,c=Math.cos(t),s=Math.sin(t),u=a+2.247*s,v=9.382+2.247*c;
    soft(b,fabric,[u,.537,v],.69,.192,.648,.09,0,t);
    soft(b,fabric,[u+.28*s,.893,v+.28*c],.693,.789,.16,.071,.092,t);
    for(const side of [-1,1])for(const back of [-1,1])
      b.box(gold,[u+.248*(c*side+s*back),.263,v+.248*(c*back-s*side)],.036,.412,.037);
    for(let i=0;i<2;i++)b.add(new T.CylinderGeometry(.246-.049*i,.233-.054*i,.023,20),i ? ivory:gold,[a+1.421*s,.874+i*.028,9.382+1.421*c]);
    soft(b,velvet,[a+1.421*s,.931,9.382+1.421*c],.138,.032,.274,.012,0,t);
    turn(b,"#96b7b6",[a+1.106*s+.278*c,.851,9.382+1.106*c-.278*s],[[.076,0],[.009,.134],[.088,.237],[.068,.291],[0,.291]],10);
  }
}

export function terrace(k:Suite) {
  const {b,lit,half,solid,colors:{dark,wood,stone,fabric,velvet}}=k;
  for(const s of [-1,1]){
    if(k.hotel.style===3 && s>0)continue;
    for(const d of [.677,half-1.812,half*.72]){
      const x=s*(d<1 ? 3.573:d);
      b.box(dark,[x,.342,.822],1.964,.611,.928);
      solid(x,.822,1.964,.928,1.27);
      for(const t of [-1,0,1])planter(b,x+t*.584,.822,.277,.487);
    }
    const x=half*.432*s;
    sofa(k,b,x,.071,4.383,3,-1,fabric,stone,[ivory,velvet,gold]);
    if(s<0 || k.hotel.style!==1){
      turn(b,wood,[x,.058,2.782],[[.46,0],[.36,.386],[.831,.463],[.831,.509],[0,.509]],20);
      solid(x,2.782,1.546,1.551,.59);
      flowers(b,x,.573,2.782,.125,dark);
    }
    for(const t of [-1,1]){
      const u=x+2.121*t,z=4.687;
      b.box(charcoal,[u,.37,z],.33,.649,.33);
      lit.box("#ffdf9f",[u,.934,z],.214,.441,.215);
      solid(u,z,.348,.348,1.18);
    }
  }
}
