import * as T from "three";
import {model} from "../../harbor/model";
import {leaf,turn,ring,type Builder} from "../../highlands/interiors/decor";
import {charcoal,gold,ivory} from "../kit";

type V=[number,number,number];
const brass="#e0ab58",porcelain="#e8d9bd",jade="#265751";

function cascade(b:Builder,lit:Builder,motion:Builder) {
  turn(b,jade,[0,.22,0],[[1.56,0],[1.68,.29],[1.63,.38],[1.51,.38],[1.46,.12],[0,.12]],44);
  lit.add(new T.CylinderGeometry(1.513,1.48,.065,48),"#369891",[0,.486,0]);
  turn(b,porcelain,[0,.48,0],[[.68,0],[.47,.148],[.225,.422],[.115,2.65],[0,2.65]],26);
  for(const [i,y] of [1.44,2.213,2.992].entries()){
    const r=1.066-.288*i;
    turn(b,porcelain,[0,y,0],[[.17,-.38],[r*.64,-.26],[r,-.085],[r,0],[r*.85,0],[0,-.14]],34);
    ring(b,gold,[0,y-.043,0],r,.039);
    lit.add(new T.CylinderGeometry(r*.923,r*.78,.049,32),"#7acfc8",[0,y-.024,0]);
    const n=20-4*i;
    for(let j=0;j<n;j++) {
      const a=j*2*Math.PI/n+i*.486,dx=Math.sin(a),dz=Math.cos(a);
      const p=(t:number):V=>[dx*(r-.067+.269*t),y+.149*t-(i ? .937:1.106)*t*t,dz*(r-.067+.269*t)];
      for(let k=0;k<6;k++) {
        lit.span(j%2 ? "#99e8da":"#57acc2",p(k/6),p((k+1)/6),.018);
      }
      lit.add(new T.OctahedronGeometry(.062).scale(1.27,.51,1.27),"#b0e6d3",p(.991));
    }
  }
  const crown:V=[0,3.264,0];
  b.add(new T.SphereGeometry(.264,18,12),brass,crown);
  ring(lit,ivory,crown,.274,.019);
  for(let i=0;i<32;i++){
    const a=i*.19635,x=Math.cos(a),z=Math.sin(a);
    leaf(b,[x*.25,.52,z*.25],a,.978,.21,.154,i%2 ? jade:"#628557");
    motion.add(new T.OctahedronGeometry(.052).scale(1,2.45,1),"#c3fcf2",
      [x*1.454,.693+.094*Math.cos(3*a),z*1.454]);
    if(i%2)continue;
    for(let j=0;j<7;j++)leaf(b,[x*1.242,.666,z*1.242],a+j*.898,.137,.125,.042,"#fff4dc");
  }
}

// Carved hull with tapering sections, a raised sheer line and curved cloth sails.
function clipper(b:Builder,_lit:Builder,m:Builder) {
  turn(b,"#31545b",[0,.222,0],[[1.57,0],[1.38,.168],[1.292,.51],[1.625,.61],[1.625,.74],[0,.74]],36);
  for(const s of [-1,1])m.box(gold,[0,1.112,s*.53],.089,.307,.069);
  const hull=(i:number,t:number,s:number):V=>{
    const a=i*Math.PI/16;
    return [s*(.24+.147*t)*Math.sin(a),1.201+.12*Math.cos(2*a)+.54*t,-Math.cos(a)*(1.25+.394*t)];
  };
  for(let i=0;i<16;i++)for(const s of [-1,1]) {
    for(let j=0;j<3;j++){
      const from=[0,.36,.89][j],to=[.36,.89,1][j];
      const a=hull(i,from,s),c=hull(i+1,from,s),d=hull(i+1,to,s),e=hull(i,to,s);
      m.faces(["#b95538",charcoal,porcelain][j],[a,c,d,a,d,e]);
    }
    const a=hull(i,1,s),c=hull(i+1,1,s);
    m.faces("#af7758",[a,c,[0,c[1],c[2]],a,[0,c[1],c[2]],[0,a[1],a[2]]]);
    m.span(gold,a,c,.03);
    if(i>1 && i<14)m.add(new T.CylinderGeometry(.042,.042,.061,7).rotateZ(Math.PI/2),brass,hull(i,.68,s));
  }
  function sail(z:number,w:number,height:number,cloth:string){
    const p=(i:number,j:number):V=>{
      const y=i/7,t=j/6;
      return [.341*Math.sin(Math.PI*t)*(1-y),1.923+height*y+.088*t,z+t*w*(1-y)];
    };
    for(let j=0;j<6;j++) {
      for(let i=0;i<7;i++){
        const a=p(i,j),c=p(i,j+1),d=p(i+1,j+1),e=p(i+1,j);
        m.faces(i===2 ? "#c77143":cloth,[a,c,e,...(i===6 ? []:[c,d,e])]);
      }
      m.span(gold,p(0,j),p(0,j+1),.026);
    }
  }
  for(const [z,h,w] of [[-.32,2.377,1.067],[.89,1.76,.74]]) {
    const top:V=[0,2.017+h,z];
    m.box("#694337",[0,1.788+(h+.19)*.5,z],.046,h+.352,.047);
    for(const s of [-1,1])m.span(charcoal,top,[s*.313,1.698,z+.123],.012);
    m.faces("#b84936",[top,[0,top[1]-.196,z],[.132,top[1]-.073,z+.435]]);
    sail(z+.043,w,h,"#f3dbad");
  }
  sail(-.367,-1.362,2.222,"#fff8dd");
  m.span(gold,[0,1.714,-1.253],[0,2.087,-1.962],.05);
  m.span(charcoal,[0,4.4,-.311],[0,2.071,-1.916],.012);
}

function cherry(b:Builder,lit:Builder,petals:Builder) {
  turn(b,"#773a39",[0,.228,0],[[1.53,0],[1.65,.332],[1.589,.401],[0,.401]],32);
  ring(b,brass,[0,.588,0],1.633,.025);
  b.add(new T.CylinderGeometry(1.552,1.511,.03,38),"#4a5942",[0,.636,0]);
  const root:V=[0,.637,0],fork:V=[.279,1.985,.129];
  function limb(a:V,c:V,r:number) {
    const d=new T.Vector3(...c).sub(new T.Vector3(...a));
    b.add(new T.CylinderGeometry(r*.61,r,d.length(),8),"#542d26",
      [(a[0]+c[0])*.5,(a[1]+c[1])*.5,(a[2]+c[2])*.5],
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
  }
  limb(root,[-.119,1.324,.124],.29);
  limb([-.119,1.3,.124],fork,.213);
  for(let i=0;i<16;i++) {
    const a=i*2.4,x=Math.cos(a),z=Math.sin(a),d=1.412-i*.071;
    limb(root,[x*.84,.608,z*.84],.129);
    const middle:V=[x*d*.633,2.19+i*.083,z*d*.628];
    limb(i%3 ? fork:[-.121,1.376,.124],middle,.111);
    const tip:V=[x*d,2.618+i*.11,z*d];
    limb(middle,tip,.07);
    for(let j=0;j<11;j++){
      const p:V=[tip[0]+.412*Math.cos(j*2.4),tip[1]+.17*Math.sin(i+j*1.323),tip[2]+.443*Math.sin(j*2.4)];
      b.add(new T.IcosahedronGeometry(.273).scale(1.25,.76,1.193),["#ce6471","#eb9091","#ffbeb6","#ffd0b5"][(i+j)%4],p);
      const t=j/11,r=.49+(i+j*7)%13*.081;
      petals.add(new T.OctahedronGeometry(.039).scale(1,.32,.69).rotateZ(j*2.4),"#ffcdcb",
        [x*r,.671+t*1.93,z*r]);
      leaf(b,[x*1.12,.635,z*1.12],a+t*3-1.5,.395,.143+t*.23,.071,j%3 ? "#577441":"#304b39");
    }
    if(i%2)continue;
    const p:V=[x*1.053,1.504+.241*Math.cos(a*3),z*1.053];
    b.span(gold,[p[0],tip[1],p[2]],p,.016);
    lit.add(new T.SphereGeometry(.128,10,6).scale(1,1.31,1),"#ffad74",p);
    for(const s of [-1,1])b.box(gold,[p[0],p[1]+s*.153,p[2]],.131,.061,.131);
  }
}

function armillary(b:Builder,lit:Builder,motion:Builder) {
  turn(b,"#224664",[0,.22,0],[[1.56,0],[1.48,.207],[.642,.549],[.562,.813],[0,.813]],32);
  const centre:V=[0,2.735,0];
  b.box(gold,[0,1.898,0],.041,1.875,.041);
  lit.add(new T.SphereGeometry(.321,24,16),"#ffdda2",centre);
  for(let i=0;i<6;i++) {
    const r=.644+i*.202,a=i*1.067,beta=.181+1.144*i;
    const arc=new T.TorusGeometry(r,.026,6,64).rotateX(beta).rotateY(a);
    motion.add(arc,i%2 ? brass:porcelain,centre);
    for(let j=0;j<16;j++) {
      const p=new T.Vector3(Math.cos(j*Math.PI/8)*r,Math.sin(j*Math.PI/8)*r,0);
      p.applyEuler(new T.Euler(beta,a,0,"YXZ")).add(new T.Vector3(...centre));
      motion.add(new T.SphereGeometry(j===i*2 ? .151:.035,10,7),
        j===i*2 ? ["#cf5541","#6e96ca","#d38449","#80c1c7","#d6ab76","#31888e"][i]:gold,p.toArray());
    }
  }
}

export function sculpture(index:number) {
  const b=model(),lit=model(),motion=model(),group=new T.Group();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>",
      "#include <color_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.51,.42,.35);");
  };
  turn(b,charcoal,[0,.133,0],[[1.69,0],[1.69,.104],[0,.104]],42);
  ring(lit,ivory,[0,.222,0],1.689,.016);
  for(const y of [4.974,5.134])ring(b,brass,[0,y,0],1.647,.049);
  ring(lit,ivory,[0,5.056,0],1.64,.039);
  [cascade,clipper,cherry,armillary][index](b,lit,motion);
  const rotor=new T.Mesh(motion.finish(),mat);
  rotor.name="Kinetic";
  group.add(new T.Mesh(b.finish(),mat),new T.Mesh(lit.finish(),new T.MeshBasicMaterial({vertexColors:true})),rotor);
  return group;
}
