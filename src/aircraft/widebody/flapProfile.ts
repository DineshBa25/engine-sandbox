import type {V} from "../jet/shape";
import {fullFlap} from "./highLift";
import {flapHinge,fowler,skin,trackDrop,travelScale,type Section} from "./wingPlan";

const turns=[0,.26,.53,.82,1.16,Math.PI/2,Math.PI-1.16,Math.PI-.82,Math.PI-.53,Math.PI-.26,Math.PI];

// Nest the rounded forward part of the flap under the fixed upper
// skin. Size the lip for near-zero chordwise overlap at FULL. The run
// comes from the track, the nose radius scales with local thickness.
const lipChord=(s:Section)=>flapHinge+(travelScale(s[0])-.46*s[4])/(s[2]-s[1]);
const lipDepth=.022,sealGap=.017;
const noseCut=.155,returnCut=.052;

export function flapLip(s:Section,side:number,lower=false){
  const rim=skin(s,lipChord(s),side);
  if(lower)rim[1]-=lipDepth*s[4];
  return rim;
}

export function flapArc(s:Section,side:number,leaf:boolean){
  const u=leaf ? .834:.831;
  const top=skin(s,u,side),base=skin(s,u,side,-1);
  // Preserve the entire lower arc and the roof of each drive opening.
  const cut=(leaf ? noseCut:returnCut)*s[4];
  return turns.map((a):V=>[
    top[0]-s[4]*(leaf ? .462:.537)*Math.sin(a),
    base[1]+(top[1]-base[1])*.5*(1+Math.cos(a))-cut*(leaf ? Math.max(0,Math.cos(a)):Math.max(0,1-a/.82)),top[2]
  ]);
}

// The crown slides out from under the lip. Rejoin the outer airfoil
// behind the seal and retain the full thickness at the rear link.
export function flapCrown(s:Section,side:number){
  const lip=lipChord(s),t=s[4];
  const nose=skin(s,.834,side),rim=flapLip(s,side,true);
  nose[1]-=noseCut*t;
  rim[1]-=sealGap*t;
  const mid=skin(s,(.834+lip)*.5,side);
  mid[1]=(nose[1]+rim[1])*.5+.012*t;
  return [nose,mid,rim,skin(s,lip+.012,side)];
}

// Measure the shortest distance to the moving skin in the rib plane.
// Undo the carriage translation and rotation on the single fixed lip
// point, so the segments can stay in the stowed frame throughout.
export function flapSlot(s:Section){
  const [x,y,z]=flapLip(s,1,true);
  const [hx,hy]=skin(s,flapHinge,1,0);
  const profile=[...flapArc(s,1,true).reverse().slice(0,-1),...flapCrown(s,1)];
  const run=travelScale(z);
  let last=NaN,width=0;
  function gap(f:number){
    if(last===f)return width;
    last=f;
    const travel=run*fowler(f),angle=f*fullFlap*Math.PI/180;
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const dx=x-hx-travel,dy=y-hy+travel*trackDrop;
    const u=hx+dx*cos-dy*sin,v=hy+dx*sin+dy*cos;
    let best=Infinity;
    for(let i=1;i<profile.length;i++){
      const a=profile[i-1],b=profile[i];
      const px=u-a[0],py=v-a[1],ex=b[0]-a[0],ey=b[1]-a[1];
      const t=Math.max(0,Math.min(1,(px*ex+py*ey)/(ex*ex+ey*ey)));
      best=Math.min(best,(px-t*ex)**2+(py-t*ey)**2);
    }
    width=Math.sqrt(best);
    return width;
  }
  return {x,y,z,gap,closed:gap(0),full:gap(1)};
}
