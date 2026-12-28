import {liftDrive} from "../liftDrive";
import {flapRate,slatRate} from "./highLift";
import {gearSound} from "./gearSound";
import {spoilerWake} from "./spoilerSound";
import {bladesPerFan,combinationTones,fanHz,inboard,tipMach} from "./fan";
import {hpHz,ipHz} from "./core";
import {groundSound} from "../jet/groundSound";
import {bodyGear,engines,noseGear} from "./dimensions";
import type {Circuit} from "./circuit";

type Eye={x:number;y:number;z:number;rightX:number;rightZ:number};
type Listener={x:number;y:number;z:number;yaw:number};

// Four separate fan orders and broadly filtered fan and jet noise. Frequencies
// and balance are estimates. No recorded engine or ambient samples are used.
export function widebodySound(ctx:BaseAudioContext,out:AudioNode){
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
  const set=(a:AudioParam,value:number)=>a.setTargetAtTime(value,ctx.currentTime,.064);
  const noise=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  function wash(to:AudioNode,offset:number,q:number){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),depth=ctx.createGain();
    filter.type="bandpass";filter.Q.value=q;
    source.buffer=noise;source.loop=true;
    source.connect(filter).connect(depth).connect(to);
    source.start(0,offset);
    depth.gain.value=0;
    return (f:number,d:number)=>{set(filter.frequency,f);set(depth.gain,d);};
  }
  function whine(to:AudioNode,wave?:PeriodicWave){
    const rotor=ctx.createOscillator(),tone=ctx.createGain();
    if(wave)rotor.setPeriodicWave(wave);
    tone.gain.value=0;
    rotor.connect(tone).connect(to);
    rotor.start();
    return (hz:number,gain:number)=>{
      set(rotor.frequency,Math.max(12,hz));set(tone.gain,gain);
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
  // The sleeve motor runs during travel. Flow through the cascade
  // depends on actual fan speed and stays audible during spool-down.
  function reverser(pan:AudioNode,i:number){
    const drive=whine(pan,blades),rumble=wash(pan,.67+1.46*i,.84),rush=wash(pan,1.94+1.71*i,.56);
    return (s:Circuit,open:number,spin:number,distance:number,front:number)=>{
      const load=Math.min(1,Math.max(0,(s.n1[i]-21)/34));
      const moving=open>0 && open<1;
      drive(334+75*Math.sin(open*Math.PI)+i*3,moving ? distance*.015:0);
      // The bypass stream now projects forward and out to the sides.
      // Let the two jets buffet independently as the fans accelerate.
      const flow=open*distance*(1+.32*front-.29*front*front)*Math.min(1,spin/10);
      const t=s.elapsed;
      const pulse=1+.102*Math.sin(19.6*t+1.2*i)+.087*Math.sin(t*(31.5-i)+Math.sin(t*4.2));
      rumble(71+2.25*spin,flow*(.089+1.86*load**1.54)*pulse);
      rush(281+11.6*spin,flow*(.027+.241*load**1.27)*(.6+.4*pulse));
    };
  }
  const layers=engines.map(({x,y,z},i)=>{
    const pan=ctx.createStereoPanner();
    pan.connect(direct);pan.connect(wall);
    const {real,imag}=combinationTones(i);
    const buzz=ctx.createPeriodicWave(real,imag);
    const fan=whine(pan,blades),shaft=whine(pan,buzz),coreTone=whine(pan),ipTone=whine(pan);
    const intake=wash(pan,.57*i,.87),core=wash(pan,2.89+.73*i,.9);
    const exhaust=wash(pan,.43+.88*i,.63),start=wash(pan,2.16+.51*i,2.36);
    const bladeWash=wash(pan,1.24+i*1.33,5.5);
    const cascade=inboard(i) ? reverser(pan,i):undefined;
    return (s:Circuit,view:number,seat:boolean,listener?:Listener,eye?:Eye)=>{
      const power=s.n1[i]/100,spin=fanHz(s.n1[i]),run=Math.min(1,power*7);
      const state=s.cores[i],working=Math.max(0,(power-.2)/.74);
      const hp=state.n3/100,ip=state.n2/100;
      const starter=state.air*(1-.72*hp);
      const reverse=cascade ? s.controls.reversers:0;
      let distance=seat && z>0 ? .38:1,azimuth=view*z/29,front=0;
      if(listener){
        const lateral=-z-listener.x,aft=x-listener.z;
        const range=Math.hypot(lateral,aft,y-listener.y);
        distance=Math.min(1.38,18/range);
        front=aft/range;
        azimuth=.85*(lateral*Math.cos(listener.yaw)-aft*Math.sin(listener.yaw))/range;
      }else if(eye){
        const dx=x+2-eye.x,dz=z-eye.z;
        const range=Math.max(2,Math.hypot(dx,dz,y-eye.y));
        distance=Math.min(1.52,38/(range+12));
        front=dx/range;
        azimuth=(dx*eye.rightX+dz*eye.rightZ)/range;
      }
      const inlet=distance*(1+.48*front),rear=distance*(1-.61*front);
      const surge=.95+.029*Math.sin(s.elapsed*(2.47+i*.076))+.021*Math.sin(s.elapsed*4.1+i*.7);
      set(pan.pan,Math.max(-.9,Math.min(.9,azimuth)));
      // The starter drives the core before the fan reaches idle. The
      // compressor tone and combustion rise on different time scales.
      start(492+hp*2820*(state.starter ? 1:.57+.43*state.air),distance*starter*.116);
      coreTone(hpHz(state.n3)*6,distance*(starter*.0052+hp*.0047));
      ipTone(ipHz(state.n2)*7,inlet*ip*.0063);
      const passage=bladesPerFan*spin;
      fan(passage,inlet*run*(.0051+.0064*working)*surge);
      // Broad skirts around the blade tone follow changing fan speed.
      bladeWash(1.013*passage,inlet*run*working*.173);
      const mach=tipMach(s.n1[i],s.airspeed,s.height);
      const shock=Math.min(1,Math.max(0,(mach-.985)/.275));
      const projected=Math.max(0,front);
      const face=.087+projected*(2.37-1.05*projected);
      shaft(spin,run*distance*face*.147*shock*shock*(3-2*shock)*surge);
      const flame=state.lit ? .264+working*1.41+state.fire*1.37:.03;
      core(65+41*power,rear*Math.max(run,state.fire)*surge*flame);
      intake(341+657*power,inlet*Math.max(run,ip)*(.026+.066*working));
      exhaust(204+127*power,rear*(run*(.056+.166*working)*(1-.72*reverse)+.176*state.fire));
      cascade?.(s,reverse,spin,distance,front);
    };
  });
  const wind=wash(compress,3.8,.55);
  const buffet=wash(compress,5.21,1.2);
  // Flap edge noise is broad and changes with airspeed. The lower,
  // unsteady pressure fluctuations follow the spoilers on that wing.
  // Route each side through the same cabin insulation as the engines.
  const wings=[-1,1].map(side=>{
    const pan=ctx.createStereoPanner();
    pan.connect(direct);pan.connect(wall);
    const edge=wash(pan,side<0 ? .32:3.9,.78);
    const slot=wash(pan,side<0 ? 4.27:2.86,1.12);
    const brakes=ctx.createStereoPanner();
    brakes.connect(direct);brakes.connect(wall);
    const wake=wash(brakes,side<0 ? 1.97:5.52,1.07);
    const vortex=wash(brakes,side<0 ? 4.12:1.78,.74);
    // Read at a few samples per second. The two wings encounter
    // different packets of turbulence without a regular pulse.
    const turbulence=(t:number)=>{
      const i=Math.floor(t),u=t-i;
      const k=(i+(side<0 ? 7109:19713))%samples.length;
      return samples[k]+(samples[(k+1)%samples.length]-samples[k])*u*u*(3-2*u);
    };
    let open=false;
    return (s:Circuit,speed:number,eye?:Eye)=>{
      const dx=42-(eye?.x??35),dz=side*21.5-(eye?.z??0);
      const distance=Math.hypot(dx,dz,6+.18*s.controls.tip(side)-(eye?.y??6));
      const azimuth=eye ? (dx*eye.rightX+dz*eye.rightZ)/Math.max(1,distance):side*.56;
      set(pan.pan,.88*azimuth);
      // Roll off the gain above approach speed. Frequency still follows
      // the airspeed through a high-speed deployment.
      const flow=speed<.84 ? speed:.84+.14*(1-Math.exp(-7.14*(speed-.84)));
      const dynamic=flow**2.5*Math.min(1.27,32/(distance+11));
      const gust=1+.16*Math.sin(s.elapsed*8.9+side)+.09*Math.sin(s.elapsed*14.3-side);
      edge(344+689*speed,dynamic*s.flaps*(.122+.021*gust));
      slot(591+1168*speed,dynamic*s.slats**1.5*(.067+.018*gust));
      const source=spoilerWake(s.controls,side,eye);
      if(source){
        set(brakes.pan,.91*source.pan);
        // Approximate sixth-power energy scaling with cubic pressure.
        // A low wake and brighter side edges replace a single centre
        // frequency. Both stay broadband throughout deployment.
        const t=s.elapsed,eddies=1+.24*turbulence(4.75*t)+.15*turbulence(12.3*t+3579);
        const level=flow**3*source.gain*(1-.29*s.controls.dump);
        wake(65+101*speed/(.46+.55*source.height),level*eddies*3.04);
        vortex(494+792*speed,level*(.23+.1*s.flaps)*(.6+.4*eddies));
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
    return {bus,update(energy:number,deck:boolean,eye?:Eye){
      const dx=x-(eye?.x??x),dz=-(eye?.z??0);
      const distance=Math.max(3,Math.hypot(dx,dz,(eye?.y??1)-1));
      set(stereo.pan,eye ? (deck ? .23:.84)*(dx*eye.rightX+dz*eye.rightZ)/distance:0);
      set(bus.gain,deck ? .45+9/(distance+9):Math.min(1.26,27/(distance+8)));
      strut(65+29*energy,energy*(deck ? 2.05:2.83));
      rattle(214+73*energy,energy*energy*(deck ? .34:.51));
    }};
  }
  const mains=contactSound(bodyGear,.16),nose=contactSound(noseGear,2.32);
  const roll=wash(mains.bus,.84,.8),scrub=wash(mains.bus,3.38,2.9);
  const forward=wash(nose.bus,4.9,1.75);
  const undercarriage=gearSound(ctx,direct,wall,samples,wash);
  // Independent drive trains at the front and rear spar. The two
  // sources on either wing share a motor tone. Weight their directions
  // by inverse square distance so a camera near one hears that side.
  const transmission=ctx.createBiquadFilter();
  transmission.type="lowpass";transmission.Q.value=-2;
  transmission.connect(compress);
  function drive(leading:boolean){
    return liftDrive(ctx,transmission,noise,leading,(eye:Eye|undefined,deck:boolean)=>{
      const dx=(leading ? 32:42)-(eye?.x??35),dy=5.7-(eye?.y??6),z=eye?.z??0;
      const arm=leading ? 19:14;
      const a=dx*dx+dy*dy+9,left=a+(z-arm)**2,right=a+(z+arm)**2;
      const dz=arm*(right-left)/(left+right)-z;
      const pan=eye ? (dx*eye.rightX+dz*eye.rightZ)/Math.hypot(dx,dy,dz,1):0;
      return {pan:pan*.84,level:(deck ? .46:1)*13/(7+Math.sqrt(Math.min(left,right)))};
    },leading ? {pitch:.84,noiseLevel:.41,toneLevel:2.05,runup:.23}:
      {pitch:.77,noiseLevel:.64,toneLevel:1.34,runup:.18});
  }
  const leading=drive(true),trailing=drive(false);
  let lastFlap=0,lastSlat=0,lastTime=-1;
  function release(){
    if(lastTime<0)return;
    lastTime=-1;
    undercarriage.release();
    leading.release();trailing.release();
  }
  function mechanisms(s:Circuit,deck:boolean,wet:number,eye?:Eye){
    const dt=s.elapsed-lastTime;
    const {flap,slat}=s.highLift;
    set(transmission.frequency,deck ? 760:1920);
    if(lastTime>=0 && dt>0 && dt<=1.21){
      const front=slat-lastSlat,rear=flap-lastFlap;
      leading.move(Math.sign(front),Math.min(1,Math.abs(front)/(dt*slatRate)),eye,deck);
      trailing.move(Math.sign(rear),Math.min(1,Math.abs(rear)/(dt*flapRate)),eye,deck);
    }else if(dt!==0)release();
    lastTime=s.elapsed;lastSlat=slat;lastFlap=flap;
    undercarriage.update(s.gear,dt,s.airspeed,eye);
    const speed=Math.min(1.35,s.airspeed/88);
    const g=s.gearState,front=g.legs[0].axles[0];
    mains.update(g.mains,deck,eye);
    nose.update(g.nose,deck,eye);
    // Rubber scrub follows slip at the ten main axles. The nose pair
    // spins up separately under the flight deck as the pilot lowers it.
    const runway=Math.min(1,s.speed/74)*g.rolling;
    const slip=Math.min(1,g.mainScrub/55);
    const noseSlip=Math.min(1,front.slip/62);
    scrub(570+810*slip,slip*(deck ? .063:.29)*(1-.47*wet));
    forward(157+910*noseSlip,((front.contact ? runway*.13:0)+noseSlip*.207*(1-.47*wet))*(deck ? .54:1));
    const texture=.86+.14*Math.sin(s.wheelDistance*.416);
    roll(64+68*runway-43*slip,runway*texture*(deck ? .58:.94)*(1+1.3*slip));
    const drag=.11*s.flaps+s.controls.spoilers*.24;
    for(const wing of wings)wing(s,speed,eye);
    buffet(98+63*speed,speed**2*drag*(deck ? .26:.52));
    wind(213+343*speed,(.004+speed**2*(deck ? .136:.08))*(1+.17*wet));
  }
  let trip:ReturnType<typeof groundSound>|undefined;
  let visiting=false;
  return (s:Circuit,pan:number,seat:boolean,mute:boolean,deck=false,listener?:Listener,gain=1,wet=0,eye?:Eye)=>{
    if(!mute && s.passenger){
      if(!visiting){release();set(volume.gain,0);visiting=true;}
      trip??=groundSound(ctx,out,noise);
      trip.update(s.passenger,s.elapsed,gain,wet);
      return;
    }
    if(visiting){trip?.quiet();visiting=false;}
    volume.gain.setTargetAtTime(mute ? 0:gain*(seat ? .52:deck ? .56:.79),ctx.currentTime,mute ? .019:.064);
    if(mute){release();return;}
    set(wall.frequency,listener ? listener.y>8 ? 560:735:465);
    set(direct.gain,deck ? 0:1);set(cabin.gain,listener ? .48:deck ? .29:0);
    mechanisms(s,deck,wet,eye);
    layers.forEach(layer=>layer(s,pan,seat,listener,eye));
  };
}
