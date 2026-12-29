import {outboardSpoilerLimit,section,skin,spoilerPanels} from "./wingPlan";
import type {V} from "../jet/shape";

// SAE AIR4253B table 22B, normal hydraulic mode. All eight servos
// have the same stroke. Their arms and angular travel are different.
export const spoilerStroke=.116,extendSpeed=.100,returnSpeed=.080;
export const flightStroke=.51,flightLiftLoss=.28;
// Panels are numbered from the root, starting at one.
export const fullRollSpoiler=(index:number)=>index<3 ? 0:.595-.039*(8-index);
export function spoilerHinge(station:number):V{
  const [x,y,z]=skin(section(station),.542,1);
  return [x+.08,y-.032,z];
}

export const spoilerRams=spoilerPanels.map(({z,limit})=>{
  const s=section(z),[px,py]=spoilerHinge(z);
  const [x,y]=skin(s,.542,1),[end,top]=skin(s,.68,1);
  // The moving lug lies below the straight chord of the underside.
  const armX=x+(end-x)*.472-px,armY=y+(top-y)*.472-.147-py;
  // Solve the vertical position of the lower pin once, so the deployed
  // and flush pin distances differ by exactly one complete piston stroke.
  const hx=-.026,ax=armX*Math.cos(limit)-armY*Math.sin(limit);
  const ay=armX*Math.sin(limit)+armY*Math.cos(limit);
  let lo=0,hi=.25;
  for(let i=0;i<36;i++){
    const h=(lo+hi)/2;
    const travel=Math.hypot(hx+ax,h+ay)-Math.hypot(hx+armX,h+armY);
    if(travel<spoilerStroke)lo=h;
    else hi=h;
  }
  const hy=(lo+hi)/2,closed=Math.hypot(hx+armX,hy+armY);
  // Squaring the pin distance leaves a constant plus a single sinusoid.
  // Its inverse maps a rate-limited piston back to the blade angle.
  const a=hx*armX+hy*armY,b=hy*armX-hx*armY;
  const radius=Math.hypot(a,b),phase=Math.atan2(a,b);
  return {hx,hy,armX,armY,closed,x:px-hx,y:py-hy,
    stroke(fraction:number){
      if(!fraction || fraction===1)return fraction*spoilerStroke;
      const r=fraction*limit;
      return Math.sqrt(closed*closed+2*(a*(Math.cos(r)-1)+b*Math.sin(r)))-closed;
    },
    fraction(travel:number){
      if(!travel || travel===spoilerStroke)return travel/spoilerStroke;
      return (Math.asin((a+travel*(closed+travel*.5))/radius)-phase)/limit;
    }
  };
});

// Roll and gust relief can command different positions on the same
// wing. A change in command never resets the piston in mid-stroke.
export class SpoilerBank{
  readonly travel=new Float64Array(8);
  readonly positions=new Float64Array(8);
  open=false;
  revision=0;
  advance(roll:number,brake:number,relief:number,dt:number,flight=false){
    const demand=Math.max(0,Math.min(1,(Math.abs(roll)-.085)/.915));
    const gentle=(3*Math.PI/180)/outboardSpoilerLimit;
    let open=false;
    for(let i=0;i<8;i++){
      // 1 and 2 are speed brakes and ground spoilers only. The outer
      // six assist roll. Only the last three provide load alleviation.
      const limit=fullRollSpoiler(i+1);
      const assist=i<2 ? 0:demand<.42 ? gentle*demand/.42:gentle+(limit-gentle)*(demand-.42)/.58;
      // Preserve the differential roll order with the speed brake out.
      // Reduce the shared angle on both sides to make room for the
      // rising panel. Ground lift dump takes precedence on touchdown.
      const ceiling=Math.max(limit,flightStroke);
      const common=flight ? Math.max(0,Math.min(brake-assist*.5,ceiling-assist)):brake;
      const raised=roll>0 ? assist:0;
      const target=Math.max(flight ? common+raised:Math.max(common,raised),i>=5 ? relief*(.101+.021*(i-5)):0);
      if(target!==this.positions[i]){
        const ram=spoilerRams[i],goal=ram.stroke(target),prior=this.travel[i];
        const delta=goal-prior;
        const moving=Math.abs(delta)>(delta>0 ? extendSpeed:returnSpeed)*dt+1e-12;
        const next=moving ? prior+dt*(delta>0 ? extendSpeed:-returnSpeed):goal;
        this.travel[i]=next;
        this.positions[i]=moving ? ram.fraction(next):target;
        this.revision++;
      }
      if(this.travel[i]>0)open=true;
    }
    this.open=open;
  }
}
