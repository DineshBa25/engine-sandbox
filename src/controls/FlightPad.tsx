import { watchHeldScroll } from "./heldScroll";
import { ControllerNotice, ControllerPanel, useControllerStatus } from "./ControllerPanel";
import { CityGraphics } from "./CityGraphics";
import { setCityQuality } from "../city/quality";
import { pilotController, type PilotController } from "./pilotController";
import { resetTilt, TiltPanel, TiltTools, useTiltActive, useTiltOutput } from "./TiltPanel";
import { tiltDevice, type Tilt } from "./tilt";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon, Tool } from "../components/SimulatorUI";
import { AxisSlider, EdgeDistanceSetting, PedalResponseSetting, TouchCenterSetting, TranslucentSetting, TouchFeedbackSetting, useDrag } from "./AxisSlider";
import { pedalPressure, savePreferences } from "./analog";
import { flightDefaults, flightKey, flightLayout, loadFlightControls, manualWinds, windLabel, gannetCrosswinds, crosswindLabel, runwayCameras, rudderPosition, touchFlight, yokePosition, type FlightOptions } from "./flight";
import "./flight.css";
import { SettingsJump } from "./SettingsJump";
import { SettingsRange } from "./SettingsRange";
import { TouchButton, TouchCheckboxLabel } from "./TouchButton";
import "./settings.css";

export function useFlightControls() {
  const [controller] = useState(pilotController);
  useEffect(()=>controller.stop,[controller]);
  const [tilt] = useState(()=>tiltDevice("flight"));
  useEffect(()=>tilt.stop,[tilt]);
  const [options, setOptions] = useState(loadFlightControls);
  const [editing, setEditing] = useState(false);
  const [choosing,setChoosing] = useState(false);
  const [expanded,setExpanded] = useState(()=>{
    try { return localStorage.getItem("sim.flight-panel.v1")==="full"; } catch { return false; }
  });
  function expand(full:boolean) {
    setExpanded(full);
    try { localStorage.setItem("sim.flight-panel.v1",full ? "full" : "compact"); } catch { /* Session only. */ }
  }
  const [layout, setLayout] = useState<ReturnType<typeof flightLayout>>("normal");
  useEffect(()=>controller.configure(options),[controller,options]);
  // The selector pauses polling just like the control settings. Require a
  // neutral sample before taking input from a pad held through the dialog.
  useEffect(()=>{ if(editing || choosing) controller.rearm(); },[controller,editing,choosing]);
  function change(next:FlightOptions) {
    setOptions(next);
    savePreferences(flightKey,{...next,touchLayout:touchFlight()});
  }
  function navigation(piloting:boolean) {
    return {
      clean:layout!=="normal",
      onPickerChange:(open:boolean)=>{
        // Set neutral at the current grip before the flight controls return.
        if(!open) tilt.recenter();
        setChoosing(open);
      },
      pickerStatus:"Flight paused",
      restoreLabel:layout==="flight-focus" ? "Show tools" : "Show controls",
      onClean:(hide:boolean)=>setLayout(flightLayout(hide,piloting,options)),
    };
  }
  const shell=layout==="normal" ? "sim-shell" : "sim-shell "+layout;
  return {options, change, editing:editing || choosing, setEditing, tilt, controller, navigation, shell, expanded, expand,
    hud:!expanded && layout!=="clean", showTools:()=>setLayout("normal"),
    clean:layout==="clean", focus:layout==="flight-focus"};
}

export function FlightSetup({controls, children, manual=true, jet=false, runway27=false, alder380=false}:{
  controls:ReturnType<typeof useFlightControls>; children?:ReactNode; manual?:boolean; jet?:boolean; runway27?:boolean; alder380?:boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const {options, change, setEditing, tilt, controller} = controls;
  const insetKey = jet ? "jetInset" : "skyhawkInset";
  const liftKey = jet ? "jetLift" : "skyhawkLift";
  useEffect(()=>{
    if (controls.editing && dialog.current?.open) return watchHeldScroll(dialog.current);
  },[controls.editing]);
  return <>
    <Tool label="Flight control settings" icon="adjust" action={()=>{
      setEditing(true);
      dialog.current?.showModal();
    }}/>
    {createPortal(<dialog className="pad-settings flight-settings range-list" aria-label="Flight control settings"
      ref={dialog} onClose={()=>setEditing(false)} onKeyDown={e=>e.stopPropagation()}>
      <header data-setting="Top"><h2 className="road-panel-title">Flight controls</h2>
        <TouchButton className="road-panel-close" aria-label="Close flight controls" onClick={()=>dialog.current?.close()}><Icon name="close"/></TouchButton>
      </header>
      <p>Drag the yoke to steer or bank. Slide the rudder left or right. Drag the wheel brake to the right and release to coast.</p>
      {children}
      {jet && <TouchCheckboxLabel className="touch-center" data-setting="Flare assist">
        <span>Flare assist
          <small>For both jets on a stable manual approach. At {runway27 ? "40":"39"} ft, idle thrust and center the yoke to ease the nose up. Move the yoke or add power to take over. You still steer and brake.</small>
        </span>
        <input type="checkbox" aria-label="Flare assist" checked={options.jetFlareAssist}
          onChange={e=>change({...options,jetFlareAssist:e.target.checked})}/>
      </TouchCheckboxLabel>}
      <section className="flight-choice runway-camera" data-setting="Runway camera">
        Runway camera
        <div role="group" aria-label="Runway camera">
          {runwayCameras.map(view=><TouchButton key={view} aria-pressed={options.runwayCamera===view}
            onClick={()=>change({...options,runwayCamera:view})}>{view}</TouchButton>)}
        </div>
        <small>For manual starts across all aircraft. Nose gives a clear view ahead.</small>
      </section>
      <section className="flight-choice manual-wind" data-setting="Practice wind">
        Practice wind
        <div role="group" aria-label="Practice wind">
          {manualWinds.map(windEastKt=><TouchButton key={windEastKt} aria-pressed={options.windEastKt===windEastKt && !(runway27 && options.windSouthKt)}
            onClick={()=>change({...options,windEastKt,windSouthKt:0})}>{windLabel(windEastKt)}</TouchButton>)}
          {runway27 && gannetCrosswinds.map(windSouthKt=><TouchButton key={windSouthKt} aria-pressed={options.windSouthKt===windSouthKt}
            onClick={()=>change({...options,windEastKt:0,windSouthKt})}>{crosswindLabel(windSouthKt)}</TouchButton>)}
        </div>
        <small>{alder380 ? "Wind on runway 36. Choose E or W for a crosswind. Use the pedals to take over alignment.":runway27 ? "Wind applies to the circuit and both finals. Choose N or S for a crosswind. Flare around 40 ft. Steer or use the pedals to take over alignment.":
          "Wind from the west or east during manual flight. On runway 36, steer slightly left for W or right for E to hold the centerline."}</small>
      </section>
      <TouchCenterSetting control="yoke" checked={options.centerOnTouch}
        change={centerOnTouch=>change({...options,centerOnTouch})}/>
      <TouchCheckboxLabel className="touch-center">
        <span>Center rudder on touch
          <small>Start each drag at neutral. On the ground, lift your finger to steer with the yoke again.</small>
        </span>
        <input type="checkbox" aria-label="Center rudder on touch" checked={options.centerRudder}
          onChange={e=>change({...options,centerRudder:e.target.checked})}/>
      </TouchCheckboxLabel>
      <TouchCheckboxLabel className="touch-center" data-setting="Fine lever control">
        <span>Fine lever control
          <small>Drag from anywhere on a flight slider to adjust power, mixture or trim from its current value. Lift and drag again for more travel.</small>
        </span>
        <input type="checkbox" aria-label="Fine lever control" checked={options.fineLevers}
          onChange={e=>change({...options,fineLevers:e.target.checked})}/>
      </TouchCheckboxLabel>
      <TouchCheckboxLabel className="touch-center">
        <span>Keep flight controls visible
          <small>While piloting, Hide UI keeps the yoke, pedals and instruments on screen. Tap Show tools to bring back the menus.</small>
        </span>
        <input type="checkbox" aria-label="Keep flight controls visible" checked={options.keepDeck}
          onChange={e=>change({...options,keepDeck:e.target.checked})}/>
      </TouchCheckboxLabel>
      {manual && controls.editing && <>
        <TiltPanel tilt={tilt} onReady={controller.stop} compact={options.compactTilt}
          setCompact={compactTilt=>change({...options,compactTilt})}/>
        <ControllerPanel controller={controller} tilt={tilt} settings={options}
          change={patch=>change({...options,...patch})}/>
      </>}
      {controls.editing && <TouchFeedbackSetting checked={options.vibrate} change={vibrate=>change({...options,vibrate})}/>}
      {([["large","Larger flight controls"],["swap","Swap yoke side"],["inverted","Invert pitch"]] as const).map(([key,label])=>
        <TouchCheckboxLabel key={key} data-setting={key==="large" ? "Layout and size" : undefined}>{label}
          <input type="checkbox" checked={options[key]} onChange={e=>change({...options,[key]:e.target.checked})}/>
        </TouchCheckboxLabel>)}
      <TranslucentSetting flight checked={options.translucent} change={translucent=>change({...options,translucent})}/>
      <EdgeDistanceSetting value={options[insetKey]} change={value=>change({...options,[insetKey]:value})}/>
      <EdgeDistanceSetting label="Raise flight controls" value={options[liftKey]} change={value=>change({...options,[liftKey]:value})}/>
      <p className="touch-help">Move the {jet ? "jet" : "Skyhawk"} controls inward, or raise the yoke, pedals and power lever in Flight view. Small screens limit both distances to keep the runway clear.</p>
      {([
        ["roll","Roll sensitivity","Roll and pitch"],
        ["pitch","Pitch sensitivity"],
        ["deadZone","Center dead zone"],
        ["rudderSensitivity","Rudder sensitivity","Rudder response"],
        ["rudderDeadZone","Rudder dead zone"],
      ] as const).map(([key,label,section])=>{
        const zone=key==="deadZone" || key==="rudderDeadZone";
        return <SettingsRange key={key} section={section} label={label}
          min={zone ? 0 : .5} max={zone ? 25 : 2} step={zone ? 1 : .05}
          value={options[key]} text={zone ? options[key]+"%" : options[key].toFixed(2)+"×"}
          change={value=>change({...options,[key]:value})}/>;
      })}
      <p className="touch-help">Lower rudder sensitivity for finer taxi steering. A wider dead zone ignores small movements near neutral. Both ends still give full rudder.</p>
      <PedalResponseSetting section="Brake response" label="Brake at half travel" value={options.brakeMidpoint}
        change={brakeMidpoint=>change({...options,brakeMidpoint})}/>
      <p className="touch-help">Lower this for gentler taxi braking on all three aircraft. Slide all the way right for full wheel brakes. The default is 50%.</p>
      {controls.editing && <CityGraphics/>}
      <footer>
        <TouchButton onClick={()=>{controller.stop();resetTilt(tilt);setCityQuality("Auto");change(flightDefaults());}}>Reset defaults</TouchButton>
        {controls.editing && <SettingsJump key={String(manual)}/>}
        <TouchButton onClick={()=>dialog.current?.close()}>Done</TouchButton>
      </footer>
    </dialog>, document.body)}
  </>;
}

function YokeIcon() {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
    <path d="M5 9v8q0 3 4 3l7-2 7 2q4 0 4-3V9M16 19v4"/>
  </svg>;
}

export function FlightStick({roll,pitch,options,change,tilt,controller,hud=false}:{
  hud?:boolean;
  controller:PilotController;
  tilt?:Tilt; roll:number; pitch:number; options:FlightOptions; change:(roll:number,pitch:number)=>void;
}) {
  const active = useTiltActive(tilt);
  const status = useControllerStatus(controller);
  // Flight instruments are sampled less often than pointer events.
  // Track the finger immediately without rerendering the whole deck.
  const marker=useRef<HTMLElement>(null);
  const dragging=useRef(false);
  function indicate(bank:number,nose:number){
    const node=marker.current;
    if(!node)return;
    node.style.left=50+bank*38+"%";
    node.style.top=50+nose*(options.inverted ? -38:38)+"%";
  }
  useLayoutEffect(()=>{
    if(!dragging.current)indicate(roll,pitch);
  });
  useTiltOutput(tilt,(x,y)=>{
    const target = yokePosition((x+1)/2,(y+1)/2,options);
    change(target.roll,target.pitch);
  });
  const drag = useDrag((x,y,feedback)=>{
    controller.stop();
    tilt?.stop();
    const target = yokePosition(x,y,options);
    dragging.current=true;
    indicate(target.roll,target.pitch);
    change(target.roll, target.pitch);
    feedback?.(target.roll, target.pitch);
  },()=>{
    dragging.current=false;
    indicate(0,0);
    change(0,0);
  },options.centerOnTouch,options.vibrate);
  // Keep the same motion subscription while replacing only the touch surface.
  if(hud && options.compactTilt && active && tilt) {
    return <TiltTools tilt={tilt} x={roll} y={options.inverted ? -pitch:pitch} fallback="Yoke">
      <YokeIcon/>
    </TiltTools>;
  }
  const up = options.inverted ? "Climb" : "Dive";
  const down = options.inverted ? "Dive" : "Climb";
  return <div className="flight-stick" data-tilt={active} data-controller={status} role="group" aria-label={"Yoke. Drag to bank, pull down to "+down.toLowerCase()} {...drag}>
    <span>↑ {up}</span><span>↓ {down}</span>
    <i ref={marker}>
      <YokeIcon/>
    </i>
    <ControllerNotice status={status}/>
  </div>;
}

/** Keyboard shortcuts can override a slider without moving its own setting. */
export type PedalReadings = {
  yaw:number; brake:number; held:boolean; yawInput:number; brakeInput:number;
};

export function FlightPedals({pedals,setYaw,setBrake,takeover,options}:{
  takeover:()=>void; options:FlightOptions; pedals:PedalReadings;
  setYaw:(n:number,contact:boolean)=>void; setBrake:(n:number)=>void;
}) {
  const {yaw,brake,held,yawInput,brakeInput}=pedals;
  const contact = useRef(false);
  const value = Math.round(yaw*100);
  const pressure = value ? (value < 0 ? "L " : "R ") + Math.abs(value) + "%" : "Neutral";
  return <div className="flight-pedals">
    <AxisSlider vibrate={options.vibrate} takeover={takeover} className="toe-brake" label="Wheel brake" value={Math.round(brake*100)}
      stepFrom={Math.round(brakeInput*100)} horizontal unsigned
      shape={n=>pedalPressure(n,options.brakeMidpoint)} change={n=>setBrake(n/100)}>
      <span>{brake ? Math.round(brake*100)+"%" : "Brake ›"}</span>
      <i style={{width:brake*100+"%"}}/>
    </AxisSlider>
    <AxisSlider vibrate={options.vibrate} takeover={takeover} className="rudder-pedal" label="Rudder" value={value}
      stepFrom={Math.round(yawInput*100)} horizontal centerOnTouch={options.centerRudder} contact={active=>{contact.current=active;}}
      shape={n=>rudderPosition(n,options)} change={n=>setYaw(n/100,contact.current)}>
      <span>{held || value ? pressure : "‹ Rudder ›"}</span><i style={{left:50 + yaw*44+"%"}}/>
    </AxisSlider>
  </div>;
}
