import {liftDrive} from "../liftDrive";
import {slatRate} from "./highLift";
import {slatSound} from "./slatSound";
import {edgeField,flapSound,slotField} from "./flapSound";
import {gearSound} from "./gearSound";
import {touchdownSound} from "./touchdownSound";
import {hydraulicSound,spoilerWake} from "./spoilerSound";
import {aileronEdges,aileronSound} from "./aileronSound";
import {tailSound} from "./tailSound";
import {selectorSound} from "./selectorSound";
import {landingVoice} from "./heightCalls";
import {WingBend} from "./wingPlan";
import {bladesPerFan,combinationTones,fanHz,fanRestAngles,flightInlet,groundIngestion,inboard,ingestionPulse,
  inletTones,lastStageBlades,outletTones,speedOfSound,tipMach,turbineTones} from "./fan";
import {fanLoad,hpHz,ipHz} from "./core";
import {pumpLevel,pumpSpeed} from "./hydraulics";
import {sleeveRate} from "./reverseDrive";
import {engineField,engineFlow,intakeFlow,mixingNoise,reversePressure,soundField,type EngineEar as Eye} from "./engineSound";
import {EngineSample,WheelSample} from "./soundHistory";
import {sprayLevel} from "./tireWake";
import {cabinTransmission,interiorSound} from "./cabinSound";
import {groundSound} from "../jet/groundSound";
import {bodyGear,engines,length,noseGear,trucks} from "./dimensions";
import type {Circuit} from "./circuit";

type Listener={x:number;y:number;z:number;yaw:number};

// Four separate fan orders and broadly filtered fan and jet noise. Frequencies
// and balance are estimates. No recorded engine or ambient samples are used.
export function widebodySound(ctx:BaseAudioContext,out:AudioNode,speech?:string|AudioBuffer){
  const volume=ctx.createGain(),compress=ctx.createDynamicsCompressor();
  volume.gain.value=0;
  compress.threshold.value=-12;
  compress.attack.value=.006;
  compress.ratio.value=4;
  // Leave the normal mix linear. A very close exterior camera can sum a
  // fan transient and a spoiler pulse before the compressor has reacted.
  const guard=ctx.createWaveShaper();
  const curve=new Float32Array(2049);
  for(let i=0;i<curve.length;i++){
    const x=i/1024-1;
    curve[i]=Math.abs(x)<=.64 ? x:Math.sign(x)*(.64+.31*Math.tanh((Math.abs(x)-.64)/.31));
  }
  guard.curve=curve;
  compress.connect(volume).connect(guard).connect(out);
  const announce=speech ? landingVoice(ctx,compress,speech):undefined;
  // Once scheduled, a target keeps converging. Idle and switched-off
  // engines do not need to enqueue the same ramps every frame.
  const targets=new WeakMap<AudioParam,number>();
  function set(a:AudioParam,value:number,time=.064){
    if(targets.get(a)===value)return;
    targets.set(a,value);
    a.setTargetAtTime(value,ctx.currentTime,time);
  }
  const noise=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  // Gear, starters and other intermittent sounds spend most of the
  // flight silent. Only run their filters while audible. Keep the loop
  // phase tied to the audio clock, even after a stop and restart.
  const epoch=ctx.currentTime;
  function wash(to:AudioNode,offset:number,q:number,period=6,bank?:AudioScheduledSourceNode[]){
    const length=Math.floor(period*ctx.sampleRate)/ctx.sampleRate;
    function begin(f:number){
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),depth=ctx.createGain();
      filter.type="bandpass";filter.Q.value=q;filter.frequency.value=f;
      source.buffer=noise;source.loop=true;source.loopEnd=length;
      depth.gain.value=0;
      source.connect(filter).connect(depth).connect(to);
      source.onended=()=>depth.disconnect();
      const now=ctx.currentTime;
      source.start(now,(offset+now-epoch)%length);
      return {source,filter,depth};
    }
    // The cabin and APU already manage their sources as a group.
    let voice=bank ? begin(350):undefined;
    if(voice)bank!.push(voice.source);
    return (f:number,d:number)=>{
      if(!voice && !d)return;
      voice??=begin(f);
      set(voice.filter.frequency,f);
      set(voice.depth.gain,d);
      if(!d && !bank){
        voice.source.stop(ctx.currentTime+.5);
        voice=undefined;
      }
    };
  }
  let generation=0,aircraft:Circuit["controls"]|undefined;
  function whine(to:AudioNode,wave?:PeriodicWave,bank?:AudioScheduledSourceNode[],minimum=12){
    const rotor=ctx.createOscillator(),tone=ctx.createGain();
    if(wave)rotor.setPeriodicWave(wave);
    tone.gain.value=0;
    rotor.connect(tone).connect(to);
    bank?.push(rotor);
    rotor.start();
    let started=-1;
    return (hz:number,gain:number)=>{
      const frequency=Math.max(minimum,hz);
      // Starting at Web Audio's default 440 Hz and sliding to the
      // shaft speed briefly sweeps the vane orders through the mix.
      if(started!==generation){
        started=generation;
        rotor.frequency.setValueAtTime(frequency,ctx.currentTime);
        targets.set(rotor.frequency,frequency);
      }else set(rotor.frequency,frequency);
      set(tone.gain,gain);
    };
  }
  // A fan's blade-passing tone is distinct from the shaft orders that
  // become audible as the tips go transonic. Spread the energy across
  // several orders to avoid a pure sine sweep under power.
  const blades=ctx.createPeriodicWave(new Float32Array(5),Float32Array.of(0,1,.31,.097,.056));
  const direct=ctx.createGain(),cabin=ctx.createGain(),wall=ctx.createBiquadFilter();
  wall.type="lowpass";wall.frequency.value=465;wall.Q.value=-3;
  direct.connect(compress);wall.connect(cabin).connect(compress);
  cabin.gain.value=0;
  // First lateral reflection across the passenger cabin. Swap the
  // stereo channels on the return path, leaving the direct pan intact.
  const bounce=ctx.createDelay(.03),split=ctx.createChannelSplitter(2),across=ctx.createChannelMerger(2);
  const reflection=ctx.createGain();
  reflection.gain.value=0;
  wall.connect(bounce).connect(split);
  split.connect(across,0,1);split.connect(across,1,0);
  across.connect(reflection).connect(cabin);
  // Build the tail sources only while the APU is in use. The inlet
  // carries the electric starter, load compressor and door drive. Keep
  // exhaust energy and gas-generator orders at the muffler outlet.
  function auxiliary(){
    const bank:AudioScheduledSourceNode[]=[];
    const inlet=ctx.createStereoPanner(),pipe=ctx.createStereoPanner();
    for(const p of [inlet,pipe]){p.connect(direct);p.connect(wall);}
    const servo=whine(inlet,blades,bank),motor=wash(inlet,2.62,5,4.61,bank);
    const shaft=whine(inlet,blades,bank),compressor=wash(inlet,.73,21,5.22,bank);
    const intake=wash(inlet,3.3,.91,5.66,bank);
    const low=wash(pipe,1.8,1.31,5.83,bank),jet=wash(pipe,2.5,.83,5.17,bank);
    const turbine=wash(pipe,.82,38,4.93,bank),whistle=whine(pipe,blades,bank);
    return (s:Circuit,ear:Eye,cabin:boolean)=>{
      const {door,n1,n2,starter,lit,bleed}=s.apu;
      const front=soundField(67.69,9.59,-.94,ear,cabin);
      const back=soundField(length,8.54,0,ear,cabin);
      set(inlet.pan,front.pan);set(pipe.pan,back.pan);
      const t=s.elapsed,lp=n1*.01,hp=n2*.01;
      const air=front.gain*(.46+.145*front.front);
      const tail=back.gain*(.38-.161*back.front);
      const wobble=Math.sin(t*4.17)+.56*Math.sin(t*7.93);
      const flow=lp*(1+bleed*.64);
      const burn=lit ? Math.min(1,Math.max(0,(hp-.08)*3))+.27*bleed:0;
      const travel=Math.min(1,10*door,10*(1-door));
      const drive=front.pitch*(92+164*travel+6*Math.sin(door*71));
      servo(drive,air*.004*travel);
      motor(starter ? front.pitch*(237+hp*2620):drive*3.4,
        air*(starter ? .069+.17*hp:.062*travel));
      shaft(front.pitch*(387+.36*wobble)*lp,air*.021*flow);
      compressor(front.pitch*(139+lp*2180),air*.105*flow);
      intake(front.pitch*(201+lp*1023),air*.051*flow);
      low(back.pitch*(81+hp*70),tail*.37*burn*(1+.082*wobble));
      jet(back.pitch*(205+hp*435),tail*(.079*burn+.041*hp));
      turbine(back.pitch*(86+hp*1484),tail*.165*hp);
      whistle(back.pitch*(863+1.38*wobble)*hp,tail*.016*hp);
      if(!door && !lp && !hp){
        for(const source of bank)source.stop(ctx.currentTime+.4);
        apu=undefined;
      }
    };
  }
  let apu:ReturnType<typeof auxiliary>|undefined;
  // The sleeve motor runs during travel. Flow through the cascade
  // depends on actual fan speed and stays audible during spool-down.
  function reverser(i:number){
    const pan=ctx.createStereoPanner(),sample=new EngineSample();
    pan.connect(direct);pan.connect(wall);
    // Broad gearbox and screw noise under the motor order. The two
    // transient bands stop consuming audio work when the lock settles.
    const drive=whine(pan,blades);
    const screws=wash(pan,1.58*i,6.1,4.51+.25*i);
    const stop=wash(pan,.92*i,2.5,5.17+.24*i);
    const latch=wash(pan,2.01*i,1.84,4.83+.32*i);
    const rumble=wash(pan,.67+1.46*i,.93,5.92-.21*i);
    const washout=wash(pan,3.09-1.36*i,1.39,4.33+.34*i);
    const rush=wash(pan,1.94+1.71*i,1.04,5.56-.43*i);
    const passage=wash(pan,1.06+.91*i,18,4.82+.47*i);
    let sounding=false;
    return (s:Circuit,field:ReturnType<typeof soundField>)=>{
      const {reverse:open,time:t,n1,sleeveRate:rate,sleeveStrike:hit}=s.soundHistory.engine(s,i,field.delay,sample);
      if(!sounding && !open && !hit)return;
      sounding=!!(open || hit);
      const {gain,pitch}=field;
      set(pan.pan,field.pan);
      const rpm=Math.abs(rate)/sleeveRate;
      const order=360*rpm*pitch;
      drive(order,gain*.012*rpm**1.5);
      screws(195*pitch+order*3.6,gain*rpm*.164*(1+.14*Math.sin(open*164)));
      stop((143+7*i)*pitch,gain*.86*hit);
      latch((1392+46*i)*pitch,gain*.29*hit*hit);
      // Independent low roar and churning mid-band under the broad
      // vane hiss. Follow fan speed through the idle interlock and
      // spool-down even after the pilot has cancelled reverse.
      const flow=gain*reversePressure(n1,open,field.front);
      const spin=fanHz(n1);
      const pulse=.97+.14*Math.sin(19.6*t+1.2*i)+.096*Math.sin(t*(31.5-i)+Math.sin(t*4.2));
      const swirl=1+.21*Math.sin((7.34+.38*i)*t+2.31*i)+.12*Math.sin(12.74*t+1.63*i);
      rumble((49+2.17*spin)*pitch,flow*3.37*pulse);
      washout((93+5.31*spin)*pitch,flow*1.93*swirl);
      rush((276+22.6*spin)*pitch,flow*.57*(.42+.58*pulse));
      // Some of the aft fan field now leaves through the vanes.
      // Broaden it around blade passage as it mixes with the crossflow.
      passage(bladesPerFan*spin*pitch,gain*open*(n1/55)**2*.88*swirl);
    };
  }
  const layers=engines.map((engine,i)=>{
    const pan=ctx.createStereoPanner(),aft=ctx.createStereoPanner(),downstream=ctx.createStereoPanner();
    for(const source of [pan,aft,downstream]){source.connect(direct);source.connect(wall);}
    const {real,imag}=combinationTones(i);
    const buzz=ctx.createPeriodicWave(real,imag);
    const intakeOrders=inletTones(i),outlet=outletTones(i);
    const lp=turbineTones(i);
    const rearStage=whine(aft,ctx.createPeriodicWave(lp.real,lp.imag),undefined,1);
    const vane=whine(aft,ctx.createPeriodicWave(outlet.real,outlet.imag),undefined,1);
    const fan=whine(pan,ctx.createPeriodicWave(intakeOrders.real,intakeOrders.imag),undefined,1);
    const shaft=whine(pan,buzz),coreTone=whine(pan),ipTone=whine(pan);
    // One voice per gearbox for its two engine-driven pumps. Put the
    // sidebands one pump revolution either side of piston passage.
    const sine=new Float32Array(20),cosine=new Float32Array(20);
    for(const [n,a] of [[1,.09],[8,.15],[9,1],[10,.21],[18,.39],[19,.12]]){
      const phase=n*fanRestAngles[i];
      cosine[n]=a*Math.cos(phase);
      sine[n]=a*Math.sin(phase);
    }
    const pump=whine(pan,ctx.createPeriodicWave(cosine,sine),undefined,1);
    const line=wash(pan,1.18+1.3*i,15,4.57+.27*i);
    // Stagger the loop points across bands and engines. This keeps
    // their textures from repeating together without resampling.
    const period=4.61+.232*i;
    const intake=wash(pan,.57*i,.87,period+.096),core=wash(aft,2.89+.73*i,.9,period+.528);
    const exhaust=wash(aft,.43+.88*i,.63,period+.328),start=wash(pan,2.16+.51*i,1.56,period);
    const burner=wash(aft,1.37+.95*i,1.08,period+.608),turbine=wash(pan,.37+.71*i,32,period+.176);
    const bladeWash=wash(pan,1.24+i*1.33,5.5,period+.424);
    const tipWash=wash(pan,1.69+.924*i,1.13,period+.474);
    const discharge=wash(aft,.61+i*1.46,1.04,period+.259);
    const wake=wash(aft,.91+.99*i,9,period+.135);
    const bass=ctx.createBiquadFilter();
    bass.type="lowpass";bass.frequency.value=178;bass.Q.value=-3;
    bass.connect(downstream);
    const large=wash(bass,.41+1.261*i,.84,5.971-.193*i);
    const cascade=inboard(i) ? reverser(i):undefined;
    const fanSample=new EngineSample(),jetSample=new EngineSample(),mixSample=new EngineSample();
    const surge=(t:number)=>.95+.029*Math.sin(t*(2.47+i*.076))+.021*Math.sin(t*4.1+i*.7);
    // Interpolate aperiodic fluctuations from a different stretch of
    // the noise table on each engine. Avoid a metronomic exhaust pulse.
    const gust=(t:number)=>{
      const n=Math.floor(t),f=t-n,a=(n+i*41333)%samples.length;
      return samples[a]+(samples[(a+1)%samples.length]-samples[a])*f*f*(3-2*f);
    };
    return (s:Circuit,ear:Eye,inside:boolean)=>{
      const field=engineField(engine,s.controls.tip(engine.z),ear,inside,speedOfSound(s.height),s.controls.mounts[i].pitch,!!cascade);
      const {inlet,rear,fan:{gain:distance,front,pitch},jet:{pitch:jetPitch}}=field;
      // Flyby hears the inlet and nozzle at their own emission times.
      // All attached cameras use one current sample per engine.
      const state=s.soundHistory.engine(s,i,field.fan.delay,fanSample);
      const jet=field.jet.delay ? s.soundHistory.engine(s,i,field.jet.delay,jetSample):state;
      const power=state.n1/100,spin=fanHz(state.n1),run=Math.min(1,power/.21);
      const working=fanLoad(state.n1),modulation=surge(state.time);
      const hp=state.n3/100,ip=state.n2/100;
      const flow=engineFlow(jet,jet.n1,jet.reverse);
      set(pan.pan,field.fan.pan);set(aft.pan,field.jet.pan);
      // Air admission, the geared air turbine and the HP rotor separate
      // at cutout. Let the turbine fall away as the compressor keeps rising.
      const motor=state.starterSpeed/47,air=state.air;
      const pulse=state.starter ? 1+1.72*(1-air):1+.85*(1-air);
      start((835+480*motor)*pitch,distance*air*pulse*.052);
      turbine((35+hpHz(state.starterSpeed)*16)*pitch,distance*motor**.72*(.055+.102*air));
      coreTone(hpHz(state.n3)*6*pitch,inlet*(.005*hp+.0021*air));
      ipTone(ipHz(state.n2)*7*pitch,inlet*ip*.0062);
      const pumpHz=pumpSpeed(state.n3)*pitch;
      const drawn=pumpLevel(state.n3,state.pump)*distance;
      pump(pumpHz,.013*drawn);
      line(pumpHz*9,.39*drawn);
      const passage=bladesPerFan*spin*pitch;
      // A pronounced run-up gives way to the broader multiple tones
      // as the blade tips cross the speed of sound.
      const mach=tipMach(state.n1,state.airspeed,state.height);
      const flight=flightInlet(state.airspeed,mach),rise=working*(1-working);
      // In established forward flow spread more of the blade interaction
      // across the band around blade passage. Keep every harmonic locked
      // to the physical fan, including the retarded sample heard on a pass.
      const shock=Math.min(1,Math.max(0,(mach-.985)/.275));
      const transonic=shock*shock*(3-2*shock);
      // The static streamtube draws in unsteady air from the apron.
      // The lower inboard pair stays in ground effect longer. Use the
      // delayed speed and height here too, even on a flyby past 27R.
      const ground=groundIngestion(state.n1,state.airspeed,state.height+engine.y);
      const distortion=ground ? ground*ingestionPulse(i,state.time):0;
      const tone=(.009+.021*working+.073*rise)*(1-.54*flight)*modulation;
      fan(spin*pitch,inlet*run*tone*(1+.56*distortion));
      bladeWash(1.013*passage,inlet*run*(.052+.079*working+.18*rise+.42*flight*rise+.054*transonic+.125*distortion));
      // Fan shock tones project forward, but a window abreast of the
      // intake can still hear the buzz. Roll off smoothly towards the
      // aft decks instead of clipping the lobe at the plane of the fan.
      const face=.058+1.4*((front+1)*.5)**.95;
      const pressure=run*distance*face;
      shaft(spin*pitch,pressure*.173*transonic*modulation*(1+.14*distortion));
      // Turbulent tip flow under the discrete orders (NASA CR-2014-218421).
      // Follow local blade speed with a broad peak well below passage.
      // Spreading the loop lengths, offsets and envelopes lets the four
      // inlets build pressure independently without detuning the rotors.
      const eddies=1+.07*Math.sin(state.time*(7.79+.431*i)+i)+.042*Math.sin(13.9*state.time+1.8*i);
      tipWash((.284-.081*transonic)*passage,pressure*working*(.179+.287*transonic+.23*distortion)*eddies);
      const jetPower=jet.n1/100,jetHp=jet.n3/100;
      // Split the rolling low end from the nearer combustor and lip.
      // Each has its own travel time on a pass. At a wing window the
      // core can be ahead of the listener and the mixing region aft.
      const {mixing}=field;
      const plume=mixing.delay ? s.soundHistory.engine(s,i,mixing.delay,mixSample):state;
      const {hz,pressure:roar}=mixingNoise(plume);
      const waves=1+.32*gust(plume.time*4.71)+.19*gust(757+plume.time*13.87);
      set(downstream.pan,mixing.pan);
      large(hz*mixing.pitch,mixing.gain*(1-.48*field.jet.front)*roar*waves*2.52);
      // Broad pressure changes in the hot stream travel with each
      // nozzle's sound. Avoid locking the four burners to one beat.
      const pulseTime=jet.time+i*29.63;
      const burn=1+.22*gust(7.2*pulseTime)+.13*gust(23.7*pulseTime);
      core((62+36*jetPower)*jetPitch,rear*burn*flow.rumble*(1-.18*jetPower));
      burner((278+138*jetHp)*jetPitch,rear*burn*flow.combustion);
      intake((293+638*power+315*transonic)*pitch,inlet*intakeFlow(state,state.n1)*(.042+.049*working+.018*transonic));
      exhaust((194+156*jetPower)*jetPitch,rear*flow.jet);
      // Rotor wake against the outlet guide vanes. A broad peak near
      // 2.2 blade passages (NASA QF-1B) is an estimate for this fan.
      // Use the aft emission time and Doppler shift. Only the inner
      // pair diverts the bypass stream through the reverser cascades.
      const fanRatio=jet.n1/93;
      const turn=fanHz(jet.n1)*jetPitch,exit=rear*(1-.91*jet.reverse);
      discharge(2.2*bladesPerFan*turn,exit*fanRatio**2*(.099-.021*field.jet.front));
      // Use the nozzle's delayed rotor speed on a pass. Only the two
      // engines with a cascade lose their outlet tone in reverse.
      const runUp=fanLoad(jet.n1);
      const aftTone=exit*(.56-.44*field.jet.front)*Math.min(1,(jet.n1/21)**2);
      vane(turn,aftTone*(.011+.005*runUp+.053*runUp*(1-runUp))*surge(jet.time));
      // The hot stream continues aft in reverse. Build pressure as
      // the HP core lights off, then let the LP tone recede into the
      // turbulent wake at high power. Coast quietly after fuel cutoff.
      const drive=rear*flow.turbine*(.72-.28*field.jet.front);
      const riseLP=runUp*(1-runUp);
      rearStage(turn,drive*(.016+.031*riseLP-.008*runUp)*surge(jet.time));
      wake(lastStageBlades*turn,drive*(.077+.158*riseLP+.019*runUp));
      if(field.cascade)cascade?.(s,field.cascade);
    };
  });
  const body=ctx.createStereoPanner();
  body.connect(compress);
  const wind=wash(body,3.8,.55);
  let interior:ReturnType<typeof interiorSound>|undefined;
  const buffet=wash(body,5.21,1.2);
  // Flap edge noise is broad and changes with airspeed. The lower,
  // unsteady pressure fluctuations follow the spoilers on that wing.
  // Route each side through the same cabin insulation as the engines.
  const flowSpeed=(speed:number)=>speed<.84 ? speed:.84+.14*(1-Math.exp(-7.14*(speed-.84)));
  // Read at a few samples per second. The two wings encounter
  // different packets of turbulence without a regular pulse.
  const packets=(side:number)=>(t:number)=>{
    const i=Math.floor(t),u=t-i;
    const k=(i+(side<0 ? 7109:19713))%samples.length;
    return samples[k]+(samples[(k+1)%samples.length]-samples[k])*u*u*(3-2*u);
  };
  const wings=[-1,1].map(side=>{
    const station=new WingBend(side*21.5);
    const shear=ctx.createStereoPanner(),eddy=ctx.createStereoPanner();
    for(const p of [shear,eddy]){p.connect(direct);p.connect(wall);}
    const edge=wash(shear,side<0 ? .32:3.9,.89,side<0 ? 5.78:5.17);
    const curl=wash(eddy,side<0 ? 4.61:1.47,1.17,side<0 ? 5.36:5.93);
    const cove=ctx.createStereoPanner();
    cove.connect(direct);cove.connect(wall);
    const slot=wash(cove,side<0 ? 3.24:.89,.94,side<0 ? 5.47:5.83);
    const split=ctx.createStereoPanner();
    split.connect(direct);split.connect(wall);
    const rush=wash(split,side<0 ? 2.18:4.91,1.47,side<0 ? 5.63:5.21);
    const hiss=wash(split,side<0 ? 4.97:2.35,.91,side<0 ? 5.11:5.71);
    const brakes=ctx.createStereoPanner();
    brakes.connect(direct);brakes.connect(wall);
    const wake=wash(brakes,side<0 ? 1.97:5.52,1.07);
    const vortex=wash(brakes,side<0 ? 4.12:1.78,.74);
    const turbulence=packets(side);
    let open=false,flowing=false,separated=false;
    return (s:Circuit,speed:number,eye?:Eye,sound?:number)=>{
      const flow=flowSpeed(speed);
      if(flow>.035 && s.flaps){
        const {front,aft,level}=edgeField(side,s.controls,s.flaps,eye,sound);
        set(shear.pan,front.pan);set(eddy.pan,aft.pan);
        // Approximate fifth-power intensity scaling. Larger eddies on
        // the aft end of the flap shift down as the flap deflects.
        const strength=flow**2.5*level,t=s.elapsed;
        const higher=1+.22*turbulence(11*t+1648);
        const lower=1+.38*turbulence(4.6*t+874)+.2*turbulence(14*t+163);
        edge((113+1300*speed)*front.pitch,strength*front.gain*.142*higher);
        curl((45+231*speed/(.56+.44*s.flaps))*aft.pitch,strength*aft.gain*.64*lower);
        // A distinct rush along the span, independent of the drive
        // motor. A wider passage shifts the broad band down in pitch.
        const gap=slotField(side,s.controls,s.flaps,eye,sound);
        set(cove.pan,gap.pan);
        const flutter=1+.3*turbulence(6.4*t+437)+.17*turbulence(18.7*t+874);
        // Compensate for the changing bandwidth of the noise filter.
        const band=(54+78*speed/(.044+gap.width))*gap.pitch;
        slot(band,.83*Math.sqrt(330/band)*flow**2.5*gap.level*flutter);
        flowing=true;
      }else if(flowing){
        edge(900,0);curl(220,0);slot(460,0);
        flowing=false;
      }
      // The edge sound needs airspeed and can last
      // after the actuators stop. Larger gaps shift the rush downwards.
      const edges=flow>.08 && aileronEdges(s.controls,side,s.flaps,eye,sound);
      if(edges){
        const pressure=flow**2.5*edges.gain,t=s.elapsed;
        set(split.pan,edges.pan,.023);
        rush((54+145*speed/(.28+edges.gap))*edges.pitch,pressure*2.14*(1+.42*turbulence(7*t+385)));
        hiss((810+1140*speed)*edges.pitch,pressure*.174*(1+.24*turbulence(16*t+1320)));
        separated=true;
      }else if(separated){
        rush(180,0);hiss(1200,0);
        separated=false;
      }
      const source=spoilerWake(s.controls,side,eye);
      if(source){
        const {x,y,z}=station.set(s.controls.tip(side)).point(42,6);
        const pass=eye?.velocity ? soundField(x,y,z,eye,false,sound):undefined;
        const pitch=pass?.pitch??1;
        set(brakes.pan,pass?.pan??(.91*source.pan));
        // Approximate sixth-power energy scaling with cubic pressure.
        // A low wake and brighter side edges replace a single centre
        // frequency. Both stay broadband throughout deployment.
        const t=s.elapsed,eddies=1+.24*turbulence(4.75*t)+.15*turbulence(12.3*t+3579);
        const level=flow**3*source.gain*(1-.29*s.controls.dump);
        wake((65+101*speed/(.46+.55*source.height))*pitch,level*eddies*3.04);
        vortex((494+792*speed)*pitch,level*(.23+.1*s.flaps)*(.6+.4*eddies));
      }else if(open){
        wake(130,0);vortex(900,0);
      }
      open=!!source;
    };
  });
  function contactSound(x:number,offset:number){
    const stereo=ctx.createStereoPanner(),bus=ctx.createGain();
    bus.connect(stereo).connect(compress);
    const strut=wash(bus,offset,.98),rattle=wash(bus,offset+.42,1.35);
    const spray=wash(bus,offset+1.31,.64);
    const resonance=whine(bus,blades);
    const sample=new WheelSample(),nose=x===noseGear;
    const tire=trucks[nose ? 0:1];
    const roll=wash(bus,offset+.84,.91,5.73);
    const low=wash(bus,offset+1.63,9.3,5.19),high=wash(bus,offset+2.61,8.2,5.51);
    const casing=wash(bus,offset+.31,2.12,5.36);
    return {bus,sample,update(s:Circuit,deck:boolean,eye?:Eye,sound?:number){
      const pass=eye?.velocity ? soundField(x,1,0,eye,false,sound):undefined;
      const pitch=pass?.pitch??1;
      s.soundHistory.wheels(s,pass?.delay??0,sample);
      const landing=nose ? sample.nose:sample.main,seam=nose ? sample.noseJoint:sample.mainJoint;
      const dx=x-(eye?.x??x),dz=-(eye?.z??0);
      const distance=Math.max(3,pass?.range??Math.hypot(dx,dz,(eye?.y??1)-1));
      set(stereo.pan,pass?.pan??(eye ? (deck ? .23:.84)*(dx*eye.rightX+dz*eye.rightZ)/distance:0));
      set(bus.gain,deck ? .45+9/(distance+9):Math.min(1.26,27/(distance+8)));
      const energy=Math.max(landing,seam*.153);
      const thud=Math.max(landing,seam);
      resonance(((nose ? 92:68)+26*thud)*pitch,thud*(deck ? .061:.044));
      const soft=nose ? sample.noseGrass:sample.mainGrass;
      const water=sprayLevel(sample.speed,sample.wet)*(nose ? Number(sample.noseDown)*.36:sample.rolling);
      spray((deck ? 570:2280)*pitch,water*(1-.48*soft)*(deck ? .051:.232));
      // The two directions around the cavity resonate near c / circumference.
      // Estimate the split from rolling speed and flattening. Broad noise
      // from the pavement excites both modes, independently on each bus.
      const load=nose ? sample.noseLoad:sample.mainLoad;
      const speed=nose ? sample.noseRoll:sample.mainRoll;
      const motion=Math.min(1.16,speed/72);
      const rollLevel=Math.sqrt(load)*motion**.82*(nose ? .49:1);
      // The nose and the main trucks cross the same ridges at different
      // times. Reuse the suspension input and the delayed wheel sample.
      const bump=nose ? sample.noseBump:sample.mainBump;
      const jolt=rollLevel*Math.abs(bump);
      strut((65+29*energy)*pitch,(energy+jolt)*(deck ? 2.05:2.83)+landing*.96);
      rattle((214+73*energy)*pitch,(energy*energy+jolt)*(deck ? .34:.51)+landing*landing*.43);
      const gain=rollLevel*(1-.63*soft);
      const centre=343/(Math.PI*(tire.radius+tire.rim-.13*load*tire.squash));
      const split=load*1.4+motion*4.1;
      low((centre-split)*pitch,gain*(deck ? 1.22:1.56));
      high((centre+split)*pitch,gain*(deck ? .83:1.26));
      // Sample surface variations by distance, so slowing the aircraft
      // stretches the time between bumps instead of just fading a loop.
      const d=(sample.distance+(nose ? bodyGear-noseGear:0))*.14;
      const i=Math.floor(d),u=d-i,k=(i%samples.length+samples.length)%samples.length;
      const rough=samples[k]+(samples[(k+1)%samples.length]-samples[k])*u*u*(3-2*u);
      const texture=gain*(1+.44*rough+.16*Math.sin(d*3.4));
      // Keep the same two noise sources as the contact patch crosses
      // onto grass. The uneven ground excites a deeper tire rumble
      // and a broad rustling sound, with less ringing from the cavity.
      const drag=nose ? 0:Math.min(1,sample.braking/2.3);
      const turf=rollLevel*soft*(1+.48*rough+.27*bump+.16*Math.sin(d*5.8));
      const lowBand=(nose ? 59+68*motion:37+39*motion)*(1-.21*soft);
      roll(lowBand*pitch,(texture+(2.19+.71*drag)*turf)*(deck ? 1.62:2.48));
      const upperBand=(centre*1.69+93*motion)*(1+soft*(.42+.51*motion));
      casing(upperBand*pitch,(texture+turf*(1.58-.56*sample.wet+1.17*drag))*(deck ? .34:.55));
      return pitch;
    }};
  }
  const mains=contactSound(bodyGear,.16),nose=contactSound(noseGear,2.32);
  const chatter=wash(mains.bus,2.42,3.1,5.61);
  const friction=wash(mains.bus,.97,20,5.18);
  const torqueTube=wash(mains.bus,4.3,8,4.83);
  const scrub=wash(mains.bus,3.38,2.9);
  const squeak=wash(mains.bus,4.43,24);
  const forward=wash(nose.bus,4.9,1.75);
  const undercarriage=gearSound(ctx,direct,wall,samples,wash);
  const hydraulics=hydraulicSound(ctx,direct,wall,samples,wash);
  const ailerons=aileronSound(ctx,direct,wall,wash);
  const tail=tailSound(ctx,direct,wall,wash);
  const strikes=touchdownSound(ctx,compress,samples);
  const selectors=selectorSound(ctx,compress,samples);
  // The leading and trailing edges can stop and reverse independently.
  const transmission=ctx.createBiquadFilter();
  transmission.type="lowpass";transmission.Q.value=-2;
  transmission.connect(compress);
  const leading=liftDrive(ctx,transmission,noise,true,(speed:number,eye:Eye|undefined,deck:boolean)=>{
    const dx=32-(eye?.x??35),dy=5.7-(eye?.y??6),dz=-(eye?.z??0);
    const d=Math.hypot(dx,dy,dz,2);
    const pan=eye ? (dx*eye.rightX+dz*eye.rightZ)/d:0;
    return {pan:pan*(deck ? .4:.81),level:(deck ? .46:1)*12/(9+d),pitch:.6+.4*speed};
  },{pitch:.84,noiseLevel:.36,toneLevel:1.88,runup:.053});
  const rails=slatSound(ctx,direct,wall,transmission,wash,packets);
  const trailing=flapSound(ctx,transmission,noise);
  let lastFlap=0,lastSlat=0,lastTime=-1;
  function release(){
    chatter(90,0);friction(510,0);torqueTube(190,0);
    if(lastTime<0)return;
    lastTime=-1;
    interior?.release();interior=undefined;
    undercarriage.release();
    hydraulics.release();
    ailerons.release();
    tail.release();
    strikes.release();
    selectors.release();
    leading.release();rails.release();trailing.release();
  }
  function mechanisms(s:Circuit,deck:boolean,wet:number,eye?:Eye){
    const dt=s.elapsed-lastTime;
    if(s.controls!==aircraft || lastTime<0 || dt<0 || dt>1.21){
      // A new practice start can change the lever and position together.
      // Discard the old stroke before sampling the new aircraft.
      release();
      generation++;
      aircraft=s.controls;
    }
    const {flap,slat}=s.highLift;
    const sound=eye?.velocity ? speedOfSound(s.height):undefined;
    set(transmission.frequency,deck ? 760:1920);
    let velocity=0;
    if(lastTime>=0 && dt>0 && dt<=1.21){
      const front=slat-lastSlat;
      velocity=Math.max(-1,Math.min(1,front/(dt*slatRate)));
      leading.move(Math.sign(front),Math.abs(velocity),Math.abs(velocity),eye,deck);
      trailing.move(lastFlap,flap,dt,s.controls,eye,deck,sound);
    }
    lastTime=s.elapsed;lastSlat=slat;lastFlap=flap;
    undercarriage.update(s,dt,eye,sound);
    hydraulics.update(s.controls,dt,eye,sound);
    ailerons.update(s.controls,s.flaps,dt,eye,sound);
    const speed=Math.min(1.35,s.airspeed/88);
    tail.update(s.controls,dt,flowSpeed(speed),eye,sound);
    rails.update(s,velocity,flowSpeed(speed),deck,eye,sound);
    // The same slab crossings that jolt each leg excite its strut and
    // mounting. Keep the nose and main responses separate in the cabin.
    const mainPitch=mains.update(s,deck,eye,sound),nosePitch=nose.update(s,deck,eye,sound);
    const main=mains.sample,front=nose.sample;
    strikes.update(main,front,deck,eye,sound);
    // NASA NTRS 19990047095, brake-induced vibration. Excite the truck
    // and the higher disc mode under torque as the rotors slow down.
    // Use actual braking after anti-skid and the delayed main wheel speed
    // for a passing observer. Neither reverse nor a parked brake excites it.
    const turning=Math.min(1,main.mainRoll/4);
    const torque=Math.min(1,main.braking/2.8);
    const rub=turning*torque**.72/(1+(main.mainRoll/28)**2);
    const pulse=1+.14*Math.sin(.31*main.distance)+.08*Math.sin(.69*main.distance);
    chatter((74+28*torque)*mainPitch,rub*pulse*(deck ? 1.97:2.84));
    const ripple=1+.31*Math.sin(main.distance/1.39)+.23*Math.sin(main.distance/1.51);
    torqueTube((168+41*torque)*mainPitch,rub*ripple*(deck ? .94:1.5));
    friction((487+68*torque)*mainPitch,rub*pulse*ripple*(deck ? .46:1.36));
    // Rubber scrub follows slip at the ten main axles. The nose pair
    // spins up separately under the flight deck as the pilot lowers it.
    const slip=Math.min(1,main.mainSlip/55);
    const noseSlip=Math.min(1,front.noseSlip/62);
    // The short rubber chirp sweeps down as the tires catch up. The
    // broad spray hiss above continues after the wheels roll freely.
    const rubber=slip*(1-.81*main.wet);
    scrub((445+840*slip)*mainPitch,rubber*(deck ? .10:.61));
    squeak((652+940*slip)*mainPitch,rubber*(deck ? .13:1.65));
    forward((265+993*noseSlip)*nosePitch,noseSlip*.49*(1-.81*front.wet)*(deck ? .5:1));
    const drag=.11*s.flaps+s.controls.spoilers*.24;
    for(const wing of wings)wing(s,speed,eye,sound);
    const pass=eye?.velocity ? soundField(35,6,0,eye,false,sound):undefined;
    const air=Math.min(1,pass?.gain??1),pitch=pass?.pitch??1;
    set(body.pan,pass?.pan??0);
    // A centred mono source sent directly to the bus drove each channel
    // at unity. Compensate for the equal-power panner on attached views.
    const level=pass ? 1:Math.SQRT2;
    buffet((98+63*speed)*pitch,level*air*speed**2*drag*(deck ? .26:.52));
    wind((213+343*speed)*pitch,deck ? 0:level*(.004+air*speed**2*.08)*(1+.17*wet));
  }
  let trip:ReturnType<typeof groundSound>|undefined;
  let visiting=false;
  return (s:Circuit,pan:number,seat:boolean,mute:boolean,deck=false,listener?:Listener,gain=1,wet=0,eye?:Eye,noseView=false)=>{
    announce?.(s,!mute && !s.passenger && (deck && !listener || noseView));
    if(!mute && s.passenger){
      if(!visiting){release();set(volume.gain,0);visiting=true;}
      trip??=groundSound(ctx,out,noise);
      trip.update(s.passenger,s.elapsed,gain,wet);
      return;
    }
    if(visiting){trip?.quiet();visiting=false;}
    set(volume.gain,mute ? 0:gain*(seat ? .52:deck ? .56:eye?.velocity ? 1.45:.79),mute ? .019:.064);
    if(mute){release();return;}
    const lining=listener && cabinTransmission(listener.x,listener.y);
    if(lining)set(bounce.delayTime,lining.delay,.022);
    set(reflection.gain,lining?.reflection??0);
    set(wall.frequency,lining?.cutoff??465);
    set(direct.gain,deck ? 0:1);set(cabin.gain,lining?.gain??(deck ? .29:0));
    mechanisms(s,deck,wet,eye);
    selectors.update(s,deck && !listener);
    const ear=listener ? {x:listener.z,y:listener.y,z:-listener.x,rightX:-Math.sin(listener.yaw),rightZ:-Math.cos(listener.yaw)}
      :eye??{x:34,y:12,z:seat ? -17:0,rightX:0,rightZ:pan};
    if(deck){
      interior??=interiorSound(ctx,compress,wash,whine,set);
      interior.update(s,ear,!listener,Math.min(1.35,s.airspeed/88),wet);
    }else if(interior){
      interior.release();interior=undefined;
    }
    for(const layer of layers)layer(s,ear,!!listener);
    if(s.apu.door)apu??=auxiliary();
    apu?.(s,ear,!!listener);
  };
}
