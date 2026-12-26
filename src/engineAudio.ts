import type { InlineFour } from "./inlineFour";
import { timedEngine } from "./engineVoice";
import { audioOutput } from "./audioOutput";

type AudioUpdate = {
  rpm: number;
  cylinders: number;
  load?: number;
  boost?: number;
  firing?: boolean;
  throttle: number;
  running: boolean;
  audioMode: "SYNTH" | "COMBUSTION";
  volume: number;
  resonance: number;
  rumble: number;
  growl: number;
  burble: number;
  dirt: number;
  noise: number;
  combustion: number;
  exhaust: string;
};

/** A silent page needs no audio device. Allow the simulation to run without Web Audio. */
export function createAudioEngine(model?:InlineFour) {
  let unavailable=false, disposed=false;
  const output=audioOutput(ctx=>buildGraph(ctx,model),()=>{unavailable=true;},graph=>graph.dispose());
  function activate() {
    if (!disposed && !unavailable) return output.start();
  }
  return {
    resume() { activate(); },
    retry() {
      if (!unavailable && !output.current) return;
      unavailable=false;
      activate();
    },
    triggerStartup(prime:number, crank:number, flare:number) {
      activate()?.triggerStartup(prime,crank,flare);
    },
    cancelStartup() { output.current?.cancelStartup(); },
    update(state:AudioUpdate) { output.current?.update(state); },
    quiet() { output.current?.quiet(); },
    dispose() {
      disposed=true;
      output.dispose();
    },
  };
}

function buildGraph(audioContext:AudioContext,model?:InlineFour) {
  const master = audioContext.createGain();
  const tone = audioContext.createOscillator();
  const tone2 = audioContext.createOscillator();
  const pulse = audioContext.createOscillator();
  const sub = audioContext.createOscillator();
  const noise = audioContext.createBufferSource();
  const fireNoiseGain = audioContext.createGain();
  const fireNoiseFilter = audioContext.createBiquadFilter();
  const noiseFilter = audioContext.createBiquadFilter();
  const fireThump = audioContext.createOscillator();
  const fireThumpGain = audioContext.createGain();
  const driveGain = audioContext.createGain();
  const drive = audioContext.createWaveShaper();
  const filter = audioContext.createBiquadFilter();
  const compressor = audioContext.createDynamicsCompressor();
  const noiseGain = audioContext.createGain();
  const toneGain = audioContext.createGain();
  const tone2Gain = audioContext.createGain();
  const pulseGain = audioContext.createGain();
  const subGain = audioContext.createGain();

  filter.type = "lowpass";
  filter.frequency.value = 850;
  filter.Q.value = 0.9;

  compressor.threshold.value = -22;
  compressor.knee.value = 24;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.18;

  master.gain.value = 0.0;
  tone.type = "triangle";
  tone2.type = "sine";
  pulse.type = "triangle";
  sub.type = "sine";
  tone.frequency.value = 80;
  tone2.frequency.value = 140;
  pulse.frequency.value = 40;
  sub.frequency.value = 40;

  toneGain.gain.value = 0.1;
  tone2Gain.gain.value = 0.07;
  pulseGain.gain.value = 0.03;
  subGain.gain.value = 0.22;
  noiseGain.gain.value = 0.02;
  fireNoiseGain.gain.value = 0.0001;
  fireThumpGain.gain.value = 0.0001;
  driveGain.gain.value = 0.55;

  drive.curve = makeDistortionCurve(11);
  drive.oversample = "4x";

  const voice=model && timedEngine(audioContext,model,tone,tone2,pulse,sub);
  const noiseBuffer = audioContext.createBuffer(1, Math.round(audioContext.sampleRate*(voice ? 3.73:1)), audioContext.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noise.buffer = noiseBuffer;
  noise.loop = true;

  (voice?.silencer??tone).connect(toneGain);
  (voice?.duct??tone2).connect(tone2Gain);
  pulse.connect(pulseGain);
  sub.connect(subGain);
  toneGain.connect(driveGain);
  tone2Gain.connect(driveGain);
  pulseGain.connect(voice ? compressor:driveGain);
  subGain.connect(driveGain);
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.value = 420;
  noiseFilter.Q.value = 0.65;
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(driveGain);
  fireNoiseFilter.type = "lowpass";
  fireNoiseFilter.frequency.value = 220;
  fireNoiseFilter.Q.value = 0.7;
  noise.connect(fireNoiseFilter);
  fireNoiseFilter.connect(fireNoiseGain);
  fireNoiseGain.connect(driveGain);
  fireThump.type = "sine";
  fireThump.frequency.value = 90;
  fireThump.connect(fireThumpGain);
  fireThumpGain.connect(driveGain);
  driveGain.connect(drive);
  drive.connect(filter);
  filter.connect(compressor);
  compressor.connect(master);
  master.connect(audioContext.destination);

  tone.start();
  tone2.start();
  pulse.start();
  sub.start();
  noise.start();
  fireThump.start();

  let nextFireTime = 0;
  const clampValue = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);

  let starter:AudioScheduledSourceNode[] = [];
  function cancelStartup() {
    for (const source of starter) source.stop();
    starter.length = 0;
  }
  function triggerStartup(
    primeDuration = 0.45,
    crankDuration = 0.75,
    flareDuration = 0.9
  ) {
    cancelStartup();
    const t = audioContext.currentTime;
    const primeEnd = t + primeDuration;
    const crankEnd = primeEnd + crankDuration;
    const igniteTime = crankEnd - 0.12;
    const flareEnd = crankEnd + flareDuration;

    const pumpOsc = audioContext.createOscillator();
    const pumpGain = audioContext.createGain();
    pumpOsc.type = voice ? "sine":"square";
    pumpOsc.frequency.setValueAtTime(voice ? (voice.truck ? 632:778):120, t);
    pumpGain.gain.setValueAtTime(0.0001, t);
    pumpGain.gain.linearRampToValueAtTime(voice ? .013:.22, t + 0.05);
    pumpGain.gain.exponentialRampToValueAtTime(0.0001, primeEnd);
    pumpOsc.connect(pumpGain);
    pumpGain.connect(driveGain);

    const starterOsc = audioContext.createOscillator();
    const starterGain = audioContext.createGain();
    starterOsc.type = "sawtooth";
    starterOsc.frequency.setValueAtTime(voice ? (voice.truck ? 86:127):105, primeEnd);
    if(voice) {
      // The starter slows on each compression stroke.
      const speed=voice.truck ? 173:227;
      for(let i=1;i<=4;i++) {
        const at=primeEnd+crankDuration*i/4;
        starterOsc.frequency.exponentialRampToValueAtTime(speed*(.65+.09*i),at-.033);
        starterOsc.frequency.exponentialRampToValueAtTime(speed*(.49+.065*i),at);
      }
    } else starterOsc.frequency.exponentialRampToValueAtTime(55, crankEnd);
    starterGain.gain.setValueAtTime(0.0001, primeEnd);
    starterGain.gain.linearRampToValueAtTime(voice ? .127:.65, primeEnd + .05);
    starterGain.gain.exponentialRampToValueAtTime(0.0001, crankEnd + 0.08);
    starterOsc.connect(starterGain);
    starterGain.connect(driveGain);

    const starterNoise = audioContext.createBufferSource();
    const starterNoiseGain = audioContext.createGain();
    const starterNoiseFilter = audioContext.createBiquadFilter();
    starterNoise.buffer = noiseBuffer;
    starterNoiseFilter.type = "lowpass";
    starterNoiseFilter.frequency.value = voice ? 1430:380;
    starterNoiseGain.gain.setValueAtTime(0.0001, primeEnd);
    starterNoiseGain.gain.linearRampToValueAtTime(voice ? .46:.18, primeEnd + 0.04);
    starterNoiseGain.gain.exponentialRampToValueAtTime(0.0001, crankEnd + 0.1);
    starterNoise.connect(starterNoiseFilter);
    starterNoiseFilter.connect(starterNoiseGain);
    starterNoiseGain.connect(driveGain);

    const click = audioContext.createBufferSource();
    const clickGain = audioContext.createGain();
    click.buffer = noiseBuffer;
    clickGain.gain.setValueAtTime(0.45, igniteTime);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, igniteTime + 0.08);
    click.connect(clickGain);
    clickGain.connect(driveGain);

    const cough1 = audioContext.createBufferSource();
    const coughGain = audioContext.createGain();
    const coughFilter = audioContext.createBiquadFilter();
    cough1.buffer = noiseBuffer;
    coughFilter.type = "bandpass";
    coughFilter.frequency.value = 220;
    coughGain.gain.setValueAtTime(0.35, igniteTime + 0.05);
    coughGain.gain.exponentialRampToValueAtTime(0.0001, igniteTime + 0.18);
    cough1.connect(coughFilter);
    coughFilter.connect(coughGain);
    coughGain.connect(driveGain);

    const cough2 = audioContext.createBufferSource();
    const cough2Gain = audioContext.createGain();
    const cough2Filter = audioContext.createBiquadFilter();
    cough2.buffer = noiseBuffer;
    cough2Filter.type = "bandpass";
    cough2Filter.frequency.value = 180;
    cough2Gain.gain.setValueAtTime(0.28, igniteTime + 0.14);
    cough2Gain.gain.exponentialRampToValueAtTime(0.0001, igniteTime + 0.28);
    cough2.connect(cough2Filter);
    cough2Filter.connect(cough2Gain);
    cough2Gain.connect(driveGain);

    const flareOsc = audioContext.createOscillator();
    const flareGain = audioContext.createGain();
    flareOsc.type = "sine";
    flareOsc.frequency.setValueAtTime(90, crankEnd);
    flareOsc.frequency.exponentialRampToValueAtTime(60, flareEnd);
    flareGain.gain.setValueAtTime(0.0001, crankEnd);
    flareGain.gain.linearRampToValueAtTime(0.18, crankEnd + Math.min(flareDuration * 0.2, 0.15));
    flareGain.gain.exponentialRampToValueAtTime(0.0001, flareEnd);
    flareOsc.connect(flareGain);
    flareGain.connect(driveGain);

    pumpOsc.start(t);
    pumpOsc.stop(primeEnd + 0.05);
    starterOsc.start(primeEnd);
    starterOsc.stop(crankEnd + 0.12);
    starterNoise.start(primeEnd);
    starterNoise.stop(crankEnd + 0.12);
    click.start(igniteTime);
    click.stop(igniteTime + 0.12);
    cough1.start(igniteTime + 0.05);
    cough1.stop(igniteTime + 0.2);
    cough2.start(igniteTime + 0.14);
    cough2.stop(igniteTime + 0.32);
    flareOsc.start(crankEnd);
    flareOsc.stop(flareEnd + 0.1);
    starter = [pumpOsc, starterOsc, starterNoise, click, cough1, cough2, flareOsc];
    flareOsc.onended = () => {
      if (starter.includes(flareOsc)) starter.length = 0;
    };
  }

  function update({
    rpm,
    cylinders,
    boost=0,
    firing=true,
    load:shaftLoad,
    throttle,
    running,
    audioMode,
    volume,
    resonance,
    rumble,
    growl,
    burble,
    dirt,
    noise,
    combustion,
    exhaust,
  }: AudioUpdate) {
    const engineOn = running && rpm > 0.1;
    const synthOn = audioMode === "SYNTH";
    const combustionOn = audioMode === "COMBUSTION";
    // Base frequency follows actual RPM (rev-synced)
    const firingPerSecond = Math.max((rpm / 60) * (cylinders / 2), 10);
    const base = firingPerSecond;

    const load = throttle / 100;
    const exhaustFactor = exhaust === "STRAIGHT" ? 1.2 : 0.85;
    const burbleLevel = clampValue((1 - load) * (rpm / 3500), 0, 1) * burble;
    const rumbleMix = 0.42 + rumble * 0.35;
    const growlMix = 0.4 + growl * 0.55;

    if(voice && synthOn) {
      const now=audioContext.currentTime;
      const effort=shaftLoad??load;
      const {truck}=voice;
      const running=engineOn && firing;
      const level=running ? .45+effort*.55:0;
      const dump=Math.max(0,boost-effort);
      voice.tune(rpm,boost);
      toneGain.gain.setTargetAtTime(level*(.24+.19*growl)*exhaustFactor,now,.024);
      // Compression and pumping continue on overrun even with injection cut.
      const pumping=engineOn && !firing ? Math.min(1,rpm/1700):0;
      tone2Gain.gain.setTargetAtTime(level*(.095+.32*effort)+pumping*.124,now,.042);
      subGain.gain.setTargetAtTime((level+.28*pumping)*(truck ? .115:.045)*(.44+rumble),now,.032);
      pulseGain.gain.setTargetAtTime(engineOn ? boost**1.8*(truck ? .009:.014):0,now,.064);
      driveGain.gain.setTargetAtTime(.16+dirt*.25+effort*.16,now,.04);
      noiseFilter.frequency.setTargetAtTime((truck ? 280:480)+rpm*.14+boost*310,now,.055);
      noiseGain.gain.setTargetAtTime(engineOn ? (.025+noise*.1)*(.42+effort+burbleLevel):0,now,.043);
      fireNoiseFilter.frequency.setTargetAtTime(1300+boost*1800,now,.024);
      fireNoiseGain.gain.setTargetAtTime(engineOn ? dump*.17:0,now,.015);
      fireThumpGain.gain.setTargetAtTime(0,now,.02);
      nextFireTime=now;
      filter.frequency.setTargetAtTime(((truck ? 320:530)+resonance*690+rpm*.16+effort*920)*exhaustFactor,now,.044);
      filter.Q.setTargetAtTime(.58+resonance*.65,now,.05);
      master.gain.setTargetAtTime(engineOn ? volume*(.41+.34*effort):0,now,.034);
      return;
    }

    tone.frequency.setTargetAtTime(base * rumbleMix, audioContext.currentTime, 0.06);
    tone2.frequency.setTargetAtTime(base * (0.92 + growlMix * 0.18), audioContext.currentTime, 0.06);
    pulse.frequency.setTargetAtTime(
      base * (1.45 + growlMix * 0.2),
      audioContext.currentTime,
      0.08
    );
    sub.frequency.setTargetAtTime(Math.max(base * (0.3 + rumble * 0.16), 18), audioContext.currentTime, 0.1);

    toneGain.gain.setTargetAtTime(
      synthOn ? 0.045 + growl * 0.11 : 0.0001,
      audioContext.currentTime,
      0.08
    );
    tone2Gain.gain.setTargetAtTime(
      synthOn ? 0.025 + growl * 0.07 : 0.0001,
      audioContext.currentTime,
      0.08
    );
    pulseGain.gain.setTargetAtTime(
      synthOn ? 0.01 + growl * 0.03 : 0.0001,
      audioContext.currentTime,
      0.08
    );
    subGain.gain.setTargetAtTime(
      synthOn ? 0.17 + rumble * 0.19 + (1 - load) * 0.08 : 0.0001,
      audioContext.currentTime,
      0.1
    );

    driveGain.gain.setTargetAtTime(0.22 + dirt * 0.48 + load * 0.24, audioContext.currentTime, 0.08);
    noiseFilter.frequency.setTargetAtTime(260 + rpm / 18 + load * 160, audioContext.currentTime, 0.1);
    noiseGain.gain.setTargetAtTime(
      engineOn && synthOn ? (0.002 + noise * 0.016) * (0.25 + burbleLevel * 0.9) : 0.0001,
      audioContext.currentTime,
      0.12
    );
    const combustionLevel = engineOn && combustionOn ? clampValue(combustion, 0, 1) : 0;
    if (combustionLevel <= 0.001 || firingPerSecond < 1) {
      fireNoiseGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.03);
      fireThumpGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.03);
      nextFireTime = audioContext.currentTime;
    } else {
      const noiseIntensity = (0.02 + combustionLevel * 0.12) * (0.2 + load * 0.8);
      const thumpIntensity = (0.04 + combustionLevel * 0.2) * (0.35 + load * 0.9);
      const now = audioContext.currentTime;
      const interval = 1 / firingPerSecond;
      const lookAhead = 0.12;
      if (nextFireTime < now) nextFireTime = now;
      const rpmNorm = clampValue(rpm / 7000, 0, 1);
      const thumpFreq = clampValue(base * 0.9, 55, 120);
      fireThump.frequency.setTargetAtTime(thumpFreq, now, 0.04);
      fireNoiseFilter.frequency.setTargetAtTime(
        180 + load * 140 + rpmNorm * 100,
        now,
        0.06
      );
      fireNoiseFilter.Q.setTargetAtTime(0.35 + combustionLevel * 0.35, now, 0.06);
      while (nextFireTime < now + lookAhead) {
        const g = fireNoiseGain.gain;
        g.setValueAtTime(0.0001, nextFireTime);
        g.linearRampToValueAtTime(noiseIntensity, nextFireTime + 0.002);
        g.exponentialRampToValueAtTime(0.0001, nextFireTime + 0.018);
        const g2 = fireThumpGain.gain;
        g2.setValueAtTime(0.0001, nextFireTime);
        g2.linearRampToValueAtTime(thumpIntensity, nextFireTime + 0.004);
        g2.exponentialRampToValueAtTime(0.0001, nextFireTime + 0.06);
        nextFireTime += interval;
      }
    }
    const idleBoost = (1 - load) * 0.35;
    master.gain.setTargetAtTime(
      engineOn ? volume * 0.55 * (0.36 + load * 0.85 + idleBoost) : 0,
      audioContext.currentTime,
      0.06
    );
    filter.frequency.setTargetAtTime(
      (120 + resonance * 1200 + load * 650 + burbleLevel * 240) * exhaustFactor,
      audioContext.currentTime,
      0.1
    );
    filter.Q.setTargetAtTime(0.9 + resonance * 2.1 + burbleLevel * 0.4, audioContext.currentTime, 0.1);
  }

  function dispose() {
    tone.stop();
    tone2.stop();
    pulse.stop();
    sub.stop();
    noise.stop();
    fireThump.stop();
  }

  function quiet() {
    master.gain.setTargetAtTime(0,audioContext.currentTime,.025);
  }
  return { update, dispose, triggerStartup, cancelStartup, quiet };
}

function makeDistortionCurve(amount: number) {
  const samples = 44100;
  const curve = new Float32Array(samples);
  const k = Math.max(1, amount);
  for (let i = 0; i < samples; i += 1) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return curve;
}
