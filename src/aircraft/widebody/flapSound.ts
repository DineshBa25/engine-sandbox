import {liftDrive} from "../liftDrive";
import {flapRate,fullFlap} from "./highLift";
import {flapHinge,flapTracks,fowler,initialStrokeRate,section,skin,trackDrop,travelScale,WingBend} from "./wingPlan";
import type {Actuators} from "./actuators";

type Eye={x:number;y:number;z:number;rightX:number;rightZ:number};
const supports=flapTracks.map(([z])=>{
  const [x,y]=skin(section(z),flapHinge,1,0);
  return {x,y,run:travelScale(z),frame:new WingBend(z)};
});

// Average over the actual distance in this frame. At the landing end
// the flap is still turning after most of its aft travel is complete.
export function flapMotion(from:number,to:number,dt:number){
  const stroke=fowler(to/fullFlap);
  const step=dt*flapRate;
  const speed=step>0 ? Math.min(1,Math.abs(to-from)/step):0;
  const roll=step>0 ? Math.min(1,Math.abs(stroke-fowler(from/fullFlap))*fullFlap/(step*initialStrokeRate)):0;
  return {stroke,roll,shaft:.48*speed+.52*roll,sign:speed ? Math.sign(to-from):0};
}

// Collapse the six moving contacts on each wing to one noise source,
// preserving their combined energy and listener-relative direction.
export function flapField(side:number,tip:number,stroke:number,eye?:Eye){
  let energy=0,lateral=0;
  for(const p of supports){
    const travel=stroke*p.run;
    const frame=p.frame.set(tip),y=p.y-trackDrop*travel;
    const dx=p.x+travel-(eye?.x??35),dz=frame.z(y)*side-(eye?.z??0);
    const dy=frame.y(y)-(eye?.y??6);
    const d2=dx*dx+dy*dy+dz*dz;
    const weight=p.run*p.run/(25+d2);
    energy+=weight;
    lateral+=weight*(eye ? (dx*eye.rightX+dz*eye.rightZ)/Math.sqrt(d2+1):side*.5);
  }
  return {pan:lateral/energy,level:4*Math.sqrt(energy)};
}

export function flapSound(ctx:BaseAudioContext,out:AudioNode,noise:AudioBuffer){
  // One shaft note from the centre wing box. Keep this separate from
  // the broadband vibration transmitted at the two sets of tracks.
  const drive=liftDrive(ctx,out,noise,false,(eye:Eye|undefined,deck:boolean)=>{
    const dx=37-(eye?.x??35),dy=4.2-(eye?.y??6),dz=-(eye?.z??0);
    const d=Math.hypot(dx,dy,dz,2);
    const pan=eye ? (dx*eye.rightX+dz*eye.rightZ)/d:0;
    return {pan:pan*(deck ? .4:.81),level:(deck ? .42:.95)*11/(8+d)};
  },{pitch:1.06,noiseLevel:.37,toneLevel:1.46,runup:.21});
  const tune=(param:AudioParam,v:number,t=.052)=>param.setTargetAtTime(v,ctx.currentTime,t);
  function carriage(side:number){
    const source=ctx.createBufferSource(),pan=ctx.createStereoPanner(),volume=ctx.createGain();
    source.buffer=noise;source.loop=true;
    volume.gain.value=0;
    volume.connect(pan).connect(out);
    function band(hz:number,q:number,mix:number){
      const filter=ctx.createBiquadFilter(),gain=ctx.createGain();
      gain.gain.value=mix;
      filter.type="bandpass";filter.Q.value=q;filter.frequency.value=hz;
      source.connect(filter).connect(gain).connect(volume);
      return filter.frequency;
    }
    const structure=band(107,1.9,.82),rollers=band(390,2.43,.23),reduction=band(203,22,1.04);
    // Mesh vibration is coherent across both wings via the shaft.
    // Keep a small order above the much broader local rolling noise.
    const mesh=ctx.createOscillator(),coupling=ctx.createGain();
    mesh.frequency.value=295;coupling.gain.value=.021;
    mesh.connect(coupling).connect(volume);
    mesh.start();
    source.start(ctx.currentTime,side>0 ? .73:3.59);
    return {
      run(m:ReturnType<typeof flapMotion>,tip:number,deck:boolean,eye?:Eye){
        const field=flapField(side,tip,m.stroke,eye);
        const texture=1+.091*Math.sin(173*m.stroke+side)+.067*Math.sin(271*m.stroke-side);
        tune(source.playbackRate,(.61+.63*m.roll)*(1+side*.009));
        tune(structure,89+118*m.roll);
        tune(rollers,342+691*m.roll+49*m.sign);
        tune(reduction,(154+194*m.shaft)*(m.sign>0 ? 1:.94),.11);
        tune(mesh.frequency,(315+236*m.shaft)*(m.sign>0 ? 1:.94),.14);
        tune(mesh.detune,6*Math.sin(67*m.stroke+side));
        tune(pan.pan,field.pan*(deck ? .52:.91));
        tune(volume.gain,field.level*texture*Math.sqrt(m.roll)*(deck ? .46:1));
      },
      stop(){
        tune(volume.gain,0,.032);
        source.stop(ctx.currentTime+.24);
        mesh.stop(ctx.currentTime+.24);
      }
    };
  }
  let port:ReturnType<typeof carriage>|undefined,starboard:typeof port;
  function stop(){
    port?.stop();starboard?.stop();
    port=starboard=undefined;
  }
  return {
    move(from:number,to:number,dt:number,controls:Actuators,eye:Eye|undefined,deck:boolean){
      if(from===to && !port)return;
      const m=flapMotion(from,to,dt);
      drive.move(m.sign,m.shaft,eye,deck);
      if(!m.sign){stop();return;}
      port??=carriage(1);starboard??=carriage(-1);
      port.run(m,controls.tip(1),deck,eye);
      starboard.run(m,controls.tip(-1),deck,eye);
    },
    release(){drive.release();stop();}
  };
}
