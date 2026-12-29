import { loadPreferences, maxControlInset, response, setting } from "./analog";
import { controllerDefaults, controllerSettings } from "./gamepad";

export const flightKey = "sim.flight-controls.v1";
export const runwayCameras = ["Auto","Nose","Cockpit","Chase"] as const;
export type RunwayCamera = typeof runwayCameras[number];
// Positive knots carry the aircraft east, i.e. wind from the west.
export const manualWinds = [0, 6, -6] as const;
export const gannetCrosswinds = [10, -10] as const;
export function crosswindLabel(southKt:number) {
  return (southKt>0 ? "N " : "S ")+Math.abs(southKt)+" kt";
}
export function windLabel(eastKt:number) {
  return eastKt===0 ? "Calm" : (eastKt>0 ? "W " : "E ")+Math.abs(eastKt)+" kt";
}
export const defaultFlightControls = {
  windEastKt:0 as typeof manualWinds[number],
  windSouthKt:0 as 0|typeof gannetCrosswinds[number],
  runwayCamera:"Auto" as RunwayCamera,
  jetFlareAssist:false,
  rudderSensitivity:1, rudderDeadZone:6, brakeMidpoint:50,
  deadZone:6, pitch:1, roll:1, inverted:false, swap:false, large:false, jetInset:0, skyhawkInset:0,
  jetLift:0, skyhawkLift:0,
  ...controllerDefaults, compactTilt:false, centerOnTouch:false, centerRudder:false, fineLevers:false, vibrate:false, translucent:false, keepDeck:false,
};
export type FlightOptions = typeof defaultFlightControls;

// Previous versions saved both unchecked boxes on every settings change,
// even if a pilot had only selected a different wind or runway camera.
export const touchFlight=()=>typeof matchMedia==="function" && matchMedia("(pointer:coarse)").matches;
export function flightDefaults(touch=touchFlight()){
  return touch ? {...defaultFlightControls,large:true,translucent:true}:defaultFlightControls;
}
export function loadFlightControls(touch=touchFlight()) {
  const defaults=flightDefaults(touch);
  return loadPreferences<FlightOptions>(flightKey, defaults, raw => ({
    runwayCamera:runwayCameras.find(view=>view===raw.runwayCamera) ?? "Auto",
    windEastKt:manualWinds.find(wind=>wind===raw.windEastKt) ?? 0,
    windSouthKt:raw.windEastKt ? 0:gannetCrosswinds.find(wind=>wind===raw.windSouthKt) ?? 0,
    jetFlareAssist:raw.jetFlareAssist===true,
    rudderSensitivity:setting(raw.rudderSensitivity,.5,2,defaultFlightControls.rudderSensitivity),
    rudderDeadZone:setting(raw.rudderDeadZone,0,25,defaultFlightControls.rudderDeadZone),
    brakeMidpoint:setting(raw.brakeMidpoint,25,75,defaultFlightControls.brakeMidpoint),
    deadZone:setting(raw.deadZone,0,25,6), pitch:setting(raw.pitch,.5,2,1), roll:setting(raw.roll,.5,2,1),
    jetInset:setting(raw.jetInset,0,maxControlInset,0),
    skyhawkInset:setting(raw.skyhawkInset,0,maxControlInset,0),
    jetLift:setting(raw.jetLift,0,maxControlInset,0),
    skyhawkLift:setting(raw.skyhawkLift,0,maxControlInset,0),
    inverted:raw.inverted === true, swap:raw.swap === true,
    large:(touch && !raw.touchLayout) || raw.large === true,
    ...controllerSettings(raw),
    compactTilt:raw.compactTilt === true,
    centerOnTouch:raw.centerOnTouch === true,
    centerRudder:raw.centerRudder === true,
    fineLevers:raw.fineLevers === true,
    vibrate:raw.vibrate === true,
    translucent:(touch && !raw.touchLayout) || raw.translucent === true,
    keepDeck:raw.keepDeck === true,
  }));
}

export function flightLayout(hide:boolean, piloting:boolean, options:FlightOptions) {
  return !hide ? "normal" : piloting && options.keepDeck ? "flight-focus" : "clean";
}

/** Touch rudder retains the original 1.2 curve at 1×. Keyboard and
 * controller pedals already report a command and bypass this shaping. */
export function rudderPosition(travel:number, options:FlightOptions) {
  return response(travel,options.rudderDeadZone/100,1.2/options.rudderSensitivity);
}

/** Curves adjust the precision near center while keeping full travel at the stops. */
export function yokePosition(x:number, y:number, options:FlightOptions) {
  return yokeAxes(x*2-1,y*2-1,options,options.deadZone/100);
}

/** Gamepad input has already passed through its own dead zone. */
export function yokeAxes(x:number, y:number, options:FlightOptions, dead:number) {
  return {
    roll:response(x,dead,1/options.roll),
    pitch:response(options.inverted ? -y:y,dead,1/options.pitch),
  };
}
