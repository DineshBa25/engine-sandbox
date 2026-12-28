import {lightReceiver} from "./exteriorLights";
import type {Spar} from "./flex";
import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {alloy,finish,place,silver,steel,type V} from "./shape";
import {between,hinge,main,section,skin,type Station} from "./wing";
import {clamp,rad} from "./engines";
import {slatAngle,kruegerAngle} from "./highLift";
import {bayDepth,kruegerDrives} from "./krueger";
import {slatRams} from "./slatRams";
import {leadingSheet} from "./wingPaint";
import type {Jet} from "./flight";

type Builder=ReturnType<typeof model>;
type Control=(s:Jet)=>void;
type Profile=(row:Station,u:number)=>V;
const recess="#536471",rib="#73848e";
const join=.12;
const chord=(r:Station)=>r[3]-r[2];
const at=(a:Station,b:Station,z:number)=>between(a,b,(z-a[0])/(b[0]-a[0]));

// The two sides of a strip share their chord samples. Close the ends
// independently so the rib normals cannot round over a deployed edge.
function strip(b:Builder,A:Station,B:Station,outward:number,points:number[],outer:Profile,inner:Profile,colour:string,openAt?:number){
  const rings=[A,B].map(r=>{
    const a=points.map(u=>outer(r,u)),c=points.map(u=>inner(r,u));
    const cap:V[]=[];
    for(let i=1;i<a.length;i++)cap.push(a[i-1],a[i],c[i],a[i-1],c[i],c[i-1]);
    if(r[0]!==openAt)b.faces(rib,cap);
    return [...a,...c.reverse(),a[0]];
  });
  const start=b.vertices;
  b.addOwned(loft(rings,undefined,outward>0),colour,[0,0,0]);
  return start;
}

function kruegers(parent:T.Group,fixed:Builder,side:number,controls:Control[],spar:Spar,lite:boolean,map?:T.Texture,wells?:(()=>void)[]){
  const row=(z:number)=>at(main[1],main[2],z);
  const left=2.26,right=4.59,split=3.437;
  const A=row(left),B=row(right);
  const lower:Profile=(r,u)=>section(r,u,-1,false,side);
  const axis=(r:Station)=>{
    const pin=lower(r,.018);
    pin[1]-=.034;
    return pin;
  };
  fixed.addOwned(skin([main[0],main[1],A],side,0,join),silver,[0,0,0]);
  fixed.addOwned(skin([B,main[2]],side,0,join),silver,[0,0,0]);
  spar(2).fixed.addOwned(skin([main[2],at(main[2],main[3],6.46)],side,0,join),silver,[0,0,0]);
  const points=[0,.0005,.002,.005,.009,.013,.018,.023,.029,.04,.06,.078,.096,.115,.116,join];
  // Recess only the underside. The upper skin wraps over the fixed nose.
  const roof:Profile=(r,u)=>{
    const p=lower(r,u);
    if(u>=.023 && u<=.115)p[1]+=bayDepth(u);
    return p;
  };
  strip(fixed,A,B,side,points,(r,u)=>section(r,u,1,false,side),roof,silver);
  // Close the ends of the recess down to the original lower contour.
  for(const r of [A,B]){
    fixed.addOwned(loft(points.slice(6,-1).map(u=>[lower(r,u),roof(r,u)])),recess,[0,0,0]);
  }
  const g=place(parent,[0,0,0],"Krueger flaps");
  const swing=hinge(g,axis(A),axis(B));
  const tip=place(g,[0,0,0],"Folding bullnoses");
  const pin=(r:Station)=>{
    const p=lower(r,.0904);
    p[1]+=.013;
    return p;
  };
  const fold=hinge(tip,pin(A),pin(B));
  const leaf=model(),nose=model();
  const drives=lite ? undefined:kruegerDrives(parent,side,fixed,leaf,nose,g,tip,axis,pin,wells);
  const panels=map ? leadingSheet(true):undefined;
  const samples=[.023,.029,.04,.06,.078,.0886];
  for(const [a,b] of [[left,split],[split,right]]){
    const start=row(a+.013),end=row(b-.013);
    const base=strip(leaf,start,end,-side,samples,lower,(r,u)=>{
      const p=lower(r,u);
      p[1]+=.029;
      return p;
    },silver);
    panels?.mark(leaf,base,0,1);
    // The rounded nose nests inside the bay when stowed. Unfold it only
    // after the panel has swung clear of the underside of the wing.
    const profile=(r:Station,u:number,inner:boolean)=>{
      const p=lower(r,u);
      const t=(u-.0923)/.0217;
      const tip=Math.sqrt(Math.max(0,1-((t-.59)/.41)**2));
      p[1]+=inner ? .043+.043*tip:t<.59 ? 0:.043*(1-tip);
      return p;
    };
    strip(nose,start,end,-side,[.0923,.096,.099,.102,.105,.108,.11,.112,.113,.1138,.114],
      (r,u)=>profile(r,u,false),(r,u)=>profile(r,u,true),silver);
    if(drives)drives.fit(start,end);
    else for(const t of [.14,.86]){
      const r=between(start,end,t);
      // Two bearing cheeks carry the moving arm on the fixed nose.
      for(const d of [-1,1]){
        const lug=row(r[0]+d*.031);
        const anchor=lower(lug,.015),centre=axis(lug);
        anchor[1]+=.011;
        fixed.span(rib,anchor,centre,.019);
        fixed.addOwned(new T.CylinderGeometry(.016,.016,.019,12).rotateX(Math.PI/2),steel,centre);
      }
      leaf.span(steel,axis(r),lower(r,.035),.032);
      const p=lower(r,.04),q=lower(r,.084);
      p[1]+=.032;
      q[1]+=.035;
      leaf.span(rib,p,q,.024);
      leaf.span(recess,pin(row(r[0]-.046)),pin(row(r[0]+.046)),.009);
    }
  }
  const outer=leaf.drawCount,lip=nose.drawCount;
  drives?.install();
  const mat=alloy(.312,.375);
  if(map)mat.map=map;
  const skinGeometry=panels ? panels.finish(leaf,samples):leaf.finish(),noseGeometry=nose.finish();
  lightReceiver(finish(g,skinGeometry,mat,"Inboard flap skins"),"wing");
  lightReceiver(finish(tip,noseGeometry,alloy(.312,.375),"Krueger bullnoses"),"wing");
  let last=-1;
  controls.push(s=>{
    const t=clamp(s.leading);
    if(t===last)return;
    last=t;
    swing(-kruegerAngle(t)*rad);
    fold(-29*rad*clamp((t-.31)/.62));
    skinGeometry.setDrawRange(0,t>0 ? Infinity:outer);
    noseGeometry.setDrawRange(0,t>0 ? Infinity:lip);
    drives?.update(t>0);
  });
}

// Each outboard section rides a circular track. At the first stop the
// lip follows the cove. Full travel moves it past the cove to open a slot.
const centre=.192,radius=.246;
const depth=Math.sqrt(radius*radius-(centre-join)**2);
function axis(r:Station,side:number):V{
  const p=section(r,join,1,false,side);
  return [r[2]+centre*chord(r),p[1]-depth*chord(r),p[2]];
}
function arc(r:Station,u:number,side:number):V{
  const [,y,z]=axis(r,side);
  return [r[2]+u*chord(r),y+chord(r)*Math.sqrt(radius*radius-(u-centre)**2),z];
}

function rail(b:Builder,A:Station,B:Station,side:number,wide:boolean){
  // Each side follows its own station, including the sweep of the wing.
  const inner=between(A,B,.36),outer=between(A,B,.64);
  const rings=Array.from({length:10},(_,i):V[]=>{
    const a=-.691+i*.055,dx=Math.sin(a),dy=Math.cos(a);
    const corner=(r:Station,t:number):V=>{
      const [x,y,z]=axis(r,side);
      const R=chord(r)*(.238+t*(wide ? .0045:.003));
      return [x+dx*R,y+dy*R,z];
    };
    if(!wide)return [corner(B,1),corner(A,1),corner(A,-1),corner(B,-1),corner(B,1)];
    return [corner(B,1),corner(A,1),corner(A,.55),corner(inner,.55),
      corner(inner,-.55),corner(A,-.55),corner(A,-1),corner(B,-1),
      corner(B,-.55),corner(outer,-.55),corner(outer,.55),corner(B,.55),corner(B,1)];
  });
  b.addOwned(loft(rings),wide ? silver:recess,[0,0,0]);
}

// The cove is open at the spar and the tracks pass through individual
// slots in its forward wall. Keep the rest of the lip continuous.
type Slot=[number,number,"track"|"actuator"];
function cove(fixed:Builder,A:Station,B:Station,side:number,slots:Slot[]){
  const front=.058;
  const lip:Profile=(r,u)=>{
    if(u===join)return section(r,u,1,false,side);
    const p=arc(r,u,side);
    p[1]-=chord(r)*.001;
    return p;
  };
  const low:Profile=(r,u)=>section(r,u,-1,false,side);
  const points=[front,.065,.072,.08,.09,.10,.11,join];
  for(const face of [lip,low]){
    fixed.addOwned(loft([A,B].map(r=>points.map(u=>face(r,u))),undefined,face===lip ? side>0:side<0),recess,[0,0,0]);
  }
  const wall=(a:number,b:number,top:Profile,bottom:Profile)=>{
    const r=at(A,B,a),s=at(A,B,b);
    const p=top(r,front),q=top(s,front),v=bottom(r,front),w=bottom(s,front);
    fixed.faces(rib,[p,q,v,v,q,w]);
  };
  const edge=(R:number):Profile=>(r,u)=>{
    const [,y,z]=axis(r,side);
    return [r[2]+u*chord(r),y+chord(r)*Math.sqrt(R*R-(u-centre)**2),z];
  };
  let start=A[0];
  for(const [a,b,kind] of slots){
    wall(start,a,lip,low);
    if(kind==="track"){
      wall(a,b,lip,edge(.244));
      wall(a,b,edge(.232),low);
    }else{
      // The cylinder swings down through a taller opening than the rails.
      // Line the well behind the seal, open only towards the slat.
      const lining=(r:Station,u:number):V[]=>[low(r,u),lip(r,u)];
      const aft=.149;
      const rear=(r:Station):V[]=>[low(r,aft),section(r,aft,1,false,side)];
      const left=at(A,B,a),right=at(A,B,b);
      for(const r of [left,right]){
        fixed.addOwned(loft([lining(r,front),lining(r,.093),rear(r)]),"#29323b",[0,0,0]);
      }
      fixed.addOwned(loft([rear(left),rear(right)]),"#18222d",[0,0,0]);
      for(const [face,sign] of [[low,1],[lip,-1]] as const){
        wall(a,b,face,(r,u)=>{
          const p=face(r,u);
          p[1]+=sign*.0018*chord(r);
          return p;
        });
      }
    }
    // Thin flanges around the four track apertures and the actuator well.
    for(const sign of [-1,1]){
      const z=sign<0 ? a:b;
      const flange=[z,z+.009*sign].map(t=>{
        const r=at(A,B,t),p=lip(r,front),q=low(r,front);
        p[0]-=.0014;q[0]-=.0014;
        return [p,q];
      });
      fixed.addOwned(loft(flange),"#344654",[0,0,0]);
    }
    start=b;
  }
  wall(start,B[0],lip,low);
}

function slats(wing:T.Group,spar:Spar,side:number,lite:boolean,controls:Control[],map?:T.Texture){
  const rams=lite ? undefined:slatRams(wing,side);
  const mat=alloy(.312,.375);
  if(map)mat.map=map;
  const top:Profile=(r,u)=>section(r,u,1,false,side);
  const low:Profile=(r,u)=>section(r,u,-1,false,side);
  const back:Profile=(r,u)=>{
    if(u<=.043)return low(r,u);
    if(u>=.056)return arc(r,u,side);
    const a=low(r,.043),b=arc(r,.056,side);
    return [r[2]+u*chord(r),a[1]+(b[1]-a[1])*(u-.043)/.013,a[2]];
  };
  const nose=[0,.0004,.0015,.003,.006,.01,.017,.026,.035,.043,.05,.056,.061,.074,.09,.105,.118];
  const breaks=[6.46,9.155,12.09,14.503,16.49];
  // The first slat straddles a change in wing sweep. Split only the
  // geometry at that station, keeping the skin and angular travel continuous.
  for(let k=2;k<5;k++){
    const {parent,fixed}=spar(k);
    const A=main[k],B=main[k+1];
    const row=(z:number)=>at(A,B,z);
    const group=place(parent,[0,0,0],"Leading edge slats");
    const move=hinge(group,axis(A,side),axis(B,side));
    const panels=model(),sheet=map ? leadingSheet():undefined;
    for(let i=0;i<breaks.length-1;i++){
      const start=breaks[i],end=breaks[i+1];
      const a=Math.max(start,A[0]),b=Math.min(end,B[0]);
      if(a>=b)continue;
      const slots:Slot[]=[];
      const r0=row(a===start ? a+.009:a),r1=row(b===end ? b-.009:b);
      const base=strip(panels,r0,r1,side,nose,top,back,silver,main[3][0]);
      sheet?.mark(panels,base,(a-start)/(end-start),(b-start)/(end-start));
      if(rams)for(const t of [.092,.226,.44,.774,.908]){
        const z=start+t*(end-start);
        if(z<a || z>=b)continue;
        if(t===.44){
          const r=row(z),c=chord(r),half=.012*c;
          const base=top(r,join),pin=back(r,.052);
          base[1]-=.013*c;
          pin[0]+=.0015*c;
          rams.mount(fixed,panels,group,base,pin,c);
          slots.push([z-half,z+half,"actuator"]);
          continue;
        }
        const wide=t>.1 && t<.9,w=wide ? .024:.013;
        rail(panels,row(z-w),row(z+w),side,wide);
        slots.push([z-w-.005,z+w+.005,"track"]);
      }
      cove(fixed,row(a),row(b),side,slots);
    }
    const skin=sheet ? sheet.finish(panels,nose):panels.finish();
    lightReceiver(finish(group,skin,mat,"Slat skins and tracks"),"wing");
    controls.push(s=>move(slatAngle(s.leading)*rad));
  }
  if(rams)controls.push(rams.update);
  spar(4).fixed.addOwned(skin([at(main[4],main[5],16.49),main[5]],side,0,join),silver,[0,0,0]);
}

export function leadingEdge(parent:T.Group,fixed:Builder,side:number,lite:boolean,controls:Control[],spar:Spar=()=>({parent,fixed}),map?:T.Texture,wells?:(()=>void)[]){
  kruegers(parent,fixed,side,controls,spar,lite,map,wells);
  slats(parent,spar,side,lite,controls,map);
}
