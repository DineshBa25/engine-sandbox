import {useSyncExternalStore} from "react";
import { TouchButton } from "./TouchButton";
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
      {qualityModes.map(name=><TouchButton key={name} aria-pressed={name===mode}
        onClick={()=>setCityQuality(name)}>{name}</TouchButton>)}
    </div>
    <small aria-live="polite">{hints[mode]} Applies to driving and all three aircraft.</small>
  </section>;
}
