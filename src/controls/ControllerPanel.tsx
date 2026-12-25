import { useSyncExternalStore } from "react";
import type { Controller, ControllerStatus } from "./gamepad";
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

export function ControllerPanel({controller,tilt}:{controller:Controller;tilt:Tilt}) {
  const status = useControllerStatus(controller);
  const enabled = status==="centering" || status==="active";
  const flight = tilt.profile==="flight";
  const connect = () => {
    controller.start();
    if (controller.read()==="centering") tilt.stop();
  };
  return <section className="controller-panel" data-enabled={enabled}>
    <div>
      <strong>Gamepad</strong>
      <button type="button" aria-label={enabled ? "Disconnect gamepad" : "Connect gamepad"}
        onClick={enabled ? controller.stop : connect}>{enabled ? "Disconnect" : "Connect"}</button>
    </div>
    <p role="status">{enabled
      ? <>Center the sticks and release the buttons to begin. <span className="touch-help">Touch
        the {flight ? "yoke" : "wheel"} or pedals to disconnect.</span></>
      : help[status]}</p>
    {enabled && <dl>
      <div><dt>Left stick</dt><dd>{flight ? "Roll and pitch" : "Steer"}</dd></div>
      <div><dt>Triggers</dt><dd>{flight ? "Left / right rudder" : "Left brake · Right gas"}</dd></div>
      {flight && <>
        <div><dt>Right stick</dt><dd>Throttle up / down</dd></div>
        <div><dt>A / ×</dt><dd>Wheel brake</dd></div>
        <div><dt>B / ○</dt><dd>Parking brake</dd></div>
      </>}
      <div><dt>LB / RB</dt><dd>{flight ? "Flaps up / down" : "R / D or shift − / +"}</dd></div>
    </dl>}
  </section>;
}
