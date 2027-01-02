import { airportAxis, airportCurb, avenues, halfRoad, roads, streets } from "./plan";
import {recessed} from "./airportBays";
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

// Use the actual pavement extents. A grid axis by itself can also run
// through the river, the airfield or a gap in the city. At a crossing
// follow the vehicle's bearing, including when it is backing up.
export function currentStreet(x:number,z:number,heading:number){
  const along=Math.abs(Math.cos(heading))>=Math.SQRT1_2;
  if(Math.abs(z-airportAxis)<=airportCurb && recessed(x,Math.sign(z-airportAxis)))
    return alongX[avenues.indexOf(airportAxis)];
  let cross:string|undefined;
  for(const road of roads){
    const dx=Math.abs(road.x-x),dz=Math.abs(road.z-z);
    if((road.alongX ? dz:dx)>halfRoad || (road.alongX ? dx:dz)>road.length/2)continue;
    const name=road.alongX ? alongX[avenues.indexOf(road.z)]:streetAt(road.x);
    if(road.alongX===along)return name;
    cross=name;
  }
  return cross;
}

export function roadName(lane:Lane) {
  return lane.dx ? alongX[avenues.indexOf(lane.from.z)]:streetAt(lane.from.x);
}

// Each signal is built from an outbound lane that points back at the
// approaching driver. Its origin is the intersection under the sign.
export function crossStreet(exit:Lane) {
  return exit.dx ? streetAt(exit.from.x):alongX[avenues.indexOf(exit.from.z)];
}
