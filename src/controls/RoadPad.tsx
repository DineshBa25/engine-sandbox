import { watchHeldScroll } from "./heldScroll";
import { usePointerDrag } from "./usePointerDrag";
import { TuningLink, TuningPanel } from "./TuningPanel";
import { CityGraphics } from "./CityGraphics";
import { setCityQuality } from "../city/quality";
import { ControllerNotice, ControllerPanel, TouchTakeover, useControllerStatus } from "./ControllerPanel";
import { resetTilt, TiltPanel, TiltTools, useTiltActive, useTiltOutput } from "./TiltPanel";
import { createPortal } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { TouchButton, TouchCheckboxLabel } from "./TouchButton";
import { AxisSlider, EdgeDistanceSetting, PedalResponseSetting, TouchCenterSetting, TranslucentSetting, TouchFeedbackSetting, useDrag } from "./AxisSlider";
import { pedalPressure, response, savePreferences } from "./analog";
import { roadDefaults, roadKey, type RoadPad, type RoadSettings } from "./road";
import { Icon, RoadPanelTitle } from "../components/SimulatorUI";
import "./road.css";
import { SettingsJump } from "./SettingsJump";
import "./settings.css";

function Settings({options, change, close, pad, manual, lights}:{
  lights:React.ReactNode;
  pad:RoadPad; manual:boolean;
  options:RoadSettings; change:(next:RoadSettings)=>void; close:()=>void;
}) {
  const {tilt, controller} = pad;
  const dialog = useRef<HTMLDialogElement>(null);
  const [tuning, showTuning] = useState(false);
  const settingsScroll = useRef(0);
  useLayoutEffect(()=>{
    const panel = dialog.current;
    if (!panel?.open) return;
    panel.scrollTop = tuning ? 0 : settingsScroll.current;
    const target = panel.querySelector<HTMLButtonElement>(tuning ? ".tuning-back" : ".tuning-link");
    target?.focus({preventScroll:true});
    // Rotation or a gamepad handover can change the height above the link.
    if (!tuning) target?.scrollIntoView({block:"nearest"});
  },[tuning]);
  useLayoutEffect(()=>pad.hold("settings"),[pad]);
  useEffect(()=>{
    const panel=dialog.current;
    if (!panel) return;
    panel.showModal();
    return watchHeldScroll(panel);
  },[]);
  return <dialog className="pad-settings driving-settings" data-tuning={tuning} ref={dialog} onClose={close} aria-label={tuning ? "Vehicle tuning" : "Driving controls"}
    onKeyDown={e=>e.stopPropagation()}>
    {tuning ? <TuningPanel back={()=>showTuning(false)} close={()=>dialog.current?.close()}/> : <>
      <header data-setting="Top"><RoadPanelTitle braking>Driving controls</RoadPanelTitle>
        <TouchButton className="road-panel-close" aria-label="Close driving controls" onClick={()=>dialog.current?.close()}><Icon name="close"/></TouchButton>
      </header>
      {manual && <p>Hold Clutch to disconnect the engine. Slide up to engage it gradually, slide back down to disengage. Lift to return to clutch assist.</p>}
      {lights}
      <TouchCheckboxLabel className="touch-setting touch-center" data-setting="One-thumb driving">
        <span>One-thumb driving
          <small>Use a joystick to steer, push up for gas and pull down to brake. Lift to coast.</small>
        </span>
        <input type="checkbox" aria-label="One-thumb driving" checked={options.joystick}
          onChange={e=>change({...options,joystick:e.target.checked})}/>
      </TouchCheckboxLabel>
      {options.joystick
        ? <><TouchCheckboxLabel className="touch-setting touch-center">
            <span>Hide separate pedals
              <small>Show pressure on the stick. Tilt steering brings the pedals back.</small>
            </span>
            <input type="checkbox" aria-label="Hide separate pedals" checked={options.stickOnly}
              onChange={e=>change({...options,stickOnly:e.target.checked})}/>
          </TouchCheckboxLabel>
          {!options.stickOnly && <p className="touch-help">You can hold the gas pedal and steer with the stick. After using a pedal, lift the stick and touch again to accelerate with it. Hold settings apply to pedals only.</p>}
          <label className="touch-setting">Gas and brake dead zone <output>{options.stickDeadZone}%</output>
            <input type="range" aria-label="Gas and brake dead zone" aria-valuetext={options.stickDeadZone+"%"}
              min="0" max="40" value={options.stickDeadZone}
              onChange={e=>change({...options,stickDeadZone:+e.target.value})}/>
          </label>
          <p className="touch-help">Increase this if you apply gas or brake by accident while steering. The pedals keep their own settings.</p></>
        : <><p className="touch-help">Slide left or right to steer. Drag each pedal up to apply power or brake. Braking clears held throttle.</p>
          <TouchCenterSetting control="wheel" checked={options.centerOnTouch}
            change={centerOnTouch=>change({...options,centerOnTouch})}/></>}
      <TouchCheckboxLabel className="touch-setting touch-center">
        <span>Keep driving controls visible
          <small>In Vehicle tools, Hide UI keeps the wheel, pedals, shifter and speed in view. Tap Show tools to restore the panels.</small>
        </span>
        <input type="checkbox" aria-label="Keep driving controls visible" checked={options.keepControls}
          onChange={e=>change({...options,keepControls:e.target.checked})}/>
      </TouchCheckboxLabel>
      <TouchCheckboxLabel className="touch-center" data-setting="Driver cameras">
        <span>Clear driver view
          <small>Keep the view from the seat. Hide the cabin and mirrors, and use the rear camera in Reverse.</small>
        </span>
        <input type="checkbox" aria-label="Clear driver view" checked={options.clearDriver}
          onChange={e=>change({...options,clearDriver:e.target.checked})}/>
      </TouchCheckboxLabel>
      <TouchCheckboxLabel className="touch-center">
        <span>Rear camera in Reverse
          <small>In Driver view, show a full-screen mirror image behind the car. Shift out of Reverse to look forward again.</small>
        </span>
        <input type="checkbox" aria-label="Rear camera in Reverse" disabled={options.clearDriver}
          checked={options.rearCamera || options.clearDriver}
          onChange={e=>change({...options,rearCamera:e.target.checked})}/>
      </TouchCheckboxLabel>
      {(options.clearDriver || options.rearCamera) && <TouchCheckboxLabel className="touch-center">
        <span>Parking guides
          <small>Trace the rear corners as you steer. Lines assume a flat road and do not detect obstacles.</small>
        </span>
        <input type="checkbox" aria-label="Parking guides" checked={options.parkingGuides}
          onChange={e=>change({...options,parkingGuides:e.target.checked})}/>
      </TouchCheckboxLabel>}
      <p className="touch-help">When stopped, tap the circled P to park. Tap again to release, then press the gas.</p>
      <TuningLink open={()=>{
        settingsScroll.current=dialog.current?.scrollTop ?? 0;
        showTuning(true);
      }}/>
      <TiltPanel tilt={tilt} onStart={controller.stop} compact={options.compactTilt}
        setCompact={compactTilt=>change({...options,compactTilt})}/>
      <ControllerPanel controller={controller} tilt={tilt} settings={options}
        change={patch=>change({...options,...patch})}/>
      <TouchFeedbackSetting checked={options.vibrate} change={vibrate=>change({...options,vibrate})}/>
      {([["leftHanded",options.joystick && options.stickOnly ? "Joystick on right" : "Pedals on left"], ["large","Larger controls"], ["holdThrottle","Hold throttle after release"],
         ["holdBrake","Hold brake after release"]] as const).map(([key,label]) =>
        <TouchCheckboxLabel key={key} className="touch-setting" data-setting={
          key==="leftHanded" ? "Layout and size" : key==="holdThrottle" ? "Pedal hold" : undefined}>{label}
          <input type="checkbox" checked={options[key]} onChange={e=>change({...options,[key]:e.target.checked})}/>
        </TouchCheckboxLabel>)}
      {([["gasMidpoint","Gas at half travel"],["brakeMidpoint","Brake at half travel"]] as const).map(([key,label])=>
        <PedalResponseSetting key={key} label={label} value={options[key]}
          section={key==="gasMidpoint" ? "Pedal response":undefined} change={value=>change({...options,[key]:value})}/>)}
      <p className="touch-help">Lower values give finer control near the bottom of each pedal. Both pedals still reach 100%. The default is 50%.</p>
      <TouchCheckboxLabel className="touch-setting touch-center">
        <span>Drag from current gas pressure
          <small>Touch anywhere on Gas without changing power. Slide up to accelerate or down to ease off. After braking, lift and touch Gas again.</small>
        </span>
        <input type="checkbox" aria-label="Drag from current gas pressure" checked={options.relativeThrottle}
          onChange={e=>change({...options,relativeThrottle:e.target.checked})}/>
      </TouchCheckboxLabel>
      <TranslucentSetting checked={options.translucent} change={translucent=>change({...options,translucent})}/>
      <EdgeDistanceSetting value={options.inset} change={inset=>change({...options,inset})}/>
      <EdgeDistanceSetting label="Raise road controls" value={options.lift} change={lift=>change({...options,lift})}/>
      <p className="touch-help">Move steering and pedals inward, or raise the whole row in Road view. Small screens limit both distances to keep the road clear.</p>
      <label data-setting="Steering response">Steering dead zone <output>{options.deadZone}%</output>
        <input type="range" aria-label="Steering dead zone" min="0" max="25" value={options.deadZone}
          onChange={e=>change({...options,deadZone:+e.target.value})}/>
      </label>
      <label>Steering curve <output>{options.curve.toFixed(2)}</output>
        <input type="range" aria-label="Steering curve" min=".6" max="2" step=".05" value={options.curve}
          onChange={e=>change({...options,curve:+e.target.value})}/>
      </label>
      <p>A higher curve gives finer control near the center.</p>
      <CityGraphics/>
      <footer>
        <TouchButton onClick={()=>{controller.stop();resetTilt(tilt);setCityQuality("Auto");change(roadDefaults);}}>Reset defaults</TouchButton>
        <SettingsJump/>
        <TouchButton onClick={()=>dialog.current?.close()}>Done</TouchButton>
      </footer>
    </>}
  </dialog>;
}

function RoadStick({pad,vibrate,tiltActive,solo}:{pad:RoadPad; vibrate:boolean; tiltActive:boolean; solo:boolean}) {
  const {steering,throttle,brake,stickLocked}=pad.command();
  const drag=useDrag((x,y,feedback)=>{
    pad.moveStick(x,y);
    const next=pad.read();
    feedback?.(next.steering,((next.stickLocked ? 0 : next.throttle)-next.brake)/100);
  },pad.releaseStick,true,vibrate);
  return <div className="road-wheel road-stick" data-tilt={tiltActive} data-locked={stickLocked} role="group" tabIndex={0}
    aria-label={stickLocked ? "Driving joystick. Slide sideways to steer or down to brake. Lift and touch again to use joystick gas."
      : "Driving joystick. Slide sideways to steer, up for gas or down to brake"} {...drag}>
    <b aria-live="polite">{stickLocked ? throttle ? "Gas pedal" : "Lift stick" : "↑ Gas"}
      {solo && throttle>0 && <span aria-hidden="true"> {Math.round(throttle)}%</span>}</b>
    <b>↓ Brake{solo && brake>0 && <span aria-hidden="true"> {Math.round(brake)}%</span>}</b>
    <i style={{left:50+steering*34+"%",top:50+(brake-(stickLocked ? 0 : throttle))*(solo ? .16 : .32)+"%"}}/>
    <ControllerNotice status={pad.controller.read()}/>
  </div>;
}

function HornButton({pad}:{pad:RoadPad}) {
  const drag=usePointerDrag(()=>pad.horn("button",true),()=>{},()=>pad.horn("button",false),false);
  useLayoutEffect(()=>()=>pad.horn("button",false),[pad]);
  return <button type="button" aria-label="Horn" title="Horn (H)" {...drag}
    onClick={event=>{
      // Pointer users already sounded the horn on press. Keep the native
      // activation path for keyboard and assistive technology.
      if(event.detail===0){pad.horn("button",true);pad.horn("button",false);}
    }}><Icon name="horn"/></button>;
}

export function RoadControls({pad, manual, options, setOptions, lights}:{
  lights:React.ReactNode;
  pad:RoadPad; manual:boolean;
  options:RoadSettings; setOptions:(options:RoadSettings)=>void;
}) {
  const [editing,setEditing] = useState(false);
  const active = useTiltActive(pad.tilt);
  const controller = useControllerStatus(pad.controller);
  useEffect(()=>pad.configure(options),[pad,options]);
  useTiltOutput(editing ? undefined : pad.tilt, x=>{
    pad.set("steering",response(x,options.deadZone/100,options.curve));
  });
  const axes = useSyncExternalStore(pad.subscribe, pad.command);
  const raw = pad.read();
  const {generation,steering} = axes;
  const turn = Math.round(steering * 100);
  useEffect(() => {
    const media = matchMedia("(any-pointer: coarse), (max-width: 760px)");
    media.addEventListener("change",pad.clear);
    // Walking unmounts these buttons while the car is still parked in
    // the same scene. The drive controls own the device until scene exit.
    return () => media.removeEventListener("change",pad.clear);
  },[pad]);
  const compact = options.compactGamepad && controller==="active";
  // A pedal touched while using tilt or a controller must stay mounted
  // through handover, including a held brake. Reset at the next input reset.
  const [pedalSession,setPedalSession]=useState(-1);
  const solo=options.joystick && options.stickOnly && !active &&
    controller!=="active" && controller!=="centering" && pedalSession!==generation;
  return <div className="drive-pad" data-translucent={options.translucent} data-controller={controller} data-compact={compact}
    data-inset={!compact && options.inset>0} style={{"--road-inset":options.inset+"px"} as CSSProperties}
    data-left={options.leftHanded} data-large={options.large} data-solo={solo}>
    {compact && <TouchTakeover controller={pad.controller}/>}
    {active && options.compactTilt
      ? <TiltTools tilt={pad.tilt} x={steering} fallback={options.joystick ? "Stick":"Wheel"}>
          <Icon name="drive"/>
        </TiltTools>
      : options.joystick
      ? <RoadStick key={"stick"+generation} pad={pad} vibrate={options.vibrate} tiltActive={active} solo={solo}/>
      : <AxisSlider key={"steer"+generation} label="Steering" className="road-wheel" horizontal value={turn} stepFrom={Math.round(raw.steering*100)} tiltActive={active} takeover={pad.controller.stop}
          centerOnTouch={options.centerOnTouch} vibrate={options.vibrate}
          shape={n=>response(n, options.deadZone / 100, options.curve)} change={n=>{pad.tilt.stop();pad.set("steering", n / 100);}}>
          <div className="wheel-face" style={{transform:"rotate("+steering*130+"deg)"}}><Icon name="drive"/></div>
          <div className="wheel-track"><i style={{left:(50 + steering * 50)+"%"}}/></div>
          <span>‹</span><span>›</span>
          <ControllerNotice status={controller}/>
        </AxisSlider>}
    <div className="pad-tools">
      <ControllerNotice status={controller}/>
      <TouchButton onClick={event=>{
        event.currentTarget.focus({preventScroll:true});
        setEditing(true);
      }} aria-label="Driving controls" title="Driving controls">
        <Icon name="adjust"/>
      </TouchButton>
      <HornButton pad={pad}/>
    </div>
    <div className="road-pedals" key={generation}>
      {!solo && (["brake","throttle"] as const).map(axis=>{
        const hold = axis === "throttle" ? options.holdThrottle : options.holdBrake;
        const away = axis === "brake" && pad.away();
        const value = away ? 100 : axes[axis];
        return <AxisSlider key={axis} label={axis === "brake" ? "Brake" : "Throttle"} className={"road-pedal "+axis}
          contact={down=>{
            if(down && options.joystick && options.stickOnly)setPedalSession(generation);
            if(axis==="throttle")pad.throttleContact(down);
          }}
          dragFrom={axis==="throttle" && options.relativeThrottle ? pad.pedalGas : undefined}
          shape={n=>pedalPressure(n,axis==="throttle" ? options.gasMidpoint:options.brakeMidpoint)}
          value={value} stepFrom={raw[axis]} hold={hold} vibrate={options.vibrate} takeover={pad.controller.stop} change={n=>pad.set(axis,n)}>
          <i style={{height:value+"%"}}/>
          <b>{value}%</b><span>{axis === "brake" ? "Brake" : "Gas"}</span>
          <em>{away ? "Held" : hold ? "Hold" : "↑"}</em>
        </AxisSlider>;
      })}
    </div>
    {editing && createPortal(<Settings pad={pad} lights={lights} manual={manual} options={options} close={()=>setEditing(false)} change={next=>{
      setOptions(next);
      savePreferences(roadKey,next);
    }}/>,document.body)}
  </div>;
}
