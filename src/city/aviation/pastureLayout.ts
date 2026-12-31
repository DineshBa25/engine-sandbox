import {dayShadow} from "../lighting";
import {orchardLane,fieldRise,pasture} from "./farmGround";

// Survey in metres along Orchard Walk, then uphill from its centre line.
export function pasturePoint(x:number,d:number){
  const z=orchardLane(x)+d;
  return {x,z,y:fieldRise(x,z)-.09};
}
const {start,end,front,back,gate,tank}=pasture;
export const fenceLine=[
  ...Array.from({length:30},(_,i)=>pasturePoint(start+3*i,front)),
  ...Array.from({length:15},(_,i)=>pasturePoint(end,front+3*i)),
  ...Array.from({length:30},(_,i)=>pasturePoint(end-3*i,back)),
  ...Array.from({length:15},(_,i)=>pasturePoint(start,back-3*i)),
].filter(a=>a.x!==gate || a.z>orchardLane(a.x)+12);

// The foremost animals graze beyond the reach of the rails. The two
// smaller heifers stand with the second group near the crest.
const stations:[number,number,number,number][]=[
  [1242,18.8,.28,.96],[1247,20.4,2.45,.89],[1251,15.9,-2.94,1.01],
  [1260.9,13.46,-.36,.98],[1260,18.8,1.46,.91],[1266.2,16.66,-1.56,1.02],
  [1273,22.6,-2.66,.97],[1286.3,15.7,-2.76,1.01],[1291.4,19.83,.87,.84],
  [1303.1,31.7,2.25,.9],[1286,36.9,.16,.99],[1282,38.5,-.63,.78],
  [1274.9,41.3,2.58,1],[1271.75,40.6,-2.91,.81],[1250,47.2,-1.87,1.04],
  [1311,17.3,-2.51,.94],[1314.6,23,.56,.99],[1313,45.52,1.29,.99]
];
export const herd=stations.map(([x,d,yaw,size])=>({...pasturePoint(x,d),yaw,size}));

type Stamp=(x:number,z:number,a:number,b:number,opacity:number,channel:0|1,square?:boolean)=>void;

export const boardCentre=pasturePoint(gate-4.5,front);
export const pastureSurface=`vec3(fieldMetres.x,${boardCentre.y.toFixed(3)},fieldMetres.y)`;
const corner=pasturePoint(tank+1.5,front);
export const barnLights=[
  {x:corner.x,y:corner.y+3.34,z:corner.z-.13},
  {x:boardCentre.x,y:boardCentre.y+2.38,z:boardCentre.z-.59}
];

// Shared spill on the ground, rails and coats. Work in world space so
// changing the camera or the number of visible animals never moves it.
export function dairyGlow(position:string,night:string){
  return `
    if(${night}>.001 && abs((${position}).x-1272.)<14.){
      vec3 spill=diffuseColor.rgb*${night}*vec3(1.,.66,.32);
      ${barnLights.map(({x,y,z})=>`{
        vec3 d=vec3(${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)})-(${position});
        float r=dot(d,d);
        float cone=smoothstep(.04,.42,d.y)*(1.-smoothstep(.45,1.5,length(d.xz)-1.46*d.y));
        totalEmissiveRadiance+=spill*cone*(1.-smoothstep(9.,46.,r))*9./(4.+r);
      }`).join("")}
    }`;
}

// Grass, hoof paths and the two gravel aprons follow the same surface
// as the wheels. Sample the existing field noise at all viewing ranges.
export const pastureSoil=`
        if(fieldMetres.x>1227. && fieldMetres.x<1331. && lateral>2. && lateral<64.){
          vec2 p=vec2(fieldMetres.x,lateral);
          float border=max(max(${start}.-p.x,p.x-${end}.),max(${front}-p.y,p.y-${back}));
          float grit=.21*gravel.g+.16*chips.g+.12*flecks.r;
          float verge=1.-smoothstep(1.7,5.6,border+grit+1.65*coarse.g);
          float path=abs(p.x-${tank}-.39*(p.y-11.)-1.14*sin((p.y-11.)*.248));
          path=min(path+.038*max(0.,p.y-26.),abs(p.y-14.5-.36*sin(.54*p.x))+.39);
          float dirt=(1.-smoothstep(.18,1.48,path+grit+.5*gravel.r))*.72;
          float basin=length((p-vec2(${tank},11.6))*vec2(.61,1.));
          dirt=max(dirt,1.-smoothstep(.89,2.54,basin+grit));
          float grass=smoothstep(-.26,.38,coarse.r+.95*gravel.b+.38*chips.b);
          vec3 lea=mix(vec3(.069,.142,.029),vec3(.169,.244,.057),grass);
          lea=mix(lea,vec3(.203,.121,.052),dirt)*max(.38,1.+.81*chips.g+.84*flecks.b+.5*gravel.r);
          diffuseColor.rgb=mix(diffuseColor.rgb,lea,verge);
          float access=abs(p.x-${gate}.);
          float pull=1.-smoothstep(6.1,14.,abs(p.x-1257.));
          float entry=1.-smoothstep(2.62,4.6,access);
          float extent=3.26+max(4.7*pull,11.5*entry);
          float cover=(1.-smoothstep(-.14,.61,p.y-extent+grit))*smoothstep(2.63,3.7,p.y);
          float tyres=min(abs(abs(p.y-2.-3.9*pull)-.88),abs(access-.91));
          float rut=1.-smoothstep(.077,.52,tyres+grit*.36);
          vec3 stone=vec3(.327,.249,.163)*(1.-.22*rut+.31*gravel.b+.21*chips.g+.09*flecks.b);
          diffuseColor.rgb=mix(diffuseColor.rgb,stone*roadChips(fieldMetres,footprint),cover*max(entry,pull));
        }`;

export function pastureShade(stamp:Stamp){
  const sun=(x:number,z:number,h:number,r:number,strength:number)=>
    stamp(x+h*dayShadow.x,z+h*dayShadow.y,r,r,strength,1);
  for(const [i,a] of fenceLine.entries()){
    const b=fenceLine[(i+1)%fenceLine.length];
    stamp(a.x,a.z,.46,.46,.88,0);
    for(let y=.12;y<1.4;y+=.22)sun(a.x,a.z,y,.26,.76);
    for(let j=0;j<13;j++){
      const x=a.x+(b.x-a.x)*j/13,z=a.z+(b.z-a.z)*j/13;
      stamp(x,z,.58,.56,.32,0);
      for(const h of [.43,.79,1.15])sun(x,z,h,.18,.5);
    }
  }
  const trough=pasturePoint(tank,front+1.1);
  stamp(trough.x,trough.z,1.69,.87,.93,0,true);
  for(const {x,z,yaw,size} of herd){
    const u=Math.cos(yaw)*size,v=Math.sin(yaw)*size;
    // Anchor the stamps to the barrel and feet. The head and tail move.
    for(let k=-.69;k<.91;k+=.23){
      const r=.57*size;
      stamp(x+k*u,z+k*v,r,r,.54,0);
      sun(x+k*u,z+k*v,1.08*size,r,.94);
    }
    for(const along of [-.64,.55])for(const side of [-.22,.22]){
      const a=x+along*u-side*v,b=z+along*v+side*u;
      stamp(a,b,.32,.32,.94,0);
      for(let h=.1;h<1;h+=.2)sun(a,b,h*size,.19,.6);
    }
  }
}
