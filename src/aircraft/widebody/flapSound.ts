import {liftDrive} from "../liftDrive";
import {soundField,type EngineEar} from "./engineSound";
import {flapRate,fullFlap} from "./highLift";
import {flapSlot} from "./flapProfile";
import {driveGeometry,rollerHeight,rollerStations,wheelTurn} from "./flapLinkage";
import {driveStation,flapEdge,flapHinge,flapSpans,flapTracks,fowler,initialStrokeRate,outerFlap,section,skin,spoilerPanels,trackDrop,travelScale,WingBend} from "./wingPlan";
import type {Actuators} from "./actuators";

const centre=(rollerStations[0]+rollerStations[1])*.5;
const supports=flapTracks.map(([z])=>{
  const rib=section(z),[x,y]=skin(rib,flapHinge,1,0);
  return {x:x+centre*rib[4],y:y+rollerHeight(centre)*rib[4],run:travelScale(z),frame:new WingBend(z)};
});
const rib=section(-driveStation),output=driveGeometry(rib);
const defaultEar:EngineEar={x:35,y:6,z:0,rightX:0,rightZ:1};

// NASA 19970022599. The dominant frequency falls along the side edge.
// Resolve the turbulent forward region and the larger, slower vortex
// aft separately. The relative levels and spoiler shielding are estimates.
const endFrame=new WingBend(outerFlap);
const maxSin=Math.sin(fullFlap*Math.PI/180);
export function edgeField(side:number,s:Actuators,f:number,eye?:EngineEar,sound?:number){
  const {hx,hy,x,y}=flapEdge(f);
  const tip=s.tip(side);
  endFrame.set(tip);
  const field=(u:number)=>{
    const p=endFrame.point(hx+(x-hx)*u,hy+(y-hy)*u);
    return soundField(p.x,p.y,p.z*side,eye??defaultEar,false,sound);
  };
  const load=Math.max(0,Math.min(1,(tip-.65)/1.45));
  const projected=Math.sin(f*fullFlap*Math.PI/180)/maxSin;
  const level=projected*(.56+.44*load)*(1-.78*s.spoiler(side,6));
  return {front:field(.08),aft:field(.87),level};
}

// Sample the lip between the two drives on each leaf. The local
// section rotates with the wing, so bending changes the distance and
// direction heard by the passenger without stretching the opening.
const slots=flapSpans.map(([a,b],i)=>{
  const z=(flapTracks[i*2][0]+flapTracks[i*2+1][0])*.5;
  const spoiler=spoilerPanels.find(p=>p.a<=z && z<=p.b)!.index;
  return {lip:flapSlot(section(z)),frame:new WingBend(z),span:b-a,spoiler};
});
const fullSlotArea=slots.reduce((sum,{span,lip})=>sum+span*(lip.full-lip.closed),0);

// NASA 19970022599 separates main element / flap interaction and side
// edge sources. Combine the three slots by energy into one broadband
// voice on each wing. The screening by the upstream spoiler is estimated.
export function slotField(side:number,s:Actuators,f:number,eye?:EngineEar,sound?:number){
  let energy=0,lateral=0,width=0,pitch=0;
  const tip=s.tip(side);
  for(const {lip,frame,span,spoiler} of slots){
    const gap=Math.max(0,lip.gap(f)-lip.closed);
    if(!gap)continue;
    const p=frame.set(tip).point(lip.x,lip.y);
    const field=soundField(p.x,p.y,p.z*side,eye??defaultEar,false,sound);
    const weight=gap*span*(field.gain*(1-.82*s.spoiler(side,spoiler)))**2;
    energy+=weight;
    lateral+=weight*field.pan;
    pitch+=weight*field.pitch;
    width+=weight*gap;
  }
  if(!energy)return {level:0,pan:0,pitch:1,width:0};
  return {level:Math.sqrt(energy/fullSlotArea),pan:lateral/energy,pitch:pitch/energy,width:width/energy};
}

// A common drive moves the six supports on each side. Use the crank
// at station 4 as a proxy for its speed, independently of tread speed.
// The output arm slows near mid-travel and speeds up again near FULL.
export function flapMotion(from:number,to:number,dt:number){
  const start=from/fullFlap,end=to/fullFlap,stroke=fowler(end);
  const step=dt*flapRate/fullFlap;
  output.position(start);
  const angle=output.lever.angle;
  output.position(end);
  const rate=dt>0 ? Math.abs(output.lever.angle-angle)/dt:0;
  const shaft=rate/(.057+rate);
  const roll=step>0 ? Math.min(1,Math.abs(stroke-fowler(start))/(step*initialStrokeRate)):0;
  const wheel=wheelTurn(output.carriage.x,rib[4]);
  // Travel of the common drive before the nonlinear crank and rail.
  const speed=step>0 ? Math.min(1,Math.abs(end-start)/step):0;
  return {stroke,wheel,roll,shaft,speed,sign:dt>0 ? Math.sign(to-from):0};
}

// Position the sound halfway between the axles. Preserve the energy,
// direction and Doppler shift of all six supports in one voice per wing.
export function flapField(side:number,tip:number,stroke:number,eye?:EngineEar,sound?:number){
  let energy=0,lateral=0,frequency=0;
  for(const p of supports){
    const travel=stroke*p.run;
    const {x,y,z}=p.frame.set(tip).point(p.x+travel,p.y-trackDrop*travel);
    const field=soundField(x,y,z*side,eye??defaultEar,false,sound);
    const weight=p.run*p.run/(24+field.range*field.range);
    energy+=weight;
    lateral+=weight*(eye ? field.pan:side*.5);
    frequency+=weight*field.pitch;
  }
  return {pan:lateral/energy,level:4*Math.sqrt(energy),pitch:frequency/energy};
}

export function flapSound(ctx:BaseAudioContext,out:AudioNode,noise:AudioBuffer){
  const drive=liftDrive(ctx,out,noise,false,(speed:number,eye:EngineEar|undefined,deck:boolean,sound?:number)=>{
    const field=soundField(37,4.2,0,eye??defaultEar,false,sound);
    return {pan:field.pan*(deck ? .4:.9),level:(deck ? .42:.95)*11/(8+field.range),pitch:field.pitch*(.52+.48*speed)};
  },{pitch:1.06,noiseLevel:.32,toneLevel:1.38,runup:.056});
  const tune=(param:AudioParam,v:number,t=.052)=>param.setTargetAtTime(v,ctx.currentTime,t);
  let partials:PeriodicWave|undefined;
  function carriage(side:number,sign:number){
    const source=ctx.createBufferSource(),pan=ctx.createStereoPanner(),volume=ctx.createGain();
    source.buffer=noise;source.loop=true;
    volume.gain.value=0;
    volume.connect(pan).connect(out);
    function band(hz:number,q:number,mix:number){
      const filter=ctx.createBiquadFilter(),gain=ctx.createGain();
      gain.gain.value=mix;
      filter.type="bandpass";filter.Q.value=q;filter.frequency.value=hz;
      source.connect(filter).connect(gain).connect(volume);
      return filter.frequency;
    }
    // Take up the clearance once per change of load. Feed the same
    // local structure with a short impulse while the motor runs down.
    function takeUp(seat:boolean){
      const now=ctx.currentTime,impact=ctx.createGain(),tap=ctx.createBufferSource();
      tap.buffer=noise;
      tap.start(now,(now+(side>0 ? 1.54:2.27))%(noise.duration-.32),.31);
      impact.gain.value=0;
      impact.gain.linearRampToValueAtTime(seat ? 3.3:2.72,now+.017);
      impact.gain.exponentialRampToValueAtTime(.0001,now+.29);
      impact.connect(volume);
      for(const hz of [seat ? 128:169,seat ? 385:613]){
        const f=ctx.createBiquadFilter();
        f.type="bandpass";f.frequency.value=hz;f.Q.value=hz>300 ? 3.8:1.92;
        tap.connect(f).connect(impact);
      }
    }
    takeUp(false);
    const structure=band(107,2.4,.51),rollers=band(390,3.1,.16),reduction=band(203,17,.74);
    // Rounded gear orders, with sidebands from the turning carrier.
    // Ratios and resonances are listening estimates, not measured teeth.
    if(!partials){
      const amps=Float32Array.of(0,.85,.63,.44,.24,.8,.13,.18,.135,.063,.096);
      partials=ctx.createPeriodicWave(new Float32Array(amps.length),amps);
    }
    const mesh=ctx.createOscillator(),coupling=ctx.createGain();
    const ripple=ctx.createOscillator(),depth=ctx.createGain();
    mesh.setPeriodicWave(partials);
    mesh.frequency.value=41;coupling.gain.value=0;
    ripple.frequency.value=3.2;depth.gain.value=.019;
    ripple.connect(depth).connect(coupling.gain);
    mesh.connect(coupling).connect(volume);
    mesh.start();ripple.start();
    source.start(ctx.currentTime,(ctx.currentTime+(side>0 ? .73:3.59))%noise.duration);
    return {
      sign,
      run(m:ReturnType<typeof flapMotion>,tip:number,deck:boolean,eye?:EngineEar,sound?:number){
        const field=flapField(side,tip,m.stroke,eye,sound);
        const texture=1+.085*Math.sin(11*m.wheel+side)+.055*Math.sin(7*m.wheel-side);
        const ratio=(sign>0 ? 1:.956)*field.pitch;
        // Let the reduction note fall with the shaft as the brake
        // takes hold. The structure still resonates at low speed.
        const rate=(49+64*m.shaft)*ratio*(.56+.44*m.speed);
        tune(source.playbackRate,(.51+.68*m.roll)*(1+side*.009));
        tune(structure,(82+95*m.roll)*field.pitch);
        tune(rollers,(289+671*m.roll+45*sign)*field.pitch);
        tune(reduction,rate*3.11,.052);
        tune(mesh.frequency,rate,.048);
        tune(mesh.detune,5*Math.sin(3*m.wheel+side)+side*2.3);
        tune(ripple.frequency,(2.7+6.8*m.shaft)*ratio,.098);
        tune(coupling.gain,(deck ? .138:.148)*(.82+.48*m.shaft),.072);
        tune(pan.pan,field.pan*(deck ? .52:1));
        tune(volume.gain,field.level*texture*(.34+.64*Math.sqrt(m.roll))*(deck ? .59:1),.026);
      },
      stop(seat:boolean){
        if(seat)takeUp(true);
        tune(mesh.frequency,37,.066);
        tune(volume.gain,0,.036);
        for(const n of [source,mesh,ripple])n.stop(ctx.currentTime+.28);
      }
    };
  }
  let port:ReturnType<typeof carriage>|undefined,starboard:typeof port;
  function stop(seat=false){
    port?.stop(seat);starboard?.stop(seat);
    port=starboard=undefined;
  }
  return {
    move(from:number,to:number,dt:number,controls:Actuators,eye:EngineEar|undefined,deck:boolean,sound?:number){
      if(from===to && !port)return;
      const m=flapMotion(from,to,dt);
      drive.move(m.sign,m.shaft,m.speed,eye,deck,sound);
      if(port && m.sign!==port.sign)stop(!m.sign);
      if(!m.sign)return;
      port??=carriage(1,m.sign);starboard??=carriage(-1,m.sign);
      port.run(m,controls.tip(1),deck,eye,sound);
      starboard.run(m,controls.tip(-1),deck,eye,sound);
    },
    release(){drive.release();stop();}
  };
}
