import { TouchButton, TouchCheckboxLabel } from "./TouchButton";
import { useSyncExternalStore } from "react";
import { maxGamepadZone, maxTriggerZone, type ControllerSettings, type Controller, type ControllerStatus } from "./gamepad";
import type { Tilt } from "./tilt";
import "./controller.css";

const help = {
  off:"Wake a Bluetooth or USB controller with any button, then connect.",
  missing:"No controller detected. Press a button on the gamepad, then try again.",
  blocked:"Gamepad access is unavailable in this browser. Touch and keyboard controls still work.",
  unsupported:"A standard controller layout is required. Touch and keyboard controls still work.",
  disconnected:"Controller disconnected. Connect again to resume.",
};

export function useControllerStatus(controller:Controller) {
  return useSyncExternalStore(controller.subscribe, controller.read);
}

export function ControllerNotice({status}:{status:ControllerStatus}) {
  if (status!=="disconnected" && status!=="centering") return null;
  return <div className="controller-notice" role="status">
    {status==="centering" ? "Center pad" : "Pad lost"}
  </div>;
}

export function TouchTakeover({controller}:{controller:Controller}) {
  return <TouchButton className="use-touch" aria-label="Use touch controls"
    title="Disconnect gamepad and show touch controls" onClick={controller.stop}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 10a5 5 0 1 1 9-3M9 16V7a1.6 1.6 0 0 1 3.2 0v5l5.5 1.1a3 3 0 0 1 2.3 3.4l-1 5H9l-5-6a1.6 1.6 0 0 1 2.2-2.3L9 16Z"/>
    </svg>
    Use touch
  </TouchButton>;
}

export function ControllerPanel({controller,tilt,settings,change}:{
  controller:Controller; tilt:Tilt;
  settings:ControllerSettings; change:(patch:Partial<ControllerSettings>)=>void;
}) {
  const {compactGamepad:compact, gamepadZone:zone, triggerZone}=settings;
  const status = useControllerStatus(controller);
  const enabled = status==="centering" || status==="active";
  const flight = tilt.profile==="flight";
  const connect = () => {
    controller.start();
    if (controller.read()==="centering") tilt.stop();
  };
  return <>
    <section className="controller-panel" data-setting="Gamepad" data-enabled={enabled}>
      <div>
        <strong>Gamepad</strong>
        <TouchButton aria-label={enabled ? "Disconnect gamepad" : "Connect gamepad"}
          onClick={enabled ? controller.stop : connect}>{enabled ? "Disconnect" : "Connect"}</TouchButton>
      </div>
      <p role="status">{enabled
        ? <>{flight ? "Center the sticks and release the buttons to begin." : "Center steering and release both triggers and the buttons listed below."} <span className="touch-help">{compact
          ? "Select Use touch to disconnect and restore the controls."
          : "Touch the "+(flight ? "yoke" : "wheel")+" or pedals to disconnect."}</span></>
        : help[status]}</p>
      {flight && enabled && <p className="touch-help">After moving the power slider, center the right stick to use it again.</p>}
      {enabled && <label>Stick dead zone <output>{zone}%</output>
        <input type="range" aria-label="Gamepad stick dead zone" min={0} max={maxGamepadZone} step={1}
          value={zone} onChange={event=>change({gamepadZone:+event.target.value})}/>
        <small>Increase if a resting stick drifts or Center pad stays on. Touch settings have their own dead zone.</small>
      </label>}
      {enabled && <label>Trigger dead zone <output>{triggerZone}%</output>
        <input type="range" aria-label="Gamepad trigger dead zone" min={0} max={maxTriggerZone}
          value={triggerZone} aria-valuetext={triggerZone+"%"} onChange={event=>change({triggerZone:+event.target.value})}/>
        <small>Increase if released triggers still apply {flight ? "rudder" : "gas or brake"} or prevent centering.</small>
      </label>}
      {enabled && <dl>
        <div><dt>Left stick</dt><dd>{flight ? "Roll and pitch" : "Steer"}</dd></div>
        <div><dt>Triggers</dt><dd>{flight ? "Left / right rudder" : "Left brake · Right gas"}</dd></div>
        {flight && <>
          <div><dt>Right stick</dt><dd>Throttle up / down</dd></div>
          <div><dt>A / ×</dt><dd>Wheel brake</dd></div>
          {controller.hasTrim() && <div><dt>D-pad ↑ / ↓</dt><dd>Trim nose up / down</dd></div>}
        </>}
        {!flight && <>
          <div><dt>X / □</dt><dd>Neutral</dd></div>
          <div><dt>Y / △</dt><dd>Start or stop engine</dd></div>
        </>}
        <div><dt>B / ○</dt><dd>Parking brake</dd></div>
        <div><dt>LB / RB</dt><dd>{flight ? "Flaps up / down" : "R / D or shift − / +"}</dd></div>
      </dl>}
    </section>
    {(enabled || compact) && <TouchCheckboxLabel className="touch-setting">Hide touch pads with gamepad
      <input type="checkbox" checked={compact} onChange={event=>change({compactGamepad:event.target.checked})}/>
    </TouchCheckboxLabel>}
  </>;
}
