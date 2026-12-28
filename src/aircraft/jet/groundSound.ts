import {belt,hall,type Passenger} from "./arrivals";
import {apronZ,claim,streetZ} from "./alderArrival";
import {indoors} from "./pier";
import {cruise} from "./ferry";
import {clamp} from "./engines";

// Share the host's noise buffer. Allocate the graph on first disembarkation.
export function groundSound(ctx:BaseAudioContext,out:AudioNode,samples:AudioBuffer){
  const master=ctx.createGain(),colour=ctx.createBiquadFilter();
  const limit=ctx.createDynamicsCompressor();
  master.gain.value=0;
  colour.type="lowpass";colour.Q.value=-3;
  limit.threshold.value=-14;limit.ratio.value=4;limit.attack.value=.005;
  colour.connect(limit).connect(master).connect(out);
  const set=(a:AudioParam,v:number,tau=.052)=>a.setTargetAtTime(v,ctx.currentTime,tau);
  const body=ctx.createStereoPanner();
  body.connect(colour);
  function layer(to:AudioNode,kind:"noise"|"sine"|"triangle",q=.8){
    const bus=ctx.createGain();
    bus.gain.value=0;bus.connect(to);
    let freq:AudioParam;
    if(kind==="noise"){
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      filter.type="bandpass";filter.Q.value=q;freq=filter.frequency;
      source.buffer=samples;source.loop=true;
      source.connect(filter).connect(bus);source.start(0,Math.random()*samples.duration);
    }else{
      const o=ctx.createOscillator();
      o.type=kind;freq=o.frequency;o.connect(bus);o.start();
    }
    return (hz:number,level:number,tau=.075)=>{
      set(freq,hz,.046);set(bus.gain,level,tau);
    };
  }
  const fundamental=layer(body,"sine"),intake=layer(body,"triangle"),motor=layer(body,"sine");
  const rumble=layer(colour,"noise",.64),air=layer(colour,"noise",.81),rain=layer(colour,"noise",.56);
  const breeze=[-1,1].map(s=>{
    const pan=ctx.createStereoPanner();
    pan.pan.value=s*.72;pan.connect(colour);
    return layer(pan,"noise",.66);
  });
  // Two bands of a short noise burst give the heel and sole distinct
  // transients. Neither runs on an independent timer while standing still.
  function step(index:number,soft:boolean,timber:boolean,pace:number){
    const pan=ctx.createStereoPanner();
    pan.pan.value=index%2 ? -.19:.19;
    pan.connect(colour);
    const now=ctx.currentTime;
    function strike(hz:number,gain:number,delay:number,decay:number,q:number){
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
      source.buffer=samples;
      filter.type="bandpass";filter.Q.value=q;
      filter.frequency.value=hz*(1+.079*Math.sin(index*17.7));
      const t=now+delay;
      amp.gain.setValueAtTime(0,t);
      amp.gain.linearRampToValueAtTime(gain*pace,t+.005);
      amp.gain.exponentialRampToValueAtTime(.0001,t+decay);
      source.connect(filter).connect(amp).connect(pan);
      source.start(t,Math.random()*(samples.duration-.4),decay+.01);
    }
    strike(timber ? 174:118,soft ? .46:.91,0,.18,timber ? 3:1.35);
    strike(soft ? 465:1140,soft ? .062:.148,.047,.139,.68);
  }
  let foot=-1;
  function quiet(){
    set(master.gain,0,.023);
    foot=-1;
  }
  function update(p:Passenger,time:number,volume:number,wet:number){
    const cab=p.ride,ferry=p.sailing;
    const platform=p.shore && !cab && !ferry && !p.pod;
    const inside=cab ? cab.inside:p.pod ? p.pod.elapsed>=0:ferry ? false:p.shore ? indoors(p):
      p.alder ? p.z<apronZ && p.z>streetZ:p.x<hall.exit;
    const next=Math.floor(p.steps/.736);
    if(!cab && !ferry && !p.pod && foot>=0 && next!==foot && p.pace>.02){
      step(next,!p.alder && !p.shore && p.z< -16,platform && !inside && !p.landing && p.x> -882,p.pace);
    }
    foot=next;
    const wind=.87+.09*Math.sin(time*.42)+.04*Math.sin(time*.891);
    set(colour.frequency,cab ? cab.inside ? 1210:10500:inside ? 4030:11300);
    set(master.gain,volume*(cab?.inside ? .72:.94),.039);
    rain(1940,(inside ? .016:.051)*wet);
    if(cab){
      // Hybrid taxi. Traction pitch follows road speed, while engine
      // firing frequency follows the power still needed after coasting.
      const v=cab.speed,acc=cab.accel;
      const load=clamp((acc+9.81*Math.sin(cab.pose.pitch)+.15+.00032*v*v)*v/36);
      const running=clamp((load-.13)*7+clamp((v-13)/5)*clamp((acc+.17)*9));
      const firing=(1140+2820*load+18*v)/30;
      set(body.pan,0);
      fundamental(firing,running*(.034+.054*load),.143);
      intake(firing*2,running*(.013+.032*load),.12);
      motor(147+34*v,clamp(v/3)*(.003+.007*clamp(Math.abs(acc)/2)));
      const speed=clamp(v/23);
      rumble(118+81*speed,speed*(.39+.09*Math.sin(cab.d*.38)+.042*Math.sin(cab.d*2.16)));
      for(const channel of breeze)channel(303+492*speed,.078*speed*speed);
      air(1210,speed*(.034+.066*wet));
    }else if(ferry){
      // Two slightly different electric propulsion orders. Wake follows
      // vessel speed, never the multiplier used to skip the crossing.
      const v=clamp(ferry.speed/cruise),base=35+44*v;
      const onDeck=ferry.deck;
      set(body.pan,.28*Math.sin(ferry.look));
      fundamental(base,.003+.012*v);
      intake(base*1.014,.002+.008*v);
      motor(198+292*v,.001+.002*v);
      rumble(72+26*v,.041+.097*v);
      // Short splashes pass opposite sides of the hull at different times.
      // Use audio time so a fast crossing doesn't turn the wash into a buzz.
      const t=ctx.currentTime;
      air(930,.01+.012*v);
      breeze.forEach((ch,i)=>{
        const swell=.5+.33*Math.sin(2.35*t+i*1.64)+.17*Math.sin(3.89*t-i*2);
        const wash=swell**3*v;
        ch((onDeck ? 410:298)+385*wash,.017+v*(onDeck ? .038:.019)+.061*wash);
      });
    }else{
      // Distance and bearing to the closest point on the baggage belt.
      // The carousel at J1 runs north/south instead of east/west.
      const x=(p.alder ? claim:belt).x-p.x,z=(p.alder ? claim:belt).z-p.z;
      const dx=p.alder ? x:x-clamp(x,-belt.half,belt.half);
      const dz=p.alder ? z-clamp(z,-belt.half,belt.half):z;
      const r=Math.hypot(dx,dz);
      const beltLevel=clamp(1-(r-belt.r)/15);
      const water=platform && !inside ? clamp((p.x+925)/108):0;
      set(body.pan,clamp((dz*Math.cos(p.yaw)-dx*Math.sin(p.yaw))/Math.max(1,r),-.86,.86));
      fundamental(59.8,.018*beltLevel);
      intake(119.6,beltLevel*(.004+.003*Math.sin(time*8)));
      motor(267,.002*beltLevel);
      rumble(101,inside ? .067+.088*beltLevel:.092);
      air(795,inside ? .022:.036);
      breeze.forEach((ch,i)=>ch(282+57*i,inside ? .024:wind*(.045+water*(.057+.029*Math.sin(time*.85+i)))));
    }
  }
  return {update,quiet};
}
