import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {alloy,axis,ellipse,finish,mint,navy,paint,place,ringX,shadow,signal,silver,steel,teal,tire,wing,type V} from "../jet/shape";
import {engines,length,span,trucks} from "./dimensions";
import {fuselage} from "./livery";

type Batch=ReturnType<typeof model>;
type Section=[number,number,number,number,number];
// Span station, leading and trailing edge, chord datum and half-thickness.
const sections:Section[]=[
  [2.3,21.2,46.6,4.15,1.58],[5.8,23.1,45,4.02,1.29],[11.4,26.2,43.74,4.06,1.06],
  [15,28.4,43.61,4.18,.93],[21.5,32.52,44.56,4.57,.66],
  [26,35.72,45.71,4.95,.52],[32,40.19,46.85,5.51,.36],
  [37.3,44.64,48.31,6.05,.203],[span/2,47.03,49.2,6.37,.118]
];
const tailplane:Section[]=[[0,57.2,69.6,8.3,.87],[6,61,70.16,9.17,.6],[15.185,68.2,71.44,10.74,.19]];
const stations=[0,.017,.065,.14,.31,.54,.68,.72,.8,.91,.997,1];
function skin(s:Section,u:number,side:number,face=1):V{
  const [z,x,end,y,t]=s;
  const thickness=t*(.026+2.56*Math.sqrt(u)*(1-u));
  return [x+u*(end-x),y+(.5-u)*t*.48+face*thickness,z*side];
}
function panel(b:Batch,rows:Section[],side:number,from:number,to:number,moving=false){
  const chord=stations.filter(u=>u>=from && u<=to);
  // Stop the flap just aft of the rear spar, leaving the seal visible
  // in the retracted position. Adjacent fixed panels share one wall.
  if(moving)chord[0]+=.002;
  for(const face of [-1,1]){
    for(const [first,last,col] of [[0,.065,silver],[.065,.68,wing],[.68,.72,"#98aab9"],
      [.72,.91,"#b4c1cd"],[.91,1,silver]] as const){
      const range=chord.filter(u=>u>=first && u<=last);
      if(range.length<2)continue;
      const g=loft(rows.map(s=>range.map(u=>skin(s,u,side,face))),undefined,side*face>0);
      b.addOwned(g,col,[0,0,0]);
    }
    for(const s of rows){
      if(s[0]===0)continue;
      for(let j=1;j<chord.length;j++){
        if(chord[j]<=.68)continue;
        b.span(steel,skin(s,chord[j-1],side,face),skin(s,chord[j],side,face),.043);
      }
    }
  }
  for(const s of [rows[0],rows[rows.length-1]]){
    if(s[0]===0)continue;
    b.addOwned(loft(chord.map(u=>[skin(s,u,side),skin(s,u,side,-1)])),steel,[0,0,0]);
  }
  for(const u of from && !moving ? [to]:[chord[0],to])
    b.addOwned(loft(rows.map(s=>[skin(s,u,side),skin(s,u,side,-1)])),steel,[0,0,0]);
}

function section(z:number):Section{
  const i=sections.findIndex(s=>s[0]>=z),a=sections[i-1],b=sections[i];
  const t=(z-a[0])/(b[0]-a[0]);
  return a.map((v,j)=>v+t*(b[j]-v)) as Section;
}

// The fairings belong to the same moving geometry as the trailing panels.
// The hinge follows the changing sweep and dihedral at each span station.
function highLift(root:T.Group,metal:T.Material){
  const b=model();
  // 6 cm spanwise joints let both flap ends and their edge strips
  // clear the fixed inboard fillet and outboard panel through travel.
  const flap=[section(5.86),...sections.slice(2,6),section(31.94)];
  for(const side of [-1,1]){
    panel(b,flap,side,.72,1,true);
    for(const z of [8.8,14.79,19.25,25.7,30.6]){
      const s=section(z),t=s[4],x=s[2],y=s[3];
      b.addOwned(ellipse([[-4*t,0,.07,.083],[-3.2*t,0,.46*t,.42*t],
        [-1.2*t,-.02,.38*t,.36*t],[1.19*t,-.18,.044,.042]],16),silver,[x,y-.59*t,z*side]);
    }
  }
  const g=b.finish(),p=g.attributes.position,n=g.attributes.normal;
  const rest=p.clone(),normals=n.clone();
  const axes=Array.from({length:p.count},(_,i)=>skin(section(Math.abs(p.getZ(i))),.72,1,0));
  finish(root,g,metal,"Trailing edge flaps and track fairings").frustumCulled=false;
  let last=0;
  return (f:number)=>{
    if(f===last)return;
    last=f;
    const c=Math.cos(f*.541),s=Math.sin(f*.541);
    for(let i=0;i<p.count;i++){
      const [x,y,z]=axes[i],dx=rest.getX(i)-x,dy=rest.getY(i)-y;
      const track=f*(1.31-.022*z);
      p.setXY(i,x+track+dx*c+dy*s,y-.23*track+dy*c-dx*s);
      const a=normals.getX(i),b=normals.getY(i);
      n.setXY(i,a*c+b*s,b*c-a*s);
    }
    p.needsUpdate=n.needsUpdate=true;
  };
}

function surfaces(b:Batch){
  b.addOwned(ellipse([[18,4,.15,.28],[22,3.95,1.72,3.33],[28,3.75,2.02,4.4],
    [34,3.73,2.07,4.61],[41,3.82,1.97,4.34],[46,3.91,1.34,3.45],[51,4,.04,.17]]),silver,[0,0,0]);
  b.addOwned(axis([[-.45,.48],[0,.39],[0,.255],[-.45,.27]],24),steel,[length,8.54,0]);
  b.addOwned(axis([[-.2,.26],[-.21,.01]],24),tire,[length,8.54,0]);
  for(const side of [-1,1]){
    panel(b,sections,side,0,.72);
    panel(b,sections.slice(0,2),side,.72,1);
    panel(b,sections.slice(6),side,.72,1);
    panel(b,tailplane,side,0,1);
    // The fence extends both above and below the wing, with raked tips.
    const tip=side*(span/2-.044);
    b.addOwned(loft([[5.27,48.95,49.65],[6.37,46.83,49.23],[7.55,48.29,49.27]]
      .map(([y,x,last])=>[[x,y,0],[x+.51,y,.044],[last,y,0],[x+.51,y,-.044],[x,y,0]])),teal,[0,0,tip]);
    b.box(side>0 ? signal:mint,[47.12,6.404,tip],.46,.12,.088);
  }
  // Taper the vertical stabiliser in both plan and section. Put the paint
  // directly on the tapered panels so the crest stays flush on both sides.
  const fin=[[9,51.5,70.78,1.04],[11.4,56.7,71.12,.86],[22.95,65.36,72.42,.24],[24.17,66.73,72.49,.16]];
  b.addOwned(loft(fin.map(([y,x,end,w])=>[[x,y,0],[x+.6,y,w*.6],[x+(end-x)*.32,y,w],
    [end,y,.03],[end,y,-.03],[x+(end-x)*.32,y,-w],[x+.6,y,-w*.6],[x,y,0]])),navy,[0,0,0]);
  for(const side of [-1,1]){
    const point=(u:number,v:number):V=>{
      const chord=(14.42-v*7.36)*(1-u)/.68;
      const w=.03+.83*chord/14.42;
      return [56.7+v*8.66+(14.42-v*7.36)*u,11.4+11.55*v,side*(.038+w)];
    };
    const crest=(col:string,a:[number,number],d:[number,number],e:[number,number])=>b.faces(col,[point(...a),point(...d),point(...e)]);
    crest(teal,[.34,.15],[.946,.02],[.37,.85]);
    crest(mint,[.377,.408],[.894,.118],[.55,.46]);
    crest(paint,[.332,.66],[.973,.23],[.59,.32]);
    crest(signal,[.336,.35],[.69,.234],[.477,.344]);
    b.span("#2d465b",point(.78,.02),point(.78,.994),.047);
  }
  for(const x of [11.4,25.2,46.2])b.span(paint,[x,10.64,0],[x+.16,11.19,0],.088);
  b.addOwned(new T.SphereGeometry(1,16,10).scale(1.55,.34,.62),paint,[41,10.64,0]);
}

function nacelle(b:Batch,x:number,y:number,z:number){
  const add=(col:string,profile:[number,number][])=>b.addOwned(axis(profile,40),col,[x,y,z]);
  add(navy,[[.34,1.86],[1.2,1.959],[2.45,1.97],[4.32,1.812],[5.36,1.55],[5.36,1.48]]);
  add(silver,[[.36,1.867],[.01,1.773],[0,1.665],[.308,1.545]]);
  add("#495765",[[.31,1.55],[1.27,1.48],[1.32,0]]);
  add(shadow,[[5.32,1.505],[4.58,1.33],[4.56,.94]]);
  add(steel,[[4.51,1.073],[6.65,.89],[6.97,.74],[6.97,.61]]);
  add("#403e3b",[[6.8,.65],[7.26,.6],[8.23,.035]]);
  for(const [at,r,c] of [[.52,1.892,teal],[1.825,1.974,shadow],[3.43,1.902,steel],[5.293,1.57,silver]] as const)
    b.addOwned(ringX(r,.029,40),c,[x+at,y,z]);
  const roof=Math.abs(z)>20 ? 5.24:4.5;
  b.addOwned(loft([[1.1,y+1.69,y+2.04,.17],[2.9,y+1.54,y+2.39,.47],
    [6.18,y+.69,roof+1.13,.52],[9.63,roof-.886,roof+.44,.25],[11.16,roof-.31,roof,.036]]
    .map(([a,low,high,r])=>[[a,high,0],[a,high-.26,r],[a,low,r*.6],[a,low,-r*.6],[a,high-.26,-r],[a,high,0]])),silver,[x,0,z]);
  // Follow the six circumferential facets across the crest. A single
  // flat decal disappears into the fan case at the middle of its span.
  for(const s of [-1,1]){
    const point=(a:number,h:number):V=>{
      const r=1.97+(a-2.45)*(a<2.45 ? .011/1.25:-.158/1.87);
      const step=Math.PI/20,t=Math.asin(h/r);
      const normal=(Math.floor(t/step)+.5)*step;
      const dz=(r*Math.cos(step/2)-h*Math.sin(normal))/Math.cos(normal);
      return [x+a,y+h,z+s*(dz+.009)];
    };
    // Three slivers of the Alder Air tail motif between the latch rings.
    for(const [color,left,right,top,bottom] of [[teal,1.98,3.22,.73,-.45],
      [mint,1.98,2.89,.22,-.55],[paint,1.98,2.65,-.15,-.62]] as const){
      const edge=(t:number)=>point(left+(right-left)*t,top+(bottom-top)*t);
      const inner=(t:number)=>point(left+(right-left)*t,top+(bottom-top)*t-.165*(1-t));
      for(let i=0;i<10;i++){
        const a=i/10,d=(i+1)/10;
        b.faces(color,[edge(a),inner(a),edge(d)]);
        if(i<9)b.faces(color,[inner(a),inner(d),edge(d)]);
      }
    }
  }
}

function rotor(){
  const b=model();
  b.addOwned(axis([[-.72,.02],[-.62,.24],[-.38,.37],[.02,.415],[.13,.4],[.13,.01]],28),shadow,[0,0,0]);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    function vane(r:number,h:number,d:number):V{return [d,r*Math.sin(a+h),r*Math.cos(a+h)];}
    const hub=vane(.391,0,-.082),mid=vane(.98,.12,-.092),end=vane(1.483,.37,-.166);
    const back=vane(.4,.22,.15),wide=vane(.966,.344,.154),tip=vane(1.473,.614,.162);
    b.faces(i%2 ? "#707c89":"#586679",[hub,mid,back,mid,wide,back,mid,end,wide,end,tip,wide]);
    b.span(silver,mid,end,.023);
    b.span(steel,hub,mid,.026);
    function spiral(j:number):V{return [-.73+j*.0056,(j*.0097+.019)*Math.sin(j*.32),(j*.0097+.019)*Math.cos(j*.32)];}
    b.span(paint,spiral(i),spiral(i+1),.043);
  }
  return b.finish();
}

function bogies(root:T.Group,metal:T.Material){
  const pivots=trucks.map(({x,z,radius:r,axles})=>{
    const b=model();
    const height=z ? 4.12:3.64;
    b.span(steel,[x,r,z],[x,height,z],r*.43);
    b.span(silver,[x,r*1.72,z],[x,height,z],r*.61);
    b.span(shadow,[x,r*1.77,z],[x+(z ? -1.45:1.04),height-.21,z],r*.23);
    b.box(steel,[x,r,z],.44+axles[axles.length-1]*2,.31,.32);
    for(const a of axles){
      b.box(shadow,[x+a,r,z],.29,.28,1.22*r);
      for(const sign of [-1,1]){
        const wheel=(col:string,profile:[number,number][])=>{
          const g=axis(profile,20).rotateY(-Math.PI/2*sign).scale(r,r,r);
          b.addOwned(g,col,[x+a,r,z+r*.672*sign]);
        };
        wheel(tire,[[-.31,.406],[-.352,.807],[-.247,.97],[-.186,1],[.186,1],[.247,.97],[.352,.807],[.31,.406]]);
        wheel(silver,[[-.32,.01],[-.32,.431],[.323,.445],[.323,.34],[.268,.318],[.266,0]]);
        wheel(steel,[[.28,.18],[.388,.14],[.39,.002]]);
      }
    }
    const hinge=place(root,[x,height,z],"Gear trunnion");
    const leg=finish(hinge,b.finish().translate(-x,-height,-z),metal,axles.length*2+" wheels");
    return {hinge,leg,z};
  });
  return (down:number,steer:number)=>{
    const angle=(1-down)*Math.PI*.5;
    for(const {hinge,leg,z} of pivots){
      hinge.visible=down>0;
      if(Math.abs(z)>4)hinge.rotation.x=Math.sign(z)*angle;
      else hinge.rotation.z=angle;
      if(z===0)leg.rotation.y=steer*down;
    }
  };
}

export function widebody(){
  const root=new T.Group();
  root.name="Alder Air 380 · N380PA";
  const windows=fuselage(root);
  const body=model(),metal=alloy(.48,.156);
  surfaces(body);
  const blades=rotor();
  const fans=engines.map(({x,y,z},i)=>{
    nacelle(body,x,y,z);
    const pivot=place(root,[x+1.08,y,z],"Engine "+(i+1));
    finish(pivot,blades,metal,"Fan");
    return pivot;
  });
  const wheels=bogies(root,metal);
  finish(root,body.finish(),metal,"Wings, pylons and empennage");
  return {root,fans,wheels,windows,flaps:highLift(root,metal)};
}
