import { avenues, halfRoad, streets } from "../plan";
import { birchFront, birchLane } from "../central";
import { depotAirport, depotBirch } from "../junctions";

export const depotRoad=depotBirch.x,airportRoad=depotAirport.z;
const corner=depotRoad+halfRoad;
export const walkDepth=2.2,walkCenter=halfRoad+walkDepth/2;
export const depotWalk={side:1,edge:depotRoad,spans:[[airportRoad+halfRoad,birchLane-halfRoad]]};
// No building lots border the airfield. Share the public paths with
// the curb search, including the vehicle gate in the airport sidewalk.
export const fieldWalks=[
  {side:1,edge:airportRoad,spans:[[corner,-35],[-19,142]]},
  {side:-1,edge:birchLane,spans:[[corner,142]]}
];
export const fieldCurbs=[...fieldWalks,depotWalk];

// Depot and Birch have continuous gutters even where the opposite side
// has a T intersection. Survey their edges using the city's block cuts.
export const fieldFaces=[
  ...streets.flatMap((x,i)=>x>=depotRoad && x<birchFront.south ?
    [{x:(x+streets[i+1])/2,z:birchFront.z}]:[]),
  ...avenues.flatMap((z,i)=>z>=airportRoad && z<birchLane ?
    [{x:corner,z:(z+avenues[i+1])/2}]:[]),
];
