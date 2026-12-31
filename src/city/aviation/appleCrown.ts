import * as T from "three";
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
    const tint=i%2 ? "#e3edc4":"#fff9db";
    brush.card(1,tip.x,tip.y-.097,tip.z,1.16*reach,.198+reach*.131,angle+bend,tint,.22);
    brush.card(9,tip.x,tip.y-.089,tip.z,.82*reach,.201,angle+1.34,"#fffadf",-.17);
    // Turn a shoot across the other two faces. It covers the branch
    // end when the driver sees the outermost spray edge on.
    if(i<4)brush.card(8,tip.x,tip.y-.044,tip.z,.91*reach,.199,angle-.89,"#e5edbe",.18);
    brush.card(0,elbow.x,elbow.y-.009,elbow.z,.35+1.07*reach,.326,angle-.81,"#dce7bd",-.21);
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
