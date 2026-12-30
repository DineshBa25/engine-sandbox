import { roadCompanion } from "../city/companions";
import { buildCity, type createCity } from "../city/world";
import type { Lighting } from "../city/lighting";

export type FlightCity = {field:ReturnType<typeof createCity>;car:ReturnType<typeof roadCompanion>};

/** A pilot can return to the hangar partway through building the city.
 * Only a completed scene takes ownership of the companion's storage listener. */
export function* buildFlightCity(light?:Lighting) {
  const car=roadCompanion();
  let attached=false;
  try {
    const field=yield* buildCity("plane",car.root,car.update,light);
    attached=true;
    return {field,car};
  } finally {
    if(!attached)car.dispose();
  }
}
