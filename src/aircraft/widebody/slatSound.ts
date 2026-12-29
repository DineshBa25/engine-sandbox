import type {Circuit} from "./circuit";
import {soundField,type EngineEar} from "./engineSound";
import {rackCentre,railStations,slatAngle,slatPivot,slatSlot,trackRadius} from "./slats";
import {WingBend} from "./wingPlan";

const tracks=railStations.map(z=>{
  const [x,y]=slatPivot(z);
  return {x,y,radius:trackRadius(z),lip:slatSlot(z),frame:new WingBend(z)};
});
const spanWeight=tracks.reduce((sum,p)=>sum+p.radius,0);

// Centre each source on the exposed part of its curved rack. Combine
// incoherent sources by energy to keep one stereo image per wing.
export function slatField(side:number,tip:number,extension:number,eye?:EngineEar,sound?:number,twist=0,bend=0){
  const angle=rackCentre-.5*slatAngle*extension,c=Math.cos(angle),s=Math.sin(angle);
  let energy=0,lateral=0,frequency=0,throat=0,area=0;
  for(const p of tracks){
    const {x,y,z}=p.frame.set(tip,twist,bend).point(p.x+p.radius*s,p.y+p.radius*c);
    const field=eye && soundField(x,y,side*z,eye,false,sound);
    const weight=p.radius*(field?.gain??1)**2;
    // Subtract the closed seam. The sound of each slat follows its
    // local opening, even with a stationary drive or a reversing lever.
    const gap=Math.max(0,p.lip.gap(extension)-p.lip.closed);
    const local=weight*gap/(p.lip.full-p.lip.closed);
    area+=local;
    throat+=local*gap;
    energy+=weight;
    lateral+=weight*(field?.pan??side*.62);
    frequency+=weight*(field?.pitch??1);
  }
  return {level:Math.sqrt(energy/spanWeight),pan:lateral/energy,pitch:frequency/energy,
    opening:area/energy,width:area ? throat/area:0};
}

type Wash=(target:AudioNode,offset:number,q:number,period?:number)=>(frequency:number,level:number)=>void;
// The rack and pinion excite several orders of the shaft. Resolve
// the attack as the teeth take up the load and the short run-down.
function pinion(ctx:BaseAudioContext,out:AudioNode,side:number){
  const partials=Float32Array.of(0,.29,.48,1,.12,.24,.17,.05,.094);
  const wave=ctx.createPeriodicWave(new Float32Array(partials.length),partials);
  function start(){
    const shaft=ctx.createOscillator(),volume=ctx.createGain();
    shaft.setPeriodicWave(wave);
    shaft.frequency.value=108;
    volume.gain.value=0;
    shaft.connect(volume).connect(out);
    shaft.start();
    return {shaft,volume};
  }
  let motor:ReturnType<typeof start>|undefined;
  return (velocity:number,level=0,extension=0,pitch=1)=>{
    if(!velocity && !motor)return;
    const {shaft,volume}=motor??=start();
    const now=ctx.currentTime;
    if(!velocity){
      shaft.frequency.setTargetAtTime(103,now,.061);
      volume.gain.setTargetAtTime(0,now,.039);
      shaft.stop(now+.32);motor=undefined;
      return;
    }
    const ripple=1+.0026*Math.sin(187*extension+side)+.0041*Math.sin(57*extension-side);
    const hz=.84*(111+114*Math.abs(velocity))*(velocity<0 ? .94:1);
    shaft.frequency.setTargetAtTime(hz*pitch*ripple,now,.046);
    volume.gain.setTargetAtTime(.044*level,now,.081);
  };
}

// Separate track and slot contributions (DLR, INTONE). The bands and
// balance are estimates. Only the translating panels open a slot.
export function slatSound(ctx:BaseAudioContext,direct:AudioNode,wall:AudioNode,transmission:AudioNode,
  wash:Wash,packets:(side:number)=>(t:number)=>number){
  const banks=[-1,1].map(side=>{
    const pan=ctx.createStereoPanner(),drive=ctx.createStereoPanner();
    pan.connect(direct);pan.connect(wall);drive.connect(transmission);
    const offset=side<0 ? .14:2.74;
    const edge=wash(pan,offset,.87,side<0 ? 5.84:5.39);
    const track=wash(pan,offset+.73,1.34,side<0 ? 5.31:5.93);
    const cove=wash(pan,offset+1.86,1.13,side<0 ? 5.67:5.15);
    const roller=wash(drive,offset+1.38,2.14),mesh=pinion(ctx,drive,side);
    const still=()=>{edge(1580,0);cove(310,0);track(510,0);};
    return {side,pan,drive,edge,cove,track,roller,mesh,still,turbulence:packets(side)};
  });
  let rolling=false,flowing=false;
  function quiet(){
    for(const b of banks){
      if(rolling){b.roller(310,0);b.mesh(0);}
      if(flowing)b.still();
    }
    rolling=flowing=false;
  }
  return {release:quiet,
    update(s:Circuit,velocity:number,flow:number,deck:boolean,eye?:EngineEar,sound?:number){
      const extension=s.slats,time=s.elapsed;
      // Airflow persists after the motor stops. Fifth-power intensity
      // scaling translates to an exponent of 2.5 for pressure.
      const air=extension ? flow**2.5:0;
      const v=Math.abs(velocity);
      if(!v && !air){if(rolling || flowing)quiet();return;}
      for(const b of banks){
        const {side}=b;
        const {level,pan,pitch,opening,width}=slatField(side,s.controls.tip(side),extension,eye,sound,s.controls.twist(side),s.controls.outerBend(side));
        if(air){
          b.pan.pan.setTargetAtTime(pan,ctx.currentTime,.047);
          const pressure=level*air,eddy=b.turbulence;
          const ripple=1+.29*eddy(5.7*time+231)+.17*eddy(15.1*time+1760);
          // DLR FB 2021-23: low shear-layer roar and a higher
          // trailing-edge wash. Broader openings lower the shear
          // frequency. Track exposure follows arc length instead.
          const wind=flow*pitch;
          const band=(184+53/(.08+width))*wind;
          b.cove(band,.96*Math.sqrt(305/band)*pressure*opening*ripple);
          b.edge(2240*wind,.135*pressure*opening*(1+.2*eddy(13*time+390)));
          b.track((185+394*flow)*pitch,.5*pressure*extension**1.5*(1+.26*eddy(8.4*time+712)));
        }else if(flowing)b.still();
        if(v){
          b.drive.pan.setTargetAtTime(pan*(deck ? .54:1),ctx.currentTime,.038);
          // Small variations follow the same portion of rail in either
          // direction. The central power unit supplies the steady note.
          const contact=1+.12*Math.sin(105*extension+side)+.077*Math.sin(189*extension-side);
          const weight=level*contact*Math.sqrt(v)*(deck ? .45:1);
          b.roller((251+192*v+49*velocity)*pitch,.181*weight);
          b.mesh(velocity,weight,extension,pitch);
        }else if(rolling){b.roller(310,0);b.mesh(0);}
      }
      rolling=!!v;flowing=!!air;
    }
  };
}
