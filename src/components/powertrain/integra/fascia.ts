import * as T from "three";
import { box } from "../bodyGeometry";
import { specBadge } from "./doors";
import { end, front, line, mix, rear, samples, sides, sideWidth, surface, type Body, type Point } from "./surfaces";
import { lampSplit } from "./hatch";

// Stations run across the bumper and continue along the fender past u=1.
type Station = [u:number,bottom:number,top:number];
export const jewelEyes=Array.from({length:4},(_,i)=>({u:.535+.078*i,y:.695+.005*i}));
function optics({detail,m}:Body,back:boolean,s:number,hatch:Body) {
  const signal=s>0 ? m.leftSignal:m.rightSignal;
  const at=(u:number,y:number,d:number):Point=>{
    if (u<=1) return end(back,s*u,y,d);
    const x=back ? rear-(u-1):front+(u-1);
    return [x,y,s*(sideWidth(x,y)+d)];
  };
  const band=(material:T.Material,depth:number,rows:Station[])=>{
    const strip:Point[][]=[],moving:Point[][]=[];
    const split=back && rows[0][1]>.7;
    for (let i=1;i<rows.length;i++) {
      const [u,a,b]=rows[i-1],[v,c,d]=rows[i];
      const breaks=split && u<lampSplit && v>lampSplit ? [u,lampSplit,v]:[u,v];
      for(let k=1;k<breaks.length;k++) {
        const start=breaks[k-1], last=breaks[k];
        const out=split && last<=lampSplit ? moving:strip;
        const count=Math.ceil((last-start)*130);
        for(let j=out.length ? 1:0;j<=count;j++) {
          const x=mix(start,last,j/count), t=(x-u)/(v-u);
          out.push(samples(mix(a,c,t),mix(b,d,t),5,y=>at(x,y,depth)));
        }
      }
    }
    if(strip.length) surface(detail,material,strip);
    if(moving.length) surface(hatch.detail,material,moving);
  };
  if (!back) {
    band(m.seal,.004,[[.41,.744,.752],[.51,.657,.759],[.64,.662,.768],[.82,.676,.776],
      [.91,.667,.78],[.983,.637,.783],[1,.647,.787],[1.166,.792,.816]]);
    band(m.tint,.01,[[.448,.741,.745],[.523,.667,.751],[.836,.685,.766],[.98,.654,.772],
      [1,.667,.775],[1.14,.787,.805]]);
    band(signal,.014,[[.921,.746,.75],[.976,.702,.757],[1,.729,.758],[1.087,.777,.784]]);
    band(m.led,.017,[[.48,.728,.732],[.78,.735,.743],[.875,.733,.741],[.974,.668,.681],
      [1,.685,.696],[1.107,.78,.785]]);
    // Jewel-eye lenses: four individual recessed reflector cups and a curved optic.
    for (const {u:a,y} of jewelEyes) {
      band(m.black,.013,[[a,y-.023,y+.023],[a+.072,y-.023,y+.023]]);
      band(m.reflector,.016,[[a+.005,y-.019,y+.02],[a+.066,y-.019,y+.02]]);
      surface(detail,m.chrome,samples(-1,1,12,t=>samples(-1,1,8,v=>
        at(a+.036+.027*t,y+.016*v,.018+.009*(1-t*t)*(1-v*v)))));
      // Keep a chrome rim around a gently crowned lens. Even at its
      // edge the lens sits ahead of the cup, including at the centre
      // where the previous flat patch and reflector shared a depth.
      surface(detail,m.projector,samples(-1,1,8,t=>samples(-1,1,4,v=>
        at(a+.036+.023*t,y+.013*v*(1.-.26*t**4),.030+.003*(1-t*t)*(1-v*v)))));
    }
    band(m.trim,.009,[[.512,.198,.31],[.62,.205,.264],[.899,.234,.319],[.93,.251,.311]]);
    band(m.seal,.013,[[.889,.232,.338],[.918,.232,.426],[.933,.233,.444],[.949,.238,.439],[.985,.251,.258]]);
    band(m.tint,.015,[[.764,.249,.284],[.883,.258,.306]]);
    band(m.fogLamp,.019,[[.799,.26,.285],[.857,.27,.299]]);
    for(let i=0;i<3;i++) band(m.mesh,.018,[[.91,.265+i*.037,.273+i*.037],[.951,.272+i*.037,.277+i*.037]]);
    line(detail,m.seal,samples(.983,1.302,35,u=>at(u,.637-(u-.983)*.457,.002)),.002);
  } else {
    band(m.seal,.006,[[.37,.715,.722],[.46,.716,.805],[.625,.718,.834],[.817,.73,.866],
      [.956,.695,.886],[1,.718,.89],[1.237,.83,.862],[1.269,.842,.846]]);
    band(m.red,.009,[[.394,.723,.731],[.47,.726,.794],[.83,.742,.856],[.956,.709,.872],
      [1,.731,.875],[1.248,.842,.851]]);
    band(m.tail,.014,[[.4,.73,.734],[.6,.741,.756],[.824,.758,.787],[.96,.72,.754],
      [1,.741,.782],[1.215,.836,.843]]);
    // The inboard end of the stop row clears the liftback shut line.
    band(m.stopLamp,.016,[[.667,.773,.79],[.817,.794,.815],[.915,.773,.81],[.956,.765,.796]]);
    band(m.reverseLamp,.014,[[.484,.783,.791],[.625,.793,.817]]);
    band(signal,.014,[[.658,.797,.823],[.824,.821,.852],[1,.84,.866],[1.221,.842,.854]]);
    for(let i=4;i<12;i++) {
      const u=.54+i*.031,y=.794+i*.004;
      band(m.red,.017,[[u,y-.004,y+.009],[u+.011,y-.003,y+.01]]);
    }
    line(detail,m.seal,samples(1.248,1.405,22,u=>at(u,.84-(u-1.248)*1.21,.002)),.002);
    line(detail,m.seal,samples(.717,.84,10,y=>at(lampSplit,y,.015)),.0027);
    band(m.seal,.004,[[.647,.372,.382],[.695,.316,.383],[.944,.32,.38],[.965,.35,.367]]);
    band(m.red,.009,[[.667,.369,.374],[.7,.327,.374],[.937,.332,.372],[.954,.35,.364]]);
  }
}

function grille({detail,m}:Body,lower:boolean) {
  const outline:Station[]=lower
    ? [[0,.19,.387],[.413,.193,.405],[.477,.201,.376],[.579,.243,.27]]
    : [[0,.476,.742],[.397,.576,.753],[.499,.606,.633]];
  const limit=outline[outline.length-1][0];
  const bounds=(u:number)=>{
    const v=Math.min(limit,Math.abs(u));
    const i=outline.findIndex(([x],j)=>j>0 && x>=v);
    const [x,a,b]=outline[i-1], [y,c,d]=outline[i];
    return [mix(a,c,(v-x)/(y-x)),mix(b,d,(v-x)/(y-x))];
  };
  const grid=samples(-limit,limit,100,u=>{
    const [a,b]=bounds(u);
    return samples(a,b,20,y=>end(false,u,y,.003));
  });
  surface(detail,m.lining,grid);
  for (const i of [0,20]) line(detail,m.trim,grid.map(row=>row[i]),lower ? .017:.008);
  for (const edge of [grid[0],grid[grid.length-1]]) line(detail,m.trim,edge,.011);
  // Two interlocking rows of bevelled slats. Offset the intersections to
  // follow the curvature rather than stretching a texture over the grille.
  const fins:number[]=[];
  for (const s of sides) for (let i=0;i<12;i++) for (let j=-1;j<8;j++) {
    const u=i*.051;
    for (const dir of sides) {
      const y=(lower ? .206:.487)+j*.038+(i%2)*.019;
      const y2=y+dir*.019+(lower ? 0:(y-.612)*.105);
      const [a,b]=bounds(u),[c,d]=bounds(u+.051);
      if (u+.051>limit || y<a+.006 || y>b-.005 || y2<c+.006 || y2>d-.004) continue;
      const p=(t:number,h:number,lift:number)=>end(false,s*(u+t*.051),mix(y,y2,t)+h,lift);
      const l=p(0,-.004,.009),r=p(1,-.004,.009),v=p(0,.003,.019),w=p(1,.003,.019);
      const h=p(0,.006,.008),k=p(1,.006,.008);
      fins.push(...l,...r,...w,...w,...v,...l,...v,...w,...k,...k,...h,...v);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(fins,3));
  geo.computeVertexNormals();
  detail.add(new T.Mesh(geo,m.mesh));
}

function emblem({detail,m}:Body,back:boolean) {
  const height=back ? .838:.615, size=back ? .056:.082;
  const at=(u:number,v:number,d:number):Point=>{
    const [x,y,z]=end(back,u*size/.92,height+v*size,d);
    return [back ? x:-2.326-d,y,z];
  };
  const round=(v:number)=>Math.sign(v)*Math.abs(v)**.803;
  const rim=samples(0,2*Math.PI,54,t=>[round(Math.cos(t)),round(Math.sin(t))]);
  surface(detail,m.trim,rim.map(([u,v])=>[at(u,v,-.012),at(u,v,.026),at(0,0,.027)]));
  line(detail,m.chrome,rim.map(([u,v])=>at(u,v,.034)),.005);
  for(const s of sides) surface(detail,m.reflector,[
    [at(.586*s,-.827,.037),at(.481*s,-.827,.037)],
    [at(.324*s,.041,.037),at(0,.041,.037)],
    [at(.113*s,.963,.037),at(.034*s,.963,.037)],
  ]);
}

function lettering({detail,m}:Body,plate:number,hatch:Body) {
  // Raised type so the plate and inset hatch script survive a mesh-only export.
  const glyphs:Record<string,number[][]> = {
    A:[[0,0,1,4,2,0],[.5,1.5,1.5,1.5]], L:[[0,4,0,0,2,0]],
    D:[[0,0,0,4,1,4,2,3,2,1,1,0,0,0]], "2":[[0,4,2,4,2,2,0,2,0,0,2,0]],
    "5":[[2,4,0,4,0,2,2,2,2,0,0,0]], I:[[1,0,1,4]], N:[[0,0,0,4,2,0,2,4]],
    T:[[0,4,2,4],[1,4,1,0]], E:[[2,4,0,4,0,0,2,0],[0,2,1.7,2]],
    G:[[2,4,0,4,0,0,2,0,2,2,1,2]], R:[[0,0,0,4,2,4,2,2,0,2],[.5,2,2,0]],
  };
  function type(text:string,at:(x:number,y:number)=>Point,mat:T.Material,r:number,part=detail) {
    for (const [i,char] of [...text].entries()) for(const stroke of glyphs[char]??[]) {
      const point=(j:number)=>at(i*3.6+stroke[j],stroke[j+1]);
      for(let j=2;j<stroke.length;j+=2) line(part,mat,[point(j-2),point(j)],r);
    }
  }
  type("ALD 25",(x,y)=>[plate+.022,.451+y*.014,.127-x*.0127],m.reflector,.0036);
  type("INTEGRA",(x,y)=>end(true,-.45-.008*x,.672+y*.004,.002),m.alloy,.0014,hatch.detail);
}

function apron({detail,m}:Body) {
  surface(detail,m.trim,samples(-1,1,100,u=>{
    const y=.304-.033*Math.abs(u)**3-.04*Math.exp(-(((Math.abs(u)-.73)/.102)**2));
    return [...samples(y,.217,7,h=>end(true,u,h,.005)),end(true,u,.191,-.026),[2.006,.185,u*.808]];
  }));
  for (const s of sides) {
    // Rear tips fit inside a rolled leading edge and are backed by a dark bore.
    const mouth=(r:number,x:number):Point[]=>samples(0,Math.PI*2,48,a=>[
      x+.013*Math.sin(a),.199+r*.85*Math.sin(a),s*.651+r*Math.cos(a)
    ]);
    surface(detail,m.trim,[mouth(.068,2.116),mouth(.071,2.209),mouth(.064,2.236),mouth(.052,2.238)]);
    surface(detail,m.alloy,[mouth(.052,2.137),mouth(.052,2.234),mouth(.054,2.258)]);
    surface(detail,m.chrome,[mouth(.054,2.258),mouth(.052,2.264),mouth(.047,2.264)]);
    surface(detail,m.seal,[mouth(.047,2.264),mouth(.045,2.237),mouth(0,2.237)]);
    for (const z of [.281,.395]) box(detail,m.trim,[2.163,.19,z*s],[.317,.049,.018],.008);
  }
}

export function fascia(body:Body,hatch:Body) {
  const {detail,m}=body;
  grille(body,false);
  grille(body,true);
  for (const back of [false,true]) {
    for (const s of sides) optics(body,back,s,hatch);
    emblem(back ? hatch:body,back);
  }
  line(hatch.detail,m.seal,samples(-.392,.392,48,u=>end(true,u,.719,.006)),.003);
  line(detail,m.trim,samples(-.383,.383,42,u=>end(true,u,.613,.008)),.007);
  box(hatch.detail,m.trim,[end(true,0,.709)[0],.709,0],[.029,.033,.143],.012);
  specBadge(hatch,(x,y,d)=>end(true,.548-x,.926+y,d+.004));
  const plate=end(true,0,.482,.011)[0];
  box(detail,m.trim,[plate,.482,0],[.034,.162,.326],.01);
  box(detail,m.black,[plate+.017,.482,0],[.006,.145,.305],.002);
  lettering(body,plate,hatch);
  for (const s of sides) box(detail,m.satin,[plate+.021,.54,s*.107],[.007,.009,.009],.003);
  apron(body);
}
