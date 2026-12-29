import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {axis,finish,shadow,silver,steel,wing,type V} from "../jet/shape";
export {deflection,gradient} from "./wingPlan";
import {driveStation,flapHinge,flapSpans,flapTracks,fowler,lastRib,section,sections,skin,spoilerPanels,trackDrop,travelScale,WingBend,WingPose,type Section} from "./wingPlan";
import {flapCover,flapDrive,flapLeaf,flapRoot,flapSocket,type LinkPose} from "./fowler";
import {aileron,ailerons,hingeAxis} from "./ailerons";
import {wingFence} from "./fence";
import {fullFlap} from "./highLift";
import {droopAngle,droopSeal,droopSteps,fixedNose,leading,lowerLip,railStations,slatAngle,slatCove,slatPivot,slatTracks} from "./slats";
import {Actuators} from "./actuators";
import {spoilerHinge,spoilerRams} from "./spoilerDrive";
import {wingSignals} from "./signals";
import {lightRibs,lightChord,rootLights} from "./forwardLights";
import {empennage} from "./tailplane";
import {WingUV} from "./wingFinish";

type Batch=ReturnType<typeof model>;
const stations=[...lightChord,.065,.096,.122,.14,.31,.54,.68,.72,.8,.91,.997,1];
function rows(a:number,b:number,table=sections){
  return [section(a,table),...table.filter(s=>s[0]>a && s[0]<b),section(b,table)];
}

type Pose=(f:number,s:Actuators)=>number;
type Motion={start:number;end:number;angle:Pose;axis:(z:number)=>V;leading?:boolean;seal?:number;slide?:"flap";link?:LinkPose;previous?:number;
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
  const stations=Array.from(bySpan.values()),pose=new WingPose();
  return {local,direction,pose,update(count=p.count){
    p.needsUpdate=n.needsUpdate=true;
    // On the ramp, hinge motion alone already gives the final vertices.
    if(pose.unloaded){
      xyz.set(local);normal.set(direction);
      return;
    }
    for(const b of stations)pose.apply(b);
    for(let i=0,j=0;i<count;i++,j+=3){
      const b=points[i],x=local[j],y=local[j+1],h=b.height(x,y);
      xyz[j]=b.x(x,y);xyz[j+1]=b.y(h);xyz[j+2]=b.z(h);
      const nx=direction[j],up=direction[j+1],nz=direction[j+2];
      const ny=b.twistSin*nx+b.twistCos*up;
      normal[j]=b.twistCos*nx-b.twistSin*up;
      normal[j+1]=b.cos*ny+b.sin*nz;
      normal[j+2]=b.cos*nz-b.sin*ny;
    }
  }};
}

// The fixed skin has no hinge motion. Keep its unloaded section and
// normals so that the tips can rebound through zero without drift.
// Move just the inspection opening to the front of the existing index
// buffer. Its draw range then works for both the colour and shadow passes.
// Wheel well cuts may have changed triangle offsets, so use vertex ranges.
class DriveOpening{
  skin=0;
  skinEnd=0;
  cover=0;
  end=0;
  prepare(g:T.BufferGeometry,limit=g.index!.count){
    if(!this.end)return 0;
    const indices=g.index!.array,p=g.attributes.position;
    let first=0;
    for(let i=0;i<limit;i+=3){
      const v=indices[i];
      if(v<this.cover || v>=this.end){
        if(v<this.skin || v>=this.skinEnd)continue;
        // The flap has a rib on the centre line and the socket already
        // ends at the sides of the drive. Leave the far wall in place.
        if(Math.max(p.getZ(v),p.getZ(indices[i+1]),p.getZ(indices[i+2]))<=driveStation+.0001)continue;
      }
      for(let j=i;j<i+3;j++){
        const a=indices[first];indices[first++]=indices[j];indices[j]=a;
      }
    }
    return first;
  }
}
function wingBox(root:T.Group,metal:T.Material,g:T.BufferGeometry,opening:DriveOpening){
  const mesh=finish(root,g,metal,"Flexible wing boxes");
  mesh.frustumCulled=false;
  const bend=bendingSkin(g);
  const start=opening.prepare(g);
  return (s:Actuators,expose:boolean)=>{
    g.drawRange.start=expose ? start:0;
    if(bend.pose.changed(s))bend.update();
  };
}

// Animate several dozen independently hinged panels in one indexed batch.
// Only recompute the vertices when the actuator state changes.
type Limit={count:number;parts:number;vertices:number};
type WingRanges={clean:Limit;leadingOnly:Limit;extended:Limit;spoilers:Limit[];opening:DriveOpening};
function visibleRange(ranges:WingRanges,s:Actuators,f:number,slats:number,expose:boolean){
  // The drives run from tip to root. Stop after the innermost raised
  // pair, even during a reversal when the two banks can overlap.
  if(s.raised(1) || s.raised(-1)){
    for(let i=0;i<ranges.spoilers.length;i++){
      if(s.spoiler(1,i+1) || s.spoiler(-1,i+1))return ranges.spoilers[i];
    }
  }
  return f || expose ? ranges.extended:slats ? ranges.leadingOnly:ranges.clean;
}
function drive(root:T.Group,metal:T.Material,g:T.BufferGeometry,parts:Motion[],ranges?:WingRanges){
  const opening=ranges?.opening;
  const mesh=finish(root,g,metal,opening ? "High lift, spoilers and ailerons":"Flap drive fittings");
  mesh.frustumCulled=false;
  const p=g.attributes.position,n=g.attributes.normal;
  const rest=p.array.slice(),norm=n.array.slice();
  const animated=[p,n];
  const pivot=new Float32Array(p.count*2),bend=bendingSkin(g);
  const arcCos=new Float64Array(droopSteps+1),arcSin=new Float64Array(droopSteps+1);
  for(const m of parts)for(let i=m.start;i<m.end;i++){
    const z=p.getZ(i);
    const [x,y]=m.axis(Math.abs(z));
    pivot[2*i]=x;pivot[2*i+1]=y;
  }
  const start=ranges?.opening.prepare(g,ranges.clean.count)??0;
  let prior:Limit|undefined,lastControls:Actuators|undefined,opened=false;
  let lastFlap=0,lastSlat=0,lastRoll=0,lastMiddle=0,lastBrake=0,lastDump=0,lastRelief=0;
  return (f:number,s:Actuators,slats:number,expose:boolean)=>{
    if(!opening){
      mesh.visible=expose;
      if(!expose)return;
    }
    if(!bend.pose.changed(s) && opened===expose && lastFlap===f && lastSlat===slats && lastRoll===s.roll && lastMiddle===s.middleRoll &&
       lastControls===s && lastBrake===s.spoilerRevision && lastDump===s.dump && lastRelief===s.relief)return;
    lastRelief=s.relief;
    lastDump=s.dump;lastMiddle=s.middleRoll;
    lastFlap=f;lastRoll=s.roll;lastControls=s;lastBrake=s.spoilerRevision;
    const limit=ranges && visibleRange(ranges,s,f,slats,expose);
    // Reset a closing linkage once before skipping it on subsequent flex.
    const count=Math.max(prior?.parts??parts.length,limit?.parts??parts.length);
    if(limit!==prior || opened!==expose){
      const first=expose ? start:0;
      g.setDrawRange(first,(limit?.count??Infinity)-first);
      opened=expose;
    }
    prior=limit;
    const stroke=fowler(f);
    if(slats && slats!==lastSlat)for(let i=0;i<=droopSteps;i++){
      const a=droopAngle*slats*(1-i/droopSteps);
      arcCos[i]=Math.cos(a);arcSin[i]=Math.sin(a);
    }
    lastSlat=slats;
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
        // The exposed sleeve runs from the moving lip to the fixed
        // spar. Both edges keep exactly the angle of the adjoining skin.
        if(m.seal!==undefined && i>=m.seal){
          const k=(i-m.seal)%(droopSteps+1);
          c=arcCos[k];h=arcSin[k];
        }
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
    bend.update(parts[count-1].end);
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

// Both faces keep the same rib stations at the slat, wing box and
// hydraulic cutouts. Draw each complete bay as one smooth skin.
const seams=[6.47,10.45,14.8,18.43,21.56,25.7,29.52,32.57,35.4];
const wingStations=[...sections.map(s=>s[0]),...leading.flat(),...railStations,15.41,25.12,26.27,38.83,
  ...seams].sort((a,b)=>a-b).map(z=>section(z));
const walkway=[.14,.196,.1995,.31,.477,.4805,.54];
const shroudRib=(ailerons[1][1]+ailerons[2][0])/2;
const shroudRows=[...rows(31.98,shroudRib),...rows(shroudRib,lastRib).slice(1)];
function sparSkin(b:Batch,side:number,face:number,uv:WingUV){
  let start=0,bay=0;
  for(let i=1;i<wingStations.length;i++){
    const last=i===wingStations.length-1;
    if(!last && Math.abs(wingStations[i][0]-seams[bay])>1e-6)continue;
    const stations=wingStations.slice(start,i+1);
    const paint=last ? "tip":[1,4,6].includes(bay) ? "service":"walk";
    uv.skin(b.vertices,face>0 ? paint:"tank",stations,walkway);
    const rows=stations.map(s=>walkway.map(u=>skin(s,u,side,face)));
    b.addOwned(loft(rows,undefined,side*face>0),wing,[0,0,0]);
    start=i;bay++;
  }
}

function panel(b:Batch,span:Section[],side:number,from:number,to:number,color:string,
  surface:"plain"|"walkway"|"shroud"|"droop"|"slat"|"lights"|WingUV="plain",paint?:WingUV){
  const recess=surface instanceof WingUV;
  const chord=surface==="walkway" ? walkway:[from,...stations.filter(u=>u>from && u<to),to];
  const lower=surface==="slat" ? [...chord.filter(u=>u<lowerLip),lowerLip]:chord;
  const point=(s:Section,u:number,face:number)=>{
    const p=skin(s,u,side,face);
    if(recess && face>0)p[1]-=pocketDepth(s);
    // A chamfered nose clears the fixed spar through full travel.
    if(from>=.727 && from<flapHinge && u===from)p[0]+=.265*s[4];
    return p;
  };
  if(surface==="lights"){
    rootLights(b,side);
    for(const pair of [[span[0],lightRibs[0]],[lightRibs[lightRibs.length-1],span[span.length-1]]]){
      for(const f of [-1,1])b.addOwned(loft(pair.map(s=>lightChord.map(u=>skin(s,u,side,f))),undefined,side*f>0),color,[0,0,0]);
      b.addOwned(loft(pair.map(s=>[skin(s,0,side),skin(s,0,side,-1)])),steel,[0,0,0]);
    }
    span=[span[0],...lightRibs,span[span.length-1]];
  }
  for(const face of [-1,1]){
    if(surface==="walkway"){
      sparSkin(b,side,face,paint!);
      continue;
    }
    if(surface==="shroud"){
      // Continue the rear spar past spoiler 8. Stop the shroud covers
      // at the outer aileron joint and the final change in taper.
      for(const [a,end] of [[31.98,shroudRib],[shroudRib,37.3],[37.3,lastRib]]){
        const skinRows=rows(a,end);
        paint!.mark(b.vertices,face>0 ? "upper":"cove",skinRows,chord);
        b.addOwned(loft(skinRows.map(s=>chord.map(u=>point(s,u,face))),undefined,side*face>0),
          "#b2c0cb",[0,0,0]);
      }
      continue;
    }
    if(recess){
      for(const {a,b:end} of spoilerPanels){
        const tray=rows(a-.03,end+.03);
        surface.mark(b.vertices,face>0 ? "pocket":"cove",tray,chord);
        b.addOwned(loft(tray.map(s=>chord.map(u=>point(s,u,face))),undefined,side*face>0),
          face>0 ? "#9eacb5":wing,[0,0,0]);
      }
      continue;
    }
    const line=surface==="lights" ? chord.slice(lightChord.length-1):face>0 ? chord:lower;
    paint?.mark(b.vertices,"slat",span,line);
    b.addOwned(loft(span.map(s=>line.map(u=>point(s,u,face))),undefined,side*face>0),color,[0,0,0]);
  }
  for(const s of [span[0],span[span.length-1]]){
    if(!s[0])continue;
    if(surface==="slat"){
      // Close each curved cheek once. A flat cap across this cut would
      // poke through the rounded fixed nose when the slat is stowed.
      const cheek=[...chord.map(u=>point(s,u,1)),...slatCove(s,side).slice(1,-1),
        ...lower.slice().reverse().map(u=>point(s,u,-1))];
      const triangles=T.ShapeUtils.triangulateShape(cheek.map(([x,y])=>new T.Vector2(x,y)),[]);
      b.faces(steel,triangles.flat().map(i=>cheek[i]));
      continue;
    }
    b.addOwned(loft(chord.map(u=>[point(s,u,1),point(s,u,-1)])),steel,[0,0,0]);
  }
  for(const u of [from,to]){
    if(surface==="lights" && u===from)continue;
    if(surface==="droop" && u===to)continue; // Closed by the droop seal.
    if(surface==="slat" && u===to){
      // Reuse the two reinforced lanes in the lower-skin atlas. The
      // doublers are aligned with the supports at 19% and 81% span.
      paint!.mark(b.vertices,"lower",span,[0,.045,.11,.23,.35,.43,.55,.71,.89,1]);
      b.addOwned(loft(span.map(s=>slatCove(s,side)),undefined,side>0),"#8697aa",[0,0,0]);
      continue;
    }
    if(surface==="walkway" && u===from){
      fixedNose(b,span,side,paint!);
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
function spoilerDrive(b:Batch,parts:Motion[],index:number,side:number,angle:Pose){
  const {z:station,a,b:endZ,backup}=spoilerPanels[index-1];
  const {x,y,hx,hy,armX,armY,closed}=spoilerRams[index-1];
  const z=side*station,center:V=[x,y,z];
  const upperX=x+hx+armX,upperY=y+hy+armY;
  const s=section(station),floor=skin(s,.542,side)[1]-pocketDepth(s);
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
    b.box(steel,[x,(y+floor)*.5+.02,z+sign*.078],.134,y-floor+.085,.03);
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

export function flightSurfaces(root:T.Group,metal:T.Material,cut:(g:T.BufferGeometry)=>T.BufferGeometry,parked=false,wingMetal=metal){
  const fixed=model(),moving=model(),parts:Motion[]=[];
  const frameUV=new WingUV(),panelUV=new WingUV();
  const spar=new DriveOpening(),leaf=new DriveOpening();
  const fittings=model(),fittingParts:Motion[]=[];
  function linkage(b:Batch,list:Motion[]){
    return (start:number,pivot:V,link:LinkPose)=>{
      list.push({start,end:b.vertices,axis:()=>pivot,angle:()=>0,link});
    };
  }
  const attach=linkage(moving,parts);
  const detail={batch:fittings,attach:linkage(fittings,fittingParts)};
  const drives=spoilerPanels.map<(() => void)[]>(()=>[]);
  const tracks:(()=>void)[]=[],rails:(()=>void)[]=[];
  for(const side of [-1,1]){
    panel(fixed,wingStations,side,.14,.54,wing,"walkway",frameUV);
    // Recess only the strip below the eight spoiler blades.
    panel(fixed,rows(2.3,5.86),side,.541,.72,wing);
    panel(fixed,rows(5.87,31.97),side,.541,.72,wing,frameUV);
    panel(fixed,shroudRows,side,.541,.72,wing,"shroud",frameUV);
    // Two hinged inboard noses and six translating slats. The fixed
    // islands leave room for the two pylons on each leading edge.
    for(const [a,b] of [[2.3,4.95],[14.23,15.41],[25.12,26.27],[38.83,lastRib]])
      panel(fixed,rows(a,b),side,0,.139,silver,a===2.3 ? "lights":"plain");
    for(const [i,[a,b]] of leading.entries()){
      const start=moving.vertices,spanRows=rows(a,b,wingStations);
      panel(moving,spanRows,side,0,.137,silver,i<2 ? "droop":"slat",panelUV);
      if(i<2){
        const seal=moving.vertices;
        droopSeal(moving,spanRows,side);
        parts.push({start,end:moving.vertices,seal,leading:true,angle:l=>l*droopAngle,
          axis:z=>skin(section(z),.14,1,-1)});
      }else{
        const hinge={leading:true,angle:(l:number)=>l*slatAngle,axis:slatPivot};
        parts.push({start,end:moving.vertices,...hinge});
        if(!parked)rails.push(()=>{
          const start=moving.vertices;
          const axis=slatTracks(moving,a,b,side);
          parts.push({start,end:moving.vertices,...hinge,axis});
        });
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
      spoiler(moving,rows(a,b),side,panelUV);
      const angle:Pose=(_,s)=>limit*s.spoiler(side,index);
      parts.push({start,end:moving.vertices,angle,axis:spoilerHinge});
      if(!parked)drives[index-1].push(()=>spoilerDrive(moving,parts,index,side,angle));
    }
    for(const [a,b] of [[2.3,5.81],[38.83,lastRib]])panel(fixed,rows(a,b),side,.722,1,silver);
    const inspect=side<0 && !parked;
    if(inspect)spar.skin=fixed.vertices;
    flapSocket(fixed,side,frameUV);
    if(inspect)spar.skinEnd=fixed.vertices;
    flapRoot(fixed,frameUV,side);
    for(const [a,b] of flapSpans){
      const start=moving.vertices;
      flapLeaf(moving,a,b,side,panelUV);
      if(inspect && a<-driveStation && -driveStation<b){
        leaf.skin=start;leaf.skinEnd=moving.vertices;
      }
      parts.push({start,end:moving.vertices,angle:f=>-f*fullFlap*Math.PI/180,
        slide:"flap",axis:z=>skin(section(z),flapHinge,1,0)});
    }
    for(const track of flapTracks){
      const [z,extension,angle]=track;
      if(extension){
        const open=inspect && -z===driveStation;
        if(open){spar.cover=fixed.vertices;leaf.cover=moving.vertices;}
        const {start,hinge}=flapCover(fixed,moving,frameUV,panelUV,track,side);
        if(open){spar.end=fixed.vertices;leaf.end=moving.vertices;}
        parts.push({start,end:moving.vertices,angle:f=>-f*angle,axis:()=>hinge});
      }
      // All six drives are enclosed with the flaps stowed.
      if(!parked)tracks.push(()=>flapDrive(fixed,moving,section(z),side,attach,side*z===driveStation ? detail:undefined));
    }
    for(const i of ailerons.keys()){
      const start=moving.vertices;
      aileron(fixed,moving,side,i,panelUV);
      parts.push({start,end:moving.vertices,axis:hingeAxis,angle:(f,s)=>s.aileron(side,i,f)});
    }
    wingFence(fixed,side);
    wingSignals(fixed,side);
  }
  const tail=empennage(root,wingMetal);
  const limit=()=>({count:moving.drawCount,parts:parts.length,vertices:moving.vertices});
  // In CONF 1 the slat rails are visible but the flap drives stay enclosed.
  const clean=limit();
  for(const fit of rails)fit();
  const leadingOnly=limit();
  for(const fit of tracks)fit();
  const extended=limit();
  const spoilers:Limit[]=[];
  for(let i=drives.length-1;i>=0;i--){
    for(const fit of drives[i])fit();
    spoilers[i]=limit();
  }
  const flex=wingBox(root,wingMetal,cut(frameUV.apply(fixed.finish())),spar);
  const animate=drive(root,wingMetal,panelUV.apply(moving.finish()),parts,
    {clean,leadingOnly,extended,spoilers,opening:leaf});
  const neutral=new Actuators();
  animate(0,neutral,0,false);
  let inspect:ReturnType<typeof drive>|undefined;
  return (f:number,s=neutral,slats=f,expose=false)=>{
    flex(s,expose);animate(f,s,slats,expose);tail(s);
    if(expose && !inspect && fittings.vertices){
      inspect=drive(root,metal,fittings.finish(),fittingParts);
    }
    inspect?.(f,s,slats,expose);
  };
}
