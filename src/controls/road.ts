import { gameController } from "./gamepad";
import { tiltDevice } from "./tilt";
import { loadPreferences, response, setting } from "./analog";

export const roadKey = "sim.road-controls.v1";
export const roadDefaults = {
  leftHanded:false, holdThrottle:false, holdBrake:false, large:false, compactGamepad:false,
  centerOnTouch:false, vibrate:false, deadZone:5, curve:1.15,
};
export type RoadSettings = typeof roadDefaults;

export function roadSettings() {
  return loadPreferences(roadKey, roadDefaults, raw => ({
    leftHanded:raw.leftHanded === true, large:raw.large === true,
    compactGamepad:raw.compactGamepad === true,
    centerOnTouch:raw.centerOnTouch === true,
    vibrate:raw.vibrate === true,
    holdThrottle:raw.holdThrottle === true, holdBrake:raw.holdBrake === true,
    deadZone:setting(raw.deadZone, 0, 25, roadDefaults.deadZone),
    curve:setting(raw.curve, .6, 2, roadDefaults.curve),
  }));
}

export type RoadAxis = "throttle" | "brake" | "steering";
const neutral = { throttle:0, brake:0, steering:0, generation:0 };

/** Shared by the touch surface and simulation. No work on idle frames. */
export function roadPad() {
  let state = neutral;
  const tilt = tiltDevice("road");
  const controller = gameController();
  let options = roadSettings();
  const panels = new Set<"map" | "settings">();
  const listeners = new Set<() => void>();
  function publish(next:typeof state) {
    state = next;
    listeners.forEach(listener => listener());
  }
  function release(afterImpact=false) {
    // A moving obstacle can overlap a stopped car for several frames. Once
    // the driver has released every control, don't restart centering each frame.
    if (afterImpact && controller.isCentered()) return;
    // A finger still down during a reset must start a new gesture.
    controller.rearm();
    const steering = afterImpact && tilt.read().status==="active" ? state.steering : 0;
    publish({...neutral, steering, generation:state.generation + 1});
  }
  let active = false;
  controller.subscribe(()=>{
    if (active) publish({...neutral, generation:state.generation});
    active = controller.read()==="active";
  });
  return {
    tilt, controller, release,
    configure(next:RoadSettings) { options = next; },
    held: () => panels.size > 0,
    hold(panel:"map" | "settings") {
      panels.add(panel);
      if (panel === "map") {
        controller.stop();
        tilt.stop();
      }
      release();
      return () => {
        if (panels.delete(panel)) release();
      };
    },
    poll() {
      if (panels.size) return;
      const frame = controller.poll();
      if (!frame) return;
      const steering = Math.round(response(frame.x,options.deadZone/100,options.curve)*100)/100;
      const brake = Math.round(frame.left*100);
      const throttle = brake ? 0 : Math.round(frame.right*100);
      if (state.steering!==steering || state.throttle!==throttle || state.brake!==brake)
        publish({steering,throttle,brake,generation:state.generation});
      return frame;
    },
    read: () => state,
    subscribe(listener:() => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    set(axis:RoadAxis, value:number) {
      if (panels.size) return;
      const limit = axis === "steering" ? 1 : 100;
      const level = Number.isFinite(value) ? Math.max(axis === "steering" ? -1 : 0, Math.min(limit, value)) : 0;
      // A brake application cancels latched power. Releasing it must never
      // restart the car until the driver deliberately asks for power again.
      if ((axis === "throttle" && state.brake > 0) || level === state[axis]) return;
      if (axis === "brake" && level > 0) publish({...state, throttle:0, brake:level});
      else publish({...state, [axis]:level});
    },
    clear() {
      controller.stop();
      tilt.stop();
      release();
    },
  };
}
export type RoadPad = ReturnType<typeof roadPad>;
