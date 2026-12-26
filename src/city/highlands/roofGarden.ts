import * as T from "three";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import {canvasMap} from "../../aircraft/geometry";
import {skyFlight,roofEdge,upper,rooftop as y} from "./floors";
import {walnut,teal,oak,ink,white,brass,slate,linen,type House} from "./houseKit";
import {flowers,leaf,turn,ring,volumes,rug,soft,type Builder} from "./interiors/decor";
import {sofa} from "./interiors/furnishings";
import {buildWaterGarden} from "./waterGarden";

const {start,end,width,z,steps}=skyFlight;
const {left,right,near,far}=roofEdge;
const low=z-width/2,high=z+width/2;
const sea="#266264",stone="#ded1b9";

function upperFlight(h:House) {
  const m=h.outside,b=h.inside;
  const run=(end-start)/steps,rise=(y-upper)/steps;
  for(let i=0;i<steps;i++) {
    const a=start+(i+.5)*run,t=upper+(i+1)*rise;
    m.box(walnut,[a,t-rise/2,z],run,rise,width);
    b.box("#c68f5f",[a-.014,t-.028,z],run+.03,.056,width+.024);
    h.glow.box("#ffd784",[a-run*.5-.004,t-.075,z],.024,.017,width-.168);
  }
  for(const s of [-1,1]){
    const v=z+s*width/2;
    m.span(ink,[start,upper-.143,z+.719*s],[end,y-.143,z+.719*s],.175);
    b.span(brass,[start,upper+1.058,v-.104*s],[end,y+1.058,v-.104*s],.065);
    b.box(oak,[(start+end)/2,y+1.058,v],end-start,.078,.089);
    for(let i=0;i<=steps;i+=2) {
      const u=start+i*run,a=upper+i*rise;
      b.box(ink,[u,a+.521,v],.042,1.068,.042);
      b.box(brass,[u,a+1.058,v-.047*s],.038,.042,.14);
      if(i<steps){
        b.box(ink,[u,y+.521,v],.042,1.068,.042);
        h.glass.box("#99c1bd",[u+run,y+.526,v],run*2,1.052,.029);
        b.box(oak,[u+run,(y+a)/2-.127,v],run*2-.041,Math.max(.04,y-a-.249),.077);
      }
    }
    h.solid((start+end)/2,v,end-start,.105,y+1.101,upper);
  }
  h.solid(start,z,.068,width,y+1.086,y);
  h.solid(end,z,.07,width,y-.34,upper);
  b.box(oak,[start,y+1.058,z],.075,.078,width);
  h.glass.box("#99c1bd",[start,y+.52,z],.032,1.052,width);
  b.box(walnut,[end,(y+upper)/2-.172,z],.116,y-upper-.344,width);
  const sign=new T.Mesh(new T.PlaneGeometry(1.938,.425),new T.MeshBasicMaterial({map:canvasMap(780,172,c=>{
    c.fillStyle="#143938";c.fillRect(0,0,780,172);
    c.strokeStyle="#ca955d";c.lineWidth=4;c.strokeRect(11,11,758,150);
    c.fillStyle="#fff2d9";c.font="bold 44px sans-serif";c.fillText("02    /    R O O F   G A R D E N",37,105);
    c.translate(1392,0);c.scale(-1,1);
    c.fillStyle="#e6c282";c.fillRect(666,82,58,7);c.beginPath();
    c.moveTo(701,63);c.lineTo(726,85);c.lineTo(701,109);c.lineTo(698,102);
    c.lineTo(715,85);c.lineTo(698,69);c.fill();
  })}));
  sign.position.set(15.799,upper+1.907,low-.065);
  sign.rotation.y=Math.PI;
  h.room.add(sign);
}

function deck(h:House) {
  const m=h.outside,b=h.inside;
  function floor(a:number,r:number,u:number,v:number) {
    m.box("#b89572",[(a+r)/2,y-.197,(u+v)/2],r-a,.394,v-u);
    for(let j=a+.16;j<r;j+=.199)b.box("#9f8064",[j,y+.001,(u+v)/2],.009,.003,v-u);
  }
  floor(left,right,near,low);floor(left,right,high,far);
  floor(left,start,low,high);floor(end,right,low,high);
  function rail(x:number,v:number,l:number,w:number){
    const a=Math.max(l,.059),t=Math.max(w,.059);
    h.glass.box("#89bdbf",[x,y+.572,v],a,1.129,t);
    m.box(ink,[x,y+1.133,v],a+.032,.063,t+.032);
    m.box(slate,[x,y+.074,v],a+.063,.148,t+.063);
    h.solid(x,v,a,t,y+1.16,y);
    const n=Math.ceil(Math.max(l,w)/2.224);
    for(let i=1;i<=n;i++){
      const u=x+l*(i/n-.5),p=v+w*(i/n-.5);
      b.box(slate,[u,y+.579,p],.059,1.118,.059);
      b.box(brass,[u,y+1.132,p],.101,.101,.101);
      h.glow.box("#ffce83",[u,y+.201,p],.096,.16,.096);
    }
  }
  for(const a of [left,right])rail(a,(near+far)/2,0,far-near);
  for(const a of [near,far])rail((left+right)/2,a,right-left,0);
  upperFlight(h);
  for(const x of [5.37,7.42,9.45])h.lighting.light(x,-4.861,3.1,y);
  for(const x of [3.39,11.37])for(const v of [-1.686,-7.954])h.lighting.light(x,v,2.21,y);
}

function* terracePlants(h:House) {
  const b=model(),rng=seeded(4174);
  const bloom=new T.IcosahedronGeometry(.079);
  function planter(x:number,v:number,l:number,w:number) {
    soft(b,stone,[x,y+.301,v],l,.602,w,.071);
    b.box("#58422c",[x,y+.609,v],l-.218,.019,w-.211);
    b.box(teal,[x,y+.098,v],l+.025,.076,w+.019);
    h.solid(x,v,l,w,y+.896,y);
    for(let i=0;i<l*w*6;i++){
      const u=x+(rng()-.5)*(l-.5),p=v+(rng()-.5)*(w-.53);
      const a=.18+rng()*.31;
      b.addOwned(new T.IcosahedronGeometry(a).scale(1,1.23,1),i%2 ? "#3b7146":"#639045",[u,y+a+.526,p]);
      for(let j=0;j<8;j++)leaf(b,[u,y+.629,p],j*2.4,.112+.266*rng(),a*2.3,.069,"#407040");
      if(i%2===0)for(let j=0;j<4;j++) {
        const g=p+.146*Math.sin(j),q=u+.104*Math.cos(j),t=y+1.06+rng()*.348;
        b.span("#536142",[u,y+.736,p],[q,t,g],.017);
        b.add(bloom,i%4 ? "#f5cf9a":"#b386c6",[q,t,g]);
      }
    }
  }
  for(const [v,width] of [[near+.803,1.341],[far-.797,1.334]]) {
    for(const x of [4.41,10.829,17.731]) {
      planter(x,v,5.457,width);
      yield;
    }
  }
  for(const v of [-7.771,-2.514,2.517,7.769]) {
    planter(left+.898,v,1.358,3.416);
    yield;
  }
  h.decor(b,"Roof garden / lavender beds");
  yield;
  // Espalier citrus in tall planters, framing the open sight line.
  const crown=new T.IcosahedronGeometry(.603).scale(1,.794,1);
  const fruit=new T.IcosahedronGeometry(.078);
  for(const [x,v] of [[11.635,-9.214],[5.14,8.912],[13.573,2.387],[21.485,-8.874]]) {
    turn(b,sea,[x,y,v],[[.414,0],[.517,.067],[.677,.806],[.737,.955],[.686,1.023],[0,1.023]],22);
    ring(b,brass,[x,y+.95,v],.739,.024);
    b.add(new T.CylinderGeometry(.063,.144,1.641,9),walnut,[x,y+1.616,v]);
    for(let i=0;i<18;i++){
      const a=i*2.409,r=.226+.643*rng(),u=x+r*Math.cos(a),p=v+r*Math.sin(a),t=y+2.421+rng()*.721;
      b.span(walnut,[x,y+1.591,v],[u,t,p],.078);
      b.add(crown,["#306440","#54833b","#83a43e"][i%3],[u,t,p]);
      for(let k=0;k<3;k++){
        const q=a+.275*(k-1);
        b.add(fruit,"#fb9c29",[u+.507*Math.cos(q),t-.221+.172*Math.sin(k),p+.486*Math.sin(q)]);
      }
    }
    h.solid(x,v,1.28,1.28,y+3.46,y);
    yield;
  }
  h.decor(b,"Roof garden / citrus");
}

function sunsetCanopy(h:House,b:Builder) {
  const x=7.42,v=-4.851;
  for(const s of [-1,1]) {
    const u=x+3.907*s;
    for(const d of [-1,1]){
      const p=v+3.119*d;
      h.outside.box(walnut,[u,y+1.683,p],.231,3.364,.231);
      b.box(slate,[u,y+.392,p],.29,.784,.29);
      b.box(brass,[u,y+.78,p],.316,.075,.316);
      h.solid(u,p,.257,.257,y+3.36,y);
      for(let i=0;i<8;i++){
        b.span(i%2 ? linen:white,[u-s*(.242+.108*i),y+3.214,p],[u-s*(.252+.048*i),y+1.022,p],.094);
        b.span(i%2 ? linen:white,[u-s*(.252+.048*i),y+1.022,p],[u-s*(.194+.101*i),y+.061,p],.098);
      }
      b.box(teal,[u-s*.401,y+1.035,p],.578,.183,.155);
    }
    h.outside.box(ink,[x,y+3.35,v+s*3.119],8.492,.282,.263);
    h.outside.box(ink,[u,y+3.39,v],.216,.194,6.941);
    for(let i=0;i<15;i++) {
      const a=(j:number)=>3.217-.612*Math.sin(Math.PI*j/15);
      b.span(ink,[u,y+a(i),v-3.124+.416*i],[u,y+a(i+1),v-3.124+.416*(i+1)],.017);
      h.glow.add(new T.SphereGeometry(.054,6,4),"#ffdf99",[u,y+a(i)-.054,v-3.124+.416*i]);
    }
  }
  for(let j=0;j<19;j++)h.outside.box(oak,[x-4.119+j*.457,y+3.55,v],.166,.187,7.033);
  const awning=model();
  for(let j=0;j<16;j++){
    awning.box(j%2 ? "#ebd9b0":"#c8b897",[.247+j*.492,0,0],.495,.054,6.323);
    awning.box(linen,[.49+j*.492,.036,0],.049,.108,6.335);
  }
  const fabric=h.movable(h.room,awning,"Garden pavilion / shade");
  fabric.position.set(3.49,y+3.725,v);
  fabric.scale.x=.134;
  let target=.134,last=0;
  h.action(11.345,-1.657,2.145,"Rooftop / sail shade","Extend awning","Retract awning",on=>{
    target=on ? .99:.134;
    return on ? "The pavilion canopy is open.":"Canopy stowed for stargazing.";
  },y);
  b.box(ink,[11.476,y+1.296,-1.744],.141,.252,.183);
  h.glow.box("#badfbd",[11.556,y+1.305,-1.744],.042,.127,.127);
  return (time:number)=>{
    const d=Math.max(0,time-last);last=time;
    fabric.scale.x=T.MathUtils.damp(fabric.scale.x,target,2.24,d);
  };
}

export function* buildRoofGarden(h:House) {
  deck(h);
  yield;
  yield* terracePlants(h);
  yield;
  const b=model();
  const move=sunsetCanopy(h,b);
  yield;
  const pond=yield* buildWaterGarden(h);
  yield;
  const center=7.431;
  rug(h,center,-4.863,6.09,5.44,y+.012,"#256160","#503e38");
  for(const s of [-1,1]){
    sofa(h,b,center,y+.026,-4.86+2.054*s,4,-s,"#f6edd0","#bda379",[sea,"#af5b37",teal]);
    const u=center+1.58*s;
    turn(b,walnut,[u,y+.012,-4.86],[[.487,0],[.351,.09],[.196,.421],[.556,.531],[.554,.579],[0,.579]]);
    ring(b,brass,[u,y+.591,-4.86],.558,.017);
    if(s>0)flowers(b,u,y+.599,-4.85,.175,teal);
    else volumes(b,u,y+.605,-4.81);
  }
  h.solid(7.43,-4.86,4.224,1.02,y+.63,y);
  turn(b,slate,[center,y+.016,-4.86],[[.646,0],[.656,.095],[.833,.337],[.818,.473],[.931,.546],[.938,.628],[0,.628]],32);
  ring(b,brass,[center,y+.633,-4.86],.932,.022);
  for(let i=0;i<19;i++){
    const a=i*2.4,r=.767*Math.sqrt(i/19),t=.124+.077*(1+Math.sin(i));
    const u=center+r*Math.cos(a),v=-4.86+r*Math.sin(a);
    b.add(new T.CylinderGeometry(.089,.091,t,10),white,[u,y+.636+t/2,v]);
    h.glow.add(new T.SphereGeometry(.033,6,4).scale(1,2.09,1),"#ffd687",[u,y+.651+t,v]);
  }
  h.decor(b,"Roof garden / lantern pavilion");
  return (seconds:number)=>{move(seconds);pond(seconds);};
}
