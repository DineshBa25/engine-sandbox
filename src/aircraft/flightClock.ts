import { watchPageFocus } from "../controls/pageFocus";

/** The first foreground frame redraws the aircraft at its previous position.
 * The next step measures only time spent in the foreground. */
export function flightClock(maxStep:number, interrupt:()=>void) {
  let previous:number | undefined=performance.now();
  const focus=watchPageFocus(interrupt,()=>{previous=undefined;});
  return {
    away:focus.away,
    dispose:focus.dispose,
    tick(now:number) {
      if(focus.away()) return undefined;
      const elapsed=now-(previous ?? now);
      previous=now;
      return Math.max(0,Math.min(maxStep,elapsed/1000));
    },
  };
}
