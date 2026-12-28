import * as T from "three";
import {model} from "../../city/harbor/model";
import {doorHinges,mainChannel,stowedAngle,wingPin} from "./mainWell";
import {finish,paint,place,shadow,silver,steel,type V} from "./shape";
import {mainOffset,mainStation} from "./taxi";

type Builder=ReturnType<typeof model>;
type YZ=[number,number];
export const mainHeight=2.115,mainRadius=.57,mainRake=.548;
export const braceHeight=.488,braceSpan=.967;
const trunnion:YZ=[mainHeight,mainOffset],inner:YZ=[1.746,2.32],outer:YZ=[wingPin.height,wingPin.span];
const {front,back,opening,wellZ}=mainChannel;
const bronze="#c09961",primer="#99a89d";
const axis=(a:YZ,b:YZ)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const radius=(a:YZ,b:YZ)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// Work in the stowed port-side frame. The starboard installation mirrors
// the complete assembly, including its pin axes and winding, at the root.
function turn(target:YZ,origin:YZ,p:YZ,angle:number){
  const c=Math.cos(angle),s=Math.sin(angle),y=p[0]-origin[0],z=p[1]-origin[1];
  target[0]=origin[0]+c*y-s*z;
  target[1]=origin[1]+s*y+c*z;
  return target;
}
function pin(b:Builder,x:number,[y,z]:YZ,r:number,width:number,colour:string){
  b.addOwned(new T.CylinderGeometry(r,r,width,10).rotateZ(Math.PI/2),colour,[x,y,z]);
}

// Follow the sloped sill, then scallop the inner leaf around the tire
// seal. Both sides of each hinge terminate on a straight line in X.
function outline(x:number){
  const r=opening+.027;
  return Math.max(mainChannel.inner+.013,wellZ+Math.sqrt(Math.max(0,r*r-(x-mainStation)**2)));
}
function faceHeight(z:number){
  return 1.733+(z<inner[1] ? .427:.394)*(z-inner[1]);
}
function panel(b:Builder,low:number,high:number,lite:boolean){
  const curved=low===0;
  const xs=[front+.008,back-.008];
  if(curved)xs.push(1.068,1.094,1.13,1.18,1.24,1.315,1.395,1.483,1.576,1.67,1.76);
  for(const x of doorHinges)xs.push(x-.089,x-.083,x+.083,x+.089);
  xs.sort((a,b)=>a-b);
  const row=(x:number)=>{
    // Leave a pocket for each hinge barrel through its full rotation.
    const pocket=doorHinges.some(u=>Math.abs(x-u)<.085);
    const z=curved ? outline(x):pocket && low<inner[1]+.02 ? inner[1]+.032:low;
    const end=pocket && curved ? inner[1]-.031:pocket && high>3 ? outer[1]-.02:high;
    const y=faceHeight(z),h=faceHeight(end);
    return [[x,y,z],[x,h,end],[x,h+.017,end],[x,y+.017,z]] as V[];
  };
  const quad=(c:string,p:V,q:V,r:V,s:V)=>b.faces(c,[p,q,r,p,r,s]);
  let a=row(xs[0]);
  quad(steel,a[0],a[1],a[2],a[3]);
  for(const x of xs.slice(1)){
    const d=row(x);
    quad(paint,a[0],d[0],d[1],a[1]);
    quad(primer,a[3],a[2],d[2],d[3]);
    quad(shadow,a[0],a[3],d[3],d[0]);
    if(curved && x>1.068){
      // Return the cut edge toward the circular seal. Keep the lip
      // shorter by the straight edge of the opening.
      const edge=([u,y,z]:V):V=>{
        const reach=Math.min(.055,z-mainChannel.inner-.009);
        return [u,y-.427*reach+.005,z-reach];
      };
      quad("#19212c",a[0],edge(a[0]),edge(d[0]),d[0]);
    }
    quad(steel,a[1],d[1],d[2],a[2]);
    a=d;
  }
  quad(steel,a[3],a[2],a[1],a[0]);
  if(lite)return;
  for(const x of [.776,1.806]){
    const [p,q]=row(x);
    const rib=(t:number):V=>[x,p[1]+(q[1]-p[1])*t+.024,p[2]+(q[2]-p[2])*t];
    b.span(silver,rib(.08),rib(.92),.017);
  }
  // Flush fastener heads along the seam, batched with the outer skin.
  for(let i=0;i<10;i++){
    const x=.758+i*.116,z=high-.049;
    const dot=(u:number,v:number):V=>[x+u,faceHeight(z+v)-.002,z+v];
    quad(steel,dot(-.006,0),dot(0,-.008),dot(.006,0),dot(0,.008));
  }
}

function fittings(center:Builder,inside:Builder,outside:Builder,lite:boolean){
  for(const x of doorHinges){
    pin(center,x,inner,.012,.152,steel);
    for(const d of [-1,1]){
      const at=x+d*.059;
      center.span(silver,[at,...inner],[at,faceHeight(2.375)+.021,2.375],.021);
    }
    pin(inside,x,inner,.021,.079,shadow);
    inside.span(silver,[x,inner[0],inner[1]],[x,faceHeight(2.232)+.022,2.232],.027);
    pin(outside,x,outer,.014,.16,steel);
    outside.span(silver,[x,...outer],[x,faceHeight(2.975)+.022,2.975],.031);
    if(!lite){
      for(const d of [-1,1]){
        pin(center,x+d*.057,inner,.022,.021,bronze);
        pin(outside,x+d*.045,outer,.016,.02,bronze);
      }
    }
  }
  // Lower brackets and the pair of upper adjustable tie rods fasten
  // the centre panel to the barrel, independent of shock compression.
  for(const d of [-1,1]){
    const bottom:V=[1.297+d*.163,faceHeight(2.39)+.033,2.39];
    const top:V=[1.206+d*.333,faceHeight(2.6)+.033,2.6];
    center.span(steel,bottom,[1.29+d*.069,1.965,2.39],.046);
    center.span(silver,top,[1.206+d*.081,1.993,2.6],.024);
    for(const p of [top,bottom]){
      center.box(steel,p,.073,.033,.041);
      if(!lite)pin(center,p[0],[p[1]+.017,p[2]],.014,.079,bronze);
    }
  }
}

// Solve the triangle between the hinge, crank and door pins. Both rods
// have a constant length. Use the same assembly branch on reversal.
function pushrod(parent:T.Group,mat:T.Material,name:string,x:number,hinge:YZ,
  door:T.Mesh,attachment:YZ,origin:YZ,crank:YZ,lite:boolean){
  const length=radius(crank,attachment);
  const arm=radius(hinge,attachment),start=axis(hinge,attachment);
  const a:YZ=[0,0],b:YZ=[0,0];
  const metal=model();
  if(!lite){
    metal.addOwned(new T.CylinderGeometry(.011,.011,length,8),silver,[0,length/2,0]);
    metal.addOwned(new T.CylinderGeometry(.015,.015,length*.43,8),steel,[0,length*.43,0]);
    for(const y of [0,length])pin(metal,0,[y,0],.017,.041,bronze);
  }
  const rod=lite ? undefined:finish(parent,metal.finish(),mat,name);
  return (angle:number)=>{
    turn(a,origin,crank,angle);
    const span=radius(hinge,a);
    const c=(arm*arm+span*span-length*length)/(2*arm*span);
    door.rotation.x=axis(hinge,a)-Math.acos(T.MathUtils.clamp(c,-1,1))-start;
    if(!rod)return;
    turn(b,hinge,attachment,door.rotation.x);
    rod.position.set(x,...a);
    rod.rotation.x=axis(a,b);
  };
}

export function mainDoors(parent:T.Group,pivot:T.Group,mat:T.Material,lite:boolean){
  const fixed=place(parent,[0,0,0],"Main door hinges");
  const leg=place(pivot,[-mainStation,0,0]);
  leg.rotation.x=-stowedAngle;
  const mount=place(leg,[0,-mainHeight,-mainOffset]);

  const inside=model(),center=model(),outside=model();
  panel(inside,0,inner[1]-.007,lite);
  panel(center,inner[1]+.007,2.666,lite);
  panel(outside,2.677,3.049,lite);
  fittings(center,inside,outside,lite);

  // The outer panel swings from the wing lip. Its crank is keyed to
  // the trunnion, clear of the cylinder and both diagonal braces.
  const aft=1.46,outerCrank:YZ=[2.125,2.735],outerTab:YZ=[2.041,2.93];
  const forward=1.06,innerCrank:YZ=[2.018,2.166],innerTab:YZ=[1.715,2.08];
  const joint:YZ=[mainHeight-(mainHeight-mainRadius)*(1-braceHeight),mainOffset];
  turn(joint,trunnion,joint,stowedAngle);
  const brace:YZ=[mainHeight,mainOffset-braceSpan],foot:YZ=[0,0];
  const neutral=axis(joint,brace);
  const crank=model();
  if(!lite){
    pin(center,1.304,trunnion,.055,.246,steel);
    center.span(steel,[aft-.037,...trunnion],[aft-.037,...outerCrank],.032);
    pin(center,aft-.017,outerCrank,.012,.09,shadow);
    pin(center,1.186,joint,.029,.285,silver);
    const leverPin:YZ=[innerCrank[0]-joint[0],innerCrank[1]-joint[1]];
    crank.span(steel,[forward+.039,0,0],[forward+.039,...leverPin],.029);
    pin(crank,forward+.018,leverPin,.011,.09,shadow);
    pin(crank,forward+.026,[0,0],.036,.068,shadow);
    for(const [leaf,x,p] of [[inside,forward,innerTab],[outside,aft,outerTab]] as const){
      for(const d of [-1,1]){
        const at=x+d*.024;
        leaf.span(steel,[at,faceHeight(p[1])+.012,p[1]],[at,...p],.016);
        // The pivot boss projects 2 mm beyond each face of the strap.
        pin(leaf,at,p,.019,.020,steel);
      }
    }
  }
  const hinge=(b:Builder,name:string,base:T.Group,[y,z]:YZ)=>{
    const leaf=finish(base,b.finish().translate(0,-y,-z),mat,name);
    leaf.position.set(0,y,z);
    return leaf;
  };
  const outerDoor=hinge(outside,"Outer main door",fixed,outer);
  const innerDoor=hinge(inside,"Inner main door",mount,inner);
  finish(mount,center.finish(),mat,"Centre main door");
  const lever=lite ? undefined:finish(mount,crank.finish(),mat,"Door bellcrank");
  lever?.position.set(0,...joint);
  const out=pushrod(fixed,mat,"Outer pushrod",aft,outer,outerDoor,outerTab,trunnion,outerCrank,lite);
  const into=pushrod(mount,mat,"Inner pushrod",forward,inner,innerDoor,innerTab,joint,innerCrank,lite);
  let last=NaN;
  return (gear:number)=>{
    if(gear===last)return;
    last=gear;
    const swing=-stowedAngle*gear;
    out(swing);
    // Resolve the changing bearing of the fixed spar in the leg frame.
    // The lower side-strut lever then picks up the inner door.
    turn(foot,trunnion,brace,-swing);
    const angle=axis(joint,foot)-neutral;
    if(lever)lever.rotation.x=angle;
    into(angle);
  };
}
