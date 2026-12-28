import * as T from "three";
import {model} from "../../city/harbor/model";
import {alloy,shadow,silver,steel,type V} from "./shape";

// Supported hangar configuration. The ramp sits below aircraft coordinates
// so the flap, gear and cockpit cameras keep their usual reference frame.
export const standLift=.235;

export function gearStands(){
  const b=model(),yellow="#e5a32b",dark="#384656";
  function jack(x:number,span:number,height:number,side:number,slope:number,cant:number){
    const foot=-standLift,reach=height>3 ? 1.012:.741;
    const point=(u:number,y:number,z:number):V=>[x+u,y,side*(span+z)];
    const ram=(y:number,h:number,r:number,colour:string)=>{
      b.addOwned(new T.CylinderGeometry(r,r,h,12),colour,point(0,y+h/2,0));
    };
    const barrel=height*.632;
    ram(foot+.136,barrel-foot-.136,.097,yellow);
    ram(barrel,.057,.124,dark);
    ram(barrel+.057,height-barrel-.14,.052,silver);
    ram(height-.094,.039,.071,steel);
    ram(height-.063,.043,.048,dark);
    // Saddle tilts match the local wing and keel surfaces.
    b.addOwned(new T.CylinderGeometry(.086,.069,.046,12)
      .rotateZ(slope).rotateX(-side*cant),shadow,point(0,height-.021,0));
    for(const d of [.05,.115,.18])ram(barrel-d,.022,.1,shadow);
    const low=foot+.109;
    for(let i=0;i<3;i++){
      // Keep the aisle between the tripod and the tire clear.
      const a=Math.PI*5/6+i*2*Math.PI/3;
      const u=Math.cos(a)*reach,z=Math.sin(a)*reach;
      b.addOwned(new T.CylinderGeometry(.084,.093,.045,10),dark,point(u,foot+.0225,z));
      b.addOwned(new T.CylinderGeometry(.037,.037,.116,8),steel,point(u,foot+.103,z));
      b.span(yellow,point(0,low,0),point(u,low,z),.089);
      b.span(yellow,point(0,barrel-.203,0),point(u,low,z),.052);
      b.span(dark,point(0,low+.036,0),point(u*.565,(low+barrel-.203)*.5,z*.565),.024);
    }
    b.box(dark,point(-.147,low+.1,0),.184,.243,.198);
    b.span(steel,point(-.188,low+.156,0),point(-.371,low+.598,0),.024);
    b.span(shadow,point(-.371,low+.598,-.075),point(-.371,low+.598,.075),.033);
  }
  for(const d of [-1,1])jack(.45,3.36,2.1775,d,.063,.121);
  jack(16.31,0,3.103,1,.362,0);
  const group=new T.Mesh(b.finish(),alloy(.54,.24));
  group.name="Wing and aft jacks";
  group.receiveShadow=group.castShadow=true;
  return group;
}
