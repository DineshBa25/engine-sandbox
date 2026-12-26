import {useSyncExternalStore} from "react";
import {cityQuality,qualityModes,setCityQuality,watchQuality} from "../city/quality";

const hints={
  Auto:"Adjusts city resolution as frame times change.",
  Performance:"Limits 3D resolution to reduce GPU work.",
  High:"Keeps the highest city resolution for this screen.",
};

export function CityGraphics() {
  const mode=useSyncExternalStore(watchQuality,cityQuality);
  return <section className="city-graphics" data-setting="City graphics" aria-label="City graphics">
    City graphics
    <div role="group" aria-label="City resolution">
      {qualityModes.map(name=><button key={name} type="button" aria-pressed={name===mode}
        onClick={()=>setCityQuality(name)}>{name}</button>)}
    </div>
    <small aria-live="polite">{hints[mode]} Applies to driving and both aircraft.</small>
  </section>;
}
