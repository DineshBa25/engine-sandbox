import * as T from "three";
import {model} from "../../harbor/model";
import {upper as y,veranda} from "../floors";
import {brass,ink,linen,white,walnut,oak,type House} from "../houseKit";
import {leaf,planter,ring,soft,type Builder} from "../interiors/decor";

const green=["#2d6341","#81963d","#496d37","#598c4e"];
const petals=["#d64957","#f26973","#ffb596","#fff4dd"];

// The model builder copies each part before transforming it. Reuse the
// four petal sizes and their shared center across both rose borders.
const blooms=Array.from({length:4},(_,j)=>new T.IcosahedronGeometry(.073-.008*j));
const center=new T.OctahedronGeometry(.028);

function spray(m:Builder,x:number,a:number,z:number,i:number){
  for(let j=0;j<10;j++){
    const t=j*2.4+i*1.18;
    leaf(m,[x,a,z],t,.16+.115*Math.sin(t*1.62),.105+.24*Math.cos(t*2.16),.051,green[(j+i)%4]);
  }
  for(let j=0;j<4;j++){
    const u=x+.109*Math.sin(3*i+j*1.39),v=z+.113*Math.cos(i*1.01+j*1.39);
    const top=a+.222+.105*Math.sin(i+j*2.93);
    m.span("#537c3d",[x,a,z],[u,top,v],.01);
    m.add(blooms[j],petals[(Math.floor(i/3)+j%2)%4],[u,top,v]);
    m.add(center,"#ffcd60",[u,top+.043,v]);
  }
}

function* basket(h:House,m:Builder,x:number,z:number,w:number){
  const b=h.outside;
  b.box(linen,[x,y+.212,z],.51,.424,w);
  b.box(white,[x,y+.413,z],.56,.084,w+.058);
  m.box(walnut,[x,y+.456,z],.487,.016,w-.054);
  m.box(brass,[x-.26,y+.292,z],.028,.026,w);
  h.glow.box("#ffc890",[x-.259,y+.096,z],.022,.021,w-.078);
  const n=Math.floor(w/.208);
  for(let i=0;i<n;i++){
    if(i>0 && i%6===0)yield;
    const v=z+w*((i+.5)/n-.5);
    spray(m,x+.112*Math.cos(i*1.64),y+.453,v,i);
    if(i%3)continue;
    for(let j=0;j<4+i%6;j++)
      leaf(m,[x-.309,y+.485-.063*j,v+.036*Math.sin(i*j)],1.605+Math.PI*(j%2),.106,-.165,.068,green[j%4]);
  }
}

// The upper floor steps back 4 m on both garden sides. Line the exposed
// slab with trailing roses, leaving the lake-facing glass unobstructed.
function* border(h:House,s:number){
  const b=model(),z=15.45*s;
  for(let i=0;i<5;i++){
    const x=2.345+i*4.667;
    h.outside.box(ink,[x,y+.175,z],4.48,.35,.648);
    b.box(walnut,[x,y+.355,z],4.391,.023,.561);
    b.box(brass,[x,y+.304,z+s*.331],4.487,.029,.027);
    h.glow.box("#ffc677",[x,y+.031,z+s*.33],4.446,.021,.022);
    for(let j=0;j<17;j++){
      if(j%6===0)yield;
      const u=x-2.08+.26*j;
      spray(b,u,y+.366,z+.113*Math.sin(j*4.12),j+4*i);
      if(j%3===1) {
        const length=5+Math.round(3*Math.cos(i*2+j));
        for(let k=0;k<length;k++)leaf(b,[u,y+.411-k*.087,z+s*.368],
          k%2 ? .3*s:Math.PI-.3*s,.156,-.183,.082,green[k%4]);
      }
    }
  }
  for(let j=0;j<17;j++){
    const x=1.385+.49*j;
    b.box(oak,[x,y+1.92,s*12.21],.117,3.82,.215);
    if(j%4===0) {
      b.box(brass,[x,y+1.87,s*12.342],.073,2.276,.049);
      h.glow.box("#ffdd9f",[x,y+1.87,s*12.371],.038,2.127,.017);
    }
  }
  yield;
  h.decor(b,"Glasshouse / garden wing");
}

function* pergola(h:House,m:Builder,s:number){
  const b=h.outside;
  for(const x of [-3.962,.142]){
    const z=s*3.81;
    b.box(ink,[x,y+1.438,z],.109,2.876,.114);
    b.box(brass,[x,y+.18,z],.13,.36,.13);
    h.glow.box("#ffcd81",[x-.057,y+1.843,z],.017,1.579,.043);
    b.box(walnut,[x,y+2.838,2.991*s],.128,.188,2.075);
  }
  for(let j=0;j<10;j++)
    b.box(oak,[-1.92,y+2.955,(2.018+j*.214)*s],4.513,.113,.094);
  // A climbing rose winds around the open end; leave the sight line
  // to the mountains clear on the inner half of the canopy.
  for(let i=0;i<20;i++){
    if(i%5===0)yield;
    const x=-4.01+i*.215,z=(3.78-.13*Math.sin(i*.62))*s;
    spray(m,x,y+3.012,z,i);
    if(i%3===0)spray(m,x,y+2.823,z,i+3);
  }
  yield;
  for(let i=0;i<11;i++)spray(m,-4.036,y+3.003,(1.933+i*.178)*s,i);
  yield;
  for(let i=0;i<12;i++)spray(m,-4.017,y+1.021+i*.155,(3.732-.075*Math.sin(i))*s,i);
  yield;
  const x=-2.85,z=2.46*s;
  m.span(ink,[x,y+2.94,z],[x,y+2.524,z],.019);
  for(let i=0;i<9;i++){
    const t=i/8;
    ring(m,i%4===0 ? brass:walnut,[x,y+2.52-t*.293,z],.127+.096*Math.sin(t*Math.PI),.009);
  }
  h.glow.add(new T.SphereGeometry(.157,12,8),"#ffd799",[x,y+2.379,z]);
  h.lighting.light(x,z,2.23,y);
}

function armchair(h:House,m:Builder,s:number){
  const x=-1.72,z=s*2.42;
  const teal=s<0 ? "#187a78":"#205568";
  for(const t of [-1,1]){
    for(const k of [-1,1]){
      const v=z+t*.498;
      m.span(walnut,[x+k*.422,y,v],[x+k*.328,y+.621,v],.068);
      m.box(brass,[x+k*.42,y+.047,v],.079,.07,.079);
    }
    soft(m,oak,[x,y+.636,z+t*.498],.973,.068,.103,.028);
  }
  soft(m,walnut,[x,y+.303,z],.952,.088,1.045,.038);
  soft(h.cloth,"#fff2d8",[x-.036,y+.437,z],.911,.194,.924,.079);
  soft(h.cloth,teal,[x+.378,y+.793,z],.204,.822,.952,.078,0,0,-.163);
  for(let j=-4;j<=4;j++)m.span("#eee1bb",[x+.525,y+1.173,z+j*.1],[x+.454,y+.339,z+j*.1],.058);
  soft(h.cloth,"#d9754e",[x+.178,y+.731,z],.191,.388,.693,.083,0,0,-.29);
  for(let j=-3;j<=3;j++)m.span("#fff6dd",[x+.043,y+.614,z+j*.082],[x+.123,y+.86,z+j*.082],.024);
  h.solid(x,z,1.04,1.05,y+1.23,y);
}

export function* buildGarden(h:House){
  const b=h.outside,m=model();
  const {edge,half}=veranda;
  const l=-1.4-edge,mid=edge+l/2;
  b.box(white,[mid,4.272,0],l,.336,half*2);
  b.box(walnut,[mid,y-.02,0],l,.04,half*2);
  h.solid(mid,0,l,half*2,y-.01,3.86);
  h.glow.box("#ffdb91",[edge-.002,4.182,0],.013,.031,half*2);
  for(let j=0;j<42;j++){
    const z=half*2*((j+.5)/42-.5);
    m.box(["#bc8159","#cc926a","#c58b60"][j%3],[-1.854,y+.004,z],4.695,.0085,half*2/42-.006);
  }
  function rail(x:number,z:number,l:number,w:number){
    h.glass.box("#96bfbb",[x,y+.553,z],l,1.106,w);
    b.box(ink,[x,y+1.107,z],Math.max(.052,l),.039,Math.max(.052,w));
    m.box(brass,[x,y+1.132,z],Math.max(.061,l),.017,Math.max(.061,w));
    h.solid(x,z,l,w,y+1.13,y);
  }
  rail(-4.112,0,.037,7.866);
  for(let i=-3;i<=3;i++)b.box(ink,[-4.112,y+.552,1.303*i],.049,1.104,.045);
  for(const s of [-1,1]){
    rail(-1.556,3.91*s,5.112,.037);
    for(const x of [-2.43,-.76])b.box(ink,[x,y+.552,3.91*s],.05,1.104,.051);
    yield* basket(h,m,-.974,8.23*s,7.976);
    yield* border(h,s);
    yield;
    yield* basket(h,m,-3.771,3.083*s,1.546);
    h.solid(-3.771,3.083*s,.54,1.55,y+.683,y);
    planter(m,-.355,3.159*s,.416,y);
    h.solid(-.355,3.159*s,.77,.77,y+1.73,y);
    yield* pergola(h,m,s);
    yield;
    armchair(h,m,s);
  }
  yield;
  h.decor(m,"Garden balcony / rose arbours and sun chairs");
}
