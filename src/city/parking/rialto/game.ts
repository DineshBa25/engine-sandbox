import {head,rail} from "./plan";

const step=1/180,radius=.104,ball=.128;
const pins=Array.from({length:4},(_,row)=>
  Array.from({length:row+1},(_,i)=>({x:head+.328*row,z:.373*(i-row*.5)}))).flat();

function resetPin({x,z}:{x:number;z:number}){
  return {x,z,vx:0,vz:0,down:0,tilt:0,cleared:false};
}

type Pin=ReturnType<typeof resetPin>;
function impact(p:Pin,x:number,z:number,vx:number,vz:number,r:number,mass:number) {
  if(p.cleared || p.down>.64)return;
  const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);
  if(d>=radius+r || d<.001)return;
  const ux=dx/d,uz=dz/d;
  const speed=(vx-p.vx)*ux+(vz-p.vz)*uz;
  if(speed<.36)return;
  const impulse=1.48*speed*mass/(mass+1);
  p.vx+=ux*impulse;p.vz+=uz*impulse;
  if(!p.down){
    p.down=step;
    p.tilt=Math.atan2(-p.vz,p.vx);
  }
  return {x:ux*impulse/mass,z:uz*impulse/mass};
}

// Three short house racks. Three throws per rack; 5 extra for a
// strike and 2 for a spare. A fixed step keeps pin hits frame independent.
export function game(lane:number) {
  const rack=pins.map(resetPin);
  const bowl={x:rail,z:0,vx:0,vz:0};
  let score=0,round=1,roll=1,hits=0,elapsed=0,clock=0,debt=0;
  let result="",phase:"aim"|"rolling"|"sweep"|"finished"="aim";
  let restack=false;
  const target=()=>Math.sin(clock*(1.037+.315*lane)+lane*.87)*1.017;
  function throwBall() {
    if(phase==="finished"){
      round=roll=1;hits=score=0;
      result="";phase="aim";restack=false;
      rack.forEach((p,i)=>Object.assign(p,resetPin(pins[i])));
      return "Three racks / Up to three rolls each";
    }
    if(phase!=="aim")return "Watch the pins";
    const vz=target()*5.81/(head-rail);
    Object.assign(bowl,{x:rail,z:0,vx:5.81,vz});
    phase="rolling";elapsed=0;result="";
    return "Rolling";
  }
  function settle(){
    const n=rack.filter(p=>!!p.down && !p.cleared).length;
    hits+=n;score+=n;
    restack=hits===10 || roll===3;
    const bonus=hits===10 ? [5,2,0][roll-1]:0;
    score+=bonus;
    result=bonus===5 ? "Strike +5":bonus===2 ? "Spare +2":!n ? "Miss":n+" down";
    phase="sweep";elapsed=0;
  }
  function next(){
    if(restack && round===3){
      for(const p of rack)if(p.down)p.cleared=true;
      phase="finished";return;
    }
    if(restack){
      round++;roll=1;hits=0;
      rack.forEach((p,i)=>Object.assign(p,resetPin(pins[i])));
    }else{
      roll++;
      for(const p of rack)if(p.down)p.cleared=true;
    }
    phase="aim";elapsed=0;
  }
  function physics(){
    bowl.x+=bowl.vx*step;bowl.z+=bowl.vz*step;
    if(Math.abs(bowl.z)>.904){bowl.z=Math.sign(bowl.z)*1.048;bowl.vz=0;}
    for(const p of rack){
      const hit=impact(p,bowl.x,bowl.z,bowl.vx,bowl.vz,ball,3.23);
      if(hit){bowl.vx-=hit.x;bowl.vz-=hit.z;}
    }
    for(const p of rack){
      if(!p.down || p.cleared)continue;
      for(const q of rack){
        if(q===p)continue;
        const hit=impact(q,p.x,p.z,p.vx,p.vz,radius+.047,1);
        if(hit){p.vx-=hit.x;p.vz-=hit.z;}
      }
      p.down+=step;
      p.x+=p.vx*step;p.z+=p.vz*step;
      p.vx*=.981;p.vz*=.981;
      if(p.x>14.155){p.x=14.155;p.vx=-.27*Math.abs(p.vx);}
      if(Math.abs(p.z)>.93){p.z=Math.sign(p.z)*.93;p.vz*=-.33;}
    }
    if(elapsed>2.39)settle();
  }
  function advance(dt:number){
    debt+=dt;
    while(debt>=step){
      debt-=step;clock+=step;
      if(phase==="aim" || phase==="finished")continue;
      elapsed+=step;
      if(phase==="rolling")physics();
      else if(elapsed>1.18)next();
    }
  }
  function service(){
    const line=phase==="finished" ? "Final score "+score+" / 45":
      "Rack "+round+" / Roll "+roll+" / "+score+" pts"+(result ? " / "+result:"");
    const action=phase==="finished" ? "New game":phase==="aim" ? "Roll ball":"";
    return {line,action,use:throwBall};
  }
  return {rack,bowl,advance,target,service,get phase(){return phase;},get score(){return score;},
    get round(){return round;},get roll(){return roll;},
    get sweep(){return phase==="sweep" ? elapsed/1.18:0;}};
}
