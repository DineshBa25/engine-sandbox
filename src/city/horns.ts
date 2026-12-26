import type {TrafficModel} from "./fleet/specs";

type Horn=TrafficModel|"bus";
type Pair=readonly [low:number,high:number,voice:"disc"|"trumpet"|"truck",seconds:number];

// Representative dual-tone pairs, not recordings or OEM measurements.
// Keep the overlap of the two diaphragms audible on a phone speaker.
export const horns:Record<Horn,Pair>={
  integra:[400,500,"disc",.355],sierra:[345,425,"truck",.472],
  camry:[400,495,"trumpet",.37],bronco:[350,425,"truck",.41],
  mustang:[365,440,"trumpet",.419],prius:[415,510,"disc",.32],
  sienna:[380,475,"trumpet",.395],miata:[430,525,"disc",.305],
  pickup:[335,400,"truck",.44],mini:[420,505,"disc",.335],
  carrera:[385,475,"trumpet",.35],runner:[352,428,"truck",.426],
  classic:[330,415,"trumpet",.436],express:[340,410,"truck",.484],
  electric:[410,515,"disc",.304],estate:[395,480,"trumpet",.396],
  camper:[356,438,"truck",.461],bus:[280,350,"truck",.55],
};
const harmonics={
  disc:[1,.48,.86,.31,.57,.32,.25,.17,.14,.11,.05,.03],
  trumpet:[1,.76,.47,.48,.31,.18,.14,.09,.05,.03],
  truck:[1,.94,.58,.26,.36,.21,.14,.1,.045,.03,.016],
};

export function streetHorns(context:BaseAudioContext,output:AudioNode) {
  const waves=new Map<string,PeriodicWave>();
  return (distance=0,model:Horn="camry",cabin=false,pan=0)=>{
    const [low,high,voice,hold]=horns[model];
    let wave=waves.get(voice);
    if(!wave) {
      const spectrum=new Float32Array([0,...harmonics[voice]]);
      wave=context.createPeriodicWave(new Float32Array(spectrum.length),spectrum);
      waves.set(voice,wave);
    }
    const start=context.currentTime;
    const level=(cabin ? .056:.082)/(1+distance*.073);
    const filter=context.createBiquadFilter();
    filter.type="lowpass";
    filter.Q.value=.6;
    filter.frequency.value=(cabin ? 1840:6100)/(1+distance*.024);
    const balance=context.createStereoPanner();
    balance.pan.value=Math.max(-1,Math.min(1,pan));
    filter.connect(balance).connect(output);
    let playing=2;
    for(const pitch of [low,high]) {
      const top=pitch===high;
      const t=start+(top ? .009:0);
      const release=t+hold-(top ? .012:0);
      const note=context.createOscillator(),env=context.createGain();
      note.setPeriodicWave(wave);
      note.frequency.setValueAtTime(pitch*.954,t);
      note.frequency.exponentialRampToValueAtTime(pitch*1.005,t+.021);
      note.frequency.exponentialRampToValueAtTime(pitch,t+.073);
      note.frequency.setValueAtTime(pitch,release);
      note.frequency.exponentialRampToValueAtTime(pitch*.965,release+.051);
      const gain=level*(top ? .91:1);
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(gain*1.14,t+(voice==="truck" ? .026:.014));
      env.gain.linearRampToValueAtTime(gain,t+.052);
      env.gain.linearRampToValueAtTime(gain*.93,release);
      env.gain.exponentialRampToValueAtTime(.00001,release+.096);
      note.connect(env).connect(filter);
      note.onended=()=>{
        note.disconnect();
        env.disconnect();
        if(!--playing){filter.disconnect();balance.disconnect();}
      };
      note.start(t);
      note.stop(release+.1);
    }
  };
}
