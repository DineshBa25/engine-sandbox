import type {TrafficModel} from "./fleet/specs";

type Horn=TrafficModel|"bus";
type Pair=readonly [low:number,high:number,voice:"disc"|"trumpet"|"truck",seconds:number];

// Representative dual-tone pairs, not recordings or OEM measurements.
// Keep the overlap of the two diaphragms audible on a phone speaker.
export const horns:Record<Horn,Pair>={
  integra:[400,500,"disc",.355],sierra:[335,435,"truck",.472],
  camry:[400,495,"trumpet",.37],bronco:[350,425,"truck",.41],
  mustang:[365,440,"trumpet",.419],prius:[415,510,"disc",.32],
  sienna:[380,475,"trumpet",.395],miata:[430,525,"disc",.305],
  pickup:[335,400,"truck",.44],mini:[420,505,"disc",.335],
  carrera:[385,475,"trumpet",.35],runner:[352,428,"truck",.426],
  classic:[330,415,"trumpet",.436],express:[340,410,"truck",.484],
  electric:[410,515,"disc",.304],estate:[395,480,"trumpet",.396],
  camper:[356,438,"truck",.461],bus:[280,350,"truck",.55],
};
// Harmonics of the armature pressure pulse. The low grille horn carries
// more of the fundamental, the smaller diaphragm more of the upper modes.
const harmonics={
  disc:[.92,.51,1,.4,.72,.42,.37,.26,.19,.14,.09,.055,.039,.02],
  trumpet:[1,.76,.47,.48,.31,.18,.14,.09,.05,.03],
  truck:[1,.88,.85,.4,.32,.38,.21,.17,.09,.07,.042,.025],
};

export function streetHorns(context:BaseAudioContext,output:AudioNode) {
  const waves=new Map<string,PeriodicWave>();
  const contacts=new Map<number,AudioBuffer>();
  // The armature strikes the contact plate on engagement. Its much
  // quieter return is still audible inside a stationary car.
  function strike(filter:AudioNode,at:number,gain:number,bodyHz:number) {
    let clip=contacts.get(bodyHz);
    if(!clip) {
      const rate=context.sampleRate;
      clip=context.createBuffer(1,Math.ceil(rate*.058),rate);
      const data=clip.getChannelData(0);
      let seed=83;
      for(let i=0;i<data.length;i++){
        const t=i/rate,phase=2*Math.PI*t*bodyHz;
        const impact=(seed=seed*16807%2147483647)/1073741824-1;
        data[i]=Math.min(1,t*3200)*(impact*Math.exp(-230*t)+
          (.49*Math.sin(phase)+.27*Math.sin(phase*2.64))*Math.exp(-112*t));
      }
      contacts.set(bodyHz,clip);
    }
    const hit=context.createBufferSource(),volume=context.createGain();
    hit.buffer=clip;
    volume.gain.value=gain;
    hit.connect(volume).connect(filter);
    hit.onended=()=>{hit.disconnect();volume.disconnect();};
    hit.start(at);
  }
  function diaphragm(voice:Pair[2],high:boolean) {
    const key=voice+Number(high);
    let wave=waves.get(key);
    if(!wave){
      const amplitude=harmonics[voice];
      const real=new Float32Array(amplitude.length+1),imag=new Float32Array(real.length);
      amplitude.forEach((gain,i)=>{
        // Phase lag through the throat changes with harmonic number.
        const phase=-Math.atan((i-(high ? 2:3))*.92)-.13*i*i;
        const level=gain*(high ? .83+.045*i:1);
        real[i+1]=level*Math.sin(phase);
        imag[i+1]=level*Math.cos(phase);
      });
      wave=context.createPeriodicWave(real,imag);
      waves.set(key,wave);
    }
    return wave;
  }
  return (distance=0,model:Horn="camry",cabin=false,pan=0,manual=false)=>{
    const [low,high,voice,hold]=horns[model];
    const truck=voice==="truck";
    const start=context.currentTime;
    const level=(cabin ? .058:.084)/(1+distance*.073);
    const filter=context.createBiquadFilter();
    filter.type="lowpass";
    filter.Q.value=.6;
    filter.frequency.value=(cabin ? 1840:6100)/(1+distance*.024);
    const balance=context.createStereoPanner();
    balance.pan.value=Math.max(-1,Math.min(1,pan));
    filter.connect(balance).connect(output);
    const bodyHz=truck ? 810:voice==="disc" ? 1330:1090;
    if(distance<8)strike(filter,start,level*.41,bodyHz);
    let playing=2;
    const stops:((at:number)=>void)[]=[];
    for(const pitch of [low,high]) {
      const top=pitch===high;
      const t=start+(top ? truck ? .014:.008:0);
      const note=context.createOscillator(),env=context.createGain();
      note.setPeriodicWave(diaphragm(voice,top));
      // Slightly mismatched tuning keeps the shared partials moving.
      const target=pitch*(top ? 1.003:.996);
      const attack=(truck ? .027:.016)*(top ? .78:1);
      note.frequency.setValueAtTime(target*.941,t);
      note.frequency.exponentialRampToValueAtTime(target*1.008,t+attack);
      note.frequency.exponentialRampToValueAtTime(target,t+.072);
      note.detune.setTargetAtTime(top ? -6:-3,t+.08,.42);
      const gain=level*(top ? truck ? .76:.91:1);
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(gain*1.19,t+attack);
      env.gain.exponentialRampToValueAtTime(gain*.93,t+.052);
      env.gain.linearRampToValueAtTime(gain,t+.09);
      note.connect(env).connect(filter);
      stops.push(at=>{
        // The two diaphragms unload at slightly different times. Never
        // truncate the attack, even for a press shorter than one frame.
        const release=at+(top ? 0:.009);
        const tail=(truck ? .1:.068)*(top ? .8:1);
        note.frequency.setValueAtTime(target,release);
        note.frequency.exponentialRampToValueAtTime(target*.963,release+tail);
        env.gain.setValueAtTime(gain,release);
        env.gain.exponentialRampToValueAtTime(gain*.24,release+tail*.22);
        env.gain.exponentialRampToValueAtTime(.00001,release+tail);
        note.stop(release+tail+.005);
      });
      note.onended=()=>{
        note.disconnect();
        env.disconnect();
        if(!--playing){filter.disconnect();balance.disconnect();}
      };
      note.start(t);
    }
    function release(at:number) {
      if(distance<8)strike(filter,at,level*.26,bodyHz);
      for(const stop of stops)stop(at);
    }
    if(!manual)release(start+hold);
    return ()=>{
      if(!manual)return;
      manual=false;
      release(Math.max(start+(truck ? .155:.126),context.currentTime));
    };
  };
}
