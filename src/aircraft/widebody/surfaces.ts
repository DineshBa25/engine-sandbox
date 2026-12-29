import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {axis,finish,shadow,silver,steel,wing,type V} from "../jet/shape";
export {deflection,gradient} from "./wingPlan";
import {flapHinge,flapSpans,flapTracks,fowler,lastRib,section,sections,skin,spoilerPanels,trackDrop,travelScale,WingBend,type Section} from "./wingPlan";
import {flapCover,flapDrive,flapLeaf,flapSocket,type LinkPose} from "./fowler";
import {aileron,ailerons,hingeAxis} from "./ailerons";
import {wingFence} from "./fence";
import {fullFlap,fullSlat} from "./highLift";
import {Actuators} from "./actuators";
import {wingSignals} from "./signals";
import {empennage} from "./tailplane";
import {wingFinish,WingUV} from "./wingFinish";

type Batch=ReturnType<typeof model>;
const stations=[0,.002,.006,.017,.034,.065,.096,.122,.14,.31,.54,.68,.72,.8,.91,.997,1];
function rows(a:number,b:number,table=sections){
  return [section(a,table),...table.filter(s=>s[0]>a && s[0]<b),section(b,table)];
}

type Pose=(f:number,s:Actuators)=>number;
type Motion={start:number;end:number;angle:Pose;axis:(z:number)=>V;leading?:boolean;slide?:"flap";link?:LinkPose;previous?:number;
  servo?:{hx:number;hy:number;armX:number;armY:number;closed:number;rod:number}};

// Share the same transform across a rib. Compute the trigonometry once
// per station, even where several fairings and panels meet.
function bendingSkin(g:T.BufferGeometry){
  const bySpan=new Map<number,WingBend>();
  const p=g.attributes.position,n=g.attributes.normal;
  const xyz=p.array,normal=n.array;
  // Store each section after hinge motion, before applying any flex.
  // Stationary controls then cost the same to bend as the fixed skin.
  const local=xyz.slice(),direction=normal.slice();
  const points=Array.from({length:p.count},(_,i)=>{
    const z=p.getZ(i);
    let frame=bySpan.get(z);
    if(!frame)bySpan.set(z,frame=new WingBend(z));
    return frame;
  });
  const stations=Array.from(bySpan.values());
  return {local,direction,update(port:number,starboard:number,count=p.count){
    for(const b of stations)b.set(b.station<0 ? starboard:port);
    for(let i=0,j=0;i<count;i++,j+=3){
      const b=points[i],x=local[j],y=local[j+1],h=b.height(x,y);
      xyz[j]=b.x(x,y);xyz[j+1]=b.y(h);xyz[j+2]=b.z(h);
      const nx=direction[j],up=direction[j+1],nz=direction[j+2];
      const ny=b.twistSin*nx+b.twistCos*up;
      normal[j]=b.twistCos*nx-b.twistSin*up;
      normal[j+1]=b.cos*ny+b.sin*nz;
      normal[j+2]=b.cos*nz-b.sin*ny;
    }
    p.needsUpdate=n.needsUpdate=true;
  }};
}

// The fixed skin has no hinge motion. Keep its unloaded section and
// normals so that the tips can rebound through zero without drift.
function wingBox(root:T.Group,metal:T.Material,g:T.BufferGeometry){
  const mesh=finish(root,g,metal,"Flexible wing boxes");
  mesh.frustumCulled=false;
  const bend=bendingSkin(g);
  let lastPort=0,lastStarboard=0;
  return (s:Actuators)=>{
    const port=s.tip(1),starboard=s.tip(-1);
    if(port===lastPort && starboard===lastStarboard)return;
    lastPort=port;lastStarboard=starboard;
    bend.update(port,starboard);
  };
}

// Animate several dozen independently hinged panels in one indexed batch.
// Only recompute the vertices when the actuator state changes.
type Limit={count:number;parts:number;vertices:number};
function drive(root:T.Group,metal:T.Material,g:T.BufferGeometry,parts:Motion[],clean:Limit,extended:Limit){
  const mesh=finish(root,g,metal,"High lift, spoilers and ailerons");
  mesh.frustumCulled=false;
  const p=g.attributes.position,n=g.attributes.normal;
  const rest=p.array.slice(),norm=n.array.slice();
  const animated=[p,n];
  const pivot=new Float32Array(p.count*2),bend=bendingSkin(g);
  for(const m of parts)for(let i=m.start;i<m.end;i++){
    const z=p.getZ(i);
    const [x,y]=m.axis(Math.abs(z));
    pivot[2*i]=x;pivot[2*i+1]=y;
  }
  let prior:Limit|undefined;
  let lastPort=NaN,lastStarboard=0,lastFlap=0,lastSlat=0,lastRoll=0,lastMiddle=0,lastBrake=0,lastDump=0,lastRelief=0;
  return (f:number,s:Actuators,slats:number)=>{
    const port=s.tip(1),starboard=s.tip(-1);
    if(lastPort===port && lastStarboard===starboard && lastFlap===f && lastSlat===slats && lastRoll===s.roll && lastMiddle===s.middleRoll &&
       lastBrake===s.spoilers && lastDump===s.dump && lastRelief===s.relief)return;
    lastRelief=s.relief;
    lastDump=s.dump;lastMiddle=s.middleRoll;
    lastPort=port;lastStarboard=starboard;
    lastFlap=f;lastSlat=slats;lastRoll=s.roll;lastBrake=s.spoilers;
    const limit=s.spoiler(-1) || s.spoiler(1) ? undefined:f ? extended:clean;
    // Reset a closing linkage once before skipping it on subsequent flex.
    const count=Math.max(prior?.parts??parts.length,limit?.parts??parts.length);
    if(limit!==prior)g.setDrawRange(0,limit?.count??Infinity);
    prior=limit;
    const stroke=fowler(f);
    for(let k=0;k<count;k++){
      const m=parts[k];
      // Linkage and carriage geometry depend on flap position. Other
      // parts can reuse their pose until their own hinge angle changes.
      const key=m.link || m.slide ? f:m.angle(m.leading ? slats:f,s);
      if(m.previous===key)continue;
      m.previous=key;
      const link=m.link?.(f);
      const a=link ? link.angle:m.slide ? m.angle(f,s):key;
      const offsetX=link?.x??0,offsetY=link?.y??0;
      const slide=m.slide==="flap" ? stroke:0;
      // Restore flush panels exactly. Pins follow the linkage at zero.
      if(!a && !slide && !link && !m.servo){
        for(let i=m.start,j=i*3;i<m.end;i++,j+=3){
          bend.local[j]=rest[j];bend.local[j+1]=rest[j+1];
          bend.direction[j]=norm[j];bend.direction[j+1]=norm[j+1];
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
      for(let i=m.start,j=i*3;i<m.end;i++,j+=3){
        const x=pivot[2*i],y=pivot[2*i+1],dy=rest[j+1]-y,z=rest[j+2];
        let dx=rest[j]-x;
        if(m.servo && i>=m.servo.rod && dx>m.servo.closed-.1)dx+=extension;
        const travel=slide ? slide*travelScale(z):0;
        bend.local[j]=x+dx*c-dy*h+travel+offsetX;
        bend.local[j+1]=y+dx*h+dy*c-trackDrop*travel+offsetY;
        const nx=norm[j],ny=norm[j+1];
        bend.direction[j]=nx*c-ny*h;
        bend.direction[j+1]=nx*h+ny*c;
      }
    }
    bend.update(port,starboard,parts[count-1].end);
    // The hidden drives follow the last visible vertex. Discard any pending
    // partial upload when the panels open, even after skipped render frames.
    for(const attribute of animated){
      if(attribute instanceof T.BufferAttribute){
        attribute.clearUpdateRanges();
        if(limit && limit.vertices<attribute.count)attribute.addUpdateRange(0,limit.vertices*attribute.itemSize);
      }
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
  surface:"plain"|"walkway"|"slat"|WingUV="plain"){
  const recess=surface instanceof WingUV;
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
    if(recess && face===1){
      for(const {a,b:end} of spoilerPanels){
        const tray=rows(a-.03,end+.03);
        surface.mark(b.vertices,"pocket",tray,chord);
        b.addOwned(loft(tray.map(s=>chord.map(u=>point(s,u,1))),undefined,side>0),"#9eacb5",[0,0,0]);
      }
      continue;
    }
    b.addOwned(loft(span.map(s=>chord.map(u=>point(s,u,face))),undefined,side*face>0),color,[0,0,0]);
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

function spoiler(b:Batch,span:Section[],side:number,uv:WingUV){
  const point=(s:Section,u:number,h:number):V=>{
    const p=skin(s,u,side);
    p[1]+=h;
    return p;
  };
  const chord=[.542,.68,.714];
  for(const h of [0,-.064]){
    uv.mark(b.vertices,h ? "lower":"upper",span,chord);
    b.addOwned(loft(span.map(s=>chord.map(u=>point(s,u,h))),undefined,(h===0)===(side>0)),
      h===0 ? "#a4b5c2":"#a5b6c3",[0,0,0]);
  }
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
// The paired lines follow the actual chord of the pocket floor. Fit
// the motor/pump and electrical feed only to the two EBHAs on each wing
// (ATSB AO-2010-089). The packaging and dimensions are estimates.
function hydraulics(b:Batch,station:number,side:number,backup:boolean){
  const floor=(dz:number,u:number,height:number):V=>{
    const s=section(station+dz);
    const start=u<.68 ? .541:.68,end=u<.68 ? .68:.72;
    const [x,y,z]=skin(s,start,side),[a,h]=skin(s,end,side);
    const t=(u-start)/(end-start);
    return [x+(a-x)*t,y+(h-y)*t-pocketDepth(s)+height,z];
  };
  for(const dz of [-.154,.154]){
    const pipe=(u:number)=>floor(dz,u,.051);
    b.span(dz<0 ? "#b79259":silver,pipe(.559),pipe(.68),.031);
    b.span(steel,pipe(.68),pipe(.697),.036);
    b.box(shadow,pipe(.559),.096,.116,.091);
    b.box(steel,pipe(.697),.109,.13,.086);
    for(const u of [.587,.655]){
      b.box("#687889",floor(dz,u,.029),.042,.071,.104);
      b.box(silver,floor(dz,u,.067),.039,.026,.072);
    }
    b.span(steel,pipe(.559),floor(0,.556,.064),.039);
  }
  b.box("#697d90",floor(0,.556,.052),.137,.106,.234);
  if(!backup)return;
  const base=floor(.407,.602,.119);
  const pitch=Math.atan2(floor(.407,.68,0)[1]-base[1]+.119,floor(.407,.68,0)[0]-base[0]);
  const casing=(color:string,profile:[number,number][])=>{
    b.addOwned(axis(profile,10).rotateZ(pitch),color,base);
  };
  casing(steel,[[-.226,0],[-.218,.073],[-.172,.088],[-.157,.088]]);
  casing("#567c87",[[-.157,.082],[.126,.082]]);
  casing(silver,[[.126,.093],[.147,.093],[.149,.071],[.204,.071],[.216,0]]);
  for(const u of [.591,.612])b.box(shadow,floor(.407,u,.032),.059,.082,.208);
  b.box(steel,floor(.407,.635,.082),.213,.179,.189);
  b.box(silver,floor(.407,.635,.174),.189,.025,.154);
  b.span("#b79259",floor(.407,.635,.11),floor(.154,.645,.054),.042);
  b.span(shadow,floor(.407,.584,.127),floor(.498,.571,.052),.036);
  b.span(shadow,floor(.498,.571,.052),floor(.498,.543,.047),.035);
}
function spoilerDrive(b:Batch,parts:Motion[],a:number,endZ:number,side:number,angle:Pose,backup:boolean){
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
    const w=h[0],d=pocketDepth(h);
    const pin=(dz:number):V=>{
      const [i,j,k]=spoilerHinge(w+dz);
      return [i,j,k*side];
    };
    // Keep the thin end concentric with the swept hinge. A straight
    // upright would break through the forward skin as it rotates.
    b.addOwned(loft([-.043,.043].map(dz=>{
      const [x,y,z]=pin(dz);
      return [[x-.036,y-d,z],[x-.009,y-.007,z],[x+.009,y-.007,z],
        [x+.06,y-d,z],[x-.036,y-d,z]];
    })),steel,[0,0,0]);
    b.span(silver,pin(-.125),pin(.125),.024);
  }
  hydraulics(b,station,side,backup);
  for(const sign of [-1,1])
    b.box(steel,[center[0],center[1]-.025,z+sign*.078],.134,.166,.03);
  b.span(silver,[center[0],center[1],z-.105],[center[0],center[1],z+.105],.065);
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
  shell(steel,[[-.045,0],[-.027,.047],[.045,.055],[.063,.062],[.078,.062]]);
  shell("#c18b41",[[.078,.053],[neck-.065,.053]]);
  shell(silver,[[neck-.065,.063],[neck-.031,.063],[neck-.027,.051]]);
  shell(shadow,[[neck-.027,.051],[neck,.048],[neck,.026]]);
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

export function flightSurfaces(root:T.Group,metal:T.Material,cut:(g:T.BufferGeometry)=>T.BufferGeometry,parked=false){
  const fixed=model(),moving=model(),parts:Motion[]=[];
  const wingMetal=wingFinish(metal),frameUV=new WingUV(),panelUV=new WingUV();
  const drives:(()=>void)[]=[],tracks:(()=>void)[]=[];
  for(const side of [-1,1]){
    const joint=(start:number,hinge:number,angle:Pose,slide?:Motion["slide"],face=0)=>{
      parts.push({start,end:moving.vertices,angle,slide,
        axis:z=>skin(section(z),hinge,1,face)});
    };
    panel(fixed,wingStations,side,.14,.54,wing,"walkway");
    // Recess only the strip below the eight spoiler blades.
    panel(fixed,rows(2.3,5.86),side,.541,.72,wing);
    panel(fixed,rows(5.87,31.97),side,.541,.72,wing,frameUV);
    panel(fixed,rows(31.98,lastRib),side,.541,.72,wing);
    // Two hinged inboard noses and six translating slats. The fixed
    // islands leave room for the two pylons on each leading edge.
    for(const [a,b] of [[2.3,4.95],[14.23,15.41],[25.12,26.27],[38.83,lastRib]])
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
    for(const {a,b,index,limit,backup} of spoilerPanels){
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
      spoiler(moving,rows(a,b),side,panelUV);
      const angle:Pose=(_,s)=>limit*s.spoiler(side,index);
      parts.push({start,end:moving.vertices,angle,axis:spoilerHinge});
      if(!parked)drives.push(()=>spoilerDrive(moving,parts,a,b,side,angle,backup));
    }
    for(const [a,b] of [[2.3,5.81],[38.83,lastRib]])panel(fixed,rows(a,b),side,.722,1,silver);
    flapSocket(fixed,side,frameUV);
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
    wingFence(fixed,side);
    wingSignals(fixed,side);
  }
  const tail=empennage(root,metal);
  const limit=()=>({count:moving.drawCount,parts:parts.length,vertices:moving.vertices});
  const clean=limit();
  for(const fit of tracks)fit();
  const extended=limit();
  for(const fit of drives)fit();
  const flex=wingBox(root,wingMetal,cut(frameUV.apply(fixed.finish())));
  const animate=drive(root,wingMetal,panelUV.apply(moving.finish()),parts,clean,extended);
  const neutral=new Actuators();
  animate(0,neutral,0);
  return (f:number,s=neutral,slats=f)=>{flex(s);animate(f,s,slats);tail(s);};
}
