import * as T from "three";
import {model} from "../harbor/model";

type P=[number,number,number];
type Cast=ReturnType<typeof model>;
const verdigris="#26736e",dark="#174541",bronze="#c08447",gold="#f2c986";

// Cast a chinook around a curved spine. Tail, paired fins and eyes
// share the same local frame so the relief reads from either sidewalk.
function salmon(b:Cast){
  const angle=.51,cos=Math.cos(angle),sin=Math.sin(angle);
  function at(t:number,y:number,z=0):P{
    const h=y-.16*t*t;
    return [-(t*cos-h*sin),2.104+t*sin+h*cos,z+.14*t];
  }
  const rings=[
    [-.89,.073,.047],[-.72,.087,.054],[-.46,.16,.103],[-.08,.258,.153],
    [.21,.277,.165],[.47,.241,.146],[.709,.183,.121],[.868,.127,.081],[1.04,.036,.031],[1.06,0,0]
  ];
  const bands=[dark,"#24574b",verdigris,"#55947d",bronze,"#e8ae69",gold,"#d7c18a"];
  const point=([t,r,d]:number[],i:number)=>at(t,r*Math.cos(i*Math.PI/8),d*Math.sin(i*Math.PI/8));
  for(let j=1;j<rings.length;j++){
    const prev=rings[j-1],next=rings[j];
    for(let i=0;i<16;i++){
      const a=point(prev,i),c=point(prev,i+1),d=point(next,i),e=point(next,i+1);
      b.faces(bands[Math.min(i,15-i)],[a,c,d,c,e,d]);
    }
  }
  // A ribbed fan on each side of the fork in the tail.
  for(const s of [-1,1]){
    const root=at(-.83,.057*s);
    const tips=[at(-1.151,0),at(-1.26,.148*s),at(-1.31,.351*s),at(-1.16,.248*s),at(-.908,.072*s)];
    for(let i=1;i<tips.length;i++){
      b.faces(i%2 ? verdigris:dark,[root,tips[i-1],tips[i]]);
      b.span(bronze,root,tips[i],.011);
    }
    b.faces(dark,[at(-.91,0),at(-1.151,0),root,at(-.91,0),root,at(-.828,0)]);
    const fin=at(.46,-.058,.14*s),tip=at(.046,-.284,.239*s);
    b.faces(verdigris,[fin,tip,at(.165,-.103,.208*s)]);
    b.span(gold,fin,tip,.015);
    for(const i of [0,1,2]){
      const start=at(.613-.031*i,.096-.091*i,(.127+.016*(i%2))*s);
      b.span(dark,start,at(.582-.031*i,.005-.091*i,(.133+.01*((i+1)%2))*s),.013);
    }
    b.addOwned(new T.SphereGeometry(.047,10,6),gold,at(.819,.048,.096*s));
    b.addOwned(new T.SphereGeometry(.026,8,5),dark,at(.819,.048,.13*s));
    b.span(dark,at(.864,-.042,.083*s),at(1.035,-.013,.034*s),.014);
    // Small inlays follow the upper flank and both lobes of the tail.
    for(let i=0;i<13;i++){
      const t=-.603+i*.086,band=1+(i*7)%3;
      const j=rings.findIndex(r=>r[0]>t),a=point(rings[j-1],s*band),c=point(rings[j],s*band);
      const f=(t-rings[j-1][0])/(rings[j][0]-rings[j-1][0]);
      b.addOwned(new T.IcosahedronGeometry(.018+.006*Math.cos(i*2)),dark,
        [a[0]+(c[0]-a[0])*f,a[1]+(c[1]-a[1])*f,a[2]+(c[2]-a[2])*f]);
    }
    for(const turn of [-1,1])b.addOwned(new T.IcosahedronGeometry(.019),"#122829",at(-1.21,.194*s,.009*turn));
  }
  b.faces(verdigris,[at(-.408,.169),at(-.29,.458),at(.039,.253),
    at(-.682,.084),at(-.646,.173),at(-.543,.13),
    at(-.603,-.115),at(-.674,-.277),at(-.362,-.17)]);
  b.span(gold,at(-.29,.458),at(.039,.253),.015);
}

export function salmonRun(){
  const b=model();
  // Honed stone, a recessed name panel and a bronze cap.
  b.box("#434845",[0,.154,0],2.72,.23,1.24);
  b.box("#9a8971",[0,.293,0],2.63,.048,1.155);
  b.box("#405357",[0,.556,0],2.456,.484,1.046);
  b.box("#b49062",[0,.802,0],2.56,.057,1.132);
  b.box("#284346",[0,.855,0],2.644,.076,1.198);
  for(const s of [-1,1]){
    b.box(bronze,[0,.555,s*.53],1.82,.459,.028);
    for(const t of [-1,1])b.box("#657873",[t*1.14,.564,s*.502],.105,.475,.072);
  }
  for(let i=0;i<4;i++){
    const r=.32+i*.131;
    b.addOwned(new T.TorusGeometry(r,.016,4,32).scale(1.46,.76,1).rotateX(Math.PI/2),
      i%2 ? bronze:verdigris,[.137,.9,0]);
  }
  // Three curved ribbons carry the casting up out of the ripples.
  for(const s of [-1,0,1]){
    let left:P=[-.68,.887,s*.204],right:P=[.18,.884,s*.23];
    for(let j=1;j<=12;j++){
      const t=j/12,x=.938*Math.sin(2.79*t),y=.895+t*(1.041-.174*s*s);
      const a:P=[x-.68*(1-t),y,s*(.224+.142*t)],c:P=[x+.19*(1-t),y,s*.23];
      b.faces(s===0 ? "#33928a":verdigris,[left,right,a,a,right,c]);
      b.span(s ? bronze:gold,left,a,.031);
      left=a;right=c;
    }
  }
  salmon(b);
  return b.finish();
}
