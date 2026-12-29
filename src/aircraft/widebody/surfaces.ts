import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {axis,finish,mint,navy,paint,shadow,signal,silver,steel,teal,wing,type V} from "../jet/shape";
export {deflection,gradient} from "./wingPlan";
import {deflection,flapHinge,flapSpans,flapTracks,fowler,gradient,section,sections,skin,spoilerPanels,trackDrop,travelScale,type Section} from "./wingPlan";
import {flapCover,flapDrive,flapLeaf,flapSocket,type LinkPose} from "./fowler";
import {aileron,ailerons,hingeAxis} from "./ailerons";
import {span} from "./dimensions";
import {fullFlap,fullSlat} from "./highLift";
import {Actuators} from "./actuators";
import {wingSignals} from "./signals";

type Batch=ReturnType<typeof model>;
const tailplane:Section[]=[[0,57.2,69.6,8.3,.87],[6,61,70.16,9.17,.6],[15.185,68.2,71.44,10.74,.19]];
const stations=[0,.002,.006,.017,.034,.065,.096,.122,.14,.31,.54,.68,.72,.8,.91,.997,1];
function rows(a:number,b:number,table=sections){
  return [section(a,table),...table.filter(s=>s[0]>a && s[0]<b),section(b,table)];
}

type Pose=(f:number,s:Actuators)=>number;
type Motion={start:number;end:number;angle:Pose;axis:(z:number)=>V;leading?:boolean;slide?:"flap";vertical?:boolean;tail?:boolean;link?:LinkPose;
  servo?:{hx:number;hy:number;armX:number;armY:number;closed:number;rod:number}};

// Fixed skin bends without hinge rotation or rail travel. Only its height
// and spanwise normal change. Keep those two rest values per vertex.
function wingBox(root:T.Group,metal:T.Material,g:T.BufferGeometry){
  const mesh=finish(root,g,metal,"Flexible wing boxes");
  mesh.frustumCulled=false;
  const p=g.attributes.position,n=g.attributes.normal;
  // model() and the wheel-well cutter both produce packed XYZ triples.
  const xyz=p.array,normal=n.array;
  const data=new Float32Array(p.count*4);
  for(let i=0,j=0;i<p.count;i++,j+=4){
    const z=p.getZ(i);
    data[j]=p.getY(i);
    data[j+1]=n.getZ(i);
    data[j+2]=deflection(z);
    data[j+3]=gradient(z);
  }
  let lastPort=0,lastStarboard=0;
  return (s:Actuators)=>{
    const port=s.tip(1),starboard=s.tip(-1);
    if(port===lastPort && starboard===lastStarboard)return;
    lastPort=port;lastStarboard=starboard;
    for(let k=0,j=0;k<xyz.length;k+=3,j+=4){
      const tip=xyz[k+2]<0 ? starboard:port;
      xyz[k+1]=data[j]+data[j+2]*tip;
      normal[k+2]=data[j+1]-normal[k+1]*data[j+3]*tip;
    }
    p.needsUpdate=n.needsUpdate=true;
  };
}

// Animate several dozen independently hinged panels in one indexed batch.
// Only recompute the vertices when the actuator state changes.
type Limit={count:number;parts:number;vertices:number};
function drive(root:T.Group,metal:T.Material,g:T.BufferGeometry,parts:Motion[],clean:Limit,extended:Limit){
  const mesh=finish(root,g,metal,"High lift, spoilers, ailerons, elevators and rudders");
  mesh.frustumCulled=false;
  const p=g.attributes.position,n=g.attributes.normal;
  const xyz=p.array,normal=n.array,rest=xyz.slice(),norm=normal.slice();
  const animated=[p,n];
  const pivot=new Float32Array(p.count*2),bend=new Float32Array(p.count),slope=new Float32Array(p.count);
  for(const m of parts)for(let i=m.start;i<m.end;i++){
    const z=p.getZ(i);
    const [x,y]=m.axis(m.vertical ? p.getY(i):Math.abs(z));
    pivot[2*i]=x;pivot[2*i+1]=y;
    if(!m.tail){
      bend[i]=deflection(z);
      slope[i]=gradient(z);
    }
  }
  let prior:Limit|undefined;
  let lastPort=NaN,lastStarboard=0,lastFlap=0,lastSlat=0,lastRoll=0,lastMiddle=0,lastPitch=0,lastYaw=0,lastBrake=0,lastDump=0,lastRelief=0;
  return (f:number,s:Actuators,slats:number)=>{
    const port=s.tip(1),starboard=s.tip(-1);
    if(lastPort===port && lastStarboard===starboard && lastFlap===f && lastSlat===slats && lastRoll===s.roll && lastMiddle===s.middleRoll && lastPitch===s.pitch &&
       lastYaw===s.yaw && lastBrake===s.spoilers && lastDump===s.dump && lastRelief===s.relief)return;
    lastRelief=s.relief;
    lastDump=s.dump;lastMiddle=s.middleRoll;
    lastPort=port;lastStarboard=starboard;
    lastFlap=f;lastSlat=slats;lastRoll=s.roll;lastPitch=s.pitch;lastYaw=s.yaw;lastBrake=s.spoilers;
    const limit=s.spoiler(-1) || s.spoiler(1) ? undefined:f ? extended:clean;
    // Reset a closing linkage once before skipping it on subsequent flex.
    const count=Math.max(prior?.parts??parts.length,limit?.parts??parts.length);
    if(limit!==prior)g.setDrawRange(0,limit?.count??Infinity);
    prior=limit;
    const stroke=fowler(f);
    for(let k=0;k<count;k++){
      const m=parts[k];
      const link=m.link?.(f);
      const a=link ? link.angle:m.angle(m.leading ? slats:f,s);
      const offsetX=link?.x??0,offsetY=link?.y??0;
      const slide=m.slide==="flap" ? stroke:0;
      // Gusts continuously bend the clean wing. A flush panel only
      // needs the rest pose and the local flex, even on the frame when
      // it returns from a deflection. Leave the pin geometry to the
      // full solver, including at zero commanded angle.
      if(!a && !slide && !link && !m.servo && !m.tail && !m.vertical){
        for(let i=m.start,j=i*3;i<m.end;i++,j+=3){
          const tip=rest[j+2]<0 ? starboard:port;
          xyz[j]=rest[j];
          xyz[j+1]=rest[j+1]+bend[i]*tip;
          normal[j]=norm[j];normal[j+1]=norm[j+1];
          normal[j+2]=norm[j+2]-norm[j+1]*slope[i]*tip;
        }
        continue;
      }
      let c=Math.cos(a),h=Math.sin(a),extension=0;
      if(m.servo){
        // Resolve the rotating blade lug relative to its fixed lower pin.
        // The casing and rod share one direction. Only the tip translates.
        const {hx,hy,armX,armY,closed}=m.servo;
        const dx=hx+armX*c-armY*h,dy=hy+armX*h+armY*c;
        const length=Math.hypot(dx,dy);
        c=dx/length;h=dy/length;extension=length-closed;
      }
      // A rudder rotates in XZ. Every other surface keeps its original Z.
      if(m.vertical){
        for(let i=m.start,j=i*3;i<m.end;i++,j+=3){
          const x=pivot[2*i],dx=rest[j]-x,z=rest[j+2],nx=norm[j],nz=norm[j+2];
          xyz[j]=x+dx*c-z*h;xyz[j+2]=dx*h+z*c;
          normal[j]=nx*c-nz*h;normal[j+2]=nx*h+nz*c;
        }
        continue;
      }
      for(let i=m.start,j=i*3;i<m.end;i++,j+=3){
        const x=pivot[2*i],y=pivot[2*i+1],dy=rest[j+1]-y,z=rest[j+2];
        let dx=rest[j]-x;
        if(m.servo && i>=m.servo.rod && dx>m.servo.closed-.1)dx+=extension;
        const travel=slide ? slide*travelScale(z):0;
        const tip=z<0 ? starboard:port;
        xyz[j]=x+dx*c-dy*h+travel+offsetX;
        xyz[j+1]=y+dx*h+dy*c-trackDrop*travel+bend[i]*tip+offsetY;
        const nx=norm[j],ny=norm[j+1],v=nx*h+ny*c;
        normal[j]=nx*c-ny*h;normal[j+1]=v;normal[j+2]=norm[j+2]-v*slope[i]*tip;
      }
    }
    // The hidden drives follow the last visible vertex. Discard any pending
    // partial upload when the panels open, even after skipped render frames.
    for(const attribute of animated){
      if(attribute instanceof T.BufferAttribute){
        attribute.clearUpdateRanges();
        if(limit && limit.vertices<attribute.count)attribute.addUpdateRange(0,limit.vertices*attribute.itemSize);
      }
      attribute.needsUpdate=true;
    }
  };
}

// Divide the top skin at the walkway boundaries and panel joints. Each
// patch owns its triangles so the markings cannot fight a second skin.
const leading=[[4.98,9.4],[9.45,14.2],[15.44,18.54],[18.59,21.48],[21.53,25.08],
  [26.31,30.54],[30.59,34.87],[34.92,38.79]] as const;
const seams=[6.47,10.45,14.8,18.43,21.56,25.7,29.52,32.57,35.4];
// Subdivide both sides of each joint at the same stations. Otherwise
// the curved spar and the slat bend along different straight chords.
const wingStations=[...sections.map(s=>s[0]),...leading.flat(),15.41,25.12,26.27,38.83,
  ...seams.flatMap(a=>[a,a+.036])].sort((a,b)=>a-b).map(z=>section(z));
const walkway=[.14,.196,.1995,.31,.477,.4805,.54];
function upperSkin(b:Batch,side:number){
  const line="#606b77",joint="#909faa",walk="#b3bfca";
  const spans=wingStations;
  // A continuous leading margin, a non-slip centre and a narrow aft bar.
  const panelColors=[wing,line,walk,walk,line,wing];
  const end=seams[seams.length-1];
  for(let i=1;i<spans.length;i++){
    const inside=spans[i-1],outside=spans[i];
    const mid=(inside[0]+outside[0])/2;
    const seam=seams.some(z=>Math.abs(z-inside[0])<1e-6);
    for(let j=0;j<panelColors.length;j++){
      let color=inside[0]>end ? wing:panelColors[j];
      if(seam && color!==line)color=mid>end && color===walk ? line:joint;
      b.addOwned(loft([inside,outside].map(s=>[skin(s,walkway[j],side),skin(s,walkway[j+1],side)]),
        undefined,side>0),color,[0,0,0]);
    }
  }
}

function panel(b:Batch,span:Section[],side:number,from:number,to:number,color:string,
  surface:"plain"|"walkway"|"recess"|"slat"="plain"){
  const recess=surface==="recess";
  const chord=surface==="walkway" ? walkway:[from,...stations.filter(u=>u>from && u<to),to];
  const point=(s:Section,u:number,face:number)=>{
    const p=skin(s,u,side,face);
    if(recess && face>0)p[1]-=pocketDepth(s);
    // A chamfered nose clears the fixed spar through full travel.
    if(from>=.727 && from<flapHinge && u===from)p[0]+=.265*s[4];
    return p;
  };
  for(const face of [-1,1]){
    if(surface==="walkway" && face===1){
      upperSkin(b,side);
      continue;
    }
    b.addOwned(loft(span.map(s=>chord.map(u=>point(s,u,face))),undefined,side*face>0),
      recess && face===1 ? "#687d8d":color,[0,0,0]);
  }
  for(const s of [span[0],span[span.length-1]]){
    if(!s[0])continue;
    if(surface==="slat"){
      // Close each curved cheek once. A flat cap across this cut would
      // poke through the rounded fixed nose when the slat is stowed.
      const cheek=[...chord.map(u=>point(s,u,1)),...cove(s,side,true).slice(1,-1),
        ...chord.slice().reverse().map(u=>point(s,u,-1))];
      const triangles=T.ShapeUtils.triangulateShape(cheek.map(([x,y])=>new T.Vector2(x,y)),[]);
      b.faces(steel,triangles.flat().map(i=>cheek[i]));
      continue;
    }
    b.addOwned(loft(chord.map(u=>[point(s,u,1),point(s,u,-1)])),steel,[0,0,0]);
  }
  for(const u of [from,to]){
    if(surface==="slat" && u===to){
      b.addOwned(loft(span.map(s=>cove(s,side,true)),undefined,side>0),"#657586",[0,0,0]);
      continue;
    }
    if(surface==="walkway" && u===from){
      b.addOwned(loft(span.map(s=>cove(s,side,false)),undefined,side<0),steel,[0,0,0]);
      continue;
    }
    b.addOwned(loft(span.map(s=>[point(s,u,1),point(s,u,-1)])),steel,[0,0,0]);
  }
}

function spoiler(b:Batch,span:Section[],side:number){
  const point=(s:Section,u:number,h:number):V=>{
    const p=skin(s,u,side);
    p[1]+=h;
    return p;
  };
  const chord=[.542,.68,.714];
  for(const h of [0,-.064])b.addOwned(loft(span.map(s=>chord.map(u=>point(s,u,h))),undefined,(h===0)===(side>0)),
    h===0 ? "#a4b5c2":"#8193a1",[0,0,0]);
  const end=(s:Section,u:number)=>[point(s,u,0),point(s,u,-.064)];
  for(const s of [span[0],span[span.length-1]])b.addOwned(loft(chord.map(u=>end(s,u))),steel,[0,0,0]);
  for(const u of [.542,.714])b.addOwned(loft(span.map(s=>end(s,u))),steel,[0,0,0]);
}

// One servocontrol per spoiler. Taper the recess toward the tip, where
// there is less room between the upper and lower skins.
const pocketDepth=(s:Section)=>Math.min(.387,.81*s[4]);
function spoilerHinge(station:number):V{
  const [x,y,z]=skin(section(station),.542,1);
  return [x+.08,y-.032,z];
}
function spoilerDrive(b:Batch,parts:Motion[],a:number,endZ:number,side:number,angle:Pose){
  const station=(a+endZ)/2,s=section(station);
  const [x,y,z]=skin(s,.542,side),depth=pocketDepth(s);
  const center:V=[x+.106,y-depth+.089,z];
  // Attach to the actual straight chord on the underside of the blade.
  const [end,top]=skin(s,.68,side);
  const upperX=x+(end-x)*.472,upperY=y+(top-y)*.472-.147;
  const [px,py]=spoilerHinge(station);
  const armX=upperX-px,armY=upperY-py;
  const hx=px-center[0],hy=py-center[1],closed=Math.hypot(hx+armX,hy+armY);
  const hinges=[.19,.81].map(t=>section(a+(endZ-a)*t));
  const mount=b.vertices;
  // Aft spar lugs, hinge pins and the two pressure lines. Tie these to
  // the flexing wing box, independently of the spoiler deflection.
  for(const h of hinges){
    const [u,v,w]=spoilerHinge(h[0]),d=pocketDepth(h);
    b.box(steel,[u,v-d*.5,w*side],.083,d,.09);
    const pin=(dz:number):V=>{
      const [i,j,k]=spoilerHinge(w+dz);
      return [i,j,k*side];
    };
    b.span(silver,pin(-.125),pin(.125),.034);
  }
  for(const sign of [-1,1]){
    b.box(steel,[center[0],center[1]-.046,z+sign*.071],.15,.191,.035);
    const line=(u:number)=>{
      const p=skin(s,u,side);p[1]-=depth-.031;p[2]+=sign*.145;return p;
    };
    b.span("#c29d59",line(.552),line(.68),.033);
    b.span(steel,line(.68),line(.704),.043);
  }
  b.span(silver,[center[0],center[1],z-.105],[center[0],center[1],z+.105],.065);
  b.box(shadow,[x+.198,y-depth+.045,z],.111,.108,.371);
  parts.push({start:mount,end:b.vertices,axis:()=>center,angle:()=>0});
  const blade=b.vertices;
  for(const h of hinges){
    const rib=(u:number):V=>{
      const [px,py,pz]=skin(h,.542,side),[qx,qy]=skin(h,.68,side);
      return [px+u*(qx-px),py+u*(qy-py)-.083,pz];
    };
    b.span(steel,rib(.056),rib(.985),.055);
  }
  for(const sign of [-1,1]){
    const shoe:V=[upperX,upperY+.03,z+sign*.063];
    b.box(silver,shoe,.128,.137,.032);
  }
  b.span(steel,[upperX,upperY,z-.092],[upperX,upperY,z+.092],.063);
  // The blade and both lugs move together. The actuator has a separate
  // pivot but lives in the same draw batch, including during wing flex.
  parts.push({start:blade,end:b.vertices,angle,axis:spoilerHinge});
  const start=b.vertices,neck=closed-.107;
  const shell=(color:string,profile:[number,number][])=>b.addOwned(axis(profile,10),color,center);
  shell(steel,[[-.045,0],[-.027,.047],[.045,.055],[.065,.055]]);
  shell("#be8b41",[[.065,.049],[neck-.034,.049]]);
  shell(shadow,[[neck-.034,.056],[neck,.056],[neck,.026]]);
  const rod=b.vertices;
  shell("#e2ebef",[[neck-.016,.026],[closed-.039,.026]]);
  shell(steel,[[closed-.04,.033],[closed-.024,.047],[closed+.022,.047],[closed+.04,0]]);
  parts.push({start,end:b.vertices,axis:()=>center,angle,servo:{hx,hy,armX,armY,closed,rod}});
}

// The inboard nose turns on a lower hinge. A rounded spar closes the
// gap across the upper surface. Farther out, two rails per slat slide
// through the front spar with the slat and keep the air slot open.
function droopSpar(b:Batch,span:Section[],side:number){
  b.addOwned(loft(span.map(s=>{
    const [x,y,z]=skin(s,.14,side,-1),radius=skin(s,.14,side)[1]-y-.074*s[4];
    return [0,.09,.18,.27,.36,.45].map((a):V=>[x-radius*Math.sin(a),y+radius*Math.cos(a),z]);
  }),undefined,side<0),silver,[0,0,0]);
}

// Matching convex and concave profiles behind the six slats. The
// fixed nose tapers back into the flat spar at each pylon and fence.
function cove(s:Section,side:number,moving:boolean){
  const z=s[0],u=moving ? .137:.14;
  const top=skin(s,u,side),bottom=skin(s,u,side,-1);
  const round=(z>=15.44 && z<=25.08) || (z>=26.31 && z<=38.79);
  const depth=s[4]*(moving ? .51:round ? .386:0);
  return [0,.28,.83,Math.PI/2,Math.PI-.83,Math.PI-.28,Math.PI].map((a):V=>[
    top[0]-depth*Math.sin(a),bottom[1]+(top[1]-bottom[1])*(1+Math.cos(a))*.5,top[2]
  ]);
}

// The rail and its leading-edge panel turn around the same virtual
// centre. The rear of the curved rack stays inside the spar. At full
// extension its exposed length tapers towards the wingtip.
const slatAngle=fullSlat*Math.PI/180;
const trackRadius=(z:number)=>.93*travelScale(z)/Math.sin(slatAngle);
function slatPivot(z:number){
  const p=skin(section(z),.14,1,0);
  p[1]-=trackRadius(z);
  return p;
}
function slatTracks(b:Batch,a:number,end:number,side:number){
  for(const u of [.19,.81]){
    const station=a+(end-a)*u,t=section(station)[4],r=trackRadius(station);
    const [x,y,z]=slatPivot(station);
    // The two flanges and web share edges. Keep the cross section
    // narrow enough to stay beneath the upper skin when retracted.
    const w=.032+.052*t,h=.037+.088*t;
    const row=(angle:number,dy:number,dz:number):V=>[
      x+(r+dy*h)*Math.sin(angle),y+(r+dy*h)*Math.cos(angle),z*side+dz*w
    ];
    const profile=[[1,-1],[1,1],[.66,1],[.66,.33],[-.66,.33],[-.66,1],
      [-1,1],[-1,-1],[-.66,-1],[-.66,-.33],[.66,-.33],[.66,-1],[1,-1]];
    const steps=[-.318,-.124,.061,.24,.42];
    for(const [first,last,color] of [[0,3,silver],[3,4,shadow],[4,9,steel],[9,10,shadow],[10,12,silver]] as const){
      b.addOwned(loft(steps.map(angle=>profile.slice(first,last+1).map(([dy,dz])=>
        row(angle,dy,dz)))),color,[0,0,0]);
    }
  }
}

// Split the fin and the paint at both rudder hinges. No rigid badge
// floats across the moving trailing edge.
function fin(base:Batch,b:Batch,parts:Motion[]){
  const row=(v:number)=>{
    const x=56.7+v*8.66,y=11.4+11.55*v,chord=14.42-v*7.36,w=.03+.83*chord/14.42;
    const at=(u:number,side:number):V=>[x+chord*u,y,side*(.03+(w-.03)*(1-u)/.68)];
    return {x,y,w,at};
  };
  const lead=(v:number):V[]=>{
    const {x,y,w,at}=row(v);
    return [[x,y,0],[x+.6,y,w*.6],at(.32,1),at(.747,1),at(.747,-1),at(.32,-1),[x+.6,y,-w*.6],[x,y,0]];
  };
  const first:V[]=[[51.5,9,0],[52.1,9,.62],[57.67,9,1.04],[67.11,9,.37],[67.11,9,-.37],[57.67,9,-1.04],[52.1,9,-.62],[51.5,9,0]];
  const cap=lead(1.105);
  base.addOwned(loft([first,lead(0),lead(.5),lead(1),cap]),navy,[0,0,0]);
  for(let i=1;i<cap.length-2;i++)base.faces(navy,[cap[0],cap[i],cap[i+1]]);
  // The rudder ends above the APU. Close the fixed fillet under its
  // lower edge without doubling the faces along the fin's aft spar.
  const fillet:V[]=[[67.11,9,.37],[70.85,9,.056],[70.85,9,-.056],[67.11,9,-.37]];
  const end:V[]=[];
  for(const [u,side] of [[.747,1],[1,1],[1,-1],[.747,-1]]){
    const point=row(0).at(u,side);
    point[1]-=.044;
    end.push(point);
  }
  base.addOwned(loft([fillet,end]),navy,[0,0,0]);
  base.faces(navy,[end[0],end[1],end[3],end[1],end[2],end[3]]);
  type UV=[number,number];
  function stripes(batch:Batch,u0:number,u1:number,v0:number,v1:number){
    function patch(color:string,...path:UV[]){
      for(const [axis,cut,dir] of [[0,u0,1],[0,u1,-1],[1,v0,1],[1,v1,-1]]){
        const next:UV[]=[];
        for(let i=0;i<path.length;i++){
          const a=path[i],d=path[(i+1)%path.length],l=dir*(a[axis]-cut),r=dir*(d[axis]-cut);
          if(l>=0)next.push(a);
          if(l*r<0)next.push([a[0]+(d[0]-a[0])*l/(l-r),a[1]+(d[1]-a[1])*l/(l-r)]);
        }
        path=next;
      }
      for(const side of [-1,1]){
        const pts=path.map(([u,v])=>{
          const p=row(v).at(u,side);p[2]+=side*(color===teal ? .009:color===mint ? .015:color===paint ? .021:.027);return p;
        });
        for(let j=2;j<pts.length;j++)batch.faces(color,[pts[0],pts[j-1],pts[j]]);
      }
    }
    patch(teal,[.34,.15],[.946,.02],[.37,.85]);
    patch(mint,[.377,.408],[.894,.118],[.55,.46]);
    patch(paint,[.332,.66],[.973,.23],[.59,.32]);
    patch(signal,[.336,.35],[.69,.234],[.477,.344]);
  }
  stripes(base,0,.747,0,1);
  for(const [low,high] of [[0,.498],[.502,1.102]]){
    const start=b.vertices;
    const cross=(v:number)=>{
      const {at}=row(v);
      return [at(.756,1),at(1,1),at(1,-1),at(.756,-1),at(.756,1)];
    };
    b.addOwned(loft([cross(low),cross(high)]),navy,[0,0,0]);
    for(const v of [low,high]){
      const [a,c,d,e]=cross(v);b.faces(navy,[a,c,e,e,c,d]);
    }
    stripes(b,.756,1,low,high);
    parts.push({start,end:b.vertices,vertical:true,tail:true,
      angle:(_,c)=>-c.yaw*(low ? .43:.51),axis:y=>row((y-11.4)/11.55).at(.752,1)});
  }
}

export function flightSurfaces(root:T.Group,metal:T.Material,cut:(g:T.BufferGeometry)=>T.BufferGeometry,parked=false){
  const fixed=model(),moving=model(),tail=model(),parts:Motion[]=[];
  const drives:(()=>void)[]=[],tracks:(()=>void)[]=[];
  fin(tail,moving,parts);
  for(const side of [-1,1]){
    const joint=(start:number,hinge:number,angle:Pose,slide?:Motion["slide"],face=0,stabilizer=false)=>{
      parts.push({start,end:moving.vertices,angle,slide,tail:stabilizer,
        axis:z=>skin(section(z,stabilizer ? tailplane:sections),hinge,1,face)});
    };
    panel(fixed,wingStations,side,.14,.54,wing,"walkway");
    // Recess only the strip below the eight spoiler blades.
    panel(fixed,rows(2.3,5.86),side,.541,.72,wing);
    panel(fixed,rows(5.87,31.96),side,.541,.72,wing,"recess");
    panel(fixed,rows(31.97,span/2),side,.541,.72,wing);
    // Two hinged inboard noses and six translating slats. The fixed
    // islands leave room for the two pylons on each leading edge.
    for(const [a,b] of [[2.3,4.95],[14.23,15.41],[25.12,26.27],[38.83,span/2]])
      panel(fixed,rows(a,b),side,0,.139,silver);
    for(const [i,[a,b]] of leading.entries()){
      const start=moving.vertices,spanRows=rows(a,b,wingStations);
      panel(moving,spanRows,side,0,.137,silver,i<2 ? "plain":"slat");
      if(i<2){
        droopSpar(fixed,spanRows,side);
        parts.push({start,end:moving.vertices,leading:true,angle:l=>l*.356,
          axis:z=>skin(section(z),.14,1,-1)});
      }else{
        slatTracks(moving,a,b,side);
        parts.push({start,end:moving.vertices,leading:true,angle:l=>l*slatAngle,axis:slatPivot});
      }
    }
    for(const {a,b,index,limit} of spoilerPanels){
      // Two ribs in each spoiler pocket. Follow the section breaks to
      // stay between the recessed wing skin and the stowed blade.
      for(const t of [.19,.81]){
        const s=section(a+(b-a)*t);
        const rib=(u:number)=>{
          const p=skin(s,u,side);p[1]-=pocketDepth(s)-.033;return p;
        };
        fixed.span(silver,rib(.549),rib(.68),.077);
        fixed.span(steel,rib(.68),rib(.707),.071);
      }
      const start=moving.vertices;
      spoiler(moving,rows(a,b),side);
      const angle:Pose=(_,s)=>limit*s.spoiler(side,index);
      parts.push({start,end:moving.vertices,angle,axis:spoilerHinge});
      if(!parked)drives.push(()=>spoilerDrive(moving,parts,a,b,side,angle));
    }
    for(const [a,b] of [[2.3,5.81],[38.83,span/2]])panel(fixed,rows(a,b),side,.722,1,silver);
    flapSocket(fixed,side);
    for(const [a,b] of flapSpans){
      const start=moving.vertices;
      flapLeaf(moving,a,b,side);
      joint(start,flapHinge,f=>-f*fullFlap*Math.PI/180,"flap");
    }
    for(const [z,extension,angle] of flapTracks){
      if(extension){
        const start=moving.vertices;
        flapCover(fixed,moving,section(z),side,extension);
        joint(start,flapHinge,f=>-f*angle,undefined,-1);
      }
      const fit=()=>flapDrive(fixed,moving,section(z),side,(start,pivot,link)=>{
        parts.push({start,end:moving.vertices,axis:()=>pivot,angle:()=>0,link});
      });
      // The inner support is exposed even with the panels up. The other
      // five sit inside their fairings until the flaps begin to travel.
      if(!extension)fit();
      else if(!parked)tracks.push(fit);
    }
    for(const i of ailerons.keys()){
      const start=moving.vertices;
      aileron(fixed,moving,side,i);
      parts.push({start,end:moving.vertices,axis:hingeAxis,angle:(f,s)=>s.aileron(side,i,f)});
    }
    panel(tail,tailplane,side,0,.72,wing);
    panel(tail,rows(0,2.32,tailplane),side,.722,1,silver);
    for(const [a,b] of [[2.37,8.52],[8.58,15.185]]){
      const start=moving.vertices;
      panel(moving,rows(a,b,tailplane),side,.73,1,"#aebfcc");
      joint(start,.72,(_,s)=>s.pitch*.455,undefined,0,true);
    }
    const tip=side*(span/2-.044);
    fixed.addOwned(loft([[5.27,48.95,49.65],[6.37,46.83,49.23],[7.55,48.29,49.27]]
      .map(([y,x,last])=>[[x,y,0],[x+.51,y,.044],[last,y,0],[x+.51,y,-.044],[x,y,0]])),teal,[0,0,tip]);
    wingSignals(fixed,side);
  }
  finish(root,tail.finish(),metal,"Stabilizers");
  const limit=()=>({count:moving.drawCount,parts:parts.length,vertices:moving.vertices});
  const clean=limit();
  for(const fit of tracks)fit();
  const extended=limit();
  for(const fit of drives)fit();
  const flex=wingBox(root,metal,cut(fixed.finish()));
  const animate=drive(root,metal,moving.finish(),parts,clean,extended);
  const neutral=new Actuators();
  animate(0,neutral,0);
  return (f:number,s=neutral,slats=f)=>{flex(s);animate(f,s,slats);};
}
