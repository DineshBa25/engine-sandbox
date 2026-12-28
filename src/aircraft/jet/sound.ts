import {rainSound} from "./rainSound";
import {wiperSound} from "../../city/weather/wiperSound";
import type {Windshield} from "./windshield";
import type {Cab} from "./causeway";
import {clamp,fanBlades,rpm} from "./engines";
import {liftSound} from "./liftSound";
import type {Jet} from "./flight";
import type {Pose} from "../../city/plan";

export type Listener=Pick<Pose,"x"|"height"|"z"|"heading">;
export type Perspective="outside"|"pilot"|"front"|"aft"|"ground"|"workshop";

// Direction from the observer to the source. Only fixed/ground listeners
// get Doppler: an orbit camera travels with the aircraft.
export function propagation(s:Jet,eye:Listener,movingPast:boolean){
  const x=s.x-eye.x,z=s.z-eye.z,y=s.height+2-eye.height;
  const range=Math.max(1,Math.hypot(x,y,z));
  const front=(x*Math.cos(s.heading)+z*Math.sin(s.heading))/range;
  const approach=front*Math.sqrt(Math.max(0,s.speed*s.speed-s.climb*s.climb))-y*s.climb/range;
  const pan=(Math.sin(eye.heading)*x-Math.cos(eye.heading)*z)/range;
  return {front,range,pan,doppler:movingPast ? 341/(341-clamp(approach,-180,155)):1,
    level:movingPast ? clamp((1-range/2600)*126/(range+60),0,1.18):1};
}

export function jetSound(ctx:BaseAudioContext,dest:AudioNode){
  const master=ctx.createGain(),colour=ctx.createBiquadFilter(),limit=ctx.createDynamicsCompressor();
  master.gain.value=0;
  colour.type="lowpass";colour.Q.value=-3;
  limit.threshold.value=-12;limit.ratio.value=5;limit.attack.value=.004;limit.release.value=.17;
  colour.connect(limit).connect(master).connect(dest);
  const samples=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
  const data=samples.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const set=(p:AudioParam,v:number,tau=.05)=>p.setTargetAtTime(v,ctx.currentTime,tau);
  function layer(out:AudioNode,kind:OscillatorType|"noise",q=1){
    const gain=ctx.createGain();
    gain.gain.value=0;
    gain.connect(out);
    let freq:AudioParam;
    if(kind==="noise"){
      const wash=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      wash.buffer=samples;wash.loop=true;
      filter.type="bandpass";filter.Q.value=q;
      wash.connect(filter).connect(gain);
      wash.start(0,Math.random()*2);
      freq=filter.frequency;
    }else{
      const osc=ctx.createOscillator();osc.type=kind;
      osc.connect(gain);osc.start();
      freq=osc.frequency;
    }
    return (hz:number,level:number,tau=.061)=>{
      set(freq,Math.max(9,hz),.034);set(gain.gain,level,tau);
    };
  }
  const engines=[-1,1].map((side,i)=>{
    const stereo=ctx.createStereoPanner();
    stereo.connect(colour);
    const shaft=layer(stereo,"sine"),buzz=layer(stereo,"sawtooth"),
      fan=layer(stereo,"sine"),core=layer(stereo,"triangle"),whistle=layer(stereo,"sine"),
      jet=layer(stereo,"noise",.63),rush=layer(stereo,"noise",.77),turbine=layer(stereo,"noise",3.5),
      bypass=layer(stereo,"noise",.56);
    return (s:Jet,p:ReturnType<typeof propagation>,inside:boolean,pan:number,focus:boolean)=>{
      const e=s.engines[i],n=e.n1/100,h=e.n2/100;
      const shift=p.doppler*(1+side*.0024);
      const hz=n*rpm.fan/60*shift,hi=h*rpm.core/60*shift;
      const intake=.68+.32*p.front,tail=.73-.27*p.front;
      const drive=n*n,reverse=n*e.reverse;
      const power=focus && i ? 0:1;
      const centre=focus ? 0:inside ? p.pan*.28:p.pan;
      set(stereo.pan,clamp(centre+side*(inside ? .34:Math.min(.48,5.72/p.range))*Math.cos(pan),-.99,.99));
      shaft(hz,.078*n*power);
      buzz(hz*2,.054*clamp((n-.66)*3)*intake*power);
      fan(hz*fanBlades,(.015+.012*(1-n))*Math.min(1,n*4)*intake*power);
      core(hi*2,.029*h*power);
      whistle(hi*8.5,.009*h*intake*power);
      jet(shift*(56+64*n),(.14*n+1.24*drive+.66*reverse)*power*tail);
      rush(shift*(308+367*n),(.11*n+.273*drive+.42*reverse)*power*tail);
      turbine(hi*7.2,.083*h*power);
      bypass(shift*(1510+n*2400),(.147*n+.115*reverse)*power*intake);
    };
  });
  const wind=layer(colour,"noise",.51),air=layer(colour,"noise",.77),rain=layer(colour,"noise",.51);
  const tire=layer(colour,"noise",.64),hit=layer(colour,"noise",.88),chirp=layer(colour,"noise",6.8);
  const pump=layer(colour,"triangle"),gear=layer(colour,"noise",.88),alarm=layer(colour,"square");
  const lift=liftSound(ctx,colour,samples);
  function bell(f:number,delay:number){
    const env=ctx.createGain(),o=ctx.createOscillator(),at=ctx.currentTime+delay;
    o.frequency.value=f;env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(.078,at+.009);
    env.gain.exponentialRampToValueAtTime(.0001,at+1.41);
    o.connect(env).connect(colour);o.start(at);o.stop(at+1.42);
  }
  // The landside hybrid coasts electrically. Estimate the four-cylinder
  // firing frequency from power demand, independent of motor/wheel speed.
  // Reuse dormant tyre, wind, rain and hydraulic channels after shutdown.
  function hybrid(){
    const fundamental=layer(colour,"sine"),intake=layer(colour,"triangle");
    const motor=layer(colour,"sine");
    return (ride?:Cab)=>{
      const v=ride?.speed??0,acc=ride?.accel??0;
      const grade=ride ? Math.sin(ride.pose.pitch):0;
      const load=clamp((acc+9.81*grade+.15+.00032*v*v)*v/36);
      const running=clamp((load-.13)*7+clamp((v-13)/5)*clamp((acc+.17)*9));
      const firing=(1140+2820*load+18*v)/30;
      fundamental(firing,running*(.034+.054*load),.143);
      intake(firing*2,running*(.013+.032*load),.12);
      motor(147+34*v,clamp(v/3)*(.003+.007*clamp(Math.abs(acc)/2)));
    };
  }
  let traction:ReturnType<typeof hybrid>|undefined;
  let previous:Jet|undefined;
  let impacts:ReturnType<typeof rainSound>|undefined;
  const sweeps:Array<ReturnType<typeof wiperSound>|undefined>=[];
  function blades(motors?:Windshield["motors"]){
    for(let i=0;i<2;i++){
      const drive=motors?.[i];
      if(drive?.cpm)sweeps[i]??=wiperSound(ctx,colour,i ? "firstOfficer":"captain");
      sweeps[i]?.(drive,true);
    }
  }
  function update(s:Jet,eye:Listener,mode:Perspective,volume=1,wet=0,ride?:Cab,motors?:Windshield["motors"]){
    if(ride)traction??=hybrid();
    traction?.(ride);
    const p=propagation(s,eye,mode==="ground");
    const pilot=mode==="pilot",inside=pilot || mode==="aft" || mode==="front";
    const cabin=mode==="aft" || mode==="front";
    const remote=mode==="ground";
    const roll=s.height>0 ? 0:clamp(s.mainSpin.speed/74);
    const speed=clamp(s.ias/225);
    const touch=clamp(s.touchdown/345)*Math.exp(-Math.max(0,s.elapsed-s.landingTime)*6);
    const moving=s.gear>0 && s.gear<1;
    const aft=mode==="aft";
    if(pilot && !ride && wet>0)impacts??=rainSound(ctx,colour);
    impacts?.(pilot && !ride ? wet:0,speed);
    if(previous!==s)blades();
    blades(pilot && !ride ? motors:undefined);
    if(ride || remote || mode==="workshop")lift.reset();
    else lift.update(s,eye,mode);
    if(ride){
      const v=clamp(ride.speed/23);
      set(master.gain,volume*(ride.inside ? .72:.94),.039);
      set(colour.frequency,ride.inside ? 1210:10500);
      tire(118+81*v,v*(.39+.09*Math.sin(ride.d*.38)+.042*Math.sin(ride.d*2.16)));
      wind(303+492*v,.11*v*v);
      air(1210,v*(.034+.066*wet));
      rain(1940,.044*wet);
      return;
    }
    set(master.gain,volume*p.level*(pilot ? .56:inside ? .8:remote ? 1.48:.96),.039);
    set(colour.frequency,inside ? pilot ? 1480:aft ? 710:960:remote ? 12500/(1+p.range*.006):15000);
    for(const engine of engines)engine(s,p,inside,eye.heading-s.heading,mode==="workshop");
    // Slot and side-edge noise persists when the drive stops. The
    // contribution builds with airspeed, including for a flyby observer.
    const exposed=.55*s.flapAngle/40+.45*s.leading/2;
    const flow=exposed*speed**2*(pilot ? .28:aft ? .84:cabin ? .53:1);
    wind(320+790*speed,(remote ? 0:.134*speed**2)*(pilot ? 2.5:1)+.33*flow);
    air((1330-470*exposed*clamp(2*speed))*p.doppler,(cabin ? .102:pilot ? .048:0)+.64*flow);
    rain(3200,remote ? 0:(pilot ? .045:.069)*wet);
    tire(74+40*roll,.83*roll*(.79+.21*Math.sin((s.groundRoll+s.mainSpin.offset)*.449)));
    // Separate vertical impact from longitudinal scrub. The nose touches
    // later and sounds closer to the pilots. Wet rubber takes longer to
    // spin up, with less of the high, dry squeal.
    const main=clamp(s.mainSpin.slip/65),nose=clamp(s.noseSpin.slip/65);
    const scrub=main*(pilot ? .58:1)+nose*(pilot ? .83:aft ? .23:.46);
    hit(64,touch*2.8+nose*(pilot ? 1.84:.64),.021);
    chirp((main>=nose ? 1580:1850)-704*Math.max(main,nose)-182*wet,
      .86*scrub*(1-.72*wet),.012);
    pump(173,inside && moving ? .029:0);
    gear(130,(moving ? .308:0)+.265*speed*s.gear);
    alarm(s.warning ? 133:843,pilot && (s.warning || s.overspeed) && s.elapsed%.38<.21 ? .038:0);
    if(previous!==s && cabin && s.start!=="hangar"){bell(659,0);bell(494,.32);}
    previous=s;
  }
  return {update,quiet:()=>{blades();impacts?.(0,0);lift.reset();set(master.gain,0,.026);}};
}
