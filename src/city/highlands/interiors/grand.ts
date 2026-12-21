import * as T from "three";
import {model} from "../../harbor/model";
import {brass,white,ink,type House} from "../houseKit";
import {soft,turn} from "./decor";
import {nocturne} from "./score";

export function grand(h:House) {
  const b=model(),black="#12151b",gold="#d5a563";
  // The lid, harp and case share one bent rim. Origin is the bass hinge.
  const rim=new T.Shape();
  rim.moveTo(0,0);rim.lineTo(-1.72,0);rim.lineTo(-1.72,.48);
  rim.bezierCurveTo(-1.72,1.14,-1.12,.94,-1,1.51);
  rim.bezierCurveTo(-.9,2.21,0,2.26,0,1.63);
  rim.closePath();
  function layer(y:number,t:number,c:string,tilt=0) {
    const g=new T.ExtrudeGeometry(rim,{depth:t,bevelEnabled:false,curveSegments:14});
    g.rotateX(Math.PI/2).rotateZ(tilt);
    b.add(g,c,[7.47,y,2.62]);
  }
  layer(1.05,.294,black);
  layer(1.059,.014,gold);
  layer(1.101,.044,black,-.41);
  for(const [x,z] of [[7.34,2.59],[5.88,2.59],[7.07,4.34]]) {
    turn(b,black,[x,.119,z],[[.035,0],[.061,.11],[.073,.48],[.11,.56],[.108,.65]]);
    b.add(new T.SphereGeometry(.053,10,6),gold,[x,.126,z]);
    b.add(new T.CylinderGeometry(.072,.068,.058,12),brass,[x,.218,z]);
  }
  b.span(black,[5.99,1.064,3.01],[6.08,1.657,3.32],.034);
  for(let i=0;i<52;i++) {
    const x=7.38-i*.03,len=1.58-i*.024+.12*Math.sin(i*.15);
    b.box("#896337",[x,1.063,2.68+len*.5],.007,.007,len);
    b.box(ink,[x,1.077,2.729],.014,.035,.025);
  }
  for(let i=0;i<4;i++) b.span("#ca8a39",[7.32-i*.365,1.086,2.679],[7.36-i*.315,1.086,4.29-i*.392],.036);
  soft(b,black,[6.61,.797,2.468],1.72,.113,.417,.022);
  for(const x of [5.806,7.414]) soft(b,black,[x,.875,2.47],.111,.14,.41,.027);
  b.box(gold,[6.61,.813,2.256],1.698,.009,.013);
  const keys=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),88);
  keys.name="Gallery / 88 keys";
  const key=new T.Matrix4(),positions:number[]=[];
  let n=0,last=-1;
  function strike(i:number,down:boolean) {
    const x=positions[i],dark=x%1!==0;
    key.makeScale(dark ? .016:.027,dark ? .046:.034,dark ? .207:.324)
      .setPosition(7.345-x*.02884,(dark ? .911:.87)-(down ? .023:0),dark ? 2.533:2.473);
    keys.setMatrixAt(i,key);
  }
  for(let i=0;i<88;i++) {
    const dark=[1,3,6,8,10].includes((i+21)%12);
    positions.push(dark ? n-.5:n++);
    strike(i,false);
    keys.setColorAt(i,new T.Color(dark ? black:white));
  }
  h.room.add(keys);
  b.box(black,[6.61,1.17,2.64],.755,.43,.04);
  for(const s of [-1,1]) {
    b.box(white,[6.61+s*.169,1.18,2.613],.329,.372,.02);
    for(let i=0;i<5;i++) {
      const y=1.306-.065*i,x=6.61+s*.17;
      for(let j=0;j<5;j++) b.box("#665e56",[x,y+j*.005,2.601],.283,.0015,.002);
      for(let j=0;j<12;j++) b.box(ink,[x-.13+.023*j,y+.01+.008*Math.sin(i*j),2.598],.009,.01,.003);
    }
    b.box(black,[6.61+s*.092,.502,2.65],.043,.521,.048);
  }
  b.box(black,[6.61,.229,2.65],.294,.116,.123);
  for(let j=-1;j<=1;j++) soft(b,brass,[6.61+j*.073,.213,2.521],.045,.035,.19,.014);
  for(const x of [6.24,6.98]) for(const z of [1.626,1.952]) b.box(black,[x,.29,z],.057,.429,.057);
  soft(b,"#482c26",[6.61,.545,1.79],.917,.135,.477,.055);
  for(let i=0;i<5;i++) for(let j=0;j<2;j++)
    soft(b,"#643e32",[6.247+i*.181,.605,1.681+.217*j],.182,.049,.218,.024);
  h.decor(b,"Concert grand / ebony and gold",
    new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.31,metalness:.19}));
  h.solid(6.61,3.445,1.72,2.35,1.73);
  h.solid(6.61,1.79,.92,.48,.64);
  let start:number|undefined;
  h.action(6.61,1.088,1.44,"Gallery / concert grand","Play nocturne","Stop music",on=>{
    start=on ? NaN:undefined;
    return on ? "Now playing: Nocturne on Lake Alder.":"Piano stopped.";
  });
  return (time:number)=>{
    if(Number.isNaN(start)) start=time;
    const elapsed=start===undefined ? undefined:Math.max(0,time-start);
    const note=elapsed===undefined ? -1:nocturne(elapsed).pitch-21;
    if(note!==last) {
      if(last>=0) strike(last,false);
      if(note>=0) strike(note,true);
      keys.instanceMatrix.needsUpdate=true;
      last=note;
    }
    return elapsed;
  };
}
