import { pier, harbor } from "../plan";
import { boarding } from "./ride";

export const coffeeStand={x:pier.x-12,z:harbor-26};
export const fishStand={x:pier.x+12,z:harbor-26};
export const ticketStand={x:pier.x-8,z:boarding.z+1};

// The same striped roof covers the counters at both piers.
export const stallRoof={offset:-.74,stripes:13,pitch:.53,depth:5.5,top:pier.deck+3.2};
