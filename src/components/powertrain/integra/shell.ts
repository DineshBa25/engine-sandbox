import { archRadius, axle, end, endTop, front, line, mix, profile, radius, ramp,
  rear, samples, shoulder, sides, sideWidth, sill, surface, type Body, type Point } from "./surfaces";

import { bonnet } from "./hood";
import { glassEnd as deck, rearGlass, stampHatch } from "./hatch";
import { stampDoors } from "./doorSkins";
import type { DoorSet } from "./hinges";
import { windshield } from "../wipers";
import { moonroof, opening } from "./moonroof";

const cowl = -.824;
const center = profile([cowl,.934],[-.486,1.161],[-.222,1.314],[-.072,1.37],
  [.22,1.404],[.452,1.408],[.825,1.384],[1.135,1.324],[1.58,1.18],[deck,1.042]);
const rail = profile([cowl,.931],[-.496,1.122],[-.224,1.269],[-.044,1.328],
  [.26,1.363],[.66,1.349],[1.035,1.284],[1.415,1.173],[deck,1.004]);
const upper = profile([-.747,.932],[-.46,1.087],[-.205,1.228],[-.006,1.291],[.267,1.321],
  [.619,1.31],[.94,1.265],[1.216,1.2],[1.487,1.112],[1.503,1.096]);
const lower = profile([-.747,.932],[.314,.97],[1.053,1.01],[1.252,1.024],[1.421,1.068],[1.503,1.096]);
const width = (x:number) => sideWidth(x,shoulder(x));
const railWidth = (x:number) => width(x)-.022-.308*(rail(x)-shoulder(x));

// The windscreen bows forward of the A-pillars. All surrounding panels use
// the same rail, including the two narrow returns at the ends of the roof.
function roof(x:number,u:number,offset=0):Point {
  const bow = .133*(1-ramp(x,cowl,-.042))-.086*ramp(x,.915,deck);
  return [x-bow*(1-u*u),mix(center(x),rail(x),.56*u*u+.44*u**6)+offset,u*railWidth(x)];
}

function glazing(body:Body,doors:DoorSet) {
  const {skin,detail,m}=body;
  const wind = -.81;
  for (const [a,b,mat] of [
    [cowl,wind,m.trim],[wind,-.158,m.glass],[-.158,-.135,m.trim],
    [-.135,opening.front,m.paint],[opening.back,rearGlass,m.paint],
  ] as const) {
    const rows=samples(a,b,Math.max(3,Math.ceil((b-a)*35)),x=>samples(-1,1,48,u=>roof(x,u)));
    const pane=surface(skin,mat,rows);
    if(mat===m.glass) windshield(pane,rows[0].length,detail,m.seal);
  }
  const at=(x:number,s:number,v:number,d=0):Point=>{
    const t=(v-shoulder(x))/(rail(x)-shoulder(x));
    return [x,v,s*(mix(width(x),railWidth(x),t)+.018*Math.sin(t*Math.PI)+d)];
  };
  for (const s of sides) {
    const [frontDoor,rearDoor]=doors.get(s)!;
    for (const [start,end,mat,panel] of [
      [cowl,-.747,m.paint,body],[-.747,.274,m.glass,frontDoor],[.274,.336,m.trim,frontDoor],
      [.336,.401,m.trim,rearDoor],[.401,1.079,m.glass,rearDoor],[1.079,1.101,m.trim,rearDoor],
      [1.101,1.122,m.trim,body],[1.122,1.503,m.glass,body],[1.503,deck,m.paint,body],
    ] as const) {
      // B and C pillars sweep into the roof instead of standing vertically.
      const sweep=(x:number)=>x>=.274 && x<=.401 ? .039 : x>=1.079 && x<=1.122 ? -.138 : 0;
      const joint=(x:number)=>x===.336 || x===1.101;
      const path=(u:number,v:number,band:number,d=0)=>{
        const q=band===0 ? 0 : band===2 ? 1 : v;
        // Leave 4 mm between moving window frames. The rail above stays continuous.
        const gap=band===2 ? 0:.002;
        const x=mix(start+sweep(start)*q+(joint(start) ? gap:0),
          end+sweep(end)*q-(joint(end) ? gap:0),u);
        const stops=[shoulder(x),lower(x),upper(x),rail(x)];
        return at(x,s,mix(stops[band],stops[band+1],v),d);
      };
      const row=samples(0,1,Math.max(6,Math.ceil((end-start)*52)),u=>u);
      if (mat===m.paint) {
        surface(skin,mat,row.map(u=>{
          const x=mix(start,end,u);
          return samples(shoulder(x),rail(x),14,y=>at(x,s,y));
        }));
        continue;
      }
      for (const band of [0,1,2]) surface(band===2 ? skin:band===1 && mat===m.trim ? panel.detail:panel.skin,band===1 ? mat:m.paint,
        row.map(u=>samples(0,1,band===1 ? 12:4,v=>path(u,v,band))));
      for (const v of [0,1]) line(panel.detail,m.trim,row.map(u=>path(u,v,1,.002)),v ? .008:.009);
      if(panel!==body) {
        const lip=row.map(u=>path(u,1,1));
        line(detail,m.lining,lip.map(([x,y,z])=>[x,y+.008,z-s*.018]),.016);
        surface(detail,m.trim,lip.map(([x,y,z])=>[[x,y,z],[x,y+.022,z-s*.054]]));
        surface(panel.detail,m.black,row.map(u=>[path(u,0,0,-.056),path(u,1,0,-.046),path(u,1,0)]));
      }
      if (mat===m.trim) for (const u of [0,1]) {
        const shared=joint(u ? end:start);
        line(panel.detail,m.seal,samples(0,1,20,v=>path(u,v,1,shared ? .001:.003)),shared ? .0018:.004);
        surface(panel.detail,m.trim,samples(0,1,12,v=>[path(u,v,1),path(u,v,1,-.021)]));
        if(shared && u===1){
          // A dark rebate behind the slit stays on the pillar when the door opens.
          surface(detail,m.seal,samples(0,1,12,v=>{
            const [x,y,z]=path(1,v,1,-.027);
            return [[x-.012,y,z],[x+.016,y,z]];
          }));
        }
      }
    }
    line(detail,m.seal,samples(cowl,deck,102,x=>roof(x,s)),.003);
    surface(detail,m.trim,samples(wind,-.158,31,x=>samples(.95,1,4,u=>roof(x,s*u,.001))));
  }
  moonroof(body,roof);
  surface(detail,m.paint,samples(.808,.998,21,x=>{
    const h=.055*ramp(x,.808,.971)*(1-ramp(x,.98,.998));
    const w=.037*Math.sin(Math.PI*(x-.808)/.19), y=center(x);
    return [[x,y-.006,-w],[x,y+h,-w*.24],[x,y+h,w*.24],[x,y-.006,w]];
  }));
}

function decks(body:Body,hatch:Body) {
  const {skin,detail,m}=body;
  let hood:ReturnType<typeof bonnet>;
  for (const back of [false,true]) {
    const edge=back ? rear:front, seam=back ? deck:cowl;
    const point=(t:number,u:number):Point=>{
      const a=end(back,u,endTop(back,u)), b=roof(seam,u);
      const x=mix(edge,seam,t);
      const r=Math.abs(u), f=Math.sin(Math.PI*t);
      const lip=mix(shoulder(edge),shoulder(seam),t);
      const blend=shoulder(x)-lip;
      const ridge=Math.exp(-(((r-.525-.24*t)/.088)**2));
      const rise=back ? .005:.039+.033*ridge-.009*Math.exp(-(((r-.36)/.129)**2));
      const y=mix(a[1],b[1],t)+blend*r*r+rise*f*(1-ramp(r,.84,1));
      const z=mix(a[2],b[2],t)+u*(width(x)-mix(width(edge),width(seam),t));
      return [mix(a[0],b[0],t),y,z];
    };
    const rows=samples(0,1,48,t=>t);
    if(back) stampHatch(body,hatch,roof,point);
    else {
      hood=bonnet(body,point);
      surface(skin,m.paint,samples(-1,1,140,u=>samples(sill(edge),endTop(false,u),74,y=>end(false,u,y))));
    }
    for(const s of sides) {
      surface(skin,m.paint,rows.map(t=>{
        const x=mix(edge,seam,t), a=point(t,s);
        return samples(0,1,6,v=>[x,mix(shoulder(x),a[1],v),
          mix(s*width(x),a[2],v)+s*.018*t*Math.sin(Math.PI*v)] as Point);
      }));
    }
    surface(detail,m.seal,samples(-1,1,80,u=>[
      end(back,u,sill(edge)),[edge,sill(edge),u*sideWidth(edge,sill(edge))]
    ]));
  }
  return hood!;
}

export function shell(body:Body,doors:DoorSet,hatch:Body) {
  glazing(body,doors);
  const hood=decks(body,hatch);
  const {skin,detail,m}=body;
  const a=axle-archRadius,b=axle+archRadius;
  for (const s of sides) {
    const at=(x:number,y:number,d=0):Point=>[x,y,s*(sideWidth(x,y)+d)];
    // Separate vertical returns avoid triangulating a fan across the tire.
    for (const [lo,hi] of [[front,-b],[b,rear]]) {
      surface(skin,m.paint,samples(lo,hi,Math.ceil(80*(hi-lo)),x=>samples(sill(x),shoulder(x),55,y=>at(x,y))));
    }
    for (const cx of [-axle,axle]) {
      const edge=samples(Math.PI,0,68,t=>[cx+archRadius*Math.cos(t),radius+archRadius*Math.sin(t)]);
      if(cx>0) stampDoors(body,doors.get(s)!,s,edge.slice(0,35));
      const fender=cx>0 ? edge.slice(34):edge;
      surface(skin,m.paint,fender.map(([x,y])=>samples(y,shoulder(x),44,h=>at(x,h))));
      const outline=[[cx-archRadius,sill(cx-archRadius)],...edge,[cx+archRadius,sill(cx+archRadius)]];
      const liner=s*(cx<0 ? .46:.546);
      surface(skin,m.paint,outline.map(([x,y])=>[at(x,y),at(x,y,-.017)]));
      surface(detail,m.lining,outline.map(([x,y])=>[at(x,y,-.017),[x,y,liner]]));
      surface(detail,m.lining,edge.map(([x,y])=>[[x,y,liner],[x,sill(x),liner]]));
    }
    surface(skin,m.paint,samples(-a,a,142,x=>[
      at(x,.222),at(x,.212,.009),at(x,.175,.018),at(x,.152,.016),at(x,sill(x),-.018),
      [x,sill(x),s*sideWidth(x,sill(x))]
    ]));
  }
  for (const [lo,hi,well] of [[front,-b,false],[-b,-a,true],[-a,a,false],[a,b,true],[b,rear,false]] as const) {
    surface(detail,m.seal,samples(lo,hi,42,x=>{
      const z=well ? (x<0 ? .46:.546):sideWidth(x,sill(x));
      return [[x,sill(x),-z],[x,sill(x),z]];
    }));
  }
  return hood;
}
