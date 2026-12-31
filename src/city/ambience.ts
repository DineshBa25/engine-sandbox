import { tireSound, type TireContact } from "./tireSound";
import { wiperSound } from "./weather/wiperSound";
import type { WiperMotion } from "./weather/wiperMotor";
import { atStreetLevel } from "./paving";
import { roadModel } from "./fleet/specs";
import { streetHorns } from "./horns";
import { insideMarket, stationRainGain } from "./fuel";
import { orchardRainGain } from "./aviation/orchardCover";
import {inFarmhouse,inPackingHouse,inWorkshop,onFarmland} from "./aviation/farmGround";
import { marketSound } from "./architecture/marketSound";
import type { marketDoor } from "./architecture/marketDoor";
import { audioOutput } from "../audioOutput";
import type { Motorist } from "./mobility";
import {nocturne} from "./highlands/interiors/score";
import {soundtrack,type Screening} from "./highlands/cinema/soundtrack";
import {groundAt,lodge} from "./highlands/route";
import {spill} from "./highlands/lotus/plan";
import {bowl,level as terraceLevel} from "./highlands/terrace/plan";
import {pool} from "./highlands/swim";
import {court,tub} from "./highlands/watercourt/plan";
import {grill} from "./highlands/cookout/plan";
import { harbor, onBoardwalk, onSoundPier, river, type Point, type Pose } from "./plan";
import { bandSound } from "./festival/music";
import type { SetTime } from "./festival/show";
import { pitch, type Match } from "./ballpark/shootout";
import { crown,underRoof } from "./crown/visit";
import { fountainSound } from "./crown/waterSound";
import type { TapSound } from "./architecture/drinkingWater";
import { timeOfDay } from "./timeOfDay";
import { insideHall } from "./motors/lot";
import { insideCafe } from "./cafe/plan";
import { insideBooks } from "./books/plan";
import type { Service } from "./coffee";
import { line, speed, type Passage } from "./rail/line";
import type { WalkCue } from "./crosswalks";
import { walkTone } from "./walkTone";
import type { Call } from "./roadside/dispatch";
import { atWork } from "./roadside/crew";
import type { Track } from "./aviation/pattern";
import { dwell, slide } from "./bus/line";
import { passage as crossing, dwell as layover } from "./ferry/line";

import {trio,type Phrase} from "./parking/jazz/score";
import {laneSounds,type LaneSounds} from "./parking/rialto/sound";
import {poolSounds,type Billiards} from "./highlands/billiards/sound";
import {puttingSounds} from "./hotels/putting/sound";
import {chimes} from "./highlands/observatory/music";
import {underwaterAudio,type Listening} from "./parking/tidewater/sound";

import {jetSound,propagation} from "../aircraft/jet/sound";
import type {Jet} from "../aircraft/jet/flight";
type StreetSounds={
  market:ReturnType<typeof marketDoor>;
  tires?:TireContact; wet:number;
  wipers?:WiperMotion;
  jet?:Jet;heading?:number;drinking?:TapSound;
  jazz?:Phrase;
  bowling?:LaneSounds;
  sizzle?:number;
  hydrophone?:Listening;
  billiards?:Billiards;
  putting?:import("./hotels/putting/round").Round["sound"];
  meridian?:number;
  film?:Screening;
  spaJets?:boolean; fountain?:boolean; barbecue?:boolean;
  aircraft:Track[]; seconds:number; piano?:number; vinyl?:number; birds?:number;
  cars:Motorist[]; dogs:Point[]; walking:boolean; alarm:number; ferry:Point; train:Passage;
  match?:Match; rain:number; order?:Service; signal?:WalkCue; call?:Call; broadcast:SetTime; radio?:boolean;
};

// Generate the street bed locally. One looping noise source is filtered by
// passing tire speed, rather than allocating an audio graph per car.
function soundscape(context:AudioContext) {
  const output=context.createGain();
  output.gain.value=0;
  output.connect(context.destination);
  const noise=context.createBuffer(1,context.sampleRate*2,context.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
  const wash=context.createBufferSource();
  wash.buffer=noise;
  wash.loop=true;
  const filter=context.createBiquadFilter();
  filter.type="bandpass";
  filter.frequency.value=380;
  filter.Q.value=.78;
  const level=context.createGain();
  level.gain.value=0;
  const panner=context.createStereoPanner();
  wash.connect(filter).connect(level).connect(panner).connect(output);
  const pneumatic=context.createBiquadFilter(),hiss=context.createGain();
  pneumatic.type="bandpass";
  pneumatic.frequency.value=3400;
  hiss.gain.value=0;
  wash.connect(pneumatic).connect(hiss).connect(output);
  const embers=context.createBiquadFilter(),sizzle=context.createGain();
  embers.type="highpass";embers.frequency.value=4220;
  sizzle.gain.value=0;
  wash.connect(embers).connect(sizzle).connect(output);
  const surf=context.createBiquadFilter(),swell=context.createGain();
  surf.type="lowpass";
  surf.frequency.value=780;
  swell.gain.value=0;
  wash.connect(surf).connect(swell).connect(output);
  const terrace=fountainSound(wash,output);
  const propeller=context.createBiquadFilter(),marine=context.createGain();
  propeller.type="bandpass";
  propeller.Q.value=5;
  marine.gain.value=0;
  wash.connect(propeller).connect(marine).connect(output);
  const patter=context.createBiquadFilter(),shower=context.createGain();
  patter.type="bandpass";
  patter.Q.value=.48;
  shower.gain.value=0;
  wash.connect(patter).connect(shower).connect(output);
  const brewer=context.createBiquadFilter(),coffee=context.createGain();
  brewer.type="bandpass";
  coffee.gain.value=0;
  wash.connect(brewer).connect(coffee).connect(output);
  const wheels=context.createBiquadFilter(),rumble=context.createGain();
  wheels.type="bandpass";
  rumble.gain.value=0;
  wash.connect(wheels).connect(rumble).connect(output);
  const motor=context.createOscillator(),traction=context.createGain();
  motor.type="triangle";
  traction.gain.value=0;
  motor.connect(traction).connect(output);
  motor.start();
  const voices=context.createBiquadFilter(),stands=context.createGain();
  voices.type="bandpass";
  voices.Q.value=1.7;
  stands.gain.value=0;
  wash.connect(voices).connect(stands).connect(output);
  wash.start();
  const siren=context.createOscillator(), wail=context.createGain();
  siren.type="triangle";
  wail.gain.value=0;
  siren.connect(wail).connect(output);
  siren.start();
  function chirp(at:number,a:number,b:number,seconds:number,gain:number,shape:OscillatorType="sine") {
    const osc=context.createOscillator(),envelope=context.createGain();
    osc.type=shape;
    const start=context.currentTime+at;
    osc.frequency.setValueAtTime(a,start);
    osc.frequency.exponentialRampToValueAtTime(b,start+seconds);
    envelope.gain.setValueAtTime(0,start);
    envelope.gain.linearRampToValueAtTime(gain,start+.022);
    envelope.gain.exponentialRampToValueAtTime(.0001,start+seconds);
    osc.connect(envelope).connect(output);
    osc.start(start);
    osc.stop(start+seconds+.01);
  }
  const honk=streetHorns(context,output);
  let rolling:ReturnType<typeof tireSound>|undefined;
  let sweep:ReturnType<typeof wiperSound>|undefined;
  function bell(distance=0) {
    const v=.048/(1+.13*distance);
    for(const t of [0,.139]) {
      chirp(t,1478,1472,.83,v);
      chirp(t,3436,3430,.38,v*.4);
    }
  }
  function woof() {
    for (const t of [0,.24]) {
      chirp(t,453,172,.17,.10,"triangle");
      chirp(t,581,211,.13,.035,"sawtooth");
    }
  }
  const volume=document.getElementById("volume") as HTMLInputElement|null;
  const mute=document.getElementById("muteToggle");
  let nextHorn=0,nextChirp=0,nextBark=0,lastStep=0,nextFerry=0;
  const previous={x:0,z:0};
  let whistle=-1,kick=-1,goal=-1;
  function stadium(eye:Pose,m:Match|undefined,now:number) {
    const d=Math.hypot(eye.x-pitch.x-pitch.spot,eye.z-pitch.z);
    const volume=m ? Math.max(0,1-d/102)**2:0;
    const roar=m?.result ? (m.cheer ? 1:.52):0;
    const wave=.93+.18*Math.sin(now*8);
    stands.gain.setTargetAtTime(volume*wave*(.055+.17*roar),now,.16);
    voices.frequency.setTargetAtTime(537+325*roar+66*wave,now,.12);
    if(!m || !volume) return;
    if(m.elapsed>=-1.35 && m.elapsed<-.9 && whistle!==m.kick) {
      whistle=m.kick;
      for(const hz of [2000,2024]) chirp(0,hz,hz*1.14,.38,.026*volume);
    }
    if(m.elapsed>=0 && m.elapsed<.26 && kick!==m.kick) {
      kick=m.kick;
      chirp(0,281,64,.25,.13*volume,"triangle");
      chirp(0,576,140,.105,.045*volume);
    }
    if(m.result && m.elapsed<1.1 && goal!==m.kick) {
      goal=m.kick;
      if(m.goal && m.home) [330,415,494,659].forEach((hz,i)=>chirp(i*.14,hz,hz,.68,.046*volume,"triangle"));
      if(!m.goal) chirp(0,177,54,.17,.09*volume);
    }
  }
  let closing=false;
  function railSound(eye:Pose,train:Passage,now:number) {
    const range=Math.hypot(Math.max(0,Math.abs(eye.x-train.x)-16),eye.z-train.z,eye.height-line.deck);
    const gain=Math.max(0,1-range/59)**2;
    const v=train.v/speed;
    const joints=Math.abs(Math.sin(train.x*Math.PI/8))**18;
    wheels.frequency.setTargetAtTime(120+230*v+joints*140,now,.051);
    rumble.gain.setTargetAtTime(gain*(.03+v*(.23+joints*.16)),now,.041);
    motor.frequency.setTargetAtTime(73+v*237,now,.06);
    traction.gain.setTargetAtTime(gain*Math.sqrt(v)*(.013+.018*(1-v)),now,.1);
    const warning=train.closing;
    if(warning && !closing && gain>.1) {
      for(const t of [0,.29,.58]) chirp(t,777,777,.17,.037*gain);
    }
    closing=warning;
  }
  const crossingTone=walkTone(context,output);
  let nextRepair=0;
  let lastChime=-1;
  const prop=context.createStereoPanner(),flyby=context.createGain();
  const blades=context.createOscillator(),exhaust=context.createOscillator();
  blades.type="triangle";
  exhaust.type="sine";
  flyby.gain.value=0;
  blades.connect(flyby);
  exhaust.connect(flyby);
  flyby.connect(prop).connect(output);
  blades.start();
  exhaust.start();
  function overhead(p:Pose,tracks:Track[],now:number) {
    let target:Track|undefined;
    let range=340;
    for(const t of tracks) {
      const d=Math.hypot(p.x-t.x,p.z-t.z,p.height-t.height);
      if(d<range) {target=t;range=d;}
    }
    const gain=target ? (.038+target.power*.064)*(1-range/340)**2:0;
    flyby.gain.setTargetAtTime(gain,now,.085);
    if(!target) return;
    const dx=target.x-p.x,dz=target.z-p.z;
    const closing=range>25 ? target.speed*(dx*Math.cos(target.heading)+dz*Math.sin(target.heading))/range:0;
    const hz=(57+target.power*32)*343/(343-closing);
    blades.frequency.setTargetAtTime(hz,now,.09);
    exhaust.frequency.setTargetAtTime(hz*2.01,now,.091);
    prop.pan.setTargetAtTime((Math.sin(p.heading)*dx-Math.cos(p.heading)*dz)/Math.max(3,range),now,.084);
  }
  const band=bandSound(chirp);
  const jazz=trio(chirp);
  const lanes=laneSounds(chirp);
  const billiards=poolSounds(chirp);
  const putt=puttingSounds(chirp);
  const rooftop=chimes(chirp);
  const hydrophone=underwaterAudio(chirp);
  const cinema=soundtrack(chirp);
  const market=marketSound(context,output,noise);
  let lastNote=-1,lastPulse=-1,lastCall=-1;
  let liner:ReturnType<typeof jetSound>|undefined;
  function update(eye:Pose,sounds:StreetSounds) {
    const {cars,dogs,walking,alarm,ferry,train,match,rain,order,signal,call,broadcast,radio}=sounds;
    const now=context.currentTime;
    crossingTone(signal?.phase==="walk");
    railSound(eye,train,now);
    if(call && atWork(call) && now>nextRepair) {
      const v=Math.max(0,1-Math.hypot(eye.x-call.site.x,eye.z-call.site.z,eye.height)/16);
      if(v>0) for(const t of [0,.36,.72]) {
        chirp(t,1680,1320,.065,.045*v,"triangle");
        chirp(t+.07,832,720,.077,.03*v);
      }
      nextRepair=now+2.8;
    }
    stadium(eye,match,now);
    jazz(sounds.jazz);
    lanes(sounds.bowling);
    billiards(eye,sounds.billiards);
    putt(sounds.putting);
    rooftop(eye,sounds.meridian);
    hydrophone(sounds.hydrophone);
    cinema(sounds.film);
    if(sounds.birds===undefined)lastCall=-1;
    else {
      const call=Math.floor((sounds.birds-2.9)/1.94);
      if(call>=0 && call!==lastCall){
        const d=Math.hypot(eye.x-lodge.x-bowl.x,eye.z-lodge.z-bowl.z,(eye.height-terraceLevel)*2);
        const gain=.037*(1-d/9)**2;
        const pitch=[2536,1512,2241][call%3];
        if(d<9)for(let j=0;j<2+call%3;j++){
          const tone=pitch*(1+.098*Math.sin(j*2.4+call));
          chirp(.135*j,tone,tone*1.27,.067,gain);
          chirp(.135*j+.058,tone*1.27,tone*.89,.065,gain*.793);
        }
        lastCall=call;
      }
    }
    if(sounds.piano===undefined) lastNote=-1;
    else {
      const {beat,pitch}=nocturne(sounds.piano);
      const d=Math.hypot(eye.x-lodge.x-6.61,eye.z-lodge.z-2.62);
      if(beat!==lastNote && d<27) {
        const hz=440*2**((pitch-69)/12),gain=.104*(1-d/27)**2;
        chirp(0,hz,hz,2.35,gain);
        chirp(0,hz*2.002,hz*2,.88,gain*.39);
        chirp(0,hz*3.01,hz*3,.29,gain*.22);
      }
      lastNote=beat;
    }
    if(sounds.vinyl===undefined)lastPulse=-1;
    else {
      const pulse=Math.floor(sounds.vinyl*3);
      const d=Math.hypot(eye.x-lodge.x-16.462,eye.z-lodge.z+5.826);
      if(pulse!==lastPulse && d<21){
        const gain=.093*(1-d/21)**2;
        const chord=[[36,52,59,62],[33,48,55,59],[38,53,60,64],[31,50,57,59]][Math.floor(pulse/8)%4];
        const hz=(pitch:number)=>440*2**((pitch-69)/12);
        if(pulse%4===0)chirp(0,hz(chord[0]),hz(chord[0]),1.5,gain,"triangle");
        if(pulse%4===1)for(let i=1;i<4;i++)chirp(.019*i,hz(chord[i]),hz(chord[i]),1.64,.54*gain);
        const key=hz(chord[1+(pulse%3)]+12);
        if(pulse%8!==0)chirp(pulse%2 ? .083:0,key,key,.82,gain*.54);
      }
      lastPulse=pulse;
    }
    overhead(eye,sounds.aircraft,now);
    const gain=mute?.dataset.value==="OFF" || document.hidden ? 0 : Number(volume?.value??30)/100;
    if(gain>0 && sounds.tires && sounds.tires.speed>.15)rolling??=tireSound(context,output);
    rolling?.(gain && !walking ? sounds.tires:undefined,sounds.wet);
    const motion=gain && !walking ? sounds.wipers:undefined;
    if(motion?.cpm)sweep??=wiperSound(context,output,motion.truck ? "truck":"car");
    sweep?.(motion,!!sounds.tires?.cabin);
    if(sounds.jet && gain>0 && propagation(sounds.jet,eye,true).level>.01){
      liner??=jetSound(context,output);
      liner.update(sounds.jet,{...eye,heading:sounds.heading??eye.heading},"ground");
    }else liner?.quiet();
    if(gain>0) band(eye,broadcast,radio && !walking);
    output.gain.setTargetAtTime(gain*(walking ? 1:.66),now,.035);
    if(order && walking && order.progress<.86) {
      const pour=order.drink==="cider";
      const grinding=!pour && order.progress<.39;
      const d=Math.hypot(eye.x-order.x,eye.z-order.z);
      const stream=680+940*order.progress+76*Math.sin(now*34);
      brewer.frequency.setTargetAtTime(pour ? stream:grinding ? 324+21*Math.sin(now*41):3570,now,.036);
      brewer.Q.setTargetAtTime(pour ? 2.7:grinding ? 7:.59,now,.04);
      coffee.gain.setTargetAtTime((grinding ? .54:.13)/(1+d*d*.33),now,.046);
    } else coffee.gain.setTargetAtTime(0,now,.044);
    const banks=Math.hypot(Math.max(0,river.north-eye.x,eye.x-river.south),Math.max(0,eye.z-river.end),eye.height);
    const bay=Math.max(0,1-Math.max(eye.z-harbor,0)/86,.48*(1-banks/25));
    const ashore=atStreetLevel(eye.height) || eye.height===crown.level;
    const indoors=walking && (insideMarket(eye) || insideHall(eye) || insideCafe(eye) || insideBooks(eye) ||
      (eye.height===line.deck && Math.abs(eye.z-line.z)<1.58));
    const opening=market(eye,sounds.market,walking && gain>0);
    terrace(eye,sounds.heading??eye.heading,walking,now,sounds.drinking);
    // The orchard paths are several metres above the pavement datum.
    // Preserve the open-air rain spectrum there, fading it under canvas.
    const farm=walking && onFarmland(eye.x,eye.z) && !inFarmhouse(eye.x,eye.z) &&
      !inPackingHouse(eye.x,eye.z) && !inWorkshop(eye.x,eye.z);
    const orchard=orchardRainGain(eye);
    const exposed=farm ? orchard:walking && ashore && !indoors && !underRoof(eye) ? 1:opening;
    patter.frequency.setTargetAtTime(815+1395*exposed,now,.15);
    const rainGain=stationRainGain(eye)*orchard;
    shower.gain.setTargetAtTime(rain*rainGain*(.088+.076*exposed)*(.92+.08*Math.sin(now*1.53)),now,.12);
    const wave=.5+.34*Math.sin(now*1.13)+.16*Math.sin(now*2.54);
    const poolside=walking ? Math.max(0,1-Math.hypot(eye.x-lodge.x-pool.x,
      Math.max(0,Math.abs(eye.z-lodge.z-pool.z)-pool.width/2))/15):0;
    const spray=(x:number,z:number,range:number)=>Math.max(0,1-Math.hypot(
      eye.x-lodge.x-x,eye.z-lodge.z-z,eye.height-groundAt(lodge.x,lodge.z))/range);
    const waterfall=walking && eye.z>lodge.z+14 ? spray(spill.x,spill.end,10):0;
    const jets=walking && sounds.spaJets ? spray(tub.x,tub.z,7):0;
    const fountain=walking && sounds.fountain ? spray(court.x,court.z,11):0;
    const cooking=walking ? Math.max(sounds.barbecue ? spray(grill.x,grill.z,8):0,sounds.sizzle??0):0;
    const crackle=Math.pow(Math.max(0,Math.sin(37*now)*Math.cos(11*now)),4);
    sizzle.gain.setTargetAtTime(cooking*(.037+.115*crackle+.011*Math.cos(now*17)),now,.026);
    swell.gain.setTargetAtTime((bay+.8*poolside)*(.052+.075*wave)+(fountain+waterfall)*(.154+.014*wave)+jets*.234,now,.33);
    surf.frequency.setTargetAtTime(540+1080*wave+poolside*217+(waterfall+fountain)*1580+jets*218*Math.sin(17*now),now,.2);
    const range=Math.hypot(ferry.x-eye.x,ferry.z-eye.z,eye.height);
    const ship=crossing(sounds.seconds), power=Math.abs(ship.speed)/9;
    propeller.frequency.setTargetAtTime(56+power*45+2*Math.cos(now*7),now,.22);
    marine.gain.setTargetAtTime((.026+.18*power)/(1+(range/26)**2),now,.18);
    if (range<146 && now>=nextFerry && ship.t>=layover-1 && ship.t<layover+.5) {
      for(const hz of [131,165,196]) chirp(0,hz,hz*.99,2.25,.049/(1+range*.023),"triangle");
      nextFerry=now+8;
    }
    let road=.03,balance=0,fastest=0,pressure=ship.moored && range<16 ? Math.abs(Math.sin(Math.PI*ship.gate))*.64:0;
    for(const car of cars) {
      const x=car.x-eye.x,z=car.z-eye.z;
      const d=Math.hypot(x,z,eye.height-(car.floor??0));
      if(car.bike) {
        if(car.blockedByPlayer && car.wait>1.5 && d<12 && now>nextHorn) {
          bell(d);
          nextHorn=now+8;
        }
        continue;
      }
      const energy=Math.min(car.speed,12)/12/(1+.052*d*d);
      if(car.bus) {
        const t=car.bus.elapsed;
        const proximity=1/(1+.05*d*d);
        if(t>0 && t<dwell) pressure+=proximity*Math.exp(-3.2*(t<dwell-slide ? t:t-dwell+slide));
        if(t>dwell-slide-.8 && t<dwell-slide && now>lastChime+1.2) {
          for(const delay of [0,.3]) chirp(delay,960,960,.16,.055*proximity);
          lastChime=now;
        }
      }
      road+=energy;
      balance+=energy*(Math.sin(eye.heading)*x-Math.cos(eye.heading)*z)/Math.max(1,d);
      fastest=Math.max(fastest,car.speed);
      if (d<24 && car.wait>3.3 && car.blockedByPlayer && now>nextHorn) {
        const pan=(Math.sin(eye.heading)*x-Math.cos(eye.heading)*z)/Math.max(1,d);
        honk(d,car.bus ? "bus":roadModel(car),false,pan);
        nextHorn=now+17;
      }
    }
    hiss.gain.setTargetAtTime(pressure*.194,now,.027);
    wail.gain.setTargetAtTime(.046*alarm,now,.08);
    siren.frequency.setTargetAtTime(870+295*Math.sin(now*5.7),now,.028);
    const street=indoors ? opening:1;
    level.gain.setTargetAtTime(Math.min(.13,road*.17)*(.33+.67*street),now,.12);
    panner.pan.setTargetAtTime(balance/road,now,.1);
    filter.frequency.setTargetAtTime(253+(37+fastest*40)*street,now,.12);
    if (now>nextChirp && rain<.4 && !indoors) {
      if (timeOfDay()==="Night") {
        for(let i=0;i<4;i++) for(let j=0;j<3;j++)
          chirp(.61*i+.063*j,3860,4310,.056,.004);
      } else if (bay>.42) {
        for (const offset of [0,.52]) {
          chirp(offset,890,1460,.23,.028,"triangle");
          chirp(offset+.095,1450,650,.34,.025,"triangle");
        }
      } else for (let i=0;i<3;i++) chirp(.144*i,2240+90*i,3280,.12,.012);
      nextChirp=now+7+Math.random()*13;
    }
    if (walking && ashore && now>nextBark && dogs.some(d=>Math.hypot(d.x-eye.x,d.z-eye.z)<4)) {
      woof();
      nextBark=now+12;
    }
    if (walking && ashore && now>lastStep+.25 && Math.hypot(eye.x-previous.x,eye.z-previous.z)>.76) {
      if (insideCafe(eye) || onBoardwalk(eye.x,eye.z) || onSoundPier(eye.x,eye.z)) chirp(0,335,117,.14,.043,"triangle");
      else chirp(0,144,57,.115,.053,"triangle");
      previous.x=eye.x;
      previous.z=eye.z;
      lastStep=now;
    }
  }
  return {context,honk,bell,woof,update,
    scan:()=>chirp(0,2380,2380,.083,.069),
    ding:()=>{chirp(0,880,879,.72,.055);chirp(.21,660,659,.94,.048);},
    serve:()=>{chirp(0,1090,970,.37,.072);chirp(.105,1480,1390,.39,.04);},
    quiet:()=>{
      crossingTone(false);
      output.gain.setTargetAtTime(0,context.currentTime,.02);
    }};
}

export function streetAudio() {
  let unavailable=false;
  const audio=audioOutput(soundscape,()=>{unavailable=true;});
  function unlock() {
    if (!unavailable) audio.start();
  }
  function retry() {
    // Only an explicit unmute may retry a previously denied request.
    unavailable=false;
    unlock();
  }
  function hide() { if (document.hidden) audio.current?.quiet(); }
  window.addEventListener("engine:unmute",retry);
  window.addEventListener("pointerdown",unlock);
  window.addEventListener("keydown",unlock);
  document.addEventListener("visibilitychange",hide);
  return {
    get current() {return audio.current;},
    dispose() {
      window.removeEventListener("engine:unmute",retry);
      window.removeEventListener("pointerdown",unlock);
      window.removeEventListener("keydown",unlock);
      document.removeEventListener("visibilitychange",hide);
      audio.dispose();
    }
  };
}
