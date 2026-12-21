import * as T from "three";
import { model } from "../harbor/model";
import { entrance, halfBeam } from "./line";

const navy="#14344a", trim="#135969", cream="#fff5db", orange="#e95628", steel="#72979c", rubber="#15232d";
const glazing="#245274", teak="#b86836", gold="#ffb323";
type Builder=ReturnType<typeof model>;
type Vec=[number,number,number];
export const booths=[-8.8,-5,-1.2,2.6,6.4,10.2];
export const columns=[-11.8,-8,-4.2,4.2,8,11.8];

function hull(b:Builder) {
  // Successive waterlines share a clipped corner at each end.
  const ring=(y:number,w:number,u:number):Vec[]=>[
    [-14,y,w],[14,y,w],[u,y,w-2.45],[u,y,2.45-w],[14,y,-w],[-14,y,-w],[-u,y,2.45-w],[-u,y,w-2.45],
  ];
  let previous=ring(-3.25,4.64,17.5);
  const levels:[number,number,number,string][]=[
    [-1.82,5.21,18.22,orange],[-.85,5.45,18.68,navy],[-.58,5.5,18.81,cream],
    [-.26,5.5,19,trim],[0,halfBeam,19,cream],
  ];
  for(const [y,w,u,color] of levels) {
    const next=ring(y,w,u);
    for(let i=0;i<8;i++) {
      const j=(i+1)%8;
      b.faces(color,[previous[i],previous[j],next[i],next[i],previous[j],next[j]]);
      if(!y) {
        b.faces("#837566",[[0,0,0],next[i],next[j]]);
        for(const h of [.44,.78,1.11]) {
          const line=(p:Vec):Vec=>[p[0]*.985,h,p[2]*.962];
          const a=line(next[i]),c=line(next[j]);
          if(i===0) {
            b.span(cream,a,[-entrance,h,a[2]],.067);
            b.span(cream,[entrance,h,a[2]],c,.067);
          } else b.span(h===1.11 ? trim:cream,a,c,.067);
          const n=Math.ceil(Math.hypot(a[0]-c[0],a[2]-c[2])/1.46);
          if(h===1.11) for(let k=0;k<n;k++) {
            const x=a[0]+(c[0]-a[0])*k/n,z=a[2]+(c[2]-a[2])*k/n;
            if(i || Math.abs(x)>=entrance-.1) b.box(cream,[x,.56,z],.077,1.12,.077);
          }
        }
      }
    }
    previous=next;
  }
  for(let i=-22;i<=22;i++) {
    const z=i*.237, l=18.96-Math.max(0,Math.abs(z)-2.93)*5/2.45;
    b.box(["#b88963","#bd8f6a","#b5896b","#c19775"][(i+22)%4],[0,.004,z],l*2,.01,.223);
  }
  for(const s of [-1,1]) {
    b.box(gold,[0,.012,s*4.98],26,.006,.11);
    b.box(rubber,[0,-.83,s*5.5],28,.24,.16);
    for(let k=-12;k<=12;k+=4) {
      if(k===0 && s>0) continue;
      b.add(new T.TorusGeometry(.44,.143,7,18),rubber,[k,-.88,s*5.67]);
      for(const f of [-1,1]) b.span(steel,[k+f*.24,-.5,s*5.67],[k+f*.4,0,s*5.41],.041);
    }
    for(const z of [-1.9,1.9]) {
      b.box(navy,[s*17.36,.055,z],1,.11,.63);
      for(const f of [-1,1]) {
        b.add(new T.CylinderGeometry(.137,.146,.33,12),rubber,[s*17.36+f*.237,.27,z]);
        b.add(new T.CylinderGeometry(.19,.19,.064,12),steel,[s*17.36+f*.237,.46,z]);
      }
    }
    b.box(gold,[s*1.45,.013,4.16],.099,.006,2.12);
  }
}

export function ring(b:Builder,x:number,y:number,z:number) {
  b.add(new T.TorusGeometry(.345,.094,8,28),orange,[x,y,z]);
  for(const a of [.78,2.35,3.92,5.49]) {
    b.add(new T.TorusGeometry(.345,.1,8,5,.32).rotateZ(a-.16),cream,[x,y,z]);
  }
}

function saloon(b:Builder,lamps:Builder) {
  b.box(cream,[0,2.87,0],25,.23,8.96);
  b.box(trim,[0,3.05,0],25.13,.19,9);
  for(const u of columns) {
    b.box(navy,[u,2.68,0],.12,.19,8.78);
    for(const s of [-1,1]) {
      b.box(trim,[u,1.38,s*3.58],.115,2.76,.115);
      b.box(gold,[u,.86,s*3.58],.135,.22,.135);
      b.span(trim,[u,2.02,s*3.58],[u,2.69,s*2.91],.1);
      lamps.box("#fff2ba",[u+.3,2.733,s*2.41],.144,.042,1.48);
    }
  }
  for(const s of [-1,1]) {
    b.box(cream,[0,1.08,s*.034],23.6,2.14,.065);
    b.box(navy,[0,2.43,s*.034],23.6,.66,.065);
    b.box(trim,[0,.5,s*.086],23.61,.98,.04);
    b.box(teak,[0,1.022,s*.106],23.61,.07,.064);
    for(const x of booths) {
      for(const u of [-1,1]) {
        const center=x+u*.96;
        b.box(navy,[center,.236,s*.91],.47,.44,1.5);
        b.box("#557a80",[center,.465,s*.91],.58,.13,1.56);
        b.box(trim,[center+u*.207,.85,s*.91],.157,.86,1.56);
        b.box(teak,[center+u*.207,1.3,s*.91],.167,.06,1.57);
      }
      b.add(new T.CylinderGeometry(.076,.102,.79,8),steel,[x,.4,s*.86]);
      b.box(cream,[x,.81,s*.86],.79,.083,1.38);
      b.box(teak,[x,.854,s*.86],.76,.018,1.34);
    }
    for(const u of [-11.8,11.8]) ring(b,u,1.21,s*3.68);
    for(const end of [-1,1]) {
      const x=end*14.2,z=2.83*s;
      for(const v of [-1,1]) b.box(navy,[x+v*.75,.251,z],.122,.49,.53);
      for(let i=-1;i<=1;i++) {
        b.box(teak,[x,.5,z+i*.164],2.12,.082,.15);
        b.box(teak,[x,.873+i*.157,z+s*.215],2.12,.142,.097);
      }
      for(const v of [-1,1]) b.box(navy,[x+v*.78,.753,z+s*.265],.072,.58,.08);
    }
  }
}

function bridge(b:Builder,lamps:Builder) {
  for(const s of [-1,1]) {
    const x=s*8.44;
    b.box(cream,[x,4.41,0],4.42,2.58,6.24);
    b.box(navy,[x,4.85,0],4.55,1.18,6.37);
    for(const f of [-1,1]) {
      for(let i=-2;i<=2;i++) b.box(glazing,[x+f*2.286,4.86,i*1.215],.04,1.034,1.1);
      for(let i=-1;i<=1;i++) b.box(glazing,[x+i*1.41,4.86,f*3.196],1.28,1.034,.04);
      lamps.box(f*s>0 ? "#43ffc3":"#ff3c31",[x,5.67,f*3.31],.39,.16,.17);
    }
    b.box(trim,[x,5.751,0],5.23,.21,6.92);
    b.box(cream,[x,5.917,0],5.1,.153,6.82);
    b.add(new T.SphereGeometry(.49,12,8),cream,[x,6.26,.68]);
    b.box(navy,[x,6.75,-1.4],.049,1.92,.049);
    b.box(orange,[s*3.2,4.38,0],2.27,2.52,1.9);
    b.box(navy,[s*3.2,5.76,0],2.34,.41,2.01);
    for(const f of [-1,1]) {
      for(let j=0;j<5;j++) b.box(rubber,[s*3.2,4.28+.21*j,f*.96],1.85,.13,.054);
      for(let j=0;j<4;j++) {
        const u=s*(1.14+1.26*j);
        b.box(steel,[u,3.308,f*3.21],.82,.3,1.86);
        b.add(new T.CylinderGeometry(.497,.497,1.97,12).rotateX(Math.PI/2),cream,[u,3.89,f*3.21]);
        for(const v of [-1,1]) b.add(new T.CylinderGeometry(.516,.516,.089,12).rotateX(Math.PI/2),gold,[u,3.89,f*3.21+v*.57]);
      }
    }
    for(let i=0;i<17;i++) b.box(cream,[(i-8)*1.51,3.7,s*4.36],.062,1.13,.062);
    for(const y of [3.7,4.23]) b.box(cream,[0,y,s*4.36],24.19,.052,.052);
  }
  b.add(new T.CylinderGeometry(.069,.194,7.86,12),cream,[0,7.07,0]);
  b.box(navy,[0,7.55,0],.16,.16,3.08);
  for(const s of [-1,1]) b.span(cream,[0,6.55,0],[0,7.52,s*1.4],.085);
  lamps.box("#fff9e2",[0,11.04,0],.17,.17,.17);
}

export function vessel() {
  const b=model(),lamps=model();
  hull(b);
  saloon(b,lamps);
  bridge(b,lamps);
  return {body:b.finish(),lights:lamps.finish()};
}
