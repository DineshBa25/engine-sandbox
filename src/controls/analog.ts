/** Signed travel with a continuous dead zone and full throw at either stop. */
export function response(position:number, deadZone:number, curve:number) {
  const amount = Math.min(1, Math.max(0, (Math.abs(position) - deadZone) / (1 - deadZone)));
  return amount === 0 ? 0 : Math.sign(position) * amount ** curve;
}

/** Leave room for a fingertip to reach the ends without exiting the track. */
export function travel(offset:number, length:number, inset = 12) {
  return Math.max(0, Math.min(1, (offset - inset) / Math.max(1, length - 2 * inset)));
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
