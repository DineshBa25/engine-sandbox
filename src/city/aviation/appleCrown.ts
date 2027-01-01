import * as T from "three";
import {seeded} from "../plan";
import type {sprays} from "./foliage";

// Central leader with a spreading lower tier and shorter upper limbs.
// Horizontal coordinates are fractions of crown radius, Y of tree height.
// Stagger the unions and change direction at each fork. The same end
// points locate the patches of light and shade on the orchard floor.
function radial(a:number,r:number,y:number) {
  return new T.Vector3(Math.sin(a)*r,y,-Math.cos(a)*r);
}
export const appleBoughs=[
  // azimuth, height on leader, reach, rise, turn
  [.13,.198,.836,.174,-.27],
  [2.62,.233,.78,.197,.32],
  [4.67,.279,.755,.166,-.34],
  [1.48,.319,.684,.208,.21],
  [3.54,.404,.609,.227,-.27],
  [5.88,.476,.546,.164,.31],
  [2.02,.551,.427,.151,-.26]
].map(([angle,base,reach,rise,bend])=>{
  const elbow=radial(angle,reach*.54,base+rise*.68);
  const tip=radial(angle+bend,reach,base+rise);
  const fork=radial(angle-bend*.81,reach*.83,base+rise+.126*reach);
  return {angle,base,reach,bend,elbow,tip,fork};
});

export function appleCrown(brush:ReturnType<typeof sprays>){
  brush.limb(0,0,-.034,.084,.124,.078,7);
  brush.limb(0,0,.084,.33,.078,.053,7);
  for(const [i,{angle,reach,bend,elbow,tip,fork}] of appleBoughs.entries()){
    // Keep the fruit on the outer wood. Tuck the dark inner leaves
    // against the elbow and let smaller shoots break the silhouette.
    const tint=i%2 ? "#cbdda8":"#deebcf";
    brush.card(1,tip.x,tip.y-.097,tip.z,1.16*reach,.198+reach*.131,angle+bend,tint,.22);
    brush.card(9,tip.x,tip.y-.089,tip.z,.82*reach,.201,angle+1.34,"#fffadf",-.17);
    // Turn a shoot across the other two faces. It covers the branch
    // end when the driver sees the outermost spray edge on.
    if(i<4)brush.card(8,tip.x,tip.y-.044,tip.z,.91*reach,.199,angle-.89,"#e5edbe",.18);
    brush.card(0,elbow.x,elbow.y-.009,elbow.z,.35+1.07*reach,.326,angle-.81,"#acc49e",-.21);
    brush.card(1,fork.x,fork.y-.096,fork.z,.361+.732*reach,.299,angle+.57,"#fffee1",-.14);
    if(i<5)brush.card(8,fork.x,fork.y+.031,fork.z,.87*reach,.17,angle-bend,tint,.12);
  }
  brush.tuft(0,-.079,.639,.043,1.091,.359,.3,"#ffffdf");
  // Across town the exposed trunk and every spray of leaves are still
  // visible. Restore the wood inside the crown before it resolves.
  const skyline=brush.indexCount;
  brush.limb(0,0,.33,.616,.053,.029,7);
  brush.limb(-.107,.081,.616,.91,.029,.006,5);
  for(const {base,reach,elbow} of appleBoughs.slice(0,4)){
    const r=.042*reach;
    const start=new T.Vector3(0,base,0);
    brush.bough(start,elbow.clone().lerp(start,-.061),r*1.18,r*.69,5);
  }
  const orchard=brush.indexCount;
  for(const [i,{base,reach,elbow,tip,fork}] of appleBoughs.entries()){
    const r=.042*reach;
    const joint=elbow.clone().lerp(new T.Vector3(0,base,0),.042);
    if(i>=4)brush.bough(new T.Vector3(0,base,0),elbow,r*1.17,r*.79,5);
    brush.bough(joint,tip,r*.79,r*.23,5);
    brush.bough(joint,fork,r*.58,r*.15,4);
  }
  return {skyline,orchard};
}

// Work in metres on a four-metre tree. The same instance transform as
// the parent crown puts the takeoff of each shoot on its actual branch.
export function appleShoots(brush:ReturnType<typeof sprays>){
  const r=seeded(68061);
  const starts:number[]=[];
  const greens=["#62963e","#649054","#96b545","#5e843b","#bed665","#759744","#427249"]
    .map(color=>new T.Color(color));
  const metres=(p:T.Vector3)=>new T.Vector3(2*p.x,4*p.y,2*p.z);
  function leaves(a:T.Vector3,b:T.Vector3,yaw:number,n:number){
    for(let i=0;i<n;i++){
      const t=(i+.86)/n,stem=a.clone().lerp(b,t);
      // Alternate long-shoot leaves. A smaller cluster surrounds the tip.
      const azimuth=yaw+(i%2 ? 1:-1)*(.69+.91*r())+t*.29;
      const tilt=r()*.91-.54;
      brush.leaf(stem,azimuth,tilt,.082+.066*r(),greens[Math.floor(r()*greens.length)]);
    }
    for(let i=0;i<3;i++)
      brush.leaf(b,yaw+2.094*i,.17+.51*r(),.078+.038*r(),greens[i+2]);
  }
  for(const {elbow,tip,fork} of appleBoughs.slice(0,4)){
    const reach=metres(tip).sub(metres(elbow));
    const yaw=Math.atan2(reach.z,reach.x);
    for(const sign of [-1,1]){
      starts.push(brush.indexCount);
      const branch=sign>0 ? tip:fork;
      const a=metres(elbow).lerp(metres(branch),.67+.29*r());
      const b=a.clone().add(new T.Vector3(.33*Math.cos(yaw),-.13-.16*r(),.33*Math.sin(yaw)));
      const angle=yaw+sign*(.37+.69*r());
      const end=b.clone().add(new T.Vector3(.32*Math.cos(angle),.22*r()-.064,.32*Math.sin(angle)));
      brush.bough(a,b,.018,.011,5);
      brush.bough(b,end,.012,.0038,4);
      leaves(a,b,yaw,5);
      leaves(b,end,angle,8);
      const start=b.clone().lerp(end,.47);
      const spur=start.clone().add(new T.Vector3(.185*Math.cos(angle+1.31),-.093*r(),.185*Math.sin(angle+1.31)));
      brush.bough(start,spur,.007,.0025,4);
      leaves(start,spur,angle+1.31,4);
    }
  }
  const geometry=brush.finish().scale(.5,.25,.5);
  // A camera under the crown can miss every lower shoot even while
  // the top of the tree fills the upper half of the windscreen.
  const indices=geometry.index!.array,point=new T.Vector3();
  const boxes=starts.map((start,i)=>{
    const box=new T.Box3(),end=starts[i+1] ?? indices.length;
    for(let j=start;j<end;j++)
      box.expandByPoint(point.fromBufferAttribute(geometry.attributes.position,indices[j]));
    return box;
  });
  return {geometry,boxes};
}
