import * as T from "three";
import {model} from "../../harbor/model";
import {rooftop as y} from "../floors";
import {brass,ink,linen,teal,oak,walnut,white,type House} from "../houseKit";
import {turn,soft,ring,flowers,volumes,planter,type Builder} from "../interiors/decor";
import {refractor} from "./instrument";
import {instrument} from "./plan";

const gold="#edb661",pearl="#f0e3c8",petrol="#17414b";
type V=[number,number,number];
function banquette(h:House,b:Builder) {
  const {x}=instrument,z=5.911;
  const seat=model();
  function point(a:number,r:number,t:number):V{return [x+Math.sin(a)*r,y+t,z+Math.cos(a)*r];}
  for(let j=0;j<10;j++) {
    const a=(j-4.5)*.246;
    const [, ,v]=point(a,2.667,0),u=x+Math.sin(a)*2.667;
    soft(b,walnut,point(a,2.684,.195),.708,.334,1.117,.049,0,a);
    soft(seat,pearl,point(a,2.546,.419),.631,.24,.924,.089,0,a);
    soft(seat,petrol,point(a,2.945,.789),.721,.702,.219,.09,.183,a);
    h.solid(u,v,1.017,1.054,y+1.152,y);
    for(const d of [-2,-1,0,1,2]){
      const k=a+.049*d;
      b.span(d%2 ? walnut:oak,point(k,3.11,.048),point(k,3.243,1.183),.118);
      b.span(brass,point(k,3.25,1.185),point(k+.049,3.25,1.185),.042);
    }
    if([0,2,5,7,9].includes(j)){
      const paint=j%2 ? "#b55438":"#e4ac59";
      soft(seat,paint,point(a,2.611,.796),.511,.56,.276,.098,.12,a,.109*(j%3-1));
      for(const d of [-1,1])soft(seat,linen,point(a,.001+2.467,.811+d*.047),.44,.02,.024,.01,0,a);
    }
  }
  h.decor(seat,"Meridian / crescent banquette",new T.MeshStandardMaterial({roughness:.94,vertexColors:true}));
  for(const s of [-1,1]){
    const a=1.263*s;
    soft(b,teal,point(a,2.74,.431),.228,.806,1.08,.084,0,a);
    const [u,,v]=point(a,2.668,0);
    h.solid(u,v,1.18,.355,y+.835,y);
  }
}

function coffee(b:Builder,x:number,v:number) {
  turn(b,white,[x,y+.627,v],[[.079,0],[.102,.036],[.117,.173],[.097,.172],[.093,.15],[0,.149]],22);
  ring(b,brass,[x,y+.796,v],.112,.007);
  b.add(new T.TorusGeometry(.053,.015,6,15),white,[x+.122,y+.716,v]);
  b.add(new T.CylinderGeometry(.092,.092,.009,18),"#9b532b",[x,y+.784,v]);
  for(let i=0;i<4;i++)b.add(new T.SphereGeometry(.028,8,5).scale(1.41-i*.17,.197,.609),pearl,
    [x,y+.79,v-.042+.026*i]);
}

function tables(h:House,b:Builder) {
  for(const s of [-1,1]){
    const x=8.26+s*.76,z=6.865;
    turn(b,petrol,[x,y,z],[[.492,0],[.533,.102],[.333,.446],[.357,.534],[0,.54]],32);
    for(let j=0;j<27;j++){
      const a=j*2*Math.PI/27;
      const at=(r:number,t:number):V=>[x+r*Math.sin(a),y+t,z+r*Math.cos(a)];
      b.span(brass,at(.523,.109),at(.331,.477),.02);
    }
    ring(b,brass,[x,y+.104,z],.531,.022);
    turn(b,"#c9966b",[x,y+.514,z],[[0,0],[.694,.016],[.709,.079],[.683,.112],[0,.112]],36);
    ring(b,gold,[x,y+.608,z],.701,.012);
    for(const r of [.31,.548,.563])ring(b,walnut,[x,y+.628,z],r,.004);
    h.solid(x,z,1.367,1.342,y+.743,y);
    coffee(b,x+s*.367,z+.192);
    if(s<0) {
      volumes(b,x+.108,y+.633,z-.124);
      flowers(b,x-.366,y+.628,z-.289,.094,petrol);
    } else {
      turn(b,brass,[x-.175,y+.628,z],[[.14,0],[.119,.033],[.118,.06],[.305,.152],[.311,.177],[0,.157]]);
      for(let i=0;i<10;i++){
        const r=i<6 ? .176:.096;
        b.add(new T.IcosahedronGeometry(.093,1),i%3 ? "#d76331":"#cf992e",
          [x-.175+r*Math.cos(i*1.055),y+(i<6 ? .868:.997),z+r*Math.sin(i*1.055)]);
      }
    }
  }
}

function lantern(h:House,b:Builder,x:number,z:number,scale:number) {
  const c=scale;
  h.solid(x,z,.572*c,.572*c,y+1.435*c,y);
  h.lighting.light(x,z,1.614*c,y);
  turn(b,ink,[x,y,z],[[.323*c,0],[.289*c,.15*c],[.192*c,.247*c],[.173*c,.438*c],[.296*c,.486*c],[0,.51*c]]);
  for(const t of [.489,.582,1.291,1.348])ring(b,brass,[x,y+t*c,z],.293*c,.025*c);
  for(let j=0;j<16;j++){
    const a=j*Math.PI/8;
    b.box(j%4===0 ? gold:ink,[x+.293*c*Math.sin(a),y+.921*c,z+.293*c*Math.cos(a)],.021*c,.864*c,.021*c);
  }
  h.glow.add(new T.CylinderGeometry(.176*c,.178*c,.731*c,16),"#ffcd78",[x,y+.908*c,z]);
  turn(b,teal,[x,y+1.336*c,z],[[.334*c,0],[.331*c,.053*c],[.154*c,.146*c],[.067*c,.225*c],[0,.239*c]]);
  b.add(new T.SphereGeometry(.062*c,10,6),gold,[x,y+1.58*c,z]);
}

export function meridian(h:House){
  const b=model();
  refractor(h,b);
  banquette(h,b);
  tables(h,b);
  for(const [x,z,c] of [[4.636,4.38,1.138],[5.2,3.858,.612],[11.886,6.749,1],[11.626,7.473,.623]]){
    lantern(h,b,x,z,c);
  }
  for(const [x,z] of [[4.5,6.639],[11.635,8.816],[4.03,3.285]]){
    planter(b,x,z,.429,y);
    h.solid(x,z,.852,.852,y+1.894,y);
  }
  h.decor(b,"Meridian / sunset terrace");
}
