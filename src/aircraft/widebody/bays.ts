import {gearMotion} from "./landingGear";
import {centreJack,centrePin,doorActuators,type DoorMount} from "./doorActuator";
import {mainTrunnion,wingGear,wingTrack} from "./dimensions";
import {WingUV} from "./wingFinish";
import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {axis as spindle,finish,navy,shadow,silver,steel,type V} from "../jet/shape";

// Aircraft axes are station aft, height above the ramp, distance to port.
// Compartments leave a continuous web between the wing and body trucks.
export const bays=[
  {fore:1.77,aft:5.70,inner:-.89,outer:.89,kind:"nose"},
  ...[-1,1].flatMap(s=>[
    {fore:31.76,aft:35.37,inner:s*1.28,outer:s*7.37,kind:"wing"},
    {fore:35.48,aft:42.57,inner:s*1.41,outer:s*3.81,kind:"body"}
  ])
];
type Sample=(x:number,z:number)=>number;
type Pivot={hinge:number;axis:(x:number)=>number;angle:number};
type Door=Pivot & {start:number;end:number;drive:"powered"|"strut"|"leg"|"auxiliary"|"fairing"|"centre";wing:boolean;parent?:Pivot};
// Clear the tires and the crossmembers below the main deck. Stay within
// the rounded shoulder of the fairing at the two outboard aft corners.
const ceiling=4.64;
const hingeDrop=.089;
const bodySplit=39.51,bodyHinge=.161;

// Cut the actual textured skins and wing roots. Keep the original vertices
// outside each opening and interpolate normals, UVs and paint on cut edges.
// Collect the lower envelope so the doors match the assembled aircraft.
export function wheelWells(){
  const floor:Sample[]=[];
  function cut(g:T.BufferGeometry){
    const attrs=Object.entries(g.attributes) as [string,T.BufferAttribute][];
    const data=attrs.map(([,a])=>Array.from(a.array));
    const p=data[attrs.findIndex(([k])=>k==="position")];
    const ids=g.index?.array;
    const indices:number[]=[];
    const edge=(a:number,b:number,t:number)=>{
      if(t<1e-8)return a;
      if(t>1-1e-8)return b;
      const id=p.length/3;
      for(let i=0;i<attrs.length;i++){
        const size=attrs[i][1].itemSize,values=data[i];
        for(let j=0;j<size;j++){
          const v=values[a*size+j];
          values.push(v+t*(values[b*size+j]-v));
        }
      }
      return id;
    };
    function emit(poly:number[]){
      for(let j=1;j+1<poly.length;j++){
        const a=poly[0],b=poly[j],c=poly[j+1];
        if(a!==b && a!==c && b!==c)indices.push(a,b,c);
      }
    }
    function subtract(poly:number[],first:number){
      for(let k=first;k<bays.length;k++){
        const {fore,aft,inner,outer}=bays[k],left=Math.min(inner,outer),right=Math.max(inner,outer);
        if(poly.every(i=>p[i*3]<=fore) || poly.every(i=>p[i*3]>=aft) ||
           poly.every(i=>p[i*3+2]<=left) || poly.every(i=>p[i*3+2]>=right))continue;
        for(const [axis,at,sign] of [[0,fore,1],[0,aft,-1],[2,left,1],[2,right,-1],[1,ceiling,-1]]){
          const inside:number[]=[],outside:number[]=[];
          for(let j=0;j<poly.length;j++){
            const a=poly[j],b=poly[(j+1)%poly.length];
            const d=(p[a*3+axis]-at)*sign,e=(p[b*3+axis]-at)*sign;
            if(d>=0)inside.push(a);
            if(d<=0)outside.push(a);
            if(d*e<0){
              const mid=edge(a,b,d/(d-e));
              outside.push(mid);inside.push(mid);
            }
          }
          if(outside.length>=3)subtract(outside,k+1);
          if(inside.length<3)break;
          poly=inside;
        }
        return;
      }
      emit(poly);
    }
    const size=ids?.length??g.attributes.position.count;
    for(let i=0;i<size;i+=3){
      const a=ids?.[i]??i,b=ids?.[i+1]??i+1,c=ids?.[i+2]??i+2;
      const j=a*3,k=b*3,l=c*3;
      const x=p[j],y=p[j+1],z=p[j+2];
      if(Math.min(y,p[k+1],p[l+1])>ceiling || Math.min(x,p[k],p[l])>43 ||
          Math.max(z,p[k+2],p[l+2])< -7.4 || Math.min(z,p[k+2],p[l+2])>7.4){
        indices.push(a,b,c);continue;
      }
      const dx=p[k]-x,dz=p[k+2]-z,ex=p[l]-x,ez=p[l+2]-z,det=dx*ez-ex*dz;
      if(Math.abs(det)>1e-8){
        const dy=p[k+1]-y,ey=p[l+1]-y;
        floor.push((u,v)=>{
          const h=((u-x)*ez-(v-z)*ex)/det,r=((v-z)*dx-(u-x)*dz)/det;
          return h>=-1e-6 && r>=-1e-6 && h+r<=1.000001 ? y+dy*h+ey*r:Infinity;
        });
      }
      subtract([a,b,c],0);
    }
    for(let i=0;i<attrs.length;i++)g.setAttribute(attrs[i][0],new T.Float32BufferAttribute(data[i],attrs[i][1].itemSize));
    g.setIndex(indices);
    return g;
  }
  function height(x:number,z:number){
    let y=ceiling;
    for(const f of floor)y=Math.min(y,f(x,z));
    return y;
  }
  function fit(root:T.Group,metal:T.Material,parked=false,skinMetal=metal){
    const lining=model(),leaves=model(),uv=new WingUV();
    const mounts:DoorMount[]=[];
    const jacks:ReturnType<typeof centreJack>[]=[];
    const pivots:Door[]=[];
    const line=(a:number,b:number,n:number)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
    for(const bay of bays){
      const {fore,aft,inner,outer,kind}=bay;
      const nose=kind==="nose",wing=kind==="wing",span=Math.abs(outer-inner);
      // Ahead of the wing truck, between the aft body axles when stowed.
      const mountX=wing ? fore+.14:nose ? 3.54:40.77;
      const shade=nose ? navy:silver;
      const roof=ceiling+(nose ? .08:0);
      const mid=(inner+outer)/2;
      const xs=line(fore,aft,12),zs=line(inner,outer,16);
      function wall(x:number,z:number):[V,V]{
        return [[x,height(x,z)-.006,z],[x,roof,z]];
      }
      for(const x of [fore,aft])lining.addOwned(loft(zs.map(z=>wall(x,z))),shadow,[0,0,0]);
      for(const z of [inner,outer])lining.addOwned(loft(xs.map(x=>wall(x,z))),shadow,[0,0,0]);
      lining.box("#142133",[(fore+aft)/2,roof+.034,mid],aft-fore,.068,span);
      for(let frame=fore+.28;frame<aft;frame+=.72){
        // Leave room between frames for the swinging cylinder and clevis.
        const x=Math.abs(frame-mountX)<.14 ? frame+.21:frame;
        lining.box(steel,[x,roof-.055,mid],.073,.103,span-.064);
        for(const z of [inner,outer]){
          const h=height(x,z);
          lining.box("#596e7d",[x,(h+roof)/2,z+Math.sign(mid-z)*.025],.085,roof-h-.15,.052);
        }
      }
      for(const side of [-1,1])lining.box("#c7964a",[(fore+aft)/2,roof-.121,mid+side*span*.32],aft-fore-.1,.037,.054);
      const jackX=37.31;
      let head=0,foot=0;
      function leaf(a:number,b:number,hinge:number,seam:number,drive:Door["drive"],parent?:Pivot){
        const dir=Math.sign(seam-hinge),start=leaves.vertices;
        const stations=line(a+.014,b-.014,8);
        const radii=line(hinge+.012*dir,seam-.014*dir,wing ? Math.ceil(3*Math.abs(seam-hinge))+1:5);
        // A shallow blister above the inboard rear tire clears the crown
        // at full strut compression. Fade it to zero at the cut edges.
        const surface=(x:number,z:number,offset:number):V=>{
          let y=height(x,z)+offset;
          if(kind==="body" && b===bodySplit){
            const u=(x-38.55)/.91,v=(Math.abs(z)-1.792)/.374;
            y+=.037*Math.max(0,1-u*u-v*v)**2;
          }
          return [x,y,z];
        };
        const skin=(x:number,z:number)=>[surface(x,z,-.006),surface(x,z,.063)];
        for(const offset of [-.006,.063]){
          uv.door(leaves.vertices,stations.length,radii.length,offset>0,Math.abs(hinge-seam));
          leaves.addOwned(loft(stations.map(x=>radii.map(z=>surface(x,z,offset))),undefined,
            (dir<0)!==(offset<0)),offset<0 ? shade:"#8898a4",[0,0,0]);
        }
        for(const x of [stations[0],stations[stations.length-1]])leaves.addOwned(loft(radii.map(z=>skin(x,z))),steel,[0,0,0]);
        for(const z of [radii[0],radii[radii.length-1]])leaves.addOwned(loft(stations.map(x=>skin(x,z))),steel,[0,0,0]);
        const lowRib=kind==="body" && b===bodySplit && Math.abs(hinge)<2;
        const rib=nose ? .064:lowRib ? .068:.086;
        for(let i=1;i<8;i+=2){
          const x=stations[i];
          for(let j=1;j<radii.length-2;j++)
            leaves.span("#d3d9d4",surface(x,radii[j],rib),surface(x,radii[j+1],rib),nose || lowRib ? .034:.056);
        }
        // The fairing is bolted to the moving leg. Construct the two
        // stays in the retracted frame, then turn the entire assembly
        // about the actual trunnion with the oleo.
        if(drive==="leg"){
          const side=Math.sign(inner);
          for(const offset of [.86,1.44]){
            const z=side*(wingTrack-offset);
            for(const d of [-1,1]){
              const x=wingGear+d*.425;
              leaves.span(steel,[wingGear+d*.13,mainTrunnion-.15,z],surface(x,z,.073),.058);
              leaves.box(shadow,surface(x,z,.084),.154,.054,.108);
            }
          }
          const pivot={hinge:side*wingTrack,axis:()=>mainTrunnion,angle:-side*Math.PI/2};
          pivots.push({start,end:leaves.vertices,drive,wing,...pivot});
          return pivot;
        }
        // Interpolate a hinge line through the sampled skin at either end.
        const drop=parent ? wing ? hingeDrop:-bodyHinge:kind==="body" && b===aft ? .04:0;
        const from=height(a,hinge)-drop,to=height(b,hinge)-drop;
        // The inner body doors swing past vertical to clear the wider centre pair.
        const fold=drive==="centre" ? -2.38:drive==="fairing" ? -1:2.06;
        const angle=dir*(parent ? fold:kind==="body" && hinge===inner ? 2.108:1.51);
        const axis=(x:number)=>from+(to-from)*(x-a)/(b-a);
        if((wing || kind==="body" && b===bodySplit) && (parent || drive==="powered")){
          const z=parent ? hinge:seam;
          const offset=wing ? -hingeDrop:bodyHinge;
          const fore=height(a,z)+offset,aft=height(b,z)+offset;
          if(!wing && (drive==="centre" || hinge===outer)){
            const y=fore+(aft-fore)*(jackX-a)/(b-a);
            const index=centrePin(leaves,jackX,y,z,height,!parent);
            if(parent)foot=index;
            else head=index;
          }
          for(const x of [a+.39,(a+b)/2,b-.39]){
            const y=fore+(aft-fore)*(x-a)/(b-a);
            if(parent){
              leaves.addOwned(spindle([[-.125,0],[-.125,.021],[.125,.021],[.125,0]],8),
                steel,[x,y,z]);
              leaves.span("#566570",[x,y,z],surface(x,z+.11*dir,.02),.04);
            }else for(const dx of [-.078,.078]){
              leaves.span(steel,[x+dx,y,z],surface(x+dx,z-.09*dir,.024),.035);
            }
          }
        }
        const pivot={hinge,axis,angle};
        pivots.push({start,end:leaves.vertices,drive,wing,parent,...pivot});
        if(!parked && drive==="powered" && (kind!=="body" || b===aft)){
          const x=mountX;
          const arm=dir*(wing ? .736:nose ? .347:.392);
          const axisY=axis(x),headY=Math.min(roof-.17,axisY+(wing ? 1.43:1.14));
          // Keep the pin inside the bay even when the curved door turns
          // past vertical. An anchor a fixed distance off the outer skin
          // would draw its cylinder through the outboard wall.
          const clearance=(.052-Math.abs(arm)*Math.cos(angle))/Math.abs(Math.sin(angle));
          const pinY=Math.max(height(x,hinge+arm)+.19,axisY+clearance);
          mounts.push({x,hinge,axisY,angle,wing,arm,pinY,headY});
        }
        return pivot;
      }
      if(wing){
        // AC A380 2-9-0 sheet 1. The main door drives the auxiliary
        // leaf. A hinged upper door covers the leg fairing at extension.
        const side=Math.sign(outer),knuckle=3.37*side,split=4.24*side,top=6.74*side;
        const main=leaf(fore,aft,inner,knuckle,"powered");
        leaf(fore,aft,knuckle,split,"auxiliary",main);
        leaf(fore,aft,top,split,"leg");
        leaf(fore,aft,outer,top,"strut");
      }else if(!nose){
        // BLG, ATA 32. The forward cutout leaves room for the leg.
        // Behind the third axle the powered panels meet on the centre seam.
        for(const z of [inner,outer]){
          const knee=Math.sign(z)*(z===inner ? 1.834:3.122);
          const main=leaf(fore,bodySplit,z,knee,"powered");
          leaf(fore,bodySplit,knee,mid,z===inner ? "fairing":"centre",main);
          if(z===outer)jacks.push(centreJack(leaves,jackX,head,foot));
          leaf(bodySplit,aft,z,mid,"powered");
        }
      }else{
        for(const z of [inner,outer]){
          leaf(fore,4.4,z,mid,"powered");
          leaf(4.4,aft,z,mid,"strut");
        }
      }
    }
    finish(root,lining.finish(),metal,"Five wheel wells · liners, ribs and pipe runs");
    const doors=uv.apply(leaves.finish());
    finish(root,doors,skinMetal,"Gear doors · powered and strut leaves").frustumCulled=false;
    const p=doors.attributes.position,n=doors.attributes.normal,rest=p.clone(),norm=n.clone();
    const actuate=parked ? undefined:doorActuators(root,metal,mounts,height);
    let last=-1;
    function move({travel,door,strut,wingDoor,wingFold,centre,fairing}:ReturnType<typeof gearMotion>){
      if(last===travel)return;
      last=travel;
      actuate?.(door,wingDoor);
      for(const leaf of pivots){
        const outer=leaf.parent;
        const stroke=leaf.drive==="leg" ? 1-wingFold:leaf.drive==="strut" ? strut:leaf.wing ? wingDoor:door;
        // Carry the auxiliary hinge on the main door. Its own fold is
        // relative to that hinge, including on a mid-cycle reversal.
        const turn=outer ? outer.angle*stroke:0,cos=Math.cos(turn),sin=Math.sin(turn);
        const own=leaf.drive==="centre" ? centre:leaf.drive==="fairing" ? fairing:stroke;
        const angle=turn+own*leaf.angle,c=Math.cos(angle),s=Math.sin(angle);
        for(let i=leaf.start;i<leaf.end;i++){
          const x=rest.getX(i),y=leaf.axis(x),dy=rest.getY(i)-y,dz=rest.getZ(i)-leaf.hinge;
          let py=y,pz=leaf.hinge;
          if(outer){
            const h=y-outer.axis(x),r=leaf.hinge-outer.hinge;
            py+=h*(cos-1)-r*sin;
            pz+=h*sin+r*(cos-1);
          }
          p.setXYZ(i,x,py+dy*c-dz*s,pz+dy*s+dz*c);
          n.setXYZ(i,norm.getX(i),norm.getY(i)*c-norm.getZ(i)*s,norm.getY(i)*s+norm.getZ(i)*c);
        }
      }
      for(const jack of jacks)jack(p,n,rest,norm);
      p.needsUpdate=n.needsUpdate=true;
    }
    floor.length=0;
    move(gearMotion(1));
    return move;
  }
  return {cut,fit};
}
