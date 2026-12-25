import { useLayoutEffect, useSyncExternalStore } from "react";
import type { StreetSession } from "../city/walk";
import { AxisSlider } from "./AxisSlider";

const inactive = () => () => {};

export function EngineeringPedals({street, driving, enabled}:{
  street:StreetSession; driving:boolean; enabled:boolean;
}) {
  const pad = street.drivePad;
  const state = useSyncExternalStore(enabled ? pad.subscribe : inactive, pad.read);
  useLayoutEffect(() => {
    if (!enabled) return;
    // Drive already samples the pad together with keys and the brake holds.
    // In the studio, forward pressure changes and interruptions immediately.
    let previous = pad.read();
    const unsubscribe = driving ? undefined : pad.subscribe(() => {
      const next = pad.read();
      if (previous.throttle === next.throttle && previous.brake === next.brake) return;
      previous = next;
      const {throttle, brake} = next;
      window.dispatchEvent(new CustomEvent("engine:drive-input", {detail:{throttle, brake}}));
    });
    return () => {
      if (pad.read().throttle || pad.read().brake) pad.release();
      unsubscribe?.();
    };
  }, [enabled, driving, pad]);

  function pedal(axis:"throttle" | "brake") {
    const brake = axis === "brake";
    const level = state[axis];
    const held = brake && driving && pad.held() && !pad.panelPressure();
    return <div className="control-block">
      <div className="control-label">{axis.toUpperCase()}</div>
      <div className={brake ? "pedal pedal-brake" : "pedal"}>
        <div id={brake ? "brakeFace" : "pedalFace"} className="pedal-face" />
        <div className="pedal-grip" />
        {enabled && <AxisSlider key={state.generation} className="panel-pedal"
          id={axis+"Pedal"} label={"Panel "+axis} value={level}
          takeover={pad.controller.stop}
          contact={brake ? undefined : pad.throttleContact}
          change={value=>{ if (!street.pose) pad.set(axis, value, "panel"); }}>
          <i className="pedal-limit" style={{top:`clamp(6px, ${100-level}%, calc(100% - 9px))`}} />
        </AxisSlider>}
      </div>
      <div className="throttle-readout">{held && "Held "}<span id={axis+"Value"}>0</span>%</div>
    </div>;
  }
  return <>{pedal("throttle")}{pedal("brake")}</>;
}
