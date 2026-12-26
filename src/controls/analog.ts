export const maxControlInset = 64;

/** Signed travel with a continuous dead zone and full throw at either stop. */
export function response(position:number, deadZone:number, curve:number) {
  const amount = Math.min(1, Math.max(0, (Math.abs(position) - deadZone) / (1 - deadZone)));
  return amount === 0 ? 0 : Math.sign(position) * amount ** curve;
}

/** Leave room for a fingertip to reach the ends without exiting the track. */
export function travel(offset:number, length:number, inset = 12) {
  return Math.max(0, Math.min(1, (offset - inset) / Math.max(1, length - 2 * inset)));
}

/** Keep the usual throw except near a screen edge, where a thumb needs
 * room to reach the stop without crossing into the system gesture area. */
export function centeredAxis(origin:number, length:number, viewport:number, radius=Math.max(1,length/2-12)) {
  const reach = (room:number) => Math.max(1, Math.min(radius, room * .75));
  const negative = reach(origin), positive = reach(viewport - origin);
  return (position:number) => {
    const delta = position - origin;
    return .5 + .5 * Math.max(-1, Math.min(1, delta / (delta < 0 ? negative : positive)));
  };
}

export function loadPreferences<T>(key:string, defaults:T, parse:(raw:Record<string,unknown>)=>T):T {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "null");
    if (raw && typeof raw === "object") return parse(raw);
  } catch { /* Private browsing or malformed data. */ }
  return defaults;
}

export function savePreferences(key:string, preferences:object) {
  try { localStorage.setItem(key, JSON.stringify(preferences)); }
  catch { /* Changes remain available for this session. */ }
}

export function setting(value:unknown, min:number, max:number, fallback:number) {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : fallback;
}

// A quadratic through the two stops and the chosen halfway pressure.
// For 25–75% at the midpoint the slope stays between zero and two.
export function pedalPressure(travel:number,midpoint:number) {
  return travel+(midpoint-50)/25*travel*(1-travel);
}

/** Apply the selected response to travel from a held pedal position. */
export function relativePressure(start:number, change:number, shape?:(n:number)=>number) {
  const amount=Math.min(1,Math.abs(change));
  const delta=Math.sign(change)*(shape ? shape(amount) : amount);
  return Math.round(Math.max(0,Math.min(100,start+100*delta)));
}

/** Keep exact idle distinct from positive travel below the first step.
 * A brief key press or a controller axis can leave a fractional percent. */
export function leverPercent(value:number) {
  return value>0 && value<1 ? "<1" : Math.round(value);
}

/** In fine mode a tap holds the lever. Three CSS pixels give one trim detent
 * on a compact track. A wider desktop lever keeps its full usable length. */
export function leverPosition(initial:number, delta:number, width:number, trim=false) {
  if (delta === 0) return initial;
  const range = trim ? 20 : 100;
  const min = trim ? -10 : 0;
  const step = trim ? .25 : 1;
  const next = initial + delta * range / Math.max(240, width - 12);
  return Math.max(min, Math.min(min + range, Math.round(next / step) * step));
}
