import * as T from "three";
import type {Gallery} from "../../aircraft/widebody/galleries";
import {arrivalsLevel} from "../../aircraft/widebody/galleries";
import type {Batch} from "./bayPavement";
import {sign} from "./concourse";

const liner="#e4e1d7",frame="#8996a3",seat="#24415c",ink="#13253a",alloy="#bbc7cc";
const red="#b52b1d",teal="#13757c";

// The curved port skin retreats inboard above the U1 sill. An extended
// liner carries the opening past that curve to the forward cross aisle.
export function vestibule(root:T.Group,b:Batch,lit:Batch,g:Gallery){
  const {door:{x,z},upper}=g;
  const y=g.floor(z,x)-arrivalsLevel;
  const accent=upper ? "#996337":teal;
  const face=z-.54;
  for(const s of [-1,1]){
    b.box(ink,[x+s*.963,y+1.14,face],.713,2.28,.144);
    b.box(liner,[x+s*.637,y+1.01,z+.306],.102,2.01,1.71);
    b.box(frame,[x+s*.601,y+1.01,face-.106],.067,2.032,.102);
    for(let j=0;j<4;j++){
      const h=y+.27+j*.472;
      b.box(frame,[x+s*.573,h,z-.223],.05,.133,.107);
      b.box(ink,[x+s*.545,h,z-.215],.014,.082,.051);
    }
    b.box(liner,[x+s*.787,y+1.011,z+2.02],.424,2.04,1.732);
    // Forward galley lockers with inset latches and a worktop.
    for(const h of [.46,1.6]){
      b.box(alloy,[x+s*.547,y+h,z+2],.064,.857,1.627);
      for(let i=0;i<3;i++){
        const d=z+1.465+i*.543;
        b.box(upper ? "#af8059":"#c3c9c7",[x+s*.506,y+h,d],.039,.78,.515);
        b.box(ink,[x+s*.48,y+h+.216,d],.016,.107,.17);
        b.box(alloy,[x+s*.465,y+h+.235,d],.02,.04,.142);
        b.box(red,[x+s*.46,y+h+.182,d-.053],.021,.018,.038);
      }
    }
    b.box(ink,[x+s*.53,y+.92,z+2.01],.157,.041,1.692);
    lit.box("#ffe5c6",[x+s*.493,y+1.147,z+2.03],.068,.041,1.63);
    b.span(frame,[x+s*.67,y+.45,face-.153],[x+s*.67,y+1.51,face-.153],.036);
  }
  b.box(ink,[x,y+2.178,face],1.34,.253,.139);
  b.box(liner,[x,y+2.045,z+1.161],1.189,.093,3.43);
  b.box(frame,[x,y-.055,z+1.396],1.29,.109,3.014);
  b.box(seat,[x,y+.004,z+1.867],1.146,.009,2.033);
  for(let i=0;i<6;i++)b.box(ink,[x,y+.007,z+i*.084],1.124,.01,.02);
  lit.box("#fff0d1",[x,y+1.98,z+1.369],.347,.055,2.01);
  b.box(ink,[x,y+1.01,z+2.899],1.251,2.05,.082);
  for(let k=-7;k<=7;k++)b.box(accent,[x+k*.078,y+1.012,z+2.823],.049,2.004,.051);
  sign(root,[x,y+1.615,z+2.783],1.073,.391,"ALDER AIR",upper ? "Upper deck":"Main deck",Math.PI);
  // Folded jumpseat, headrest and stowed shoulder harness.
  for(const [h,w,d,t] of [[.297,.576,.16,.428],[.702,.54,.134,.351],[1.053,.546,.143,.323],[1.282,.341,.15,.114]]){
    b.box(h<.5 ? frame:seat,[x,y+h,z+2.701],w,t,d);
  }
  for(const s of [-1,1]){
    b.span(ink,[x+s*.167,y+1.228,z+2.602],[x+s*.035,y+.722,z+2.6],.051);
    b.box(alloy,[x+s*.038,y+.7,z+2.596],.067,.088,.038);
  }
}
