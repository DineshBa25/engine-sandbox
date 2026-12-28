import type {Spar} from "./flex";
import {spoilerRams,spoilerTravel,wellDepth} from "./spoilers";
import * as T from "three";
import {model} from "../../city/harbor/model";
import {aftTrack,carriage,screwDrive} from "./flapTracks";
import {rootFairing,rootTrack} from "./rootTrack";
import {fowlerTravel} from "./highLift";
import {mainOpenings} from "./mainWell";
import {printedLeaves} from "./wingPaint";
import {loft} from "../geometry";
import {alloy,ellipse,finish,paint,place,steel,wing,type V} from "./shape";
import {rad} from "./engines";
import type {Jet} from "./flight";
import type {FlapView} from "./views";

type Builder=ReturnType<typeof model>;
type Control=(s:Jet)=>void;
// Each station carries span, height, leading and trailing edges, thickness.
export type Station=[number,number,number,number,number];
// Preserve the overall span while setting the straight part of the
// blended winglet to the parked 15-degree outward cant.
const tipSpan=(y:number)=>17.895-(6.401-y)*Math.tan(15*rad);
export const main:Station[]=[
  [1.31,2.197,-4.68,3.843,.881],[2,2.233,-4.235,3.511,.85],
  [5.72,2.62,-2.289,2.85,.509],[7.5,2.816,-1.415,2.953,.467],
  [12.09,3.348,.923,4.059,.323],[16.68,3.918,3.247,5.263,.183],
  [16.984,4.012,3.468,5.324,.153],[17.198,4.233,3.7,5.339,.116],
  [tipSpan(4.63),4.63,3.939,5.36,.101],[tipSpan(6.336),6.336,5.028,5.523,.065],
  [17.895,6.401,5.114,5.478,.021],
];

export function section([z,y,a,b,h]:Station,u:number,upper:number,vertical=false,side=1):V{
  const x=a+(b-a)*u;
  const foil=5*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1035*u**4);
  const thickness=h*foil*upper;
  if(vertical)return [x,y,side*thickness];
  const angle=Math.max(0,Math.min(1,(z-16.81)*1.77))*1.253;
  return [x,y+thickness*Math.cos(angle)+h*.484*u*(1-u),side*(z-thickness*Math.sin(angle))];
}

export function skin(stations:Station[],side:number,from:number,to:number,vertical=false){
  const n=22;
  return loft(stations.map(row=>Array.from({length:n*2+1},(_,i)=>{
    const u=from+(to-from)*(.5-.5*Math.cos(i*Math.PI/n));
    return section(row,u,i<n ? 1:-1,vertical,side);
  })),undefined,!vertical && side>0);
}

export function between(a:Station,b:Station,t:number):Station{
  return a.map((v,i)=>v+(b[i]-v)*t) as Station;
}

// The limits of the walkable skin run along the front and rear spars.
// Bake seams and paint with the fixed skin of each bay. Split the
// transverse lines over the crown so they follow the airfoil.
export function boxMarkings(b:Builder,k:number,side:number){
  const A=main[k],B=main[k+1];
  const station=(t:number)=>between(A,B,t);
  const line=(t:number,u:number,dy=.003)=>{
    const p=section(station(t),u,1,false,side);
    p[1]+=dy;
    return p;
  };
  const edge=(u:number,w:number,paint:string,start=0,end=1)=>{
    const stripe=[start,end].map(t=>{
      const r=station(t),du=w/(r[3]-r[2]);
      return [line(t,u),line(t,u+du)];
    });
    b.addOwned(loft(stripe,undefined,side>0),paint,[0,0,0]);
  };
  const ink="#485865",joint="#81929f";
  edge(.123,.014,ink);
  edge(.504,.012,ink);
  edge(.308,.009,joint);
  if(k<4){
    edge(.164,.022,ink);
    edge(.478,.022,ink);
  }
  const count=Math.round((B[0]-A[0])/1.57);
  for(let i=0;i<count;i++){
    const t=i/count;
    const strip=[t,t+.01/(B[0]-A[0])].map(v=>
      Array.from({length:13},(_,j)=>line(v,.129+j*.031,.002)));
    b.addOwned(loft(strip,undefined,side>0),joint,[0,0,0]);
  }
}

// Each part of the overwing exit path belongs to its own moving leaf.
// The arrow points aft on both wings, even when a spoiler rises.
function escapeMark(b:Builder,A:Station,B:Station,u0:number,u1:number,side:number){
  const paint="#273139";
  const at=(t:number,d:number)=>{
    const r=between(A,B,(3.04+d-A[0])/(B[0]-A[0]));
    const p=section(r,u0+(u1-u0)*t,1,false,side);
    p[1]+=.005;
    return p;
  };
  const band=(a:number,h:number,w:number,v:number)=>{
    const stripe=[-1,1].map(d=>Array.from({length:9},(_,i)=>{
      const f=i/8;
      return at(a+(h-a)*f,d*(w+(v-w)*f));
    }));
    b.addOwned(loft(stripe,undefined,side>0),paint,[0,0,0]);
  };
  band(.05,.57,.062,.062);
  band(.57,.97,.222,.001);
  for(const offset of [-.34,.34]){
    const stripe=[offset-.018,offset+.018].map(d=>
      Array.from({length:13},(_,i)=>at(i/12,d)));
    b.addOwned(loft(stripe,undefined,side>0),paint,[0,0,0]);
  }
}

// Work in the chord plane of each section. Rotating about an oblique 3D
// axis would swing a flap tip sideways into its neighbour. The two linear
// terms keep every station on the swept hinge at the same span, including
// where the outboard panel changes sweep. No per-frame vertex copies.
export function hinge(group:T.Group,a:V,b:V){
  const dx=(b[0]-a[0])/(b[2]-a[2]),dy=(b[1]-a[1])/(b[2]-a[2]);
  const x=a[0]-a[2]*dx,y=a[1]-a[2]*dy;
  group.matrixAutoUpdate=false;
  return (angle:number,aft=0,down=0)=>{
    const c=Math.cos(angle),s=Math.sin(angle),k=1-c;
    group.matrix.set(
      c,-s,k*dx+s*dy,k*x+s*y+aft,
      s, c,k*dy-s*dx,k*y-s*x-down,
      0, 0,1,0,
      0, 0,0,1
    );
    group.matrixWorldNeedsUpdate=true;
  };
}

type Profile="cove"|"spoiler"|"main"|"aft"|"aileron";

// Closed chord sections with independent end ribs. Panel lines are thin
// strips on the actual upper skin and travel with the assembly.
function panel(b:Builder,A:Station,B:Station,side:number,u0:number,u1:number,kind:Profile,lite:boolean,print?:ReturnType<typeof printedLeaves>){
  const spoiler=kind==="spoiler",cove=kind==="cove";
  const n=spoiler || cove ? 8:14;
  const samples=Array.from({length:n+1},(_,i)=>u0+(u1-u0)*(.5-.5*Math.cos(i*Math.PI/n)));
  const point=(r:Station,u:number,upper:number)=>{
    if(cove || spoiler){
      const p=section(r,u,spoiler ? 1:upper,false,side);
      if(spoiler && upper<0)p[1]-=.024;
      if(cove && upper>0)p[1]-=wellDepth;
      return p;
    }
    // Round the exposed nose of each leaf, retaining the wing profile aft.
    const t=Math.min(1,(u-u0)/.024);
    return section(r,u,upper*Math.sqrt(t*(2-t)),false,side);
  };
  const rows=[A,B].map(r=>{
    const top=samples.map(u=>point(r,u,1)),bottom=samples.map(u=>point(r,u,-1));
    const rib:V[]=[];
    for(let i=0;i<n;i++)rib.push(top[i],bottom[i],top[i+1],top[i+1],bottom[i],bottom[i+1]);
    if(cove && r[0]<3.1)b.addOwned(mainOpenings(loft([top,bottom]),side),"#71828f",[0,0,0]);
    else b.faces("#71828f",rib);
    return [...top,...bottom.reverse(),top[0]];
  });
  const shape=loft(rows,undefined,side>0),start=b.vertices;
  b.addOwned(cove && A[0]<3.1 ? mainOpenings(shape,side):shape,cove ? "#7c8f9e":spoiler ? "#b1c0c9":wing,[0,0,0]);
  if(cove || lite)return;
  const exit=A[0]<2.5 && B[0]>3.45 && kind!=="aileron";
  print?.mark(b,start,exit ? "path":kind,samples);
  if(exit)
    escapeMark(b,A,B,spoiler ? u0+.002:u0+.026,u1-.002,side);
  const seams=spoiler ? [0]:[0,.5];
  for(const t of seams){
    const left=between(A,B,t),right=between(A,B,t+.014/(B[0]-A[0]));
    const line=[left,right].map(r=>samples.map(u=>{
      const p=point(r,u,1);
      p[1]+=.002;
      return p;
    }));
    b.add(loft(line,undefined,side>0),"#657987",[0,0,0]);
  }
}

// The nose of each track housing stays with the spar. The canoe behind
// the joint rides below the flap. Recess the two facing bulkheads to
// leave a continuous channel for the fixed tracks and drive screw.
const root=between(main[1],main[2],.075);
const rows=[root,main[2],main[3],main[4]];
const stations=[.775,.83,.77];
export function supportCentre(i:number,side:number){
  const r=between(rows[i],rows[i+1],stations[i]);
  const [x,low,z]=section(r,.724,-1,false,side),radius=.102+r[4]*.084;
  return {x,y:low-radius-.046,z,radius,length:r[3]-x};
}
function track(parent:T.Group,fixed:Builder,moving:Builder,group:T.Group,i:number,
  side:number,pose:(angle:number)=>T.Matrix4,drive?:ReturnType<typeof screwDrive>){
  const A=rows[i],B=rows[i+1],t=stations[i];
  const {x,y,z,radius,length}=supportCentre(i,side);
  const n=drive ? 16:12;
  type Ring=[number,number,number,number];
  const front:Ring[]=drive ? [[-.094,0,radius*.85,radius*.85]]:[[-.094,0,0,0]];
  const rear:Ring[]=drive ? [[-.065,0,radius*.91,radius*.91]]:[[-.065,0,0,0]];
  fixed.add(ellipse([
    [-1.39,.036,0,0],[-1.34,.036,radius*.31,radius*.325],
    [-1.17,.048,radius*.63,radius*.68],[-.57,.024,radius*1.1,radius*1.03],
    [-.095,0,radius,radius*1.01],...front
  ],n),paint,[x,y,z]);
  // Maintain the upper clearance under the aft leaf. Broaden the sides
  // of the canoe and round the removable tail cap below that envelope.
  const shoulder:Ring=[length*.9,-.012,radius*.81,radius*.935];
  const waist:Ring=[length+.105,-.026,radius*.713,radius*.828];
  const joint:Ring=[length+.26,-.035,radius*.64,radius*.711];
  const cap:Ring=[length+.272,-.035,radius*.64,radius*.711];
  moving.add(ellipse([
    ...rear,[-.064,0,radius,radius*1.01],
    [length*.46,.005,radius*.98,radius*1.038],shoulder,waist,joint
  ],n),paint,[x,y,z]);
  moving.add(ellipse([joint,cap],n),"#65727d",[x,y,z]);
  moving.add(ellipse([cap,[length+.404,-.042,radius*.523,radius*.583],
    [length+.481,-.044,radius*.363,radius*.406],
    [length+.524,-.045,radius*.188,radius*.212],
    [length+.539,-.045,0,0]
  ],n),"#d5dfe5",[x,y,z]);
  if(drive){
    fixed.addOwned(ellipse([...front,[-.21,0,radius*.85,radius*.85],[-.21,0,0,0]],n),"#475868",[x,y,z]);
    moving.addOwned(ellipse([[.44,0,0,0],[.44,0,radius*.91,radius*.91],...rear],n),"#475868",[x,y,z]);
    // The two cover seams run down the curved shoulders to the joint.
    for(const d of [-1,1]){
      const seam=[shoulder,waist,joint].map(([u,v,h,w]):V[]=>{
        const a=Math.SQRT1_2;
        return [[u,v+h*a+.004,d*w*a],[u,v+h*a,d*(w*a+.005)]];
      });
      moving.add(loft(seam),"#788592",[x,y,z]);
    }
  }
  // Match both sides of the bracket to the lower skin in this bay.
  const shell=moving.drawCount;
  const rise=drive ? .067:0;
  const bracket=[-1,1].map(d=>{
    const row=between(A,B,t+d*.038/(B[0]-A[0]));
    const a=section(row,.765,-1,false,side),b=section(row,.818,-1,false,side);
    a[1]-=.002;
    b[1]-=.002;
    const c:V=[b[0],y+rise,b[2]],e:V=[a[0],y+rise,a[2]];
    moving.faces(steel,[a,b,c,a,c,e]);
    return [a,b,c,e,a];
  });
  moving.add(loft(bracket),"#738190",[0,0,0]);
  if(!drive)return {shell};
  const rollers=carriage(fixed,moving,[x,y,z],bracket,pose);
  const link=finish(parent,drive.geometry,drive.material,"Flap carriage");
  // The casting and fairing already shadow the screw inside them.
  link.castShadow=false;
  link.position.copy(rollers.start);
  return {shell,update:()=>rollers.update(link,group.matrix)};
}

const hingeU=.724;

export function trailingEdge(parent:T.Group,fixed:Builder,side:number,lite:boolean,controls:Control[],
  spar:Spar=()=>({parent,fixed}),map?:T.Texture){
  const mat=alloy(.35,.26);
  const print=map ? printedLeaves(side):undefined;
  const skinMaterial=map ? mat.clone():mat;
  if(map)skinMaterial.map=map;
  const leafSkin=(b:Builder)=>print ? print.finish(b):b.finish();
  const drive=lite ? undefined:screwDrive();
  let inspect!:(detail?:FlapView)=>void;
  // The wing-body blend is fixed, including the inner edge of the cove.
  fixed.addOwned(mainOpenings(skin([main[0],main[1],root],side,.513,1),side),wing,[0,0,0]);
  spar(4).fixed.add(skin([main[4],main[5]],side,.513,hingeU),wing,[0,0,0]);
  const rams=lite ? undefined:spoilerRams(parent,side);
  for(let i=0;i<3;i++){
    const {parent,fixed}=spar(i+1);
    const A=rows[i],B=rows[i+1];
    const gap=.014/(B[0]-A[0]);
    const first=between(A,B,gap),last=between(A,B,1-gap);
    if(lite){
      const shape=skin([A,B],side,.513,hingeU);
      fixed.addOwned(i===0 ? mainOpenings(shape,side):shape,wing,[0,0,0]);
    }
    else{
      panel(fixed,A,B,side,.513,hingeU,"cove",false);
      // Keep panels with a common hinge and drive in one moving mesh.
      const count=[2,1,3][i];
      const pin=(r:Station)=>section(r,.517,1,false,side);
      for(const ground of [false,true]){
        if(ground && i===1)continue;
        const blade=place(parent,[0,0,0],ground ? "Ground spoiler":"Flight spoiler");
        const lift=hinge(blade,pin(A),pin(B));
        const tray=model();
        for(let j=0;j<count;j++){
          if(ground!==((i===0 && j===0) || (i===2 && j===count-1)))continue;
          const a=between(A,B,j/count+gap),b=between(A,B,(j+1)/count-gap);
          panel(tray,a,b,side,.517,.721,"spoiler",false,print);
          rams!.mount(fixed,tray,blade,i ? parent.matrix:undefined,(t,u)=>section(between(a,b,t),u,1,false,side));
        }
        finish(blade,leafSkin(tray),skinMaterial,"Spoiler skin");
        controls.push(s=>lift(spoilerTravel(s,side,ground)));
      }
    }

    const flap=place(parent,[0,0,0],"Fowler flap");
    const aft=place(flap,[0,0,0],"Aft flap");
    const pivot=(g:T.Group,u:number)=>hinge(g,section(A,u,0,false,side),section(B,u,0,false,side));
    const travel=pivot(flap,.727),slot=pivot(aft,.904);
    const leaf=model(),edge=model();
    panel(leaf,first,last,side,.727,.9,"main",lite,print);
    panel(edge,first,last,side,.904,1,"aft",lite,print);
    if(i===0 && drive)rootFairing(leaf,side);
    const mainSkin=leaf.drawCount,aftSkin=edge.drawCount;
    const slide=(t:number)=>{
      slot(-10*t*rad,.084*t,.021*t);
      return aft.matrix;
    };
    if(!lite){
      // Clear the separate main track fairing in each bay. The aft leaf
      // starts rounding at .904 chord and reaches full thickness by .928.
      for(const t of (i===1 ? [.18,.59]:[.14,.46,.926])){
        const r=between(A,B,t);
        aftTrack(leaf,edge,u=>section(r,u,-1,false,side),slide);
      }
      slide(0);
    }
    const aftMesh=finish(aft,leafSkin(edge),skinMaterial,"Aft flap skin");
    const housing=model();
    const position=(angle:number)=>{
      const t=angle/40;
      const extra=Math.max(0,(angle-10)/30);
      travel(-(angle-10*extra)*rad,fowlerTravel(angle),.112*t);
      return flap.matrix;
    };
    const rail=track(parent,fixed,housing,flap,i,side,position,drive);
    const inner=i===0 && drive ? rootTrack(parent,fixed,leaf,flap,side,drive,mat,
      (z,u,d)=>section(between(A,B,(z-A[0])/(B[0]-A[0])),u,d,false,side),aft):undefined;
    const mainMesh=finish(flap,leafSkin(leaf),skinMaterial,"Main flap skin");
    const cover=finish(flap,housing.finish(),mat,"Track fairing");
    // The shell comes first in this batch. Skip only its triangles for
    // servicing, leaving the entire carriage bolted to the moving flap.
    if(i===0)inspect=detail=>{
      cover.geometry.setDrawRange(detail==="Drive" ? rail.shell:0,Infinity);
      // Remove only the skins in this bay for the root cutaway. Both
      // sets of brackets and the aft rollers remain on the moving leaves.
      const open=detail==="Root";
      inner?.expose(open);
      mainMesh.geometry.setDrawRange(open ? mainSkin:0,Infinity);
      aftMesh.geometry.setDrawRange(open ? aftSkin:0,Infinity);
    };
    controls.push(s=>{
      position(s.flapAngle);
      slide(Math.max(0,(s.flapAngle-10)/30));
      rail.update?.();
      inner?.update();
    });
  }
  if(rams)controls.push(rams.update);
  const outer=place(spar(4).parent,[0,0,0],"Aileron");
  const edge=model();
  panel(edge,between(main[4],main[5],.003),between(main[4],main[5],.997),side,.729,1,"aileron",lite,print);
  // These discharge rods follow the aileron. The other pair moves
  // with the winglet, on the far side of the outboard hinge.
  if(!lite)for(const t of [.65,.93]){
    const [x,y,z]=section(between(main[4],main[5],t),1,0,false,side);
    edge.box(steel,[x-.027,y,z],.121,.017,.042);
    edge.span("#283039",[x+.029,y,z],[x+.202,y,z],.009);
    edge.box("#595f62",[x+.207,y,z],.022,.014,.014);
  }
  finish(outer,leafSkin(edge),skinMaterial,"Aileron skin");
  const roll=hinge(outer,section(main[4],.729,0,false,side),section(main[5],.729,0,false,side));
  controls.push(s=>roll(-side*s.aileron*.358));
  return inspect;
}
