// The same sample renderer runs in the audio thread and the compatibility
// path. Keep its DSP self-contained so the browser can load it as a worklet.
export type EngineSignal = {
  rpm:number; load:number; boost:number; ignition:number; stage:number;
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
  // Band-pass section for a stationary acoustic mode of the pipe or air box.
  function band(hz:number,q:number) {
    const w=tau*hz/rate, alpha=Math.sin(w)/(2*q);
    const a=2*Math.cos(w)/(1+alpha), b=(alpha-1)/(1+alpha), k=alpha/(1+alpha);
    const history=new Float64Array(2);
    return (x:number)=>{
      const y=x*k+history[0];
      history[0]=a*y+history[1];
      history[1]=b*y-x*k;
      return y;
    };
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
  const right=pipe(v8 ? 5.87:1.12,v8 ? .53:.38,2160);
  const turbineIn=low(540);
  const bankBody=band(50,1.17);
  const firingBass=band(58,.78);
  const logResonance=band(226,.94);
  const manifoldBlast=band(150,.84);
  const lifters=band(817,1.91);
  const collectorAir=band(v8 ? 345:655,.89);
  const chargeAir=band(small ? 1120:674,.98);
  const valveSeat=band(small ? 1820:1330,1.25);
  const intakeRise=low(small ? 575:435);
  const airMeter=low(30);
  const exhaustRise=low(v8 ? 1550:small ? 840:1300);
  const underfloor=pipe(v8 ? 6.81:small ? 4.27:5.55,.49,1470);
  const packing=low(v8 ? 650:small ? 950:720);
  const body=band(v8 ? 78:small ? 116:97,1.48);
  const frontBox=band(v8 ? 156:small ? 217:168,1.85);
  const snarl=band(v8 ? 325:small ? 401:310,1.51);
  const intake=band(v8 ? 510:small ? 698:555,2.1);
  const induction=band(small ? 1380:950,1.55);
  const inductionAir=band(small ? 2400:1770,.8);
  const stem=band(small ? 3450:2520,2.35);
  const turbine=band(3600,1.46);
  const starter=band(v8 ? 870:1210,1.85);
  const cabin=low(v8 ? 435:580), bass=low(28);
  const flutter=low(11), rush=low(510), rasp=low(2350);
  const wall=low(7150), block=band(v8 ? 246:361,1.43), rocker=band(5150,1.1);
  const plenum=band(small ? 550:292,1.29),timing=band(small ? 2200:1670,1.03);
  const leak=low(275);
  const intakeMouth=low(small ? 1030:1770);
  const overrun=band(small ? 228:139,1.27);
  const pinion=band(v8 ? 2150:2930,2.12);
  const clutch=band(418,1.35);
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
  const pulseFall=1-pole(v8 ? 86:small ? 157:115), tickFall=1-pole(240);
  const runner=v8 ? [1.01,.93,1.04,.86,.92,1.03,.9,1.09]:[1.03,.96,1,.91];
  const rateSlew=pole(6.6), airSlew=pole(5.2), tailSlew=pole(10);
  const portRing=band(375,1.87);
  const lowPort=band(117,1.12);
  const portFall=1-pole(51);
  const bypass=band(1550,1.93);
  const outlet=band(91,1.03);
  const tailpipe=band(284,1.73);
  const puffFall=1-pole(37);
  const randomState=new Uint32Array([0x5a4d2c5f]);
  function random() {
    randomState[0]=Math.imul(randomState[0],1664525)+1013904223;
    return randomState[0]/2147483648-1;
  }
  // Keep numeric history in reusable storage on the audio thread.
  const state={
    draw:0,valves:0,plume:0,phase:1,event:0,rpm:0,
    effort:0,air:0,amp:0,flare:0,engaged:false,first:0,
    cranking:false,lastLive:false,runOut:0,afterStart:0,suction:0,fanSpeed:0,
    bankCharge:0,bankGap:1,bankNote:0,venting:0,puff:0,lip:0,
    a:0,b:0,clack:0,mechanical:0,turbinePhase:0,starterPhase:0,
    jitter:0,breath:0,cut:0,cab:0,bay:0,
  };

  function bankPressure(r:number,z:number,idle:number,motion:number,airFlow:number,tailNoise:number,train:number) {
    const pressure=Math.abs(state.bankCharge);
    const overlap=.44+1.12*pressure;
    const separated=Math.max(0,1-state.rpm/2900);
    const puffSound=outlet(state.lip*(1+.72*z))*1.05+
      tailpipe(state.lip*.74+state.puff*(1.34*r+.79*z))+
      state.puff*(.61*airFlow+.45*tailNoise+.56*train);
    state.lip*=pulseFall;
    state.puff*=puffFall;
    const bankSound=puffSound*separated*2.12+firingBass(state.a+state.b+.74*z)*(.63+idle*.82)+
      logResonance(state.bankNote*(1+.57*z))*.59+
      portRing(state.bankCharge*(1+.44*r))*(.42+.46*state.effort)+
      lowPort(state.bankCharge)*(.39+.64*idle)+
      manifoldBlast(r)*(.46+1.12*state.effort+.28*idle+overlap)+
      lifters(z)*(.1+.18*motion+.2*pressure)*(.58+.18*state.bankGap);
    state.bankNote*=pulseFall;
    state.bankCharge*=portFall;
    return bankSound;
  }

  function valvetrain(r:number,z:number,motion:number,train:number,bay:number) {
    const tick=stem((state.mechanical+.31)*(r+.3*z));
    const hiss=timing(z)*(.12+.48*state.mechanical)+rocker(r)*(.08+.22*state.mechanical);
    const texture=(plenum(z)*.73+block(r)*1.04+leak(z)*.82)*
      (.19+1.72*state.effort+.46*motion)*(.78+.42*state.mechanical+.34*(state.a+state.b));
    const cooling=fan(z)*(.043+.092*state.fanSpeed+.29*state.afterStart)*(.44+.48*state.mechanical+motion);
    const topEnd=(tick*.144+hiss*.38+state.mechanical*.074*r)*(.48+.38*motion)*(v8 ? .83:1);
    return (topEnd+cooling+train*(small ? .52:.34)*(.6+.38*motion))*(.84+2*bay)+
      texture*(small ? .87:.83);
  }

  function turbocharger(r:number,z:number,wind:number) {
    // The recirculation valve vents stored boost as the throttle closes.
    const relief=Math.max(0,state.air-state.effort);
    state.venting=Math.max(relief,state.venting*(1-9/rate));
    const flow=state.air*state.air;
    state.turbinePhase+=(670+1680*flow)/rate;
    if(state.turbinePhase>=1)state.turbinePhase-=1;
    const spool=turbine(r)*(.071*flow+.4*state.venting)+
      Math.sin(tau*state.turbinePhase)*.011*flow+wind*(.09*flow+.29*state.venting)+
      bypass(z)*state.venting*(1.26+.67*state.valves);
    return spool;
  }

  function intakePressure(r:number,spray:number,motion:number,edge:number) {
    // Intake draw has a softer leading edge. Turbulent flow is strongest
    // while the port is open and as charge builds under throttle.
    const opening=intakeRise(state.draw);
    const breathNoise=chargeAir(r)*(.36+.38*state.valves+.6*opening);
    const airBox=intake(intakeMouth(opening)+.27*breathNoise)*(.36+.70*state.effort);
    const reed=induction(airBox+.12*spray+.21*breathNoise);
    return (airBox*.34+reed*.26)*(.21+state.effort*.88+motion*.41)*edge+
      breathNoise*(.067+.42*state.effort+.18*motion);
  }

  function cycle(ripple:number,idle:number,motion:number,firing:boolean,crank:boolean,prime:boolean,burble:number) {
    // Phase advances through a firing interval at the measured crank speed.
    const step=state.rpm*order.length/(120*rate)*(1+ripple*.08);
    state.phase+=step;
    if(step>0 && state.phase>=1) {
      state.phase-=1;
      const cylinder=order[state.event];
      state.jitter=random()*(v8 ? .42:.31);
      const charge=firing ? .5+state.effort*1.12+state.flare*.87+state.afterStart*.18 :
        (crank ? .19:prime ? 0:.185+.31*motion+state.cut*burble*.25);
      const power=charge*runner[cylinder-1]*(1+random()*(.105+(v8 ? .38:.21)*idle));
      cylinderPressures[state.event]=power;
      state.event=(state.event+1)%order.length;
      state.clack+=power;
      state.mechanical=prime ? 0:.6+random()*.3;
    }
    if(state.phase>=outAt && state.phase-step<outAt){
      const slot=(state.event+outIndex)%order.length;
      const second=secondPort[slot];
      const released=cylinderPressures[slot];
      if(second)state.b+=released;
      else state.a+=released;
      state.plume=released*(1+random()*.24);
      if(v8){
        // One bank can fire twice in 90 degrees or wait 270 degrees.
        // A short gap leaves more residual pressure in that manifold.
        const gap=bankGaps[slot];
        state.bankGap=gap;
        state.bankCharge=released*(1.62-.31*gap)*(second ? -1:1);
        state.bankNote+=state.bankCharge;
        // At low engine speed the puff dies away before the next blowdown.
        // A longer gap lets the pressure fall before the next puff.
        const wake=released*(second ? .71:1.25)*(.42+.34*gap);
        state.lip+=wake;
        state.puff=wake;
      }
    }
    if(state.phase>=inAt && state.phase-step<inAt){
      const slot=(state.event+inIndex)%order.length;
      state.draw+=cylinderPressures[slot]*(1+.11*random());
      state.valves=.85+.15*random();
    }
  }

  return function render(out:Float32Array,p:EngineSignal) {
    const live=p.rpm>0 || p.stage===1;
    const firing=p.ignition>0 && live;
    const crank=p.stage===2 && live, prime=p.stage===1 && live;
    if(!live && state.amp<.00001) {
      out.fill(0);
      state.engaged=false;
      state.rpm=0;state.phase=1;state.event=0;
      state.fanSpeed=state.suction=state.runOut=state.afterStart=0;
      state.puff=state.lip=state.venting=state.draw=state.valves=state.plume=0;
      state.a=state.b=state.clack=state.mechanical=state.bankCharge=state.bankNote=0;
      cylinderPressures.fill(0);
      state.cranking=state.lastLive=false;
      return;
    }
    // Use the actual initial viewpoint. Subsequent camera and roof changes
    // crossfade for about 66 ms (95%) on the audio clock, even at low FPS.
    if(live && !state.lastLive){state.cab=p.cab;state.bay=p.bay;}
    if(crank!==state.cranking || live!==state.lastLive)state.first=1;
    if(state.cranking && firing){state.runOut=1;state.afterStart=1;}
    state.lastLive=live;state.cranking=crank;
    if(firing && !state.engaged && state.rpm<680)state.flare=1;
    if(state.engaged && !firing)state.cut=state.effort;
    state.engaged=firing;
    const target=live ? (crank ? Math.min(p.rpm,v8 ? 185:231):p.rpm):0;
    const drive=p.load;
    const boost=v8 ? 0:p.boost;
    const rushLevel=(.5+p.hiss*1.4);
    const tail=p.straight ? 1.37:1;
    const grit=.7+p.dirt*.6;
    const edge=.45+p.growl;
    const n=out.length;
    for(let i=0;i<n;i++) {
      state.cab+=viewSlew*(p.cab-state.cab);
      state.bay+=viewSlew*(p.bay-state.bay);
      state.rpm+=rateSlew*(target-state.rpm);
      state.effort+=airSlew*(drive-state.effort);
      state.air+=airSlew*(boost-state.air);
      state.amp+=tailSlew*((live ? 1:0)-state.amp);
      state.flare*=1-7/rate;
      state.afterStart*=1-2.2/rate;
      state.runOut*=1-22/rate;
      state.cut*=1-10/rate;
      const r=random(),z=random();
      state.first*=1-122/rate;
      const motion=Math.min(1,state.rpm/5600);
      const idle=1-Math.min(1,state.rpm/1900);
      // The belt and cooling fan coast down more slowly than inlet flow.
      state.fanSpeed+=fanSlew*(motion-state.fanSpeed);
      state.suction+=pumpSlew*(Math.min(1,motion*1.6)*(1-state.effort)-state.suction);
      const rough=flutter(r)*2.6+idle*state.jitter;
      cycle(rough,idle,motion,firing,crank,prime,p.burble);
      const spray=(state.a+state.b)*(.21+.15*state.effort)*r;
      const l=left(state.a*(1+.23*r)),h=(v8 || small) ? right(state.b*(1+.27*z)):0;
      const vent=exhaustRise(l+h);
      const collector=small ? vent+state.air*.67*(turbineIn(vent)-vent):vent;
      const throat=underfloor(collector);
      const wave=packing(throat+.35*collector);
      const airFlow=rush(r)*(.27+.37*state.effort)+.18*rasp(z);
      const bassMode=body(wave+.32*collector+.79*airFlow*(.49+state.effort));
      const bark=frontBox(wave+.61*collector+.47*airFlow);
      const upper=snarl(throat+.4*spray+.27*airFlow);
      const portSound=intakePressure(r,spray,motion,edge);
      const train=valveSeat(z)*(.29+.44*state.valves+.7*state.mechanical);
      const tailNoise=collectorAir(z)*(.41+.72*state.plume);
      const uneven=v8 ? bankBody(l-h):0;
      const surge=airMeter(r);
      const bankSound=v8 ? bankPressure(r,z,idle,motion,airFlow,tailNoise,train):0;
      const wind=inductionAir(z);
      const hardware=valvetrain(r,z,motion,train,state.bay);
      const spool=v8 ? 0:turbocharger(r,z,wind);
      const coast=firing ? 1:.27;
      // With the injectors cut, compression and pumping still move air
      // through the cylinders. Retain engine order under engine braking.
      const compression=overrun(wave+.58*collector+state.clack*.6)*state.suction;
      const turbulence=(.1+state.effort+.34*motion)*coast;
      const exhaust=bassMode*(v8 ? .64:.84)*(.31+p.rumble)+
        bark*(v8 ? .48:.37)+upper*(v8 ? .93:.34)*edge+
        (v8 ? .41*(l-h)+.5*uneven+bankSound:.1*collector)+wave*.24+compression*(small ? .78:.67)+
        tailNoise*(.14+state.effort*.78+.39*motion)*(1+1.87*surge)*grit+
        (.016+.084*p.straight)*grit*spray;
      const inlet=portSound+wind*.13*turbulence*rushLevel+spool*rushLevel;
      let mix=tail*exhaust+inlet*(small ? 1.13:.86)+
        hardware+airFlow*turbulence*.58+(.065+p.raw*.48)*(state.a+state.b+spray);
      mix+=upper*(p.resonance-.4)*.8;
      state.draw*=intakeFall;state.valves*=tickFall;state.plume*=pulseFall;
      state.a*=pulseFall;state.b*=pulseFall;state.clack*=tickFall;state.mechanical*=tickFall;
      const teeth=pinion(r),engage=clutch(r+z);
      if(crank || prime) {
        // The starter slows as the next cylinder comes up on compression.
        const crankLoad=.5+.5*Math.cos(tau*state.phase+.39);
        const speed=prime ? 865:(v8 ? 161:121)*state.rpm/60*(1.11-.24*crankLoad);
        state.starterPhase=(state.starterPhase+speed/rate)%1;
        const motor=Math.sin(tau*state.starterPhase)+.32*Math.sin(3*tau*state.starterPhase);
        mix=prime ? (.003*motor+.017*wind):mix*.51+
          (.133*motor+.84*starter(r)+.31*wind+.29*teeth+.47*engage)*(.29+.52*crankLoad+.58*state.mechanical)+
          (.34*r+2.32*engage+1.08*teeth)*state.first;
      }
      mix+=state.first*(crank ? .23:.09)*(r+wind)+state.runOut*(.46*teeth+.53*engage+.18*wind);
      const clean=mix-bass(mix);
      const closed=cabin(clean);
      const pressure=wall(clean+state.cab*(.75*closed-.85*clean));
      state.breath+=.002*(Math.abs(pressure)-state.breath);
      const scale=state.amp*(v8 ? .55:.63)*(.78+.16*state.effort);
      const x=scale*pressure/(.86+.6*state.breath);
      // Bound hard transients even at full master gain with the open
      // exhaust. Most of the signal stays below this second, soft knee.
      const y=x/(1+Math.abs(x)*(.31+.48*p.dirt));
      const over=Math.abs(y)-.66;
      out[i]=over<=0 ? y:Math.sign(y)*(.66+.205*over/(.205+over));
    }
  };
}
