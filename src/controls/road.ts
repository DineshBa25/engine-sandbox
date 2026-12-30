import { controllerDefaults, controllerSettings, gameController } from "./gamepad";
import { tiltDevice } from "./tilt";
import { loadPreferences, maxControlInset, response, setting } from "./analog";

export const roadKey = "sim.road-controls.v1";
export const roadDefaults = {
  leftHanded:false, holdThrottle:false, holdBrake:false, relativeThrottle:false, large:false, compactTilt:false,
  ...controllerDefaults, gasMidpoint:50, brakeMidpoint:50, stickDeadZone:16,
  rearCamera:false, clearDriver:false, parkingGuides:false, centerOnTouch:false, joystick:false, stickOnly:false, vibrate:false, translucent:false, keepControls:false, inset:0, lift:0, deadZone:5, curve:1.15,
};
export type RoadSettings = typeof roadDefaults;

export function roadSettings() {
  return loadPreferences(roadKey, roadDefaults, raw => ({
    leftHanded:raw.leftHanded === true, large:raw.large === true,
    compactTilt:raw.compactTilt === true,
    rearCamera:raw.rearCamera === true,
    clearDriver:raw.clearDriver === true,
    parkingGuides:raw.parkingGuides === true,
    centerOnTouch:raw.centerOnTouch === true,
    joystick:raw.joystick === true,
    stickOnly:raw.stickOnly === true,
    vibrate:raw.vibrate === true,
    translucent:raw.translucent === true,
    keepControls:raw.keepControls === true,
    holdThrottle:raw.holdThrottle === true, holdBrake:raw.holdBrake === true,
    relativeThrottle:raw.relativeThrottle === true,
    ...controllerSettings(raw),
    gasMidpoint:setting(raw.gasMidpoint,25,75,roadDefaults.gasMidpoint),
    brakeMidpoint:setting(raw.brakeMidpoint,25,75,roadDefaults.brakeMidpoint),
    stickDeadZone:setting(raw.stickDeadZone,0,40,roadDefaults.stickDeadZone),
    inset:setting(raw.inset, 0, maxControlInset, roadDefaults.inset),
    lift:setting(raw.lift, 0, maxControlInset, roadDefaults.lift),
    deadZone:setting(raw.deadZone, 0, 25, roadDefaults.deadZone),
    curve:setting(raw.curve, .6, 2, roadDefaults.curve),
  }));
}

export type RoadAxis = "throttle" | "brake" | "steering";
type BrakeHold = "map" | "settings" | "away" | "panel" | "picker";
const neutral = { throttle:0, brake:0, steering:0, generation:0, stickLocked:false };

/** The shorter vertical throw needs a little slack for lateral steering. */
export function stickPosition(x:number,y:number,options:RoadSettings) {
  const steering=response(Number.isFinite(x) ? 2*x-1:0,options.deadZone/100,options.curve);
  const power=response(Number.isFinite(y) ? 1-2*y:0,options.stickDeadZone/100,1.2);
  return {steering:Math.round(100*steering)/100, power:Math.round(100*power)};
}

/** Shared by the touch surface and simulation. No work on idle frames. */
export function roadPad() {
  let state = neutral;
  // Preserve the finger and trigger positions separately from the command.
  // A key can override an axis without moving or latching the touch slider.
  let command = neutral, keyGas=0, keyBrake=0, keyTurn=0;
  const tilt = tiltDevice("road");
  let options = roadSettings();
  const controller = gameController("road",()=>options);
  // Keep direct pedal pressure separate during a drag. A pedal takeover
  // disables stick acceleration until lift, but either hand can still brake.
  let grip:{throttle:number; brake:number; power:number}|undefined;
  let throttleTouched=false;
  let waitForLift=false;
  let triggerDown=false, waitForTrigger=false;
  const holds = new Set<BrakeHold>();
  const hornSources=new Set<"key"|"button">();
  let tapped=false;
  const panelOnly = () => holds.size === 1 && holds.has("panel");
  const listeners = new Set<() => void>();
  function publish(next:typeof state) {
    // A relative drag remembers its starting pressure. Once the driver
    // brakes, discard that pressure until the gas finger lifts.
    const cancelDrag=options.relativeThrottle && throttleTouched && (next.brake || keyBrake);
    if(cancelDrag)waitForLift=true;
    // A key press and release can both arrive before the next physics step.
    // Clear stored power here and keep a held joystick in steering mode.
    if(cancelDrag || (keyBrake && next.throttle)) {
      if(grip)grip.throttle=0;
      if(next.throttle)next={...next,throttle:0,stickLocked:!!grip};
    }
    state = next;
    if (keyGas || keyBrake || keyTurn) {
      const brake=Math.max(next.brake,keyBrake);
      command={...next,brake,throttle:brake ? 0 : Math.max(next.throttle,keyGas),
        steering:keyTurn || next.steering};
    } else command=next;
    listeners.forEach(listener => listener());
  }
  function mixGrip(steering:number,stickLocked:boolean) {
    if(!grip)return;
    const brake=Math.max(grip.brake,-grip.power,0);
    if(brake)grip.throttle=0;
    const throttle=brake ? 0 : stickLocked ? grip.throttle : Math.max(0,grip.power);
    if(steering!==state.steering || throttle!==state.throttle || brake!==state.brake || stickLocked!==state.stickLocked)
      publish({steering,throttle,brake,generation:state.generation,stickLocked});
  }
  function release(afterImpact=false,continuingBrake=false) {
    hornSources.clear();
    tapped=false;
    // A moving obstacle can overlap a stopped car for several frames. Once
    // the driver has released every control, don't restart centering each frame.
    if (afterImpact && controller.isCentered()) return;
    // A finger still down during a reset must start a new gesture.
    grip=undefined;
    throttleTouched=false;
    waitForLift=triggerDown=waitForTrigger=false;
    controller.rearm(continuingBrake);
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
    horn(source:"key"|"button",pressed:boolean) {
      if(!pressed)hornSources.delete(source);
      else if(!holds.size) {
        if(!hornSources.size)tapped=true;
        hornSources.add(source);
      }
    },
    readHorn() {
      // A press and release between animation frames still needs one toot.
      const pulse=tapped;
      tapped=false;
      if(hornSources.size)return "held" as const;
      if(pulse)return "tap" as const;
    },
    cutPower() {
      // Ignition off and both parking brake transitions cancel old gas input.
      // The same hands must still be able to steer and brake while coasting.
      waitForLift=throttleTouched;
      waitForTrigger=active && triggerDown;
      if (grip) {
        grip.throttle=0;
        mixGrip(state.steering,true);
      } else if (state.throttle) publish({...state,throttle:0});
    },
    configure(next:RoadSettings) { options = next; },
    keepControls: () => options.keepControls,
    clearDriver: () => options.clearDriver,
    parkingGuides: () => options.parkingGuides,
    rearCamera: () => options.rearCamera || options.clearDriver,
    held: () => holds.size > 0,
    panelPressure: () => panelOnly() && (state.throttle || state.brake) ? state : undefined,
    away: () => holds.has("away"),
    hold(reason:BrakeHold) {
      const braking=reason==="map" && active && state.brake>0 && !holds.size;
      holds.add(reason);
      // Overlays block polling and fresh touch commands. Keep the driver's
      // chosen device while the car is still here and the page has focus.
      if (reason === "away") {
        controller.stop();
        tilt.stop();
      }
      release();
      const entered=state.generation;
      return () => {
        if (!holds.delete(reason)) return;
        // Settings has its own explicit calibration. For other overlays the
        // driver may have rotated the phone to read a map or a gauge.
        if (reason !== "settings") tilt.recenter();
        release(false,braking && state.generation===entered && !holds.size);
      };
    },
    poll() {
      if (holds.size) return;
      const frame = controller.poll();
      if (!frame) return;
      const steering = Math.round(response(frame.x,0,options.curve)*100)/100;
      const brake = Math.round(frame.left*100);
      triggerDown=frame.right>0;
      if (!triggerDown) waitForTrigger=false;
      const throttle = brake || keyBrake || waitForTrigger ? 0 : Math.round(frame.right*100);
      if (state.steering!==steering || state.throttle!==throttle || state.brake!==brake)
        publish({steering,throttle,brake,generation:state.generation,stickLocked:false});
      return frame;
    },
    read: () => state,
    command: () => command,
    keyboard(gas:number,brake:number,turn:number) {
      if(keyGas===gas && keyBrake===brake && keyTurn===turn)return;
      keyGas=gas;
      keyBrake=brake;
      keyTurn=turn;
      publish(state);
    },
    pedalGas: () => grip?.throttle ?? state.throttle,
    throttleContact(active:boolean) {
      throttleTouched=active;
      if (!active) waitForLift=false;
      else if(options.relativeThrottle && command.brake)waitForLift=true;
    },
    moveStick(x:number,y:number) {
      if(holds.size)return;
      let locked=state.stickLocked;
      if(!grip) {
        controller.stop();
        tilt.stop();
        // A live finger owns the pedal in either contact order. Clear any
        // latched power from a pedal the driver has already let go of.
        locked=throttleTouched || state.brake>0;
        grip={throttle:throttleTouched ? state.throttle : 0,brake:state.brake,power:0};
      }
      const target=stickPosition(x,y,options);
      grip.power=target.power;
      mixGrip(target.steering,locked);
    },
    releaseStick() {
      if(!grip)return;
      const {throttle,brake}=grip;
      grip=undefined;
      publish({steering:0,throttle,brake,generation:state.generation,stickLocked:false});
    },
    subscribe(listener:() => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    set(axis:RoadAxis, value:number, source?: "panel") {
      // The engineering pedals can replace their own automatic brake.
      // Focus loss, the map and settings still override every input.
      if (holds.size && !(source === "panel" && axis !== "steering" && panelOnly())) return;
      const limit = axis === "steering" ? 1 : 100;
      const level = Number.isFinite(value) ? Math.max(axis === "steering" ? -1 : 0, Math.min(limit, value)) : 0;
      // A brake application cancels latched power. Releasing it must never
      // restart the car until the driver deliberately asks for power again.
      if (axis === "throttle" && (waitForLift || state.brake > 0)) return;
      if (grip && axis!=="steering") {
        const locked=state.stickLocked || level>0 || grip[axis]>0 ||
          (axis==="throttle" && (throttleTouched || state.throttle>0));
        grip[axis]=level;
        mixGrip(state.steering,locked);
        return;
      }
      if (level === state[axis]) return;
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
