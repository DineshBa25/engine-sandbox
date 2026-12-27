import { pressureEngine, type EngineSignal, type SourceLevels } from "./engineAcoustics";
import { firingOrder, inlineFours } from "./inlineFour";
import { l84 } from "./sierraEngine";
import type { AudioUpdate } from "./engineAudio";

export type RoadEngine="integra"|"sierra"|"sierraTurbo";

// Use k-rate controls and integrate pressure continuously on the audio clock.
// Only a change of controls crosses threads. The processor never waits for
// the game to finish a WebGL frame or allocates a buffer per ignition.
function processor(names:string[]) {
  return `const renderEngine=${pressureEngine.toString()};
    const names=${JSON.stringify(names)};
    class Engine extends AudioWorkletProcessor {
      static get parameterDescriptors(){
        return names.map(name=>({name,automationRate:"k-rate"}));
      }
      constructor(options){
        super();
        const {order,cc}=options.processorOptions;
        this.voice=renderEngine(sampleRate,order,cc);
        this.signal={};
        this.active=true;
        this.port.onmessage=()=>this.active=false;
      }
      process(_,outputs,params){
        if(!this.active)return false;
        for(let i=0;i<names.length;++i)this.signal[names[i]]=params[names[i]][0];
        this.voice(outputs[0][0],this.signal,outputs[0][1]);
        return true;
      }
    }
    registerProcessor("exhaust-pressure",Engine);`;
}

export function roadSound(ctx:AudioContext,model:RoadEngine) {
  const v8=model==="sierra";
  const order=v8 ? l84.order:firingOrder;
  const cc=v8 ? l84.cc:inlineFours[model==="integra" ? "integra":"sierra"].cc;
  const signal:EngineSignal & SourceLevels & {throttle:number}={rpm:0,load:0,throttle:0,boost:0,ignition:0,stage:0,straight:0,
    frontL:1,frontR:1,tailL:1,tailR:1,
    frontWall:0,tailWallL:0,tailWallR:0,
    growl:.55,rumble:.7,dirt:.55,hiss:.35,resonance:.4,burble:.6,raw:0,cab:0,bay:0};
  const names=Object.keys(signal) as (keyof EngineSignal)[];
  const master=ctx.createGain();
  master.gain.value=0;
  master.connect(ctx.destination);
  let node:AudioWorkletNode|undefined,local:ScriptProcessorNode|undefined;
  let disposed=false;
  const sent={...signal};
  function send(force=false) {
    if(!node)return;
    for(const k of names) {
      if(!force && sent[k]===signal[k])continue;
      node.parameters.get(k)!.setValueAtTime(signal[k],ctx.currentTime);
      sent[k]=signal[k];
    }
  }
  // Older browsers and plain HTTP can expose Web Audio without a worklet.
  function compatible() {
    if(disposed || local || !Number.isFinite(ctx.sampleRate) || !ctx.createScriptProcessor)return;
    const generate=pressureEngine(ctx.sampleRate,order,cc);
    local=ctx.createScriptProcessor(1024,0,2);
    local.onaudioprocess=({outputBuffer:b})=>generate(b.getChannelData(0),signal,b.getChannelData(1));
    local.connect(master);
  }
  function dropNode() {
    if(!node)return;
    node.onprocessorerror=null;
    node.port.postMessage("stop");
    node.port.close();
    node.disconnect();
    node=undefined;
  }
  async function attach() {
    let url:string|undefined;
    try {
      if(!ctx.audioWorklet || typeof AudioWorkletNode==="undefined")return compatible();
      url=URL.createObjectURL(new Blob([processor(names)],{type:"text/javascript"}));
      await ctx.audioWorklet.addModule(url);
      if(disposed)return;
      node=new AudioWorkletNode(ctx,"exhaust-pressure",{numberOfInputs:0,
        numberOfOutputs:1,outputChannelCount:[2],processorOptions:{order,cc}});
      node.onprocessorerror=()=>{
        dropNode();
        try { compatible(); } catch { /* The device may have been closed. */ }
      };
      send(true);
      node.connect(master);
    } catch {
      dropNode();
      try { compatible(); } catch { /* Audio is optional on interrupted devices. */ }
    } finally { if(url)URL.revokeObjectURL(url); }
  }
  const ready=attach();
  function update(s:AudioUpdate) {
    // Keep following the flywheel after a normal shutdown. An aborted
    // start or a newly loaded, stationary car has no running tail.
    const coast=!s.running && s.rpm>80 && signal.rpm>0 && (signal.stage===0 || signal.stage===3);
    signal.rpm=s.running || coast ? s.rpm:0;
    signal.ignition=Number(s.firing!==false && s.running);
    signal.stage=coast ? 3:s.stage==="prime" ? 1:s.stage==="crank" ? 2:0;
    signal.load=s.running ? s.load??s.throttle/100:0;
    signal.throttle=s.running ? s.throttle/100:0;
    signal.boost=s.boost??0;
    signal.straight=Number(s.exhaust==="STRAIGHT");
    signal.growl=s.growl;
    signal.rumble=s.rumble;
    signal.resonance=s.resonance;
    signal.dirt=s.dirt;
    signal.hiss=s.noise;
    signal.burble=s.burble;
    signal.raw=s.audioMode==="COMBUSTION" ? s.combustion:0;
    signal.cab=s.perspective==="cabin" ? 1-.54*(s.opening??0):0;
    signal.bay=s.perspective==="engine" ? 1:(s.hood??0)*.68;
    signal.frontL=s.frontL??1;
    signal.frontR=s.frontR??1;
    signal.tailL=s.tailL??1;
    signal.tailR=s.tailR??1;
    signal.frontWall=s.frontWall??0;
    signal.tailWallL=s.tailWallL??0;
    signal.tailWallR=s.tailWallR??0;
    send();
    const gain=s.volume*(v8 ? .94:1.12);
    master.gain.setTargetAtTime(s.running || coast ? gain:0,ctx.currentTime,.024);
  }
  return {ready,get worklet(){return !!node;},update,
    // The real starter and ignition follow the simulated stages, including
    // an interrupted start or a pause. No sounds are queued in advance.
    triggerStartup(_prime:number,_crank:number,_flare:number){signal.stage=1;},
    cancelStartup(){
      if(signal.stage===0 && signal.rpm>80)signal.stage=3;
      else signal.stage=signal.rpm=0;
      signal.load=signal.throttle=signal.ignition=0;
      send();
    },
    quiet(){master.gain.setTargetAtTime(0,ctx.currentTime,.021);},
    dispose() {
      disposed=true;
      dropNode();
      if(local){local.onaudioprocess=null;local.disconnect();}
      master.disconnect();
    }};
}
