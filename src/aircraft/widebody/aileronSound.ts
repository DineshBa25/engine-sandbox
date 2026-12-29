import {rollRate,type Actuators} from "./actuators";
import {aileronThrow,outerRatio} from "./wingLoad";
import {ailerons,hingeAxis} from "./ailerons";
import {soundField,type EngineEar} from "./engineSound";
import {section,skin,WingBend} from "./wingPlan";

// ATSB AO-2010-089, Fig B58. The inner and middle panels normally use
// a central hydraulic supply. Both actuators on the outer panel are
// electro-hydrostatic. Model one active drive per panel.
const drives=ailerons.map(([a,b],i)=>{
  const [x,y,z]=hingeAxis((a+b)/2);
  const rate=aileronThrow*rollRate*(i===2 ? outerRatio:1);
  return {x,y,frame:new WingBend(z),rate};
});

const joints=ailerons.slice(1).map(([a],i)=>{
  const z=(a+ailerons[i][1])/2,[x,y]=hingeAxis(z);
  const [ex,ey]=skin(section(z),1,1,0);
  const dx=ex-x,dy=ey-y;
  return {x,y,dx,dy,length:Math.hypot(dx,dy),frame:new WingBend(z)};
});
const defaultEar:EngineEar={x:35,y:6,z:0,rightX:0,rightZ:1};

// Side-edge flow between adjacent ailerons. Equal droop leaves no
// exposed wedge. On reversal, one joint opens while the other closes.
// Approximate the radiating area by the triangle between trailing edges.
export function aileronEdges(c:Actuators,side:number,flaps:number,eye=defaultEar,sound?:number){
  let energy=0,azimuth=0,frequency=0,depth=0;
  let inner=c.aileron(side,0,flaps);
  for(let i=0;i<joints.length;i++){
    const outer=c.aileron(side,i+1,flaps),difference=inner-outer;
    const mean=(inner+outer)*.5;
    inner=outer;
    if(Math.abs(difference)<.002)continue;
    const {x,y,dx,dy,length,frame}=joints[i];
    const gap=2*length*Math.abs(Math.sin(difference*.5));
    const spread=Math.cos(difference*.5);
    const area=.5*length*gap*spread;
    // Centroid of the wedge. Apply rotation before the wing bends, as
    // on the rendered blades. The inner joint lies aft of spoiler 8.
    const radius=2/3*spread;
    const cos=radius*Math.cos(mean),sin=radius*Math.sin(mean);
    const p=frame.set(c.tip(side),c.twist(side),c.outerBend(side)).point(x+dx*cos-dy*sin,y+dy*cos+dx*sin);
    const ray=soundField(p.x,p.y,p.z*side,eye,false,sound);
    const weight=area*ray.gain**2*(i===0 ? 1-.68*c.spoiler(side,8):1);
    energy+=weight;
    depth+=weight*gap;
    azimuth+=weight*ray.pan;
    frequency+=weight*ray.pitch;
  }
  if(energy)return {gain:Math.sqrt(energy),gap:depth/energy,pan:azimuth/energy,pitch:frequency/energy};
}

// Sample the actual three hinge motions independently. In a reversal
// the centre blade can still be travelling in the opposite direction.
export class AileronFlow{
  private previous?:Actuators;
  private angles=new Float64Array(3);
  constructor(private side:number){}
  reset(){this.previous=undefined;}
  sample(s:Actuators,flaps:number,dt:number,eye?:EngineEar,sound?:number){
    const seed=s!==this.previous || dt<=0 || dt>1.21;
    this.previous=s;
    let energy=0,lateral=0,frequency=0,speed=0;
    let motor=0,level=0,pan=0,pitch=1;
    for(let i=0;i<drives.length;i++){
      const next=s.aileron(this.side,i,flaps),last=this.angles[i];
      this.angles[i]=next;
      if(seed || last===next)continue;
      // Project a rotating horn onto a chordwise cylinder axis.
      const d=drives[i],v=(Math.sin(next)-Math.sin(last))/(dt*d.rate);
      if(Math.abs(v)<.006)continue;
      const p=d.frame.set(s.tip(this.side),s.twist(this.side),s.outerBend(this.side)).point(d.x,d.y);
      const ray=eye && soundField(p.x,p.y,p.z*this.side,eye,false,sound);
      const gain=(ray?.gain??1)*.5,azimuth=ray?.pan??.62*this.side;
      if(i===2){
        motor=Math.min(1.2,Math.abs(v));
        pan=azimuth;pitch=ray?.pitch??1;
        // Pump speed and near-field gain are independent. Moving the
        // camera away must not slow down the motor.
        level=motor*gain;
        continue;
      }
      const flow=Math.min(1,Math.abs(v)),weight=(flow*gain)**2;
      energy+=weight;
      lateral+=weight*azimuth;
      frequency+=weight*(ray?.pitch??1);
      speed+=weight*flow;
    }
    if(energy || motor)return {oil:Math.sqrt(energy),azimuth:energy ? lateral/energy:0,
      speed:energy ? speed/energy:0,shift:energy ? frequency/energy:1,motor,level,pan,pitch};
  }
}

type Wash=(target:AudioNode,offset:number,q:number)=>(frequency:number,level:number)=>void;
export function aileronSound(ctx:BaseAudioContext,direct:AudioNode,wall:AudioNode,wash:Wash){
  const harmonics=Float32Array.of(0,.29,.44,1,.31,.14,.22,.076);
  const wave=ctx.createPeriodicWave(new Float32Array(harmonics.length),harmonics);
  const banks=[-1,1].map(side=>{
    const motion=new AileronFlow(side);
    const valves=ctx.createStereoPanner(),pump=ctx.createStereoPanner();
    for(const node of [valves,pump]){node.connect(direct);node.connect(wall);}
    const offset=side<0 ? .48:3.14;
    const line=wash(valves,offset,7),oil=wash(valves,offset+.79,1.4),caseNoise=wash(pump,offset+1.31,3);
    function start(pitch:number){
      const shaft=ctx.createOscillator(),volume=ctx.createGain();
      shaft.setPeriodicWave(wave);shaft.frequency.value=87*pitch;
      volume.gain.value=0;
      shaft.connect(volume).connect(pump);
      shaft.onended=()=>volume.disconnect();
      shaft.start();
      return {shaft,volume};
    }
    let motor:ReturnType<typeof start>|undefined;
    function drive(f?:ReturnType<AileronFlow["sample"]>){
      const now=ctx.currentTime,v=f?.speed??0;
      if(f?.oil)valves.pan.setTargetAtTime(f.azimuth,now,.025);
      line((253+193*v)*(f?.shift??1),.68*(f?.oil??0));
      oil((794+970*v)*(f?.shift??1),.134*(f?.oil??0));
      if(f?.motor){
        pump.pan.setTargetAtTime(f.pan,now,.028);
        const {shaft,volume}=motor??=start(f.pitch);
        const hz=(82+138*f.motor)*f.pitch;
        shaft.frequency.setTargetAtTime(hz,now,.056);
        volume.gain.setTargetAtTime(.056*f.level,now,.032);
        caseNoise(3.7*hz,.206*f.level);
      }else if(motor){
        const {shaft,volume}=motor;
        volume.gain.setTargetAtTime(0,now,.034);
        shaft.frequency.setTargetAtTime(74,now,.064);
        shaft.stop(now+.25);motor=undefined;
        caseNoise(420,0);
      }
    }
    return {motion,drive};
  });
  return {
    update(s:Actuators,flaps:number,dt:number,eye?:EngineEar,sound?:number){
      for(const b of banks)b.drive(b.motion.sample(s,flaps,dt,eye,sound));
    },
    release(){for(const b of banks){b.motion.reset();b.drive();}}
  };
}
