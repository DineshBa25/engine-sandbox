import type {WiperMotion} from "./wiperMotor";

type Drive=Pick<WiperMotion,"phase"|"cpm"|"turns"|"water">;
// Independent seeds avoid two correlated tracks in the flight deck.
const drives={
  car:{seed:9173,hz:83,link:119,level:1},
  truck:{seed:9173,hz:68,link:93,level:1},
  captain:{seed:2639,hz:54,link:84,level:.52},
  firstOfficer:{seed:7937,hz:55,link:84,level:.34}
};

// The moving rubber excites a broad, damped band. Only the two ends
// of actual sweeps excite the short blade flip and linkage knocks.
export function wiperSound(ctx:BaseAudioContext,output:AudioNode,source:keyof typeof drives) {
  const truck=source==="truck",left=source==="captain",jet=left || source==="firstOfficer";
  const rate=Math.min(24000,ctx.sampleRate);
  const drive=drives[source];
  let seed=drive.seed;
  function sample(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/2147483648-1;
  }
  const band=ctx.createBiquadFilter(),pan=ctx.createStereoPanner();
  band.type="bandpass";
  band.Q.value=1.02;
  pan.connect(output);
  const rubber=ctx.createGain(),gear=ctx.createGain();
  rubber.gain.value=gear.gain.value=0;
  const brush=ctx.createBufferSource(),motor=ctx.createBufferSource();
  brush.buffer=ctx.createBuffer(1,Math.ceil(rate*3.173),rate);
  const noise=brush.buffer.getChannelData(0);
  for(let i=0;i<noise.length;i++)noise[i]=sample();
  brush.loop=true;
  brush.connect(band).connect(rubber).connect(pan);
  brush.start();
  // A complete number of gear revolutions in the buffer keeps both
  // harmonics continuous across the loop.
  motor.buffer=ctx.createBuffer(1,rate,rate);
  const tone=motor.buffer.getChannelData(0);
  for(let i=0;i<tone.length;i++){
    const a=2*Math.PI*i/rate;
    const phase=a*drive.hz+.12*Math.sin(a*7);
    tone[i]=.42*Math.sin(phase)+.23*Math.sin(2*phase)+.09*Math.sin(5*phase);
  }
  motor.loop=true;
  motor.connect(gear).connect(pan);
  motor.start();
  const knock=ctx.createBuffer(1,Math.round(.084*rate),rate);
  const hit=knock.getChannelData(0);
  let q=0;
  for(let i=0;i<hit.length;i++){
    const t=i/rate,w=2*Math.PI*t;
    q=.77*q+.23*sample();
    const link=Math.sin(w*drive.link)*.48+Math.sin(w*247)*.19;
    const rubber=Math.sin(w*(505-1650*t))*Math.exp(-104*t);
    hit[i]=Math.min(1,t*760)*((link+.4*q)*Math.exp(-61*t)+.27*rubber+q*Math.exp(-155*t));
  }
  let last=-1,idle=true;
  function play(motion:Drive|undefined,cabin:boolean){
    const now=ctx.currentTime;
    if(!motion){
      last=-1;
      if(!idle){
        rubber.gain.setTargetAtTime(0,now,.022);
        gear.gain.setTargetAtTime(0,now,.022);
        idle=true;
      }
      return;
    }
    const {phase,turns,cpm,water}=motion;
    // The captain sits nearer the left drive. Keep its sweep to the
    // left of the centre post and the more distant motor on the right.
    const level=drive.level*(cabin ? 1:.36);
    if(last>=0 && turns!==last) {
      const flip=ctx.createBufferSource(),gain=ctx.createGain();
      flip.buffer=knock;
      flip.playbackRate.value=(turns%2 ? 1.19:.97)+.028*Math.sin(turns*2.34);
      gain.gain.value=level*(turns%2 ? .066:.091)*(truck ? 1.14:1);
      flip.connect(gain).connect(pan);
      flip.start();
    }
    last=turns;
    if(!cpm && idle)return;
    idle=!cpm;
    const angle=phase*Math.PI*2,velocity=Math.abs(Math.sin(angle))*cpm/45;
    const x=Math.cos(angle);
    const offset=left ? .19*x-.28:jet ? .54-.13*x:.23*x-.04;
    pan.pan.setTargetAtTime(offset,now,.043);
    // The laminated screen attenuates the hiss more than vibrations
    // carried into the cabin through the cowl and the motor bracket.
    const glass=jet ? 272+635*velocity+188*water:(truck ? 352:445)+800*velocity+182*water;
    band.frequency.setTargetAtTime(glass*(cabin ? .66:1),now,.031);
    brush.playbackRate.setTargetAtTime(.77+.34*velocity,now,.039);
    motor.playbackRate.setTargetAtTime(.39+cpm/65-.06*velocity,now,.047);
    function track(param:AudioParam,value:number) {
      // Silence an interrupted sweep even if rendering pauses mid-stroke.
      param.cancelScheduledValues(now);
      param.setTargetAtTime(value,now,.026);
      param.setTargetAtTime(0,now+.13,.037);
    }
    const friction=(.092+.036*water)*(cabin ? .74:1)*(1+.047*Math.sin(turns*2.56));
    track(rubber.gain,level*friction*velocity*(phase>.5 ? .85:1));
    track(gear.gain,level*(.009+.006*velocity)*(cpm ? 1:0));
  }
  return Object.assign(play,{release(){
    play(undefined,true);
    brush.stop(ctx.currentTime+.16);
    motor.stop(ctx.currentTime+.16);
  }});
}
