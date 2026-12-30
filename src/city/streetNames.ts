import { avenues, streets } from "./plan";
import type { Lane } from "./junctions";

const alongX=["Harbor Dr","Ferry Blvd","Marina Way","Dock St","Juniper Ave","Grand Ave",
  "Linden St","Stadium Rd","Crown Ave","Market St","Willow St","Airport Rd","Runway Way",
  "Beacon Pkwy","Birch Ln","Vista Rd","Pine Ave","Heather Rd","Ridge St","Hillcrest Dr",
  "Meadow Rd","Westview Dr"];
const alongZ=["Northpoint Rd","Hawthorn St","Granite Blvd","Foundry St","Ash St","Depot Rd",
  "Laurel St","Grove St","Admiral Ave","Central Ave","Union Sq","Library St","Plaza Way",
  "Northbank Dr","Riverwalk Dr","Exchange St","Maple St","Orchard Ave","Terminal Rd",
  "Alder Blvd","Oak St","King St","Southport Rd"];

// The grid has breaks at the airport and water; coordinates, not lane
// indices, keep the same street name on both sides and in both directions.
export const streetNames=[...alongX,...alongZ,"Orchard Walk"];

export const streetAt=(x:number)=>alongZ[streets.indexOf(x)];

export function roadName(lane:Lane) {
  return lane.dx ? alongX[avenues.indexOf(lane.from.z)]:streetAt(lane.from.x);
}

// Each signal is built from an outbound lane that points back at the
// approaching driver. Its origin is the intersection under the sign.
export function crossStreet(exit:Lane) {
  return exit.dx ? streetAt(exit.from.x):alongX[avenues.indexOf(exit.from.z)];
}
