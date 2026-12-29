import type {Actuators} from "./actuators";
import {elevatorPanels,tailHinge,trimPivot,trimRate} from "./elevators";
import {finPoint,rudderPanels,rudderRate,spar} from "./rudder";
import {soundField,type EngineEar} from "./engineSound";

const rad=Math.PI/180;
const centre:EngineEar={x:35,y:6,z:0,rightX:0,rightZ:1};
type Wash=(target:AudioNode,offset:number,q:number)=>(frequency:number,level:number)=>void;

// Integrate absolute travel on the simulation clock. A reversal can
// cross the same angle twice between audio updates at 10x playback.
export class TailMotion{
  private previous?:Actuators;
  private travel=[0,0];
  private trim=0;
  private pedal=0;
  readonly flow=[0,0];
  screw=0;
  rudder=0;
  reset(){this.previous=undefined;}
  sample(s:Actuators,dt:number){
    const moving=this.previous===s && dt>0 && dt<=1.21;
    this.previous=s;
    for(let i=0;i<elevatorPanels.length;i++){
      const {travel}=s.elevators.drives[i];
      this.flow[i]=moving ? Math.min(1,(travel-this.travel[i])/(elevatorPanels[i].rate*dt)):0;
      this.travel[i]=travel;
    }
    this.screw=moving ? Math.min(1,(s.trimTravel-this.trim)/(trimRate*dt)):0;
    this.trim=s.trimTravel;
    this.rudder=moving ? Math.min(1,(s.rudder.travel-this.pedal)/(rudderRate*dt)):0;
    this.pedal=s.rudder.travel;
  }
}

// Place the four hydraulic sources at the swept hinge, carrying them
// through the same stabilizer rotation as the model. The slower trim
// drive is in the fuselage forward of the spar.
export function elevatorField(s:Actuators,side:number,index:number,eye=centre,sound?:number){
  const z=elevatorPanels[index].z;
  const x=tailHinge.x+tailHinge.sweep*z-trimPivot.x;
  const y=tailHinge.y+tailHinge.rise*z-trimPivot.y;
  const angle=s.stabilizer*rad,c=Math.cos(angle),sn=Math.sin(angle);
  return soundField(trimPivot.x+c*x-sn*y,trimPivot.y+sn*x+c*y,z*side,eye,false,sound);
}

export function tailSound(ctx:BaseAudioContext,direct:AudioNode,wall:AudioNode,wash:Wash){
  const motion=new TailMotion();
  function emitter(){
    const source=ctx.createStereoPanner();
    source.connect(direct);source.connect(wall);
    return source;
  }
  const centreline=emitter();
  const gear=wash(centreline,2.53,12),drive=wash(centreline,4.86,3.6);
  // ATSB AO-2010-089 p.224. Two EBHAs per blade. Combine each
  // pair at the centre of its hinge in normal hydraulic operation.
  const rudders=rudderPanels.map(([a,b],i)=>{
    const source=emitter(),[x,y]=finPoint(spar,(a+b)*.5);
    const line=wash(source,.92+2.31*i,5.1),wake=wash(source,1.47+2.65*i,1.06);
    let active=false;
    function quiet(){
      if(!active)return;
      line(390,0);wake(200,0);active=false;
    }
    return {quiet,update(s:Actuators,flow:number,eye:EngineEar,sound?:number){
      const v=motion.rudder,edge=Math.abs(Math.sin(s.rudder.angle*rad));
      const turbulent=flow>.08 && edge>.009;
      if(v<.008 && !turbulent){quiet();return;}
      const ray=soundField(x,y,0,eye,false,sound);
      source.pan.setTargetAtTime(ray.pan,ctx.currentTime,.03);
      // Shorter upper chord raises the wake band. A held pedal
      // continues to disturb the air after the valve is closed.
      const gain=ray.gain/(i ? 4.6:3.5);
      line((245+178*v+52*i)*ray.pitch,v<.008 ? 0:.91*v*gain);
      wake((64+flow*(178+77*i)/(.72+edge))*ray.pitch,turbulent ? 2.15*flow**2.5*edge*gain:0);
      active=true;
    }};
  });
  const panels=[-1,1].flatMap(side=>elevatorPanels.map((_,index)=>{
    const source=emitter(),phase=(side<0 ? .15:3.1)+index*1.27;
    const line=wash(source,phase,5.5),valve=wash(source,phase+.7,1.5);
    const wake=wash(source,phase+.36,1.14);
    let active=false;
    function quiet(){
      if(!active)return;
      line(340,0);valve(950,0);wake(190,0);active=false;
    }
    return {quiet,update(s:Actuators,flow:number,eye:EngineEar,sound?:number){
      const v=motion.flow[index];
      // A held surface stops consuming flow, but the change in local
      // camber still disturbs the air. Keep the wake silent at rest.
      const edge=Math.abs(Math.sin(s.elevators.drives[index].angle*rad));
      if(v<.008 && (flow<.08 || edge<.009)){quiet();return;}
      const ray=elevatorField(s,side,index,eye,sound);
      const gain=ray.gain/(index ? 4.6:3.4);
      source.pan.setTargetAtTime(ray.pan,ctx.currentTime,.03);
      const oil=v<.008 ? 0:v*gain;
      line((212+164*v+index*69)*ray.pitch,.69*oil);
      valve((910+824*v)*ray.pitch,.138*oil);
      const pressure=flow>.08 && edge>.009 ? flow**2.5*gain*edge:0;
      wake((69+flow*(178+51*index)/(.69+edge))*ray.pitch,2.05*pressure);
      active=true;
    }};
  }));
  function trim(speed:number,eye=centre,sound?:number){
    const ray=speed && soundField(59.8,8.45,0,eye,false,sound);
    if(ray)centreline.pan.setTargetAtTime(ray.pan,ctx.currentTime,.035);
    const gain=ray ? speed*ray.gain:0,shift=ray ? ray.pitch:1;
    gear((147+92*speed)*shift,.221*gain);
    drive((378+160*speed)*shift,.061*gain);
  }
  return {
    update(s:Actuators,dt:number,flow:number,eye=centre,sound?:number){
      motion.sample(s,dt);
      for(const blade of rudders)blade.update(s,flow,eye,sound);
      for(const panel of panels)panel.update(s,flow,eye,sound);
      trim(motion.screw,eye,sound);
    },
    release(){
      motion.reset();
      for(const blade of rudders)blade.quiet();
      for(const panel of panels)panel.quiet();
      trim(0);
    }
  };
}
