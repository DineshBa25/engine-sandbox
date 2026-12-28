import {SceneShader} from "../../SceneShader";
import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import {ink,slate,brass,linen,walnut,type House} from "./houseKit";
import {leaf,type Builder} from "./interiors/decor";

const stone="#bdae97",pine="#274e44",path=-24.39,wall=11.16;

function plaques(h:House) {
  for(const s of [-1,1]) {
    const map=canvasMap(1024,480,c=>{
      const gold="#e0b377";
      c.fillStyle="#102c2a";c.fillRect(0,0,1024,480);
      c.strokeStyle=gold;c.lineWidth=4;c.strokeRect(15,15,994,450);
      c.textAlign="center";
      c.fillStyle=gold;c.font="bold 29px sans-serif";c.fillText("A L D E R     /     H E I G H T S",512,91);
      c.fillRect(125,80,154,2);c.fillRect(745,80,154,2);
      c.fillStyle="#fff0d9";c.font="89px Georgia, serif";c.fillText("GLASSHOUSE",512,198);
      c.strokeStyle=gold;c.lineWidth=6;c.lineCap="round";
      c.beginPath();c.moveTo(426,310);c.lineTo(513,226);c.lineTo(595,310);
      c.moveTo(335,310);c.lineTo(419,248);c.lineTo(483,310);
      c.moveTo(548,310);c.lineTo(613,258);c.lineTo(686,310);c.stroke();
      c.fillStyle=gold;c.font="bold 38px sans-serif";
      c.fillText(s<0 ? "B1    MOTOR  GALLERY":"HOUSE    /    LAKE  GARDEN",551,402);
      c.beginPath();c.moveTo(213,388);c.lineTo(112,388);
      c.moveTo(139,364);c.lineTo(112,388);c.lineTo(139,412);c.stroke();
    });
    const board=new T.Mesh(new T.PlaneGeometry(3.121,1.462),new T.MeshBasicMaterial({map}));
    board.position.set(-21.227,1.66,s*wall);
    board.rotation.y=-Math.PI/2;
    board.name=s<0 ? "Alder Heights / Motor gallery":"Alder Heights / Lake garden";
    h.room.add(board);
  }
}

// The falling sheets and the ripples where they land share a single
// material. Motion runs in villa metres so the edges keep their alignment.
function cascades(h:House,b:Builder) {
  const time={value:0};
  const water=model();
  for(const s of [-1,1]) {
    const z=s*wall;
    h.outside.box(stone,[-20.554,1.42,z],1.14,2.84,7.089);
    h.outside.box(ink,[-20.654,2.876,z],1.471,.101,7.222);
    b.box(brass,[-21.29,2.809,z],.224,.074,7.186);
    h.glow.box("#ffdf93",[-21.237,2.746,z],.095,.044,6.916);
    b.box(ink,[-20.973,1.614,z],.448,2.154,3.301);
    b.box(brass,[-21.199,1.66,z],.043,1.553,3.226);
    for(const d of [-1,1]){
      const a=z+2.547*d;
      b.box(pine,[-21.162,1.581,a],.167,2.204,1.577);
      b.box(brass,[-21.283,2.591,a],.172,.079,1.481);
      b.box(ink,[-21.294,2.532,a],.136,.042,1.457);
      for(let j=-5;j<=5;j++) b.box(slate,[-21.248,1.612,a+j*.127],.072,1.886,.034);
      water.add(new T.PlaneGeometry(1.436,1.983).rotateY(-Math.PI/2),"#ffffff",[-21.326,1.539,a]);
    }
    b.box(slate,[-21.704,.276,z],1.222,.552,7.392);
    b.box(stone,[-21.725,.547,z],1.237,.157,7.425);
    b.box(ink,[-21.686,.626,z],1.011,.033,7.125);
    water.add(new T.PlaneGeometry(.964,7.031).rotateX(-Math.PI/2),"#ffffff",[-21.692,.653,z]);
    h.glow.box("#ffdb89",[-22.319,.423,z],.029,.032,7.268);
    h.solid(-21.151,z,2.385,7.423,2.91);
  }
  h.movable(h.room,water,"Alder Heights / water curtains",new SceneShader({
    uniforms:{time,night:h.lamps},
    vertexShader:`varying vec3 p;
      void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 p;
      uniform float time,night;
      void main() {
        float d=abs(abs(p.z)-11.16);
        float spill=smoothstep(1.75,1.97,d)*(1.-smoothstep(3.13,3.34,d));
        float t=time*1.7;
        float slide=2.54-p.y;
        float run=slide+.8*abs(p.x+21.326);
        float edge=t-run+.134*sin(23.*p.z+.6*t)+.141*cos(8.*p.z-t);
        float waves=.49+.27*sin(7.*edge)+.24*sin(14.*edge+sin(26.*p.z));
        float grain=.5+.5*cos(103.*p.z+waves*5.);
        float threads=waves*grain*.35+.096*waves;
        float foam=smoothstep(1.42,2.,slide)*exp(-5.*abs(p.x+21.326));
        float shimmer=(.19+.84*spill)*(threads+.83*foam*(.32+.68*grain));
        vec3 base=mix(vec3(.022,.122,.132),vec3(.009,.044,.062),night);
        vec3 col=base+vec3(.48,.89,.85)*shimmer+vec3(.89,.64,.32)*.36*exp(-3.6*slide);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  return (seconds:number)=>{time.value=seconds;};
}

function drifts(h:House,b:Builder,s:number) {
  const rand=seeded(224+s);
  const z=20.917*s;
  h.outside.box(stone,[-21.243,.22,z],2.429,.44,9.23);
  b.box(linen,[-21.254,.448,z],2.528,.134,9.307);
  b.box("#584832",[-21.25,.51,z],2.287,.076,9.124);
  h.solid(-21.255,z,2.51,9.303,.971);
  for(let j=0;j<32;j++){
    const x=-21.25+.53*Math.sin(j*2.4),v=z+(j-15.5)*.267;
    b.add(new T.IcosahedronGeometry(.43+rand()*.19).scale(1,.87,1),j%2 ? "#658446":"#426246",[x,.633,v]);
    for(let k=0;k<6;k++)leaf(b,[x,.792,v],k*2.4,.407,.125+.443*rand(),.114,k%3 ? "#718d3e":"#a0a442");
    for(let k=-1;k<=1;k++){
      b.add(new T.IcosahedronGeometry(.114),["#ffeaa8","#e4a079","#e56539"][j%3],
        [x-.28,.98+rand()*.178,v+.156*k]);
    }
  }
  for(const i of [-1,1]){
    const x=-21.217,v=z+i*2.49;
    b.span(walnut,[x,.528,v],[x+.193,2.324,v],.214);
    for(let j=0;j<9;j++){
      const a=j*2.4,r=.551+.479*rand(),u=x+Math.sin(a)*r,q=v+Math.cos(a)*r;
      const t=2.954+rand()*.816+(1-r);
      b.span(walnut,[x+.152,1.985,v],[u,t,q],.12);
      for(let k=0;k<3;k++){
        const c=i*s<0 ? ["#d16c27","#a32f28","#e69232"]:["#346238","#517a38","#7e9d42"];
        b.add(new T.DodecahedronGeometry(.539+.213*rand()).scale(1,.729,1),c[k],[u+.119*k,t+.157*k,q]);
      }
    }
  }
}

export function gatewayGarden(h:House) {
  const b=model();
  for(const s of [-1,1]){
    drifts(h,b,s);
    const edge=s<0 ? 27.96:25.66;
    const n=s<0 ? 20:18,d=(edge-5.4)/n;
    b.box("#716555",[path,.017,(edge+5.4)*s/2],1.946,.034,edge-5.4);
    for(let j=0;j<n;j++)b.box(j%3===0 ? "#c1af95":linen,[path,.037,(5.4+d*(j+.5))*s],1.878,.021,d-.029);
    for(let j=0;j<6;j++){
      const v=(7.575+j*3.451)*s;
      b.box(ink,[-23.104,.326,v],.207,.652,.213);
      h.glow.box("#ffce83",[-23.104,.573,v],.224,.131,.225);
      b.box(brass,[-23.104,.67,v],.262,.057,.258);
      h.solid(-23.104,v,.223,.225,.666);
    }
  }
  // Turn inside the pair of light boxes at the gallery, not across
  // the wing sign or out into the highway shoulder.
  for(let j=0;j<5;j++)b.box(linen,[-24.848+j*.91,.038,-28.475],.887,.025,1.013);
  b.box(linen,[-21.157,.039,-29.451],.967,.026,.942);
  const update=cascades(h,b);
  h.decor(b,"Alder Heights / approach planting and promenade");
  plaques(h);
  return update;
}
