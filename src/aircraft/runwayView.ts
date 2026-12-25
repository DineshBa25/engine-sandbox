import type { RunwayCamera } from "../controls/flight";
import type { View } from "./flight";

// Auto keeps a forward view selected in the Skyhawk hangar, otherwise
// it uses the original chase angle. The airliner starts in its pilot seat.
export function skyhawkRunwayView(choice:RunwayCamera,current:View) {
  if(choice==="Auto")return current==="cockpit" || current==="nose" ? current:"chase";
  return ({Cockpit:"cockpit",Nose:"nose",Chase:"chase"} as const)[choice];
}

export function jetRunwayView(choice:RunwayCamera) {
  return choice==="Auto" || choice==="Cockpit" ? "Pilot":choice;
}
