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
  function low(hz:number) {
    const c=pole(hz);
    let y=0;
    return (x:number)=>y+=c*(x-y);
  }
  // Band-pass section for a stationary acoustic mode of the pipe or air box.
  function band(hz:number,q:number) {
    const w=tau*hz/rate, alpha=Math.sin(w)/(2*q);
    const a=2*Math.cos(w)/(1+alpha), b=(alpha-1)/(1+alpha), k=alpha/(1+alpha);
    let s1=0,s2=0;
    return (x:number)=>{
      const y=x*k+s1;
      s1=a*y+s2;
      s2=b*y-x*k;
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
  const left=pipe(v8 ? 3.21:small ? 1.62:2.0,.43,3100);
  const right=pipe(5.87,.53,2160);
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
  const fanSlew=pole(.57), pumpSlew=pole(3.6);
  const pulseFall=1-pole(v8 ? 95:small ? 157:115), tickFall=1-pole(240);
  const runner=v8 ? [1.01,.93,1.04,.86,.92,1.03,.9,1.09]:[1.03,.96,1,.91];
  const rateSlew=pole(6.6), airSlew=pole(5.2), tailSlew=pole(10);
  let phase=1,event=0,rpm=0,effort=0,air=0,amp=0,flare=0,engaged=false;
  let first=0,cranking=false,lastLive=false;
  let runOut=0,afterStart=0,suction=0,fanSpeed=0;
  let a=0,b=0,clack=0,mechanical=0,turbinePhase=0,starterPhase=0;
  let randomState=0x5a4d2c5f,jitter=0,breath=0,cut=0;
  function random() {
    randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;
    return randomState/2147483648-1;
  }
  return function render(out:Float32Array,p:EngineSignal) {
    const live=p.rpm>0 || p.stage===1;
    const firing=p.ignition>0 && live;
    const crank=p.stage===2 && live, prime=p.stage===1 && live;
    if(!live && amp<.00001) {
      out.fill(0);
      engaged=false;
      rpm=0; phase=1;event=0;fanSpeed=suction=runOut=afterStart=0;
      return;
    }
    if(crank!==cranking || live!==lastLive)first=1;
    if(cranking && firing){runOut=1;afterStart=1;}
    lastLive=live;cranking=crank;
    if(firing && !engaged && rpm<680) {
      phase=1;
      flare=1;
    }
    if(engaged && !firing)cut=effort;
    engaged=firing;
    const target=live ? (crank ? Math.min(p.rpm,v8 ? 185:231):p.rpm):0;
    const drive=p.load;
    const boost=v8 ? 0:p.boost;
    const rushLevel=(.5+p.hiss*1.4);
    const tail=p.straight ? 1.37:1;
    const grit=.7+p.dirt*.6;
    const edge=.45+p.growl;
    const n=out.length;
    for(let i=0;i<n;i++) {
      rpm+=rateSlew*(target-rpm);
      effort+=airSlew*(drive-effort);
      air+=airSlew*(boost-air);
      amp+=tailSlew*((live ? 1:0)-amp);
      flare*=1-7/rate;
      afterStart*=1-2.2/rate;
      runOut*=1-22/rate;
      cut*=1-10/rate;
      const r=random(),z=random();
      first*=1-122/rate;
      const motion=Math.min(1,rpm/5600);
      const idle=1-Math.min(1,rpm/1900);
      // The belt and cooling fan coast down more slowly than inlet flow.
      fanSpeed+=fanSlew*(motion-fanSpeed);
      suction+=pumpSlew*(Math.min(1,motion*1.6)*(1-effort)-suction);
      const rough=flutter(r)*2.6+idle*jitter;
      // Phase advances through a firing interval at the measured crank speed.
      // Each event charges exactly one manifold. Opposite banks have unequal
      // pulse spacing even though the cross-plane crank fires every 90 degrees.
      phase+=rpm*order.length/(120*rate)*(1+rough*.08);
      if(phase>=1) {
        phase-=1;
        const cylinder=order[event];
        event=(event+1)%order.length;
        jitter=random()*.28;
        const charge=firing ? .5+effort*1.12+flare*.87+afterStart*.18 :
          (crank ? .19:prime ? 0:.185+.31*motion+cut*p.burble*.25);
        const power=charge*runner[cylinder-1]*(1+random()*(.082+.133*idle));
        if(v8 && cylinder%2===0)b+=power;
        else a+=power;
        clack+=power;
        mechanical=prime ? 0:.6+random()*.3;
      }
      const spray=(a+b)*(.21+.15*effort)*r;
      const l=left(a*(1+.23*r)),h=v8 ? right(b*(1+.27*z)):0;
      const collector=l+h;
      const throat=underfloor(collector);
      const wave=packing(throat+.35*collector);
      const airFlow=rush(r)*(.27+.37*effort)+.18*rasp(z);
      const bassMode=body(wave+.32*collector+.79*airFlow*(.49+effort));
      const bark=frontBox(wave+.61*collector+.47*airFlow);
      const upper=snarl(throat+.4*spray+.27*airFlow);
      const airBox=intake(intakeMouth(clack)+.2*r)*(.36+.70*effort);
      const reed=induction(airBox+.2*spray+.12*z);
      const wind=inductionAir(z);
      const tick=stem((mechanical+.31)*(r+.3*z));
      const hiss=timing(z)*(.12+.48*mechanical)+rocker(r)*(.08+.22*mechanical);
      const texture=(plenum(z)*.73+block(r)*1.04+leak(z)*.82)*
        (.19+1.72*effort+.46*motion)*(.78+.42*mechanical+.34*(a+b));
      const relief=Math.max(0,air-effort);
      const flow=air*air;
      turbinePhase+=(670+1680*flow)/rate;
      if(turbinePhase>=1)turbinePhase-=1;
      const spool=v8 ? 0:turbine(r)*(.071*flow+.28*relief)+
        Math.sin(tau*turbinePhase)*.008*flow+wind*(.095*flow+.20*relief);
      const coast=firing ? 1:.27;
      // With the injectors cut, compression and pumping still move air
      // through the cylinders. Retain engine order under engine braking.
      const compression=overrun(wave+.58*collector+clack*.6)*suction;
      const cooling=fan(z)*(.043+.092*fanSpeed+.29*afterStart)*(.44+.48*mechanical+motion);
      const turbulence=(.1+effort+.34*motion)*coast;
      const exhaust=bassMode*(v8 ? 1.47:.96)*(.31+p.rumble)+
        bark*(v8 ? .68:.47)+upper*(v8 ? .74:.47)*edge+
        (v8 ? .78*(l-h):.11*collector)+wave*.3+compression*(small ? 1.04:.94)+
        (.016+.084*p.straight)*grit*spray;
      const inlet=(airBox*.69+reed*.38)*(.31+effort*1.28+motion*.55)*edge+
        wind*.13*turbulence*rushLevel+spool*rushLevel;
      const topEnd=(tick*.144+hiss*.38+mechanical*.074*r)*(.48+.38*motion)*(v8 ? .83:1);
      let mix=tail*exhaust+inlet*(small ? 1.13:.86)+(topEnd+cooling)*(.84+2*p.bay)+
        texture*(small ? .87:.83)+airFlow*turbulence*.58+(.065+p.raw*.48)*(a+b+spray);
      mix+=upper*(p.resonance-.4)*.8;
      a*=pulseFall;b*=pulseFall;clack*=tickFall;mechanical*=tickFall;
      const teeth=pinion(r),engage=clutch(r+z);
      if(crank || prime) {
        const speed=prime ? 865:(v8 ? 278:346)*(1+.13*Math.cos(tau*phase))*(1-.32*first);
        starterPhase=(starterPhase+speed/rate)%1;
        const motor=Math.sin(tau*starterPhase)+.41*Math.sin(3*tau*starterPhase);
        mix=prime ? (.009*motor+.017*wind):mix*.42+
          (.14*motor+.71*starter(r)+.39*wind+.22*teeth)*(.35+mechanical)+
          (.55*r+3.6*engage+1.9*teeth)*first;
      }
      mix+=first*(crank ? .27:.09)*(r+wind)+runOut*(.46*teeth+.53*engage+.18*wind);
      const clean=mix-bass(mix);
      const closed=cabin(clean);
      const pressure=wall(clean+p.cab*(.75*closed-.85*clean));
      breath+=.002*(Math.abs(pressure)-breath);
      const scale=amp*(v8 ? .58:.63)*(.78+.16*effort);
      const x=scale*pressure/(.86+.6*breath);
      // Bound hard transients even at full master gain with the open
      // exhaust. Most of the signal stays below this second, soft knee.
      const y=x/(1+Math.abs(x)*(.31+.48*p.dirt));
      const over=Math.abs(y)-.66;
      out[i]=over<=0 ? y:Math.sign(y)*(.66+.205*over/(.205+over));
    }
  };
}
