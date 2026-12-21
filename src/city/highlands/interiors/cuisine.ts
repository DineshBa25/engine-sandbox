import * as T from "three";
import {brass,linen,white} from "../houseKit";
import {soft,turn,ring,type Builder} from "./decor";

function basil(b:Builder,x:number,y:number,z:number,r:number){
  for(let i=0;i<3;i++){
    const a=2.094*i;
    b.add(new T.SphereGeometry(r,7,4).scale(1,.124,.519).rotateZ(.246).rotateY(a),
      ["#497335","#689644","#2b603e"][i],[x+r*.84*Math.cos(a),y,z-r*.84*Math.sin(a)]);
  }
}

export function napkin(b:Builder,x:number,z:number){
  soft(b,linen,[x,1.034,z],.116,.043,.276,.019);
  b.add(new T.TorusGeometry(.061,.009,5,14).scale(1,.56,1),brass,[x,1.033,z]);
}

export function bisque(b:Builder,x:number,z:number){
  turn(b,white,[x,1.012,z],[[.075,0],[.092,.019],[.148,.093],[.153,.11],[.145,.11],[.136,.084],[.075,.019],[0,.019]],22);
  ring(b,brass,[x,1.121,z],.151,.003);
  b.add(new T.CylinderGeometry(.137,.139,.011,24),"#de5423",[x,1.097,z]);
  for(let j=0;j<3;j++){
    const a=(j+1)*1.8;
    b.add(new T.SphereGeometry(.022,8,5).scale(1.52,.282,.604).rotateY(a),white,
      [x+.066*Math.sin(a),1.104,z+.066*Math.cos(a)]);
    b.box("#cc7b34",[x+.039*Math.sin(a),1.104,z+.039*Math.cos(a)],.024,.018,.024);
  }
  basil(b,x,1.115,z,.0195);
}
export function salmon(b:Builder,x:number,z:number){
  for(let j=0;j<4;j++){
    const w=z-.067+j*.041;
    b.add(new T.CylinderGeometry(.008,.011,.234,8).rotateZ(Math.PI/2),"#62883c",[x,1.026,w]);
    b.add(new T.ConeGeometry(.014,.05,7).rotateZ(-Math.PI/2),"#455f35",[x+.118,1.025,w]);
  }
  soft(b,"#e97a48",[x-.016,1.066,z-.011],.186,.058,.127,.022,0,.28);
  for(let j=-2;j<=2;j++){
    const u=j*.031;
    b.add(new T.BoxGeometry(.008,.004,.103).rotateY(.582),"#a34525",[x+u-.016,1.096,z-.012-u*.28]);
  }
  basil(b,x+.018,1.103,z-.031,.025);
  b.add(new T.CylinderGeometry(.048,.048,.014,14,1,false,.32,Math.PI).rotateY(.74),"#ffcd37",[x-.088,1.102,z-.024]);
  for(let j=0;j<3;j++)b.add(new T.IcosahedronGeometry(.025,1),
    j%2 ? "#e9a024":"#be251d",[x-.048+j*.052,1.038,z+.093+.012*Math.sin(j)]);
}
export function gateau(b:Builder,x:number,z:number){
  const w=.103;
  for(let i=0;i<6;i++){
    const chocolate=i%2===0;
    b.add(new T.CylinderGeometry(w,w,chocolate ? .031:.013,22),
      chocolate ? "#5a2d20":i===5 ? "#351812":"#f9ca9e",[x,1.029+.045*Math.floor(i/2)+(chocolate ? 0:.021),z]);
  }
  for(let j=0;j<7;j++){
    const a=j*Math.PI*2/7,u=x+.073*Math.sin(a),v=z+.073*Math.cos(a);
    turn(b,white,[u,1.148,v],[[.022,0],[.018,.017],[.014,.017],[.014,.025],[.004,.03]],7);
    b.add(new T.IcosahedronGeometry(.015),j%2 ? "#253357":"#ac1d29",[u,1.184,v]);
    b.add(new T.CylinderGeometry(.009,.01,.007,7),"#a32c24",[x+.137*Math.sin(a),1.013,z+.137*Math.cos(a)]);
  }
  b.add(new T.ConeGeometry(.031,.068,9).rotateX(Math.PI),"#d7212a",[x,1.175,z]);
  basil(b,x,1.213,z,.019);
}
