import { TuningLink, TuningPanel } from "./TuningPanel";
import { ControllerNotice, ControllerPanel, TouchTakeover, useControllerStatus } from "./ControllerPanel";
import { resetTilt, TiltPanel, useTiltActive, useTiltOutput } from "./TiltPanel";
import { createPortal } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { AxisSlider, TouchCenterSetting, TouchFeedbackSetting } from "./AxisSlider";
import { response, savePreferences } from "./analog";
import { roadDefaults, roadKey, roadSettings, type RoadPad, type RoadSettings } from "./road";
import { Icon } from "../components/SimulatorUI";
import "./road.css";
import "./settings.css";

function Settings({options, change, close, pad}:{
  pad:RoadPad;
  options:RoadSettings; change:(next:RoadSettings)=>void; close:()=>void;
}) {
  const {tilt, controller} = pad;
  const dialog = useRef<HTMLDialogElement>(null);
  const [tuning, showTuning] = useState(false);
  useLayoutEffect(()=>{
    const panel = dialog.current;
    if (!panel?.open) return;
    panel.scrollTop = 0;
    panel.querySelector<HTMLButtonElement>(tuning ? "header button" : ".tuning-link")?.focus({preventScroll:true});
  },[tuning]);
  useLayoutEffect(()=>pad.hold("settings"),[pad]);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog className="pad-settings driving-settings" ref={dialog} onClose={close} aria-label={tuning ? "Vehicle tuning" : "Driving controls"}
    onKeyDown={e=>e.stopPropagation()}>
    {tuning ? <TuningPanel back={()=>showTuning(false)} close={()=>dialog.current?.close()}/> : <>
      <header><h2>Driving controls</h2>
        <button type="button" aria-label="Close driving controls" onClick={()=>dialog.current?.close()}><Icon name="close"/></button>
      </header>
      <p className="road-hold">Brakes applied while settings are open.</p>
      <p className="touch-help">Slide left or right to steer. Drag each pedal up to apply power or brake. Braking clears held throttle.</p>
      <TouchCenterSetting control="wheel" checked={options.centerOnTouch}
        change={centerOnTouch=>change({...options,centerOnTouch})}/>
      <TuningLink open={()=>showTuning(true)}/>
      <TiltPanel tilt={tilt} onStart={controller.stop}/>
      <ControllerPanel controller={controller} tilt={tilt} compact={options.compactGamepad}
        setCompact={compactGamepad=>change({...options,compactGamepad})}/>
      <TouchFeedbackSetting checked={options.vibrate} change={vibrate=>change({...options,vibrate})}/>
      {([["leftHanded","Pedals on left"], ["large","Larger controls"], ["holdThrottle","Hold throttle after release"],
         ["holdBrake","Hold brake after release"]] as const).map(([key,label]) =>
        <label key={key} className="touch-setting">{label}
          <input type="checkbox" checked={options[key]} onChange={e=>change({...options,[key]:e.target.checked})}/>
        </label>)}
      <label>Steering dead zone <output>{options.deadZone}%</output>
        <input type="range" aria-label="Steering dead zone" min="0" max="25" value={options.deadZone}
          onChange={e=>change({...options,deadZone:+e.target.value})}/>
      </label>
      <label>Steering curve <output>{options.curve.toFixed(2)}</output>
        <input type="range" aria-label="Steering curve" min=".6" max="2" step=".05" value={options.curve}
          onChange={e=>change({...options,curve:+e.target.value})}/>
      </label>
      <p>A higher curve gives finer control near the center.</p>
      <footer>
        <button type="button" onClick={()=>{controller.stop();resetTilt(tilt);change(roadDefaults);}}>Reset defaults</button>
        <button type="button" onClick={()=>dialog.current?.close()}>Done</button>
      </footer>
    </>}
  </dialog>;
}

export function RoadControls({pad, honk}:{pad:RoadPad; honk:()=>void}) {
  const [options,setOptions] = useState(roadSettings);
  const [editing,setEditing] = useState(false);
  const active = useTiltActive(pad.tilt);
  const controller = useControllerStatus(pad.controller);
  useEffect(()=>pad.configure(options),[pad,options]);
  useTiltOutput(editing ? undefined : pad.tilt, x=>{
    pad.set("steering",response(x,options.deadZone/100,options.curve));
  });
  const axes = useSyncExternalStore(pad.subscribe, pad.read);
  const {generation,steering} = axes;
  const turn = Math.round(steering * 100);
  useEffect(() => {
    const media = matchMedia("(any-pointer: coarse), (max-width: 760px)");
    media.addEventListener("change",pad.clear);
    return () => {
      media.removeEventListener("change",pad.clear);
      pad.clear();
    };
  },[pad]);
  const compact = options.compactGamepad && controller==="active";
  return <div className="drive-pad" data-controller={controller} data-compact={compact}
    data-left={options.leftHanded} data-large={options.large}>
    {compact && <TouchTakeover controller={pad.controller}/>}
    <AxisSlider key={"steer"+generation} label="Steering" className="road-wheel" horizontal value={turn} tiltActive={active} takeover={pad.controller.stop}
      centerOnTouch={options.centerOnTouch} vibrate={options.vibrate}
      shape={n=>response(n, options.deadZone / 100, options.curve)} change={n=>{pad.tilt.stop();pad.set("steering", n / 100);}}>
      <div className="wheel-face" style={{transform:"rotate("+steering*130+"deg)"}}><Icon name="drive"/></div>
      <div className="wheel-track"><i style={{left:(50 + steering * 50)+"%"}}/></div>
      <span>‹</span><span>›</span>
      <ControllerNotice status={controller}/>
    </AxisSlider>
    <div className="pad-tools">
      <ControllerNotice status={controller}/>
      <button type="button" onClick={()=>setEditing(true)} aria-label="Driving controls" title="Driving controls">
        <Icon name="adjust"/>
      </button>
      <button type="button" aria-label="Horn" title="Horn (H)" onClick={honk}><Icon name="horn"/></button>
    </div>
    <div className="road-pedals" key={generation}>
      {(["brake","throttle"] as const).map(axis=>{
        const hold = axis === "throttle" ? options.holdThrottle : options.holdBrake;
        const value = axes[axis];
        return <AxisSlider key={axis} label={axis === "brake" ? "Brake" : "Throttle"} className={"road-pedal "+axis}
          value={value} hold={hold} vibrate={options.vibrate} takeover={pad.controller.stop} change={n=>pad.set(axis,n)}>
          <i style={{height:value+"%"}}/>
          <b>{value}%</b><span>{axis === "brake" ? "Brake" : "Gas"}</span>
          <em>{hold ? "Hold" : "↑"}</em>
        </AxisSlider>;
      })}
    </div>
    {editing && createPortal(<Settings pad={pad} options={options} close={()=>setEditing(false)} change={next=>{
      setOptions(next);
      savePreferences(roadKey,next);
    }}/>,document.body)}
  </div>;
}
