import * as T from "three";
import {model} from "../../harbor/model";
import {seeded} from "../../plan";
import {canvasMap} from "../../../aircraft/geometry";
import {ink,brass,walnut,oak,linen,white,type House} from "../houseKit";
import {flowers,leaf,ring,rug,soft,turn,volumes} from "./decor";
import {grand} from "./grand";

function cranes(c:CanvasRenderingContext2D) {
  const random=seeded(331);
  const tint=c.createLinearGradient(0,0,0,576);
  tint.addColorStop(0,"#efca8f");tint.addColorStop(.6,"#edd9b4");tint.addColorStop(1,"#70918c");
  c.fillStyle=tint;c.fillRect(0,0,1280,576);
  c.fillStyle="#c04825";c.beginPath();c.arc(262,175,118,0,Math.PI*2);c.fill();
  for(let j=0;j<3;j++){
    c.fillStyle=["#ba8254","#8f8268","#436761"][j];c.beginPath();c.moveTo(0,576);
    for(let i=0;i<=1280;i+=3)c.lineTo(i,327+45*j+24*Math.sin(i*.011+j)+19*Math.sin(i*.004)+5*random());
    c.lineTo(1280,576);c.fill();
  }
  for(let j=0;j<580;j++){
    c.fillStyle=j%3 ? "#b0b390":"#edce8c";
    c.fillRect(random()*1280,391+random()*185,8+random()*72,1+random()*3);
  }
  for(const [x,y,scale,tilt] of [[190,246,.67,-.16],[446,191,1.02,-.07],[698,275,.64,.11],
    [902,167,.91,-.09],[1070,214,.42,.091]]) {
    c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(tilt);
    c.strokeStyle="#233431";c.fillStyle="#233431";c.lineWidth=3.8;
    for(const a of [-3,4]){
      c.beginPath();c.moveTo(-21,a);c.lineTo(-117,a+7);c.lineTo(-134,a+6);c.stroke();
    }
    c.lineWidth=13;c.beginPath();c.moveTo(29,0);c.bezierCurveTo(99,-2,88,-33,137,-21);c.stroke();
    c.beginPath();c.moveTo(129,-26);c.lineTo(199,-23);c.lineTo(136,-16);c.fill();
    c.fillStyle="#c33a21";c.beginPath();c.ellipse(135,-26,12,5,.09,0,2*Math.PI);c.fill();
    c.fillStyle="#fff9dd";c.beginPath();c.ellipse(-7,1,66,18,-.047,0,2*Math.PI);c.fill();
    for(const s of [-1,1]){
      c.save();c.scale(1,s);
      c.fillStyle="#20353c";c.beginPath();c.moveTo(-58,3);c.quadraticCurveTo(-92,23,-109,105);
      c.lineTo(26,57);c.lineTo(34,2);c.fill();
      for(let j=0;j<12;j++){
        c.fillStyle=j%2 ? "#f4dfbf":"#fff5d7";
        c.beginPath();c.ellipse(-38+7*j,25+1.92*j,54+j*2,9,-.57-.085*j,0,2*Math.PI);c.fill();
      }
      c.restore();
    }
    c.restore();
  }
  for(let i=0;i<460;i++) {
    const u=1280*random(),t=82+random()*231*Math.pow(Math.abs(u-620)/650,2),d=107*random()-54;
    c.strokeStyle=i%2 ? "#254440":"#406256";c.lineWidth=1+random()*5;
    c.beginPath();c.moveTo(u,590);c.quadraticCurveTo(u,582-t*.54,u+d,581-t);c.stroke();
    c.fillStyle=i%3 ? "#8b5e32":"#dca650";c.beginPath();c.ellipse(u+d,581-t,4,16,d*.008,0,Math.PI*2);c.fill();
  }
}

function sunset(c:CanvasRenderingContext2D,random:()=>number) {
  const tint=c.createLinearGradient(0,0,0,576);
  tint.addColorStop(0,"#537d83");tint.addColorStop(.56,"#e8b07b");tint.addColorStop(1,"#e7c494");
  c.fillStyle=tint;c.fillRect(0,0,1280,576);
  c.fillStyle="#ffe2a0";c.beginPath();c.arc(774,181,104,0,Math.PI*2);c.fill();
  for(let i=0;i<5;i++) {
    const ridge=["#bd8259","#97604c","#585254","#304956","#17303a"][i];
    c.fillStyle=ridge;c.beginPath();c.moveTo(0,576);
    for(let a=0;a<=1280;a+=2) {
      const v=217+48*i+64*Math.sin(a*.008+i*2.5)+16*Math.sin(a*.027+i)+random()*13;
      c.lineTo(a,v);
      if(i>1 && random()<.36) c.lineTo(a+4,v-random()*54);
    }
    c.lineTo(1280,576);c.closePath();c.fill();
  }
  for(let i=0;i<950;i++) {
    const a=random()*1280,v=438+random()*138;
    c.fillStyle=random()<.23 ? "#e3ad69":random()<.68 ? "#305560":"#193543";
    c.fillRect(a,v,random()*131,random()*13);
  }
}

function mural(h:House,x:number,y:number,z:number,l:number,t:number,side:number) {
  const random=seeded(436);
  const map=canvasMap(1280,576,c=>{
    if(side>0)cranes(c);
    else sunset(c,random);
    for(let i=0;i<23000;i++) {
      c.fillStyle=i%2 ? "#ffe1a91e":"#18171819";
      c.fillRect(random()*1280,random()*576,1+random()*6,random()*3);
    }
  });
  const art=new T.Mesh(new T.PlaneGeometry(l,t),new T.MeshStandardMaterial({map}));
  art.position.set(x,y,z);if(side<0) art.rotation.y=Math.PI;
  art.receiveShadow=true;h.room.add(art);
  h.inside.box(ink,[x,y,z-.072*side],l+.251,t+.25,.106);
  h.inside.box("#c8a168",[x,y,z-.024*side],l+.131,t+.131,.037);
  for(const s of [-1,1]) h.inside.box(brass,[x+s*l*.169,y,z+.012*side],.033,t+.159,.056);
  h.inside.box(ink,[x,y+t/2+.274,z+.122*side],l*.68,.079,.112);
  h.glow.box("#ffdb97",[x,y+t/2+.229,z+.119*side],l*.663,.016,.097);
  for(const s of [-1,1]) h.inside.box(brass,[x+l*.238*s,y+t/2+.274,z],.035,.041,.314);
  h.lighting.light(x,z,2.91,y);
}

export function gallery(h:House) {
  const b=model(),{glow,lighting}=h;
  rug(h,6,.036,10.59,2.032);
  h.pot(23.2,-3.8,.392);
  mural(h,7.21,2.423,4.877,4.334,1.974,-1);
  mural(h,5.19,1.891,-4.875,6.65,2.33,1);
  for(const s of [-1,1]) {
    b.box(walnut,[5,.19,s*4.96],10,.26,.084);
    b.box(brass,[5,.322,s*4.955],10,.019,.095);
    for(const x of [1.19,9.69]) {
      b.box(ink,[x,2.077,s*4.933],.211,1.331,.112);
      b.box(brass,[x,2.071,s*4.845],.113,.828,.182);
      glow.add(new T.CylinderGeometry(.067,.067,1.1,12),"#fff0c7",[x,2.068,4.762*s]);
      lighting.light(x,4.61*s,2.3);
    }
    for(const x of [5,19]) {
      b.box(white,[x,3.838,s*4.685],10,.118,.625);
      glow.box("#ffe5a8",[x,3.829,s*4.352],9.99,.065,.058);
    }
  }
  // Stone bed below the open staircase. Keep the wood treads unobstructed.
  b.box("#71574b",[7.31,.14,-3.12],5.78,.14,1.919);
  const rand=seeded(41);
  for(let j=0;j<126;j++) {
    const x=4.59+5.46*rand(),z=-3.97+rand()*1.66;
    b.add(new T.IcosahedronGeometry(.087+rand()*.145).scale(1.44,.673,1),j%3 ? "#bcaf9f":"#807b73",[x,.2,z]);
    if(j%7===0) for(let i=0;i<14;i++)
      leaf(b,[x,.212,z],i*2.4,.27+rand()*.45,.215+rand()*.7,.091,i%3 ? "#3b603a":"#749342");
  }
  for(let i=0;i<29;i++) b.box(i%3 ? walnut:oak,[1.776+i*.102,1.956,4.935],.081,3.847,.121);
  soft(b,walnut,[3.19,.826,4.55],2.57,.312,.672,.054);
  soft(b,linen,[3.19,1.014,4.55],2.68,.094,.724,.043);
  h.solid(3.19,4.547,2.68,.724,1.073);
  for(const x of [2.11,4.27]) {
    for(const z of [4.37,4.75]) b.box(brass,[x,.387,z],.061,.64,.061);
    b.box(brass,[x,.119,4.561],.064,.044,.44);
  }
  for(let i=0;i<3;i++) {
    b.box(oak,[2.389+i*.8,.826,4.197],.776,.269,.034);
    b.box(brass,[2.389+i*.8,.84,4.161],.232,.036,.052);
  }
  b.add(new T.TorusGeometry(.892,.046,9,56),brass,[3.214,2.326,4.785]);
  b.add(new T.CircleGeometry(.886,56).rotateY(Math.PI),"#799196",[3.214,2.326,4.791]);
  flowers(b,2.316,1.062,4.462,.197,"#235651");
  volumes(b,3.336,1.063,4.51);
  turn(b,brass,[4.064,1.059,4.529],[[.163,0],[.163,.029],[.026,.062],[.024,.53]]);
  glow.add(new T.CylinderGeometry(.17,.266,.376,24),"#fff1ca",[4.064,1.68,4.529]);
  lighting.light(4.064,4.529,1.93);
  for(const x of [3.9,8.64,13.23,18.05]) {
    const z=x<11 ? .212:0;
    const y=x<11 ? 2.481:2.66;
    turn(b,brass,[x,3.834,z],[[0,0],[.231,0],[.231,.066]]);
    ring(b,brass,[x,y,z],.712,.022);
    ring(b,brass,[x,y+.372,z],.494,.017);
    for(let i=0;i<18;i++) {
      const a=i*2.399,r=i%2 ? .494:.714;
      const u=x+r*Math.cos(a),v=z+r*Math.sin(a),t=y+(i%2 ? .372:0);
      if(i%3===0)b.span(brass,[x,3.86,z],[u,t,v],.012);
      b.add(new T.CylinderGeometry(.036,.036,.136,8),brass,[u,t,v]);
      glow.add(new T.SphereGeometry(.102,10,7),"#fff3c9",[u,t-.117,v]);
    }
    lighting.light(x,z,3.93);
  }
  h.decor(b,"Foyer / console, atrium and brass pendants");
  return grand(h);
}
