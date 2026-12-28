import * as T from "three";
import {loft} from "../geometry";
import {model} from "../../city/harbor/model";
import {finish,mint,navy,paint,silver,steel,teal,type V} from "./shape";
import {between,main,section,skin} from "./wing";

type Builder=ReturnType<typeof model>;

// Build the coloured bands as adjacent portions of the airfoil. Both
// faces meet at the leading edge and the pattern tapers with the chord.
function colours(b:Builder,side:number){
  const stripes=[navy,teal,mint,paint,navy];
  const rows:V[][]=Array.from({length:stripes.length+1},()=>[]);
  for(let i=0;i<=44;i++){
    const u=.5-.5*Math.cos(i*Math.PI/22);
    const start=.036+.61*u**1.8;
    const width=.32-.15*u;
    const edges=[0,start,start+width*.52,start+width*.84,start+width,1];
    edges.forEach((t,n)=>{
      rows[n].push(section(between(main[8],main[9],t),u,i<22 ? 1:-1,false,side));
    });
  }
  stripes.forEach((color,i)=>b.addOwned(loft([rows[i],rows[i+1]],undefined,side>0),color,[0,0,0]));
}

// Slim the lens into the winglet toe. A silver bezel separates the
// coloured position lens from the clear housing behind it.
export function winglet(parent:T.Group,b:Builder,side:number,bulbs:T.Material,lite:boolean){
  b.addOwned(skin(main.slice(5,8),side,0,1),paint,[0,0,0]);
  b.addOwned(skin(main.slice(7,9),side,0,1),navy,[0,0,0]);
  colours(b,side);
  b.addOwned(skin(main.slice(9),side,0,1),navy,[0,0,0]);
  const cap=[-1,1].map(face=>Array.from({length:23},(_,i)=>
    section(main[10],.5-.5*Math.cos(i*Math.PI/22),face,false,side)));
  b.addOwned(loft(cap,undefined,side<0),silver,[0,0,0]);
  const lit=model();
  const lens=(x:number,y:number,z:number)=>new T.SphereGeometry(1,12,8).scale(x,y,z);
  const bezel:V=[3.669,4.041,side*17.012];
  b.addOwned(lens(.198,.089,.132),steel,bezel);
  lit.addOwned(lens(.139,.071,.106),side===1 ? "#ff2216":"#40ff93",[3.568,4.049,side*17.035]);
  b.addOwned(lens(.068,.049,.074),silver,[3.648,4.117,side*17.052]);
  b.addOwned(lens(.138,.065,.086),steel,[5.241,4.092,side*17.044]);
  lit.addOwned(lens(.058,.049,.055),"#fcf5ea",[5.352,4.089,side*17.058]);
  if(!lite){
    for(const t of [.34,.81]){
      const [x,y,z]=section(between(main[8],main[9],t),1,0,false,side);
      b.box(steel,[x-.016,y,z],.091,.023,.017);
      b.span("#27343f",[x,y,z],[x+.17,y,z],.009);
    }
  }
  finish(parent,lit.finish(),bulbs,"Position lights").castShadow=false;
}
