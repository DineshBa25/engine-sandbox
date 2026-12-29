import * as T from "three";
import type {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {axis,shadow,silver,steel,wing,type V} from "../jet/shape";
import {flapHinge,flapJoints,flapSpans,flapTracks,rearPin,section,sections,skin,trackDrop,travelScale,type Section} from "./wingPlan";
import {driveGeometry,rollerHeight,rollerStations,wheelTurn} from "./flapLinkage";
import {flapArc,flapCrown,flapLip} from "./flapProfile";
import {trackBeam} from "./trackBeam";
import type {WingUV} from "./wingFinish";

type Batch=ReturnType<typeof model>;
const origin:V=[0,0,0];
const cheek=(b:Batch,points:V[])=>{
  const faces=T.ShapeUtils.triangulateShape(points.map(([x,y])=>new T.Vector2(x,y)),[]);
  b.faces(steel,faces.flat().map(i=>points[i]));
};

// Split the cove and the flap at the same ribs. Otherwise a long
// triangle spanning two apertures can cut through the stowed nose
// when the wing bends. Keep the centre rib in the inspection section.
const openings=flapTracks.map(([z])=>{
  const half=.239*section(z)[4];
  return [z-half,z+half];
});
const ends=flapSpans.flat(),inboard=ends[0],outboard=ends[ends.length-1];
const joints=flapTracks.map(([z],i)=>i ? (flapTracks[i-1][0]+z)/2:inboard);
joints.push(outboard);
const lines=[...sections.map(s=>s[0]),14,...ends,...openings.flat(),...joints,
  ...flapTracks.map(([z])=>z),...flapSpans.flatMap(([a,b])=>flapJoints.map(u=>a+(b-a)*u))];
const stations=Array.from(new Set(lines)).sort((a,b)=>a-b);
const between=(a:number,b:number)=>stations.filter(z=>z>=a && z<=b).map(z=>section(z));

export function flapSocket(b:Batch,side:number,uv:WingUV){
  const chord=[.721,.8,.831];
  const face=(s:Section,f:number)=>chord.map(u=>skin(s,u,side,f));
  const upper=(s:Section)=>[...face(s,1),flapLip(s,side)];
  const lining=(s:Section)=>[flapLip(s,side,true),flapArc(s,side,false)[0]];
  // A shroud over each track. Both neighbours use the exact same
  // section at a service joint, including when the tip is loaded.
  for(let i=1;i<joints.length;i++){
    const a=joints[i-1],end=joints[i];
    const rows=between(a,end);
    uv.mark(b.vertices,"cove",rows,[0,.5,.76,1]);
    b.addOwned(loft(rows.map(upper),undefined,side>0),wing,origin);
    b.addOwned(loft(rows.map(s=>[flapLip(s,side),flapLip(s,side,true)]),undefined,side>0),steel,origin);
    b.addOwned(loft(rows.map(lining),undefined,side>0),"#485667",origin);
  }
  // Line the drive openings instead of running the linkage through a
  // solid rear spar. The lower edge opens into the fairing underneath.
  let start:number=inboard;
  const skinTo=(z:number)=>{
    const span=between(start,z);
    b.addOwned(loft(span.map(s=>face(s,-1)),undefined,side<0),wing,origin);
    b.addOwned(loft(span.map(s=>flapArc(s,side,false)),undefined,side>0),"#576b7c",origin);
  };
  for(const [inner,outer] of openings){
    skinTo(inner);
    const floor:V[][]=[];
    const edges=between(inner,outer);
    const rim=edges.map((s,i)=>{
      const top=flapArc(s,side,false);
      const [x,y,w]=skin(s,flapHinge,side,0);
      const back=x-1.98*s[4];
      const roof:V=[back,top[3][1],w],foot:V=[back,y-.557*s[4],w];
      floor.push([skin(s,.721,side,-1),foot]);
      if(i===0 || i===edges.length-1)cheek(b,[...top.slice(3),skin(s,.8,side,-1),skin(s,.721,side,-1),foot,roof]);
      return [...top.slice(0,4),roof,foot];
    });
    b.addOwned(loft(floor,undefined,side<0),wing,origin);
    b.addOwned(loft(rim.map(r=>r.slice(0,4)),undefined,side>0),"#576b7c",origin);
    b.addOwned(loft(rim.map(r=>r.slice(3)),undefined,side>0),shadow,origin);
    start=outer;
  }
  skinTo(outboard);
  for(const s of [section(inboard),section(outboard)]){
    cheek(b,[...upper(s),...lining(s),...flapArc(s,side,false).slice(1,-1),...face(s,-1).reverse()]);
  }
}

export function flapLeaf(b:Batch,a:number,end:number,side:number,uv:WingUV){
  const span=between(a,end);
  const chord=[.834,.857,.859,.915,.963,.965,.991,1];
  const face=(s:Section,f:number)=>chord.map(u=>skin(s,u,side,f));
  const upper=(s:Section)=>[...flapCrown(s,side),...chord.slice(3).map(u=>skin(s,u,side))];
  uv.mark(b.vertices,"flap",span,[0,.1,.233,.32,.52,.776,.79,.95,1]);
  b.addOwned(loft(span.map(upper),undefined,side>0),"#c6d1da",origin);
  uv.mark(b.vertices,"lower",span,chord);
  b.addOwned(loft(span.map(s=>face(s,-1)),undefined,side<0),"#acbbc8",origin);
  b.addOwned(loft(span.map(s=>flapArc(s,side,true)),undefined,side<0),"#879baa",origin);
  b.addOwned(loft(span.map(s=>[skin(s,1,side),skin(s,1,side,-1)]),undefined,side>0),steel,origin);
  for(const s of [span[0],span[span.length-1]]){
    cheek(b,[...upper(s).reverse(),...flapArc(s,side,true).slice(1,-1),...face(s,-1)]);
  }
}

// Track 1 sits inside the belly fairing (Vollrath, fig. 4). Sweep a
// shoulder from the body well to the wing instead of fitting a sixth
// canoe. Dimensions are estimates in the unbent carry-through section.
export function flapRoot(b:Batch,uv:WingUV,side:number){
  const station=flapTracks[0][0],s=section(station);
  const [x,y]=skin(s,flapHinge,side,0),t=s[4];
  const last=travelScale(station)+.14;
  // Station relative to the hinge, keel height, outboard reach and lip
  // height. Roll inboard before the trailing edge passes the rail at FULL.
  const shoulder=[
    [-5.74,2.99,6.18,3.22],[-5.34,2.79,6.36,3.18],
    [-4.51,2.54,6.69,3.21],[-3.53,2.43,6.89,3.24],
    [-2.64,2.4,6.96,3.26],[-1.68,2.41,6.99,3.34],
    [-.62,2.45,6.97,3.44],[-.23,2.47,6.94,3.4],
    [0,2.48,6.9,3.35],[.39,2.49,6.85,3.29],
    [.86,2.51,6.8,3.2],[last,2.53,6.73,3.03],
    [last+.10,2.55,6.62,2.91],[1.53,2.59,6.39,2.83],
    [1.61,2.64,6.06,2.8],[1.68,2.68,5.8,2.76],
    [1.91,2.78,5.4,3.56],[2.41,3.08,4.91,3.62],[2.85,3.57,4.66,3.72]
  ];
  const outer:V[][]=[],liner:V[][]=[];
  for(const [dx,base,reach,lip] of shoulder){
    const at=(z:number,h:number):V=>[x+dx,h,side*z];
    const inner=station-.34,rim=Math.min(station+.34,reach-.13);
    const width=reach-3.89,rise=lip-base;
    const row=[
      at(3.89,base+.47),at(3.89+.11*width,base+.182),
      at(3.89+.23*width,base+.059),at(3.89+.36*width,base),
      at(3.89+.53*width,base+.006),at(3.89+.68*width,base+.016),
      at(3.89+.81*width,base+.04*rise),at(3.89+.9*width,base+.097*rise),
      at(3.89+.957*width,base+.203*rise),at(3.89+.99*width,base+.364*rise),
      at(reach,base+.59*rise),at(reach-.038,base+.87*rise),
      at(rim,lip)
    ];
    outer.push(row);
    if(dx>=-2.64 && dx<=last){
      const floor=y-.824*t-Math.max(0,dx)*trackDrop;
      // Leave the drive tunnel open upwards. Its outboard lip follows
      // the swept wing while the floor falls with the running strips.
      liner.push([row[12],at(rim,floor),at(inner,floor),at(inner,lip-.116),at(5.81,lip-.086)]);
    }else liner.push([row[12],at(rim-.04,lip-.012),at(rim-.1,lip-.018),
      at(rim-.12,lip-.02),at(Math.min(5.81,rim-.15),lip-.04)]);
  }
  uv.shoulder(b.vertices,shoulder,outer[0].length);
  b.addOwned(loft(outer,undefined,side<0),silver,origin);
  b.addOwned(loft(liner,undefined,side<0),"#465763",origin);
}

const capRed="#e3333a";
// Track 5 carries the jettison outlet. End the dark tube at an open
// lip and recess the bore into the collar. Every ring moves with the
// track cover, including during wing flex.
function jettisonOutlet(b:Batch,at:V){
  const band=(color:string,rings:[number,number][])=>b.addOwned(axis(rings,16),color,at);
  band(capRed,[[0,.069],[.021,.069],[.043,.061],[.047,.053]]);
  band("#c2c6c9",[[.047,.053],[.113,.053]]);
  band("#987858",[[.113,.053],[.117,.06],[.15,.06]]);
  band("#282c30",[[.15,.06],[.154,.064],[.334,.064],[.338,.061],[.338,.055]]);
  band("#11171c",[[.338,.055],[.154,.053],[.049,.044],[.049,0]]);
}

// Airbus AC A380 §2-3-0. Tracks 2–6 project below the wing. The
// forward canoe is fixed and the rear shell pivots below the sliding
// flap. Their hinge angles and spanwise stations are estimates.
export function flapCover(fixed:Batch,moving:Batch,frameUV:WingUV,panelUV:WingUV,
  track:typeof flapTracks[number],side:number){
  const [station,extension,,width,mid]=track,s=section(station);
  const [x,y,z]=skin(s,flapHinge,side,-1),t=s[4];
  const len=s[2]-x+extension,w=width/2;
  const at:V=[x,y,z];
  const inner=station<flapTracks[3][0],outlet=station===flapTracks[4][0];
  // Open the centre of each canoe around the carriage. The top lip,
  // return and bottom of the channel share vertices with the outer rim.
  type Ring=[number,number,number,number,number];
  const shell=(b:Batch,rows:Ring[],fore?:V[])=>{
    const outer:V[][]=[],liner:V[][]=[];
    let start=b.vertices;
    for(const [u,cy,ry,rz,gap] of rows){
      const a=Math.asin(gap/rz);
      // Roll the keel into almost vertical sides past the carriage.
      // Reduce the corner radius as the aft section narrows.
      const power=fore && !gap ? .68-.28*T.MathUtils.smoothstep(u,.55*len,.92*len):1;
      const corner=(v:number)=>power===1 ? v:Math.sign(v)*Math.pow(Math.abs(v)<1e-12 ? 0:Math.abs(v),power);
      const row=Array.from({length:17},(_,i):V=>{
        const q=a+(2*Math.PI-2*a)*i/16;
        const dz=-rz*corner(Math.sin(q));
        // Cut the crown to follow the lower face of the flap. The
        // inboard rim sits lower than the outboard rim on a swept wing.
        const rib=section(Math.abs(z+dz));
        const chord=(x+u-rib[1])/(rib[2]-rib[1]);
        // As the flap runs aft its underside first drops towards the
        // crown. Leave room for the entire stroke, including the larger
        // pitch difference aft of the carriage. Fit the fixed nose
        // directly to the lower wing skin ahead of the running joint.
        const roof=u>0
          ? skin(rib,flapHinge,side,-1)[1]-y-.052+(inner ? .033*Math.min(2.42,u):.043*u)
          : skin(rib,chord,side,-1)[1]-y+.012-.053*T.MathUtils.smoothstep(u,-.53,0);
        const height=cy+ry*corner(Math.cos(q));
        return [u,u>len-.45 ? height:Math.min(height,roof),dz];
      });
      outer.push(row);
      if(fore && outer.length===1){
        // The dark flexible seal spans the opening joint. Its forward
        // edge only bends with the wing. Its aft edge turns with the
        // cover, so the two rims meet the seal even during reversal.
        start+=fore.length;
        b.addOwned(loft([fore,row],undefined,true),"#354453",at);
      }
      const h=cy-ry*.718;
      const channel:V[]=[row[0],[u,h,-gap*.879],[u,h,gap*.879],row[16]];
      liner.push(channel);
      if(u===rows[0][0] || u===rows[rows.length-1][0]){
        const cap=gap ? [...row,channel[2],channel[1]]:row.slice(0,-1);
        const indices=T.ShapeUtils.triangulateShape(cap.map(([,y,z])=>new T.Vector2(y,z)),[]);
        b.faces(fore && !gap ? capRed:"#5d6c78",indices.flat().map(i=>{
          const [dx,dy,dz]=cap[i];
          return [x+dx,y+dy,z+dz] as V;
        }));
      }
    }
    // Apply the visibility paint on the existing aft shell. A separate
    // band over the shell would flicker from the passenger windows.
    const tip=fore ? rows.findIndex(([u])=>u>=len*.9):-1;
    (fore ? panelUV:frameUV).fairing(b.vertices,rows,outer[0].length,fore ? mid:undefined,tip);
    if(tip>0){
      b.addOwned(loft(outer.slice(0,tip+1),undefined,true),silver,at);
      b.addOwned(loft(outer.slice(tip),undefined,true),capRed,at);
    }else b.addOwned(loft(outer,undefined,true),silver,at);
    b.addOwned(loft(liner.filter((_,i)=>rows[i][4] || rows[i-1]?.[4] || rows[i+1]?.[4])),"#536574",at);
    return {start,rim:outer[outer.length-1]};
  };
  const gap=.267*t;
  const nose=skin(s,flapHinge-3.04*t/(s[2]-s[1]),side,-1)[1]-y;
  const {rim}=shell(fixed,[[-3.04*t,nose,.025,.024,0],[-2.63*t,nose+.018,.177*t,.63*w,0],
    [-2.26*t,-.072*t,.389*t,.86*w,0],[-1.96*t,-.098*t,.451*t,.94*w,gap],[-1.24*t,-.173*t,.474*t,.974*w,gap],
    [-.18,-.221*t,.352*t,w,gap],[-.019,-.2*t,.33*t,.973*w,gap]]);
  // Carry the trough beyond the rear link. Shape the keel around the
  // fixed bearing even when the cover is tight against the stowed rail.
  const run=travelScale(station);
  const keel=rearPin.base*run-.016*t;
  const trough=(u:number,top:number,bottom:number,r:number):Ring=>
    [u*run,(top+bottom)*.5,(top-bottom)*.5,r*w,gap];
  // Deep closed section aft of the open channel. Keep the underside
  // falling away smoothly from the rear bearing. The last few cm form
  // a small rolled edge around the blunt end plate.
  const heel=outlet ? -.056:inner ? -.136:-.115;
  const crown=inner ? .084:.174;
  const endWidth=outlet ? .112:.066;
  const tail=(u:number,top:number,bottom:number,r:number):Ring=>
    [u,(top+bottom)*.5,(top-bottom)*.5,r,0];
  const aft:Ring[]=[[.012,-.202*t,.325*t,.961*w,gap],
    trough(.4,.149*t,.48*keel-.30*t,1),trough(.95,.189*t,keel,.985),
    trough(1.27,.224*t,keel,.973),trough(1.71,.242*t,.84*keel,.946),
    trough(2.08,.252*t,.73*keel,.9),tail(run*2.23,.21*t,.69*keel,.874*w),
    tail(len*.68,.133,.52*keel,.687*w),tail(len*.82,inner ? .021:.094,.333*keel,.47*w),
    tail(len*.9,inner ? .027:.156,heel-.167,.348*w),tail(len-.046,crown,heel,endWidth+.014),
    tail(len-.014,crown-.009,heel+.007,endWidth+.008),tail(len,crown-.029,heel+.028,endWidth)];
  // Give the removable cone its own texture interval, even on tracks
  // where the joint falls only a few centimetres from the tip.
  const i=aft.findIndex(r=>r[0]>=mid),a=aft[i-1],b=aft[i];
  const ratio=(mid-a[0])/(b[0]-a[0]);
  aft.splice(i,0,a.map((v,j)=>T.MathUtils.lerp(v,b[j],ratio)) as Ring);
  const {start}=shell(moving,aft,rim);
  if(outlet)jettisonOutlet(moving,[x+len,y+heel+.104,z]);
  // One transverse hinge along the keel. Pivoting individual vertices
  // around the swept wing surface shears the shell into the forebody.
  return {start,hinge:[x,y-.53*t,z] as V};
}

type Transform={x:number;y:number;angle:number};
export type LinkPose=(f:number)=>Transform;
type Attach=(start:number,pivot:V,pose:LinkPose)=>void;

export function flapDrive(fixed:Batch,b:Batch,s:Section,side:number,
  attach:Attach,detail?:{batch:Batch;attach:Attach}){
  const pivot=skin(s,flapHinge,side,0),[x,y,z]=pivot;
  const t=s[4],run=travelScale(z);
  const {position,lever,rod,flap,carriage,rear,radius,length,lugX,lugY,aftX,aftY}=driveGeometry(s);
  const external=s[0]!==flapTracks[0][0];
  const at=(dx:number,dy:number,dz=0):V=>[x+dx,y+dy,z+dz*t];
  const pin=(batch:Batch,dx:number,dy:number,r:number,w:number,color:string)=>{
    batch.addOwned(new T.CylinderGeometry(r*t,r*t,2*w*t,8).rotateX(Math.PI/2),color,at(dx,dy));
  };
  // Put inspection hardware in its own batch. Both batches share the
  // solved transforms, including the two independent tread rotations.
  let first=0;
  function fittings(pose:LinkPose){
    if(detail && detail.batch.vertices>first){
      detail.attach(first,pivot,pose);
      first=detail.batch.vertices;
    }
  }
  function link(start:number,pose:LinkPose){
    attach(start,pivot,pose);
    fittings(pose);
  }
  const joint=(start:number,pose:Transform)=>link(start,f=>{position(f);return pose;});
  const beam=trackBeam(fixed,b,pivot,t,run,detail?.batch);
  beam.mount(lever.x/t,lever.y/t,external);
  const frame={x:0,y:0,angle:0};
  fittings(()=>frame);
  let start=b.vertices;
  beam.arm(radius/t);
  pin(b,radius,0,.077,.156,silver);
  joint(start,lever);

  start=b.vertices;
  const band=.13*t;
  b.addOwned(axis([[0,.058*t],[band,.058*t],[band+.036*t,.046*t],
    [length-band,.046*t],[length-band,.063*t],[length,.063*t]],10),"#cf913c",pivot);
  pin(b,0,0,.072,.176,shadow);
  pin(b,0,0,.048,.19,silver);
  beam.rod(length/t);
  joint(start,rod);

  start=b.vertices;
  for(const dir of [-1,1]){
    b.span("#718496",at(lugX,lugY,dir*.111),at(-.277*t,-.115*t,dir*.111),.094*t);
  }
  if(external)beam.lug(aftX/t,aftY/t);
  joint(start,flap);

  start=b.vertices;
  beam.shoe();
  joint(start,carriage);
  for(const u of rollerStations){
    const wheel={x:0,y:0,angle:0};
    start=b.vertices;
    beam.roller();
    link(start,f=>{
      position(f);
      wheel.x=carriage.x+u*t;
      wheel.y=carriage.y+rollerHeight(u)*t;
      wheel.angle=wheelTurn(carriage.x,t);
      return wheel;
    });
  }
  if(external){
    start=b.vertices;
    beam.rearLink();
    joint(start,rear);
  }
}
