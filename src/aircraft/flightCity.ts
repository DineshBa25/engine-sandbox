import { roadCompanion } from "../city/companions";
import { buildCity } from "../city/world";

/** A pilot can return to the hangar partway through building the city.
 * Only a completed scene takes ownership of the companion's storage listener. */
export function* buildFlightCity() {
  const car=roadCompanion();
  let attached=false;
  try {
    const field=yield* buildCity("plane",car.root,car.update);
    attached=true;
    return {field,car};
  } finally {
    if(!attached)car.dispose();
  }
}
