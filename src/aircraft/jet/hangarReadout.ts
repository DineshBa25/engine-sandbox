import { leverPercent } from "../../controls/analog";
import { turbofan, type Turbofan } from "./engines";
import type { Jet } from "./flight";

// Match the precision of EngineDeck and the cutaway gauges. Fan and
// core angles keep changing even at a constant power setting.
const sameTenth=(a:number,b:number)=>a===b || a.toFixed(1)===b.toFixed(1);
function sameGauges(a:Turbofan,b:Turbofan) {
  return a.enabled===b.enabled && a.lit===b.lit &&
    sameTenth(a.n1,b.n1) && sameTenth(a.n2,b.n2) &&
    Math.round(a.egt)===Math.round(b.egt) && Math.round(a.flow)===Math.round(b.flow) &&
    sameTenth(a.thrust/1000,b.thrust/1000);
}

/** The cockpit texture and the React panel sample at different rates.
 * Each needs its own last displayed values. Flight always updates. */
export function hangarReadout() {
  let last:Jet | undefined;
  let lever=leverPercent(0);
  let flap=0,leading=0,gear=1,moving=false;
  const left=turbofan(), right=turbofan();
  function invalidate() { last=undefined; }
  function changed(s:Jet) {
    if (s.start!=="hangar") {
      invalidate();
      return true;
    }
    const power=leverPercent(s.throttle*100);
    if (s===last && power===lever && leading===s.leading && gear===s.gear &&
      sameTenth(s.flapAngle,flap) && moving===(s.flapAngle!==s.flaps) &&
      sameGauges(s.engines[0],left) && sameGauges(s.engines[1],right))
      return false;
    last=s;
    lever=power;
    flap=s.flapAngle;
    leading=s.leading;
    gear=s.gear;
    moving=s.flapAngle!==s.flaps;
    Object.assign(left,s.engines[0]);
    Object.assign(right,s.engines[1]);
    return true;
  }
  return {changed,invalidate};
}
