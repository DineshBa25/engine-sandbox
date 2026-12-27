// The same sample renderer runs in the audio thread and the compatibility
// path. Keep its DSP self-contained so the browser can load it as a worklet.
export type SourceLevels={
  frontL:number;frontR:number;tailL:number;tailR:number;
  frontWall:number;tailWallL:number;tailWallR:number;
};
export type EngineSignal = Partial<SourceLevels> & {
  // Stages on the audio thread are 0 normal, 1 prime, 2 crank, 3 rundown.
  rpm:number; load:number; throttle?:number; boost:number; ignition:number; stage:number;
  straight:number; growl:number; rumble:number; dirt:number; hiss:number;
  resonance:number; burble:number; raw:number; cab:number; bay:number;
};

export function pressureEngine(rate:number,order:readonly number[],cc:number) {
  const v8=order.length===8, small=cc<2000;
  const tau=2*Math.PI;
  const pole=(hz:number)=>1-Math.exp(-tau*hz/rate);
  // Store the filter state as doubles outside the hot loop. This avoids
  // boxing a fresh number whenever a closure updates its delay history.
  function low(hz:number) {
    const c=pole(hz);
    const history=new Float64Array(1);
    return (x:number)=>history[0]+=c*(x-history[0]);
  }
  // One band-pass section per acoustic mode. Share the processing code
  // across all sections, with two delay values (m, n) local to each.
  function band(hz:number,q:number) {
    const w=tau*hz/rate,alpha=Math.sin(w)/(2*q);
    return {a:2*Math.cos(w)/(1+alpha),b:(alpha-1)/(1+alpha),k:alpha/(1+alpha),m:0,n:0};
  }
  function filter(f:ReturnType<typeof band>,x:number) {
    const y=x*f.k+f.m;
    f.m=f.a*y+f.n;
    f.n=f.b*y-x*f.k;
    return y;
  }
  // The branch lengths set the return time. A partial negative reflection
  // at each outlet turns an outgoing pressure pulse into a rarefaction.
  function pipe(ms:number,loss:number,cutoff:number) {
    const delay=new Float32Array(Math.max(1,Math.round(rate*ms*.001)));
    const damp=low(cutoff);
    let i=0;
    return (x:number)=>{
      const out=delay[i];
      delay[i]=damp(x-loss*out);
      if(++i===delay.length)i=0;
      return out;
    };
  }
  // Separate cast outlets on the L15CA feed a common turbine. The L84
  // branches remain distinct through the two banks up to the cross-pipe.
  const left=pipe(v8 ? 3.21:small ? 1.46:2.0,.43,3100);
  const right=pipe(v8 ? 4.16:1.12,v8 ? .49:.38,2160);
  const turbineIn=low(385);
  const bankBody=band(50,1.17);
  const firingBass=band(46,1.46);
  const logResonance=band(217,1.16);
  const crossPipe=v8 ? pipe(2.28,.28,940):undefined;
  const manifoldBlast=band(154,.86);
  const lifters=band(817,1.91);
  const collectorAir=band(v8 ? 345:655,.89);
  const chargeAir=band(small ? 1120:674,.98);
  const valveSeat=band(small ? 1820:1330,1.25);
  const intakeRise=low(small ? 575:435);
  const airMeter=low(30);
  const exhaustRise=low(v8 ? 1550:small ? 840:1300);
  const underfloor=pipe(v8 ? 6.81:small ? 4.27:5.55,.49,1470);
  const packing=low(v8 ? 650:small ? 665:720);
  const body=band(v8 ? 78:small ? 102:97,small ? 1.12:1.48);
  const frontBox=band(v8 ? 156:small ? 193:168,small ? 1.23:1.85);
  const snarl=band(v8 ? 325:small ? 367:310,1.51);
  const intake=band(v8 ? 510:small ? 698:555,2.1);
  const induction=band(small ? 1380:950,1.55);
  const inductionAir=band(small ? 2400:1770,.8);
  const stem=band(small ? 3450:2520,2.35);
  const turbine=band(3600,1.46);
  const starter=band(v8 ? 762:1220,2.25);
  const flywheel=band(v8 ? 124:206,1.74);
  const solenoid=band(v8 ? 127:194,1.12);
  const cabin=low(v8 ? 435:580), bass=low(28);
  const tailBass=low(28),tailWall=low(7150);
  const throughFront=low(530),throughTail=low(530);
  const flutter=low(11), rush=low(510), rasp=low(2350);
  const wall=low(7150), block=band(v8 ? 246:361,1.43), rocker=band(5150,1.1);
  const plenum=band(small ? 550:292,1.29),timing=band(small ? 2200:1670,1.03);
  const leak=low(275);
  const intakeMouth=low(small ? 1030:1770);
  const overrun=band(small ? 228:139,1.27);
  const pinion=band(v8 ? 2150:2930,2.12);
  const clutch=band(v8 ? 337:486,2.43);
  // Effective ring teeth and armature revolutions per mesh cycle. The
  // starter reduction and pinion size differ between the two engines.
  const ringTeeth=v8 ? 168:small ? 113:109;
  const motorRatio=v8 ? 4.2/11:3.8/10;
  const releaseFall=1-pole(v8 ? 2.9:3.75);
  const fan=band(small ? 1540:946,.64);
  const fanSlew=pole(.57), pumpSlew=pole(3.6), viewSlew=pole(7.2);
  // Angles measured from firing TDC. Track the valve events by crank
  // angle through speed changes. The opening angles are approximations.
  const blowdown=(v8 ? 134:128)*order.length/720;
  const inductionStart=396*order.length/720;
  const outAt=blowdown%1,inAt=inductionStart%1;
  const outIndex=order.length-1-Math.floor(blowdown);
  const inIndex=order.length-1-Math.floor(inductionStart);
  const cylinderPressures=new Float32Array(order.length);
  const secondPort=order.map(cylinder=>v8 ? cylinder%2===0:small && (cylinder===2 || cylinder===3));
  const bankGaps=secondPort.map((side,i)=>{
    let gap=1;
    while(side!==secondPort[(i+order.length-gap)%order.length])gap++;
    return gap;
  });
  const intakeFall=1-pole(v8 ? 114:86);
  const pulseFall=1-pole(v8 ? 86:small ? 109:115), tickFall=1-pole(240);
  const runner=v8 ? [1.01,.93,1.04,.86,.92,1.03,.9,1.09]:[1.03,.96,1,.91];
  const rateSlew=pole(6.6), airSlew=pole(5.2), tailSlew=pole(10);
  const portRing=band(346,1.46);
  const lowPort=band(101,1.06);
  const portFall=1-pole(76);
  const bypass=band(1550,1.93);
  const spoolUp=13/rate,spoolDown=6/rate;
  const outlet=band(91,1.03);
  const tailpipe=band(284,1.73);
  const puffFall=1-pole(37);
  // Propagation from each port to its collector. The four cylinder head
  // has two short internal paths. The truck has a log on each bank with
  // a longer run to the front cylinder. Lengths and hot-gas speed are
  // effective acoustic estimates, separate from the downstream pipes.
  const lengths=v8 ? [.57,.54,.45,.42,.33,.31,.21,.18]:
    small ? [.195,.126,.119,.186]:[.31,.26,.23,.19];
  const transit=order.map(c=>Math.round(lengths[c-1]*rate/515));
  const cycleSize=Math.max(...transit)+1;
  const pulses=new Float32Array(cycleSize);
  const slots=new Uint8Array(cycleSize);
  let cursor=0;
  const collectorLip=low(v8 ? 1220:660);
  const airHorn=band(small ? 454:253,1.27);
  const airColumn=band(small ? 164:119,.94);
  const coil=pipe(2.51,.41,1240);
  const spoolWind=low(1440);
  const inductionRoar=band(small ? 735:561,1.34);
  const turbulenceBody=band(small ? 372:204,1.33);
  const runnerRush=low(890);
  const velocity=low(82);
  const randomState=new Uint32Array([0x5a4d2c5f]);
  function random() {
    randomState[0]=Math.imul(randomState[0],1664525)+1013904223;
    return randomState[0]/2147483648-1;
  }
  // Keep numeric history in reusable storage on the audio thread.
  const state={
    draw:0,valves:0,plume:0,phase:1,event:0,rpm:0,
    effort:0,throttle:0,air:0,amp:0,flare:0,engaged:false,engagement:0,
    cranking:false,lastLive:false,runOut:0,afterStart:0,suction:0,fanSpeed:0,
    bankCharge:0,bankGap:1,bankNote:0,venting:0,puff:0,lip:0,
    a:0,b:0,clack:0,mechanical:0,turbinePhase:0,starterPhase:0,armature:0,
    jitter:0,breath:0,cut:0,cab:0,bay:0,meshStep:0,rotor:0,
    frontL:1,frontR:1,tailL:1,tailR:1,
    frontWall:0,tailWallL:0,tailWallR:0,
  };

  function bankPressure(r:number,z:number,idle:number,motion:number,airFlow:number,tailNoise:number) {
    const pressure=Math.abs(state.bankCharge);
    const overlap=.3+.8*pressure;
    const separated=Math.max(0,1-state.rpm/2800);
    // The common muffler sees positive mass flow from both banks. Only
    // the pressure difference across the crossover changes sign. Preserve
    // the common note when the two banks are close together at high rpm.
    const pulse=collectorLip(state.lip);
    // A pressure wave reaches the opposite log after the direct pulse.
    // The short return path reinforces the edges of the paired beats.
    const reflected=crossPipe!(state.bankNote);
    const bankEdge=state.bankNote-reflected;
    // Above 2500 rpm successive blowdowns increasingly overlap in the
    // muffler. Keep the pressure shared by the two paths as they merge.
    const merge=Math.max(0,motion-.44)*1.78;
    const paired=filter(logResonance,bankEdge+.14*pressure*z);
    const common=filter(portRing,(pulse+.32*(state.a+state.b))*(1+.18*r));
    const puffSound=filter(outlet,pulse*(1+.4*z))*(.82+.6*idle)+
      filter(tailpipe,pulse*.51+state.puff*(.91*r+.5*z))+
      state.puff*(.65*airFlow+.22*tailNoise);
    state.lip*=pulseFall;
    state.puff*=puffFall;
    const bankSound=puffSound*(.81*separated+.19)+
      filter(firingBass,state.a+state.b+.31*z)*(.63+idle*2.36)+
      paired*(.56+1.56*idle+.12*state.effort-.55*merge)+
      common*(.38+.73*idle+.29*state.effort+merge)+
      filter(lowPort,state.bankCharge)*(.55+1.08*idle+.35*state.effort-.33*merge)+
      filter(manifoldBlast,pulse*(.85+.29*r)+r*(.19+.46*state.effort+overlap))+
      filter(lifters,pulse+.32*z)*(.085+.11*motion+.17*pressure)*(.58+.18*state.bankGap)+
      pulse*(.25+(.43+.3*motion)*state.effort);
    state.bankNote*=pulseFall;
    state.bankCharge*=portFall;
    return bankSound;
  }

  function valvetrain(r:number,z:number,motion:number,train:number,bay:number) {
    const tick=filter(stem,(state.mechanical+.31)*(r+.3*z));
    const hiss=filter(timing,z)*(.12+.48*state.mechanical)+filter(rocker,r)*(.08+.22*state.mechanical);
    const texture=(filter(plenum,z)*.73+filter(block,r)*1.04+leak(z)*.82)*
      (.19+1.12*state.effort+.46*motion)*(.78+.42*state.mechanical+.34*(state.a+state.b));
    const cooling=filter(fan,z)*(.043+.092*state.fanSpeed+.29*state.afterStart)*(.44+.48*state.mechanical+motion);
    const topEnd=(tick*.144+hiss*.38+state.mechanical*.074*r)*(.48+.38*motion)*(v8 ? .83:1);
    return (topEnd+cooling+train*(small ? .42:.34)*(.5+.36*motion))*(.47+2*bay)+
      texture*(small ? .62:.71);
  }

  function turbocharger(r:number,z:number,wind:number,motion:number) {
    // The small compressor keeps turning as pressure falls. A closed
    // throttle opens the bypass. A CVT torque reduction leaves it shut.
    if(small)state.rotor+=(state.air-state.rotor)*(state.air>state.rotor ? spoolUp:spoolDown);
    const speed=small ? state.rotor:state.air;
    const relief=Math.max(0,speed-state.throttle);
    state.venting=Math.max(relief,state.venting*(1-9/rate));
    const flow=speed*speed;
    const spin=small ? 725+(1100+672*motion)*flow:670+1680*flow;
    state.turbinePhase+=spin/rate;
    if(state.turbinePhase>=1)state.turbinePhase-=1;
    const spool=filter(turbine,r)*(.059*flow+.22*state.venting)+
      Math.sin(tau*state.turbinePhase)*.014*flow+wind*(.057*flow+.17*state.venting)+
      filter(bypass,z)*state.venting*((small ? 1.17:.88)+.36*state.valves);
    return spool;
  }

  function intakePressure(r:number,spray:number,motion:number,edge:number) {
    // Intake draw has a softer leading edge. Turbulent flow is strongest
    // while the port is open and as charge builds under throttle.
    const opening=intakeRise(state.draw);
    const breathNoise=filter(chargeAir,r)*(.36+.38*state.valves+.6*opening);
    const airBox=filter(intake,intakeMouth(opening)+.27*breathNoise)*(.36+.70*state.effort);
    const reed=filter(induction,airBox+.12*spray+.21*breathNoise);
    const draw=filter(airColumn,opening)*(1-.62*motion)+filter(airHorn,opening)*(.38+.66*motion);
    // A full airbox has a broad roar with a pulsing edge as each valve
    // opens. Modulate the air at the port before the duct filters it.
    const flow=runnerRush(r)*(.26+.72*state.valves+.51*opening);
    const roar=(filter(turbulenceBody,flow)*1.07+filter(inductionRoar,flow)*.94)*
      (.22+.93*motion)*state.throttle;
    const attack=opening-velocity(opening);
    return roar*(small ? 1.26:1.41)+(draw*(small ? .79:.32)+attack*.19+airBox*.37+reed*.28)*(.14+state.effort*.77+motion*.37)*edge+
      breathNoise*(.046+.24*state.effort+.1*motion);
  }

  function cycle(ripple:number,idle:number,motion:number,firing:boolean,crank:boolean,prime:boolean,burble:number) {
    // Phase advances through a firing interval at the measured crank speed.
    const step=state.rpm*order.length/(120*rate)*(1+ripple*.08);
    if(crank)state.meshStep=step*(2*ringTeeth/order.length);
    state.phase+=step;
    if(step>0 && state.phase>=1) {
      state.phase-=1;
      const cylinder=order[state.event];
      state.jitter=random()*(v8 ? .33:.21);
      const charge=firing ? .5+state.effort*1.12+state.flare*.87+state.afterStart*.18 :
        (crank ? .19:prime ? 0:.185+.31*motion+state.cut*burble*.25);
      const power=charge*runner[cylinder-1]*(1+random()*(.092+(v8 ? .41:.24)*idle));
      cylinderPressures[state.event]=power;
      state.event=(state.event+1)%order.length;
      state.clack+=power;
      state.mechanical=prime ? 0:.6+random()*.3;
    }
    if(state.phase>=outAt && state.phase-step<outAt){
      const slot=(state.event+outIndex)%order.length;
      const due=(cursor+transit[slot])%cycleSize;
      pulses[due]=cylinderPressures[slot];
      slots[due]=slot;
    }
    const released=pulses[cursor];
    if(released) {
      const slot=slots[cursor],second=secondPort[slot];
      pulses[cursor]=0;
      if(second)state.b+=released;
      else state.a+=released;
      state.plume=released*(1+random()*.24);
      if(v8){
        // One bank can fire twice in 90 degrees or wait 270 degrees.
        // A short gap leaves more residual pressure in that manifold.
        const gap=bankGaps[slot];
        state.bankGap=gap;
        const difference=released*(1.36-.17*gap)*(second ? -1:1);
        state.bankCharge+=difference;
        state.bankNote+=difference;
        // At low engine speed the puff dies away before the next blowdown.
        // A longer gap lets the pressure fall before the next puff.
        const wake=released*(second ? .79:1.19)*(1+.31*idle*(gap-2));
        state.lip+=wake;
        state.puff=wake;
      }
    }
    if(++cursor===cycleSize)cursor=0;
    if(state.phase>=inAt && state.phase-step<inAt){
      const slot=(state.event+inIndex)%order.length;
      state.draw+=cylinderPressures[slot]*(1+.11*random());
      state.valves=.85+.15*random();
    }
  }

  function turnStarter(r:number,z:number,load:number,crank:boolean) {
    // Both shafts slow against the same compression stroke. Once the
    // overrunning clutch releases, only the motor keeps spinning.
    if(!crank)state.meshStep*=1-6/rate;
    state.armature=(state.armature+state.meshStep*motorRatio)%1;
    const rotor=Math.sin(tau*state.armature);
    const whir=filter(starter,r)*.14+rotor*(v8 ? .094:.068);
    if(!crank)return state.runOut*(whir+.066*filter(clutch,z));
    state.starterPhase=(state.starterPhase+state.meshStep)%1;
    const angle=tau*state.starterPhase;
    const mesh=Math.sin(angle)+.37*Math.sin(2*angle)+.13*Math.sin(3*angle);
    const gear=filter(pinion,r+mesh*.29);
    const hub=filter(clutch,r+z);
    const knock=filter(flywheel,state.clack+.09*hub);
    const contact=filter(solenoid,state.engagement*(1+.24*z));
    const bite=whir+(v8 ? .066:.072)*mesh+.068*gear+.13*hub;
    return knock*2.04+bite*(.35+.64*load+.56*state.mechanical)+
      (.32*hub+.15*gear)*state.engagement+.78*contact;
  }

  // Bound hard transients in each ear even at full gain with the open
  // exhaust. Most of the signal stays below the second, soft knee.
  function limit(x:number,knee:number) {
    const y=x/(1+Math.abs(x)*knee);
    const over=Math.abs(y)-.66;
    return over<=0 ? y:Math.sign(y)*(.66+.205*over/(.205+over));
  }

  return function render(out:Float32Array,p:EngineSignal,other?:Float32Array) {
    const live=p.rpm>0 || p.stage===1;
    const rundown=p.stage===3;
    const firing=p.ignition>0 && live && !rundown;
    const crank=p.stage===2 && live, prime=p.stage===1 && live;
    if(!live && state.amp<.00001) {
      out.fill(0);
      other?.fill(0);
      state.engaged=false;
      state.effort=state.throttle=state.air=state.rotor=0;
      state.rpm=0;state.phase=1;state.event=0;
      state.fanSpeed=state.suction=state.runOut=state.afterStart=state.meshStep=0;
      state.starterPhase=state.armature=0;
      state.puff=state.lip=state.venting=state.draw=state.valves=state.plume=0;
      state.a=state.b=state.clack=state.mechanical=state.bankCharge=state.bankNote=0;
      cylinderPressures.fill(0);
      pulses.fill(0);
      state.cranking=state.lastLive=false;
      return;
    }
    // Use the actual initial viewpoint. Subsequent camera and roof changes
    // crossfade for about 66 ms (95%) on the audio clock, even at low FPS.
    const frontL=p.frontL??1,frontR=p.frontR??1,tailL=p.tailL??1,tailR=p.tailR??1;
    const frontWall=p.frontWall??0,tailWallL=p.tailWallL??0,tailWallR=p.tailWallR??0;
    if(live && !state.lastLive){
      state.cab=p.cab;state.bay=p.bay;
      state.frontL=frontL;state.frontR=frontR;state.tailL=tailL;state.tailR=tailR;
      state.frontWall=frontWall;state.tailWallL=tailWallL;state.tailWallR=tailWallR;
    }
    // Skip the second signal path in chase and cabin views once the
    // crossfade from walking is below the shutdown threshold.
    const split=other && (frontL!==1 || frontR!==1 || tailL!==1 || tailR!==1 ||
      frontWall || tailWallL || tailWallR || Math.max(state.frontWall,state.tailWallL,state.tailWallR)>.00001 ||
      Math.min(state.frontL,state.frontR,state.tailL,state.tailR)<.99999);
    if(crank && !state.cranking)state.engagement=1;
    if(state.cranking && firing){state.runOut=1;state.afterStart=1;}
    if(prime || crank)state.runOut=0;
    state.lastLive=live;state.cranking=crank;
    if(firing && !state.engaged && state.rpm<680)state.flare=1;
    if(state.engaged && !firing)state.cut=state.effort;
    state.engaged=firing;
    const target=live && !prime ? p.rpm:0;
    const amplitude=rundown ? Math.min(1,target/490):live ? 1:0;
    const drive=p.load,throttle=p.throttle??drive;
    const boost=v8 ? 0:p.boost;
    const rushLevel=(.5+p.hiss*1.4);
    const tail=p.straight ? 1.37:1;
    const grit=.7+p.dirt*.6;
    const edge=.45+p.growl;
    const knee=.31+.48*p.dirt;
    const n=out.length;
    for(let i=0;i<n;i++) {
      state.cab+=viewSlew*(p.cab-state.cab);
      state.bay+=viewSlew*(p.bay-state.bay);
      state.rpm+=rateSlew*(target-state.rpm);
      state.effort+=airSlew*(drive-state.effort);
      state.throttle+=airSlew*(throttle-state.throttle);
      state.air+=airSlew*(boost-state.air);
      state.amp+=tailSlew*(amplitude-state.amp);
      state.flare*=1-7/rate;
      state.afterStart*=1-2.2/rate;
      state.runOut*=releaseFall;
      state.cut*=1-10/rate;
      const r=random(),z=random();
      if(crank)state.engagement*=1-122/rate;
      const motion=Math.min(1,state.rpm/5600);
      const idle=1-Math.min(1,state.rpm/1900);
      // The belt and cooling fan coast down more slowly than inlet flow.
      state.fanSpeed+=fanSlew*(motion-state.fanSpeed);
      state.suction+=pumpSlew*(Math.min(1,motion*1.6)*(1-state.throttle)-state.suction);
      // The maximum resistance occurs just before compression TDC.
      const resistance=crank || rundown ? Math.cos(tau*state.phase+.42):0;
      const rough=flutter(r)*2.6+idle*state.jitter-resistance*(v8 ? .96:1.46);
      cycle(rough,idle,motion,firing,crank,prime,p.burble);
      const spray=(state.a+state.b)*(.16+.15*state.effort)*r;
      const l=left(state.a*(1+.23*r)),h=(v8 || small) ? right(state.b*(1+.27*z)):0;
      const vent=exhaustRise(l+h);
      const collector=small ? vent+(.41+.51*state.air)*(turbineIn(vent)-vent):vent;
      const throat=underfloor(collector);
      const wave=packing(throat+.35*collector+(small ? .22*coil(throat):0));
      const airFlow=rush(r)*(.27+.37*state.effort)+.18*rasp(z);
      const bassMode=filter(body,wave+.32*collector+.79*airFlow*(.49+state.effort));
      const bark=filter(frontBox,wave+.61*collector+.47*airFlow);
      const upper=filter(snarl,throat+.4*spray+.27*airFlow);
      const portSound=intakePressure(r,spray,motion,edge);
      const train=filter(valveSeat,z)*(.29+.44*state.valves+.7*state.mechanical);
      const tailNoise=filter(collectorAir,z)*(.41+.72*state.plume);
      const uneven=v8 ? filter(bankBody,l-h):0;
      const surge=airMeter(r);
      const bankSound=v8 ? bankPressure(r,z,idle,motion,airFlow,tailNoise):0;
      const wind=filter(inductionAir,z);
      const hardware=valvetrain(r,z,motion,train,state.bay);
      const spool=v8 ? 0:turbocharger(r,z,wind,motion);
      const coast=firing ? 1:.27;
      // With the injectors cut, compression and pumping still move air
      // through the cylinders. Retain engine order under engine braking.
      const compression=filter(overrun,wave+.58*collector+state.clack*.6)*state.suction;
      const turbulence=(.1+state.effort+.34*motion)*coast;
      // Retain the unequal bank pulses under load on the truck. The
      // smaller turbo four sends both ports through one resonant exhaust.
      const port=v8 ? .19*(l-h)+(.5+.31*state.effort)*uneven+bankSound :
        collector*(small ? .25+.21*state.effort:.16);
      const exhaust=bassMode*(v8 ? .48:small ? 1.23:.91)*(.31+p.rumble)+
        bark*(v8 ? .48:.37)+upper*(v8 ? .93:small ? .48:.34)*edge+
        port+wave*.35+compression*(small ? .78:.67)+
        tailNoise*(.09+state.effort*.39+.28*motion)*(1+1.87*surge)*grit+
        (.016+.084*p.straight)*grit*spray;
      const inlet=portSound+spoolWind(wind)*.12*turbulence*rushLevel+spool*rushLevel;
      const rear=(tail*exhaust+upper*(p.resonance-.4)*.8)*(prime ? 0:crank ? .51:1);
      const underHood=inlet*(small ? 1.13:.86)+hardware+airFlow*turbulence*.58+
        (.065+p.raw*.48)*(state.a+state.b+spray);
      let mix=rear+underHood;
      state.draw*=intakeFall;state.valves*=tickFall;state.plume*=pulseFall;
      state.a*=pulseFall;state.b*=pulseFall;state.clack*=tickFall;state.mechanical*=tickFall;
      if(prime){
        state.starterPhase=(state.starterPhase+865/rate)%1;
        mix=.004*Math.sin(tau*state.starterPhase)+.012*wind;
      }else if(crank)mix=rear+underHood*.28+turnStarter(r,z,.5+.5*resistance,true);
      else if(rundown)mix=rear+.3*underHood+3.6*filter(flywheel,state.clack);
      else if(state.runOut>.0001)mix+=turnStarter(r,z,0,false);
      const clean=mix-bass(mix);
      const closed=cabin(clean);
      const pressure=wall(clean+state.cab*(.75*closed-.85*clean));
      state.breath+=.002*(Math.abs(pressure)-state.breath);
      const scale=state.amp*(v8 ? .55:.63)*(.78+.16*state.effort);
      const envelope=.86+.6*state.breath;
      if(split){
        state.frontL+=viewSlew*(frontL-state.frontL);
        state.frontR+=viewSlew*(frontR-state.frontR);
        state.tailL+=viewSlew*(tailL-state.tailL);
        state.tailR+=viewSlew*(tailR-state.tailR);
        // The exhaust passes through the same linear filters as the main
        // mix. Subtracting it leaves the starter, block, turbo and intake.
        // Keep the compressor linked so it cannot pull the image to center.
        const back=tailWall(rear-tailBass(rear));
        // More bass than treble survives a blocked path. Keep both low
        // passes warm on foot and fade each obstruction on the audio clock.
        state.frontWall+=viewSlew*(frontWall-state.frontWall);
        state.tailWallL+=viewSlew*(tailWallL-state.tailWallL);
        state.tailWallR+=viewSlew*(tailWallR-state.tailWallR);
        const block=pressure-back;
        const front=block+state.frontWall*(.32*throughFront(block)-block);
        const loss=.32*throughTail(back)-back;
        const left=front*state.frontL+(back+state.tailWallL*loss)*state.tailL;
        const right=front*state.frontR+(back+state.tailWallR*loss)*state.tailR;
        out[i]=limit(scale*left/envelope,knee);
        other[i]=limit(scale*right/envelope,knee);
      }else{
        out[i]=limit(scale*pressure/envelope,knee);
      }
    }
    if(other && !split)other.set(out);
  };
}
