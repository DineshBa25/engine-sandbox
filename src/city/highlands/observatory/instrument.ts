import * as T from "three";
import {model} from "../../harbor/model";
import {brass,ink,walnut,linen,white,type House} from "../houseKit";
import {turn,ring,type Builder} from "../interiors/decor";
import {rooftop as roof} from "../floors";
import {instrument,observatory} from "./plan";

const {x,z}=instrument,blue="#154e53",gold="#e5ad64",bronze="#835133";
type V=[number,number,number];
function tripod(h:House,b:Builder){
  turn(b,blue,[x,roof,z],[[1.32,.011],[1.359,.022],[1.332,.041],[0,.041]],72);
  for(const r of [1.29,1.08,.572,.31])ring(b,gold,[x,roof+.044,z],r,.012);
  for(let j=0;j<72;j++){
    const a=j*Math.PI/36;
    const point=(r:number,q=0):V=>[x+r*Math.cos(a+q),roof+.052,z+r*Math.sin(a+q)];
    b.span(linen,point(j%3 ? 1.217:1.122),point(1.266),.013);
    if(j%9===0){
      const tip=point(j%18 ? .741:1.045);
      for(const d of [-1,1])b.faces(d>0 ? gold:white,[tip,point(.14),point(.36,d*.274)]);
    }
  }
  for(let j=0;j<3;j++){
    const a=j*2.0944-.12;
    const pos=(y:number,dx=0):V=>{
      const r=.911-y*.526;
      return [x+r*Math.cos(a)-dx*Math.sin(a),roof+y,z+r*Math.sin(a)+dx*Math.cos(a)];
    };
    b.span(ink,pos(.071),pos(.29),.112);
    b.span(walnut,pos(.174),pos(.803),.104);
    for(const d of [-1,1])b.span("#975735",pos(.58,d*.069),pos(1.355,d*.069),.074);
    for(const y of [.164,.623,.774,1.244,1.311]){
      b.span(brass,pos(y),pos(y+.048),y>.44 ? .216:.139);
      b.add(new T.IcosahedronGeometry(.033,1),gold,pos(y+.019,.099));
    }
    b.span(blue,pos(.5),[x,roof+.566,z],.047);
  }
  turn(b,ink,[x,roof+.536,z],[[0,0],[.411,.001],[.411,.044],[0,.044]],6);
  turn(b,blue,[x,roof+1.233,z],[[.316,0],[.32,.118],[.257,.209],[.186,.224],[.162,.54],[0,.54]],32);
  for(const [y,r] of [[1.25,.32],[1.357,.32],[1.43,.258],[1.558,.168]])ring(b,gold,[x,roof+y,z],r,.019);
  for(const d of [-1,1]){
    const v=z+d*.257;
    b.span(brass,[x,roof+1.411,z],[x,roof+1.783,v],.106);
    b.span(blue,[x,roof+1.738,v],[x,roof+1.994,v],.114);
    b.add(new T.CylinderGeometry(.142,.142,.144,28).rotateX(Math.PI/2),bronze,[x,roof+1.98,v]);
    b.add(new T.CylinderGeometry(.11,.11,.17,24).rotateX(Math.PI/2),gold,[x,roof+1.98,v]);
  }
  h.solid(x,z,1.494,1.504,roof+2.671,roof);
}

export function refractor(h:House,b:Builder){
  tripod(h,b);
  const tube=model();
  function band(color:string,u:number,r:number,length:number,height=0,offset=0){
    tube.add(new T.CylinderGeometry(r,r,length,32).rotateZ(Math.PI/2),color,[u,height,offset]);
  }
  band(blue,-.187,.197,1.596);
  for(const u of [-.973,-.811,-.361,.291,.533,.6]){
    band(gold,u,.214,.056);band(bronze,u+.025,.221,.019);
  }
  band(ink,-1.113,.254,.45);
  band(brass,-1.131,.259,.391);
  band(gold,-1.31,.263,.028);
  band("#1b5e6a",-1.344,.227,.023);
  band("#5fa4a4",-1.357,.094,.009,.072,.073);
  for(const [u,r,w,color] of [
    [.678,.144,.138,bronze],[.764,.116,.096,ink],[.874,.089,.199,gold],
    [1.053,.066,.181,ink],[1.142,.084,.041,brass],[1.174,.059,.036,"#274f58"],
  ] as const)band(color,u,r,w);
  for(const u of [.023,.339])tube.box(brass,[u,.261,0],.056,.17,.046);
  band(blue,.166,.054,.71,.329);
  for(const u of [-.187,.054,.309,.515])band(gold,u,.066,.033,.329);
  for(const d of [-1,1]) {
    tube.add(new T.CylinderGeometry(.036,.036,.23,10).rotateX(Math.PI/2),brass,[.764,0,d*.161]);
    tube.add(new T.CylinderGeometry(.083,.083,.052,20).rotateX(Math.PI/2),ink,[.764,0,d*.277]);
    for(let j=0;j<18;j++){
      const a=j*Math.PI/9;
      tube.box(gold,[.764+.082*Math.sin(a),.082*Math.cos(a),d*.276],.012,.012,.038);
    }
  }
  const barrel=h.movable(h.room,tube,"Meridian / brass refractor");
  barrel.position.set(x,roof+1.98,z);
  barrel.rotation.order="YXZ";
  barrel.rotation.y=-observatory.heading;
  barrel.rotation.z=-observatory.pitch;
  barrel.updateMatrix();
  barrel.geometry.applyMatrix4(barrel.matrix);
  barrel.position.set(0,0,0);
  barrel.rotation.set(0,0,0);
  h.view.track(barrel);
}
