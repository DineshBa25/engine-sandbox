import * as T from "three";
import {model} from "../../harbor/model";
import {ink,white,linen,walnut,oak,brass,teal,type House} from "../houseKit";
import {flowers,ring,rug,soft,turn,type Builder} from "./decor";
import {banquet,chairs} from "./banquet";
import {triptych} from "./triptych";

function placeSetting(h:House,b:Builder,x:number,s:number) {
  const z=9+s*.51;
  soft(h.cloth,"#9c7552",[x,.948,z],.917,.016,.542,.008);
  turn(b,"#213939",[x,.96,z],[[0,0],[.2,0],[.22,.025],[0,.025]],24);
  turn(b,white,[x,.986,z],[[0,0],[.146,0],[.194,.027],[0,.024]],24);
  ring(b,brass,[x,1.012,z],.176,.004);
  for(const d of [-1,1]) {
    const u=x+d*s*.263;
    b.box(brass,[u,.972,z],.023,.021,.193);
    if(d<0) for(let k=-1;k<=1;k++) b.box(brass,[u+k*.011,.972,z-.127*s],.006,.014,.064);
    else b.box("#c2c5bf",[u,.972,z-.119*s],.029,.016,.121);
  }
  turn(b,"#c7bab3",[x+.365*s,.962,z-.153*s],[[0,0],[.055,.008],[.008,.015],[.008,.132],[.025,.153]],12);
  turn(b,"#702c34",[x+.365*s,1.106,z-.153*s],[[.017,0],[.052,.018],[.064,.051],[.064,.071],[0,.071]],16);
  turn(h.glass,"#bddade",[x+.365*s,1.107,z-.153*s],[[.022,0],[.061,.022],[.068,.068],[.055,.13]],16);
  ring(b,brass,[x+.365*s,1.238,z-.153*s],.054,.003);
  soft(h.cloth,teal,[x,.562,9+s*1.268],.728,.155,.657,.07);
  soft(h.cloth,"#225553",[x,.936,9+s*1.545],.748,.799,.155,.068,.119*s);
  soft(h.cloth,teal,[x,.982,9+s*1.471],.651,.553,.112,.054,.119*s);
  for(const a of [-1,1]) for(const d of [-1,1]) {
    b.span(walnut,[x+a*.317,.087,9+s*1.268+d*.274],[x+a*.264,.516,9+s*1.268+d*.235],.059);
    b.box(brass,[x+a*.314,.129,9+s*1.268+d*.27],.064,.087,.064);
  }
}

export function dining(h:House) {
  const b=model();
  rug(h,18,9,6.92,4.833,.076,"#335758","#703528");
  soft(b,walnut,[18,.867,9],5.4,.136,1.64,.065);
  b.box(brass,[18,.812,9],5.295,.035,1.537);
  b.box("#9d4636",[18,.942,9],5.216,.013,.434);
  h.solid(18,9,5.4,1.64,.936);
  for(const x of [16.23,19.77]) {
    turn(b,ink,[x,.086,9],[[.511,0],[.511,.043],[.292,.38],[.484,.729]],28);
    ring(b,brass,[x,.137,9],.509,.021);
  }
  for(const {x,s} of chairs) {
    placeSetting(h,b,x,s);
    h.solid(x,9+s*1.283,.741,.682,1.34);
  }
  for(const x of [16.41,18,19.59]) flowers(b,x,.952,9,x===18 ? .164:.106,"#b1895d");
  for(const s of [-1,1]) for(const j of [0,1]) {
    const x=18+s*(.563+j*.427),height=.358+j*.108;
    turn(b,brass,[x,.951,9],[[.084,0],[.084,.027],[.022,.076],[.024,height],[.063,height+.046]]);
    b.add(new T.CylinderGeometry(.036,.038,.269,12),white,[x,1.117+height,9]);
  }
  h.decor(b,"Dining / table and eight settings");
  // Dropped linear chandelier: individual opal shades on a common bus.
  b.box(ink,[18,3.824,9],4.72,.151,.458);
  for(const x of [16.2,19.8]) b.box(brass,[x,3.331,9],.042,.925,.042);
  b.box(brass,[18,2.87,9],4.341,.062,.062);
  for(let i=-5;i<=5;i++) {
    const x=18+i*.413,z=9+.216*Math.cos(i*Math.PI),a=2.359+.173*Math.sin(i*1.51);
    b.span(brass,[x,2.877,9],[x,2.877,z],.022);
    b.span(brass,[x,2.877,z],[x,a,z],.025);
    h.glow.add(new T.SphereGeometry(.18,14,9),"#ffebba",[x,a,z]);
    ring(b,brass,[x,a,z],.18,.012);
    if(i%3===0)h.lighting.light(x,z,2.66);
  }
  h.solid(18,5.601,6.44,.711,1.016);
  soft(b,walnut,[18,.584,5.601],6.44,.764,.712,.047);
  for(let i=0;i<8;i++) {
    const x=15.254+i*.784;
    b.box(oak,[x,.596,5.975],.758,.689,.029);
    b.box(brass,[x,.716,6.008],.24,.036,.06);
    b.box(ink,[x,.139,5.839],.082,.15,.083);
  }
  b.box(linen,[18,.984,5.596],6.58,.069,.798);
  for(const s of [-1,1]) {
    flowers(b,18+s*2.661,1.02,5.602,.178,teal);
    for(let j=0;j<6;j++)turn(b,white,[18+s*1.547,1.02+j*.043,5.606],
      [[.152,0],[.232,.059],[0,.052]],14);
  }
  h.pot(22.61,6.209,.484);
  h.pot(14.024,13.09,.456);
  h.decor(b,"Dining / buffet and chandelier");
  triptych(h);
  return banquet(h);
}
