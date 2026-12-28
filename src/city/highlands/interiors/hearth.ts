import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {model} from "../../harbor/model";
import {seeded} from "../../plan";
import {canvasMap} from "../../../aircraft/geometry";
import {brass,ink,slate,walnut,oak,linen,teal,white,type House} from "../houseKit";
import {flowers,ring,soft,turn,volumes,type Builder} from "./decor";
import {bookcase,sofa,readingLamp} from "./furnishings";

function hearthRug(h:House) {
  const map=canvasMap(960,680,c=>{
    const random=seeded(114);
    c.fillStyle="#cab390";c.fillRect(0,0,960,680);
    for(let k=0;k<6;k++) {
      const d=6+7*k;
      c.lineWidth=k===1 ? 7:2;
      c.strokeStyle=k%2 ? "#334e4a":"#f1e3c9";c.strokeRect(d,d,960-d*2,680-d*2);
    }
    for(let j=-3;j<=3;j++) for(let i=-4;i<=4;i++) {
      const x=480+96*i,y=340+78*j;
      for(const size of [48,35,22,9]){
        c.strokeStyle=size===48 ? "#b3845b":size===22 ? "#3c5b55":"#fcf2d9";
        c.lineWidth=size===22 ? 6:3;
        c.beginPath();c.moveTo(x-size,y);c.lineTo(x,y-size*.81);
        c.lineTo(x+size,y);c.lineTo(x,y+size*.81);c.closePath();c.stroke();
      }
    }
    for(let k=0;k<12000;k++){
      c.fillStyle=k%2 ? "#fff8ef36":"#58382b26";
      c.fillRect(random()*960,random()*680,12,1.6);
    }
  });
  const weave=new T.Mesh(new T.PlaneGeometry(7.48,5.69).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map,roughness:1}));
  weave.position.set(18,.078,-.994);weave.receiveShadow=true;
  h.room.add(weave);
}

function mantel(h:House,b:Builder) {
  h.solid(18,4.612,3.86,1.03,3.82);
  b.box("#1b1a1b",[18,1.961,4.671],3.785,3.796,.644);
  const rnd=seeded(130);
  for(let k=0;k<15;k++){
    let u=16.102;
    while(u<19.89) {
      const len=Math.min(.39+rnd()*.743,19.897-u);
      const v=4.313-rnd()*.037;
      b.box(["#434347","#595a5a","#41484a","#33373a","#635f5a"][Math.floor(rnd()*5)],
        [u+len/2,.199+.251*k,v],len-.008,.242,.15);
      u+=len;
    }
  }
  soft(b,slate,[18,.271,4.091],3.95,.294,.874,.055);
  b.box(brass,[18,.446,4.053],3.928,.051,.879);
  b.box("#0a0a0f",[18,.929,4.171],3.31,.983,.132);
  b.box(walnut,[18,1.59,4.116],3.851,.15,.576);
  b.box(brass,[18,1.503,4.088],3.802,.03,.563);
  for(const x of [16.352,19.648]) b.box(ink,[x,.94,4.039],.113,1.016,.314);
  for(let i=0;i<20;i++) {
    const x=16.617+i*.145;
    b.add(new T.CylinderGeometry(.079,.086,.411,8).rotateZ(1.49+rnd()*.28).rotateY(.78-rnd()*.4),
      i%2 ? "#4b3022":"#211c1e",[x,.566+rnd()*.041,3.961]);
    b.box(ink,[x,.539,3.761],.021,.177,.022);
  }
  b.box(ink,[18,.59,3.762],3.11,.029,.031);
  flowers(b,16.617,1.667,4.031,.172,teal);
  for(let i=0;i<3;i++){
    const x=19.132+i*.205,t=[.374,.531,.306][i];
    turn(b,brass,[x,1.665,4.036],[[.084,0],[.084,.036],[.031,.058],[.031,t],[.063,t+.03]]);
    h.glow.add(new T.CylinderGeometry(.051,.052,.18,9),"#ffde96",[x,1.776+t,4.036]);
  }
  for(let j=0;j<2;j++) b.add(new T.TorusGeometry(.621+.044*j,.018,6,50),brass,[18,2.647,4.105]);
  b.add(new T.CircleGeometry(.626,48),ink,[18,2.647,4.132]);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    b.add(new T.BoxGeometry(.026,i%3 ? .092:.144,.035).rotateZ(-a),linen,[18+.533*Math.sin(a),2.647+.533*Math.cos(a),4.085]);
  }
  b.add(new T.SphereGeometry(.059,9,6),brass,[18,2.647,4.018]);
  const hands=model();
  // Hands rotate about the centre pin, independently of the fireplace switch.
  const needle=(length:number,width:number)=>{
    hands.box(white,[0,length*.41,0],width,length,.019);
    const arm=h.movable(h.room,hands,"Mantel / clock hand");
    arm.position.set(18,2.647,4.04+width*.5);
    return arm;
  };
  const minute=needle(.504,.023),hour=needle(.341,.046);
  const start=Date.now()*.001-new Date().getTimezoneOffset()*60;
  return (time:number)=>{
    minute.rotation.z=(start+time)%3600*Math.PI/1800;
    hour.rotation.z=(start+time)%43200*Math.PI/21600;
  };
}

function fire(h:House) {
  const material=new SceneShader({
    uniforms:{time:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p;
      void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      uniform float time;
      float hash(vec2 v){return fract(52.982*fract(.06711*v.x+.005837*v.y));}
      float noise(vec2 v){
        vec2 a=floor(v),b=smoothstep(0.,1.,fract(v));
        return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),
          mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
      }
      void main(){
        float y=p.y,t=time*2.5;
        vec2 a=vec2(p.x*27.,y*2.53-t);
        a.x+=y*(2.9*noise(a*.38)-1.62)+.62*sin(a.x*.79+t+.54*a.y);
        float n=noise(a)*.71+noise(a*2.32-t*.53)*.29;
        float f=clamp((n*.937-y)*1.46,0.,1.);
        vec3 col=mix(vec3(1.,.064,.001),vec3(1.,.683,.076),smoothstep(.12,.62,f));
        col+=vec3(.08,.19,.48)*smoothstep(.56,.91,f);
        col+=vec3(.041,.12,.62)*(1.-smoothstep(.11,.16,y));
        float edge=smoothstep(0.,.08,min(p.x,1.-p.x))*smoothstep(0.,.09,y);
        float glow=.26*pow(1.-y,2.)*(.4+n);
        gl_FragColor=vec4(col,edge*(smoothstep(0.,.28,f)+glow));
        #include <colorspace_fragment>
      }`
  });
  const flame=new T.Mesh(new T.PlaneGeometry(3.129,.876),material);
  flame.position.set(18,.949,3.858);flame.rotation.y=Math.PI;
  flame.name="Great room / flame";flame.visible=false;h.room.add(flame);
  const spill=new T.Mesh(new T.PlaneGeometry(4.55,2.7).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xff6715,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,map:canvasMap(256,128,c=>{
        const g=c.createRadialGradient(128,94,3,128,94,97);
        g.addColorStop(0,"#ffbc72");g.addColorStop(.95,"#ff700000");
        c.fillStyle=g;c.fillRect(0,0,256,128);
      })}));
  spill.position.set(18,.073,2.736);spill.visible=false;h.room.add(spill);
  h.action(18,2.782,2.15,"Great room / hearth","Light fire","Extinguish",on=>{
    flame.visible=spill.visible=on;
    return on ? "Gas fireplace burning.":"Fireplace off.";
  });
  return (time:number)=>{
    if(!flame.visible)return;
    material.uniforms.time.value=time;
    spill.material.opacity=.5+.041*Math.sin(time*11)+.035*Math.sin(time*17);
  };
}

export function hearth(h:House) {
  const b=model();
  hearthRug(h);
  sofa(h,b,18,.079,-3.313,6,1,"#eee1c8","#c0a67f",[teal,"#b85b3f","#e3aa54"],.936);
  readingLamp(h,b,14.45,-3.959,.065);
  for(const side of [-1,1]) bookcase(h,b,18+side*3.053,.063,4.62,2.256,-1,side+4);
  turn(b,walnut,[21.849,.068,-3.166],[[.41,0],[.409,.055],[.196,.18],[.17,.388],[.348,.523],[.35,.601],[0,.601]],26);
  ring(b,brass,[21.849,.67,-3.166],.355,.014);
  flowers(b,21.849,.675,-3.166,.189,linen);
  h.solid(21.849,-3.166,.73,.73,.764);
  for(const x of [16.971,19.012]) {
    turn(b,walnut,[x,.077,-1.351],[[.451,0],[.42,.059],[.233,.409],[.384,.471]]);
    ring(b,brass,[x,.135,-1.351],.423,.019);
  }
  soft(b,oak,[18,.527,-1.351],3.61,.123,1.299,.059);
  soft(b,"#e4d4b5",[18,.604,-1.351],3.65,.067,1.339,.032);
  h.solid(18,-1.351,3.651,1.34,.638);
  volumes(b,18.522,.639,-1.299);
  flowers(b,19.278,.639,-1.548,.129,"#8e5339");
  turn(b,brass,[17.226,.639,-1.298],[[.134,0],[.14,.038],[.401,.146],[.395,.169],[0,.062]],26);
  for(let i=0;i<7;i++)b.add(new T.IcosahedronGeometry(.102,1),i%2 ? "#dc6e2a":"#aa3323",
    [17.226+.224*Math.sin(i*1.047),i===6 ? .919:.833,-1.298+.21*Math.cos(i*1.047)]);
  const clock=mantel(h,b),animate=fire(h);
  h.decor(b,"Great room / fireside library");
  return (time:number)=>{clock(time);animate(time);};
}
