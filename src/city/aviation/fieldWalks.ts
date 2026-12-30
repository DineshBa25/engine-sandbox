import { halfRoad } from "../plan";
import { birchLane } from "../central";

// The field has no building lots. These sidewalks end at the apron
// vehicle gate and at the last intersection before each runway end.
export const fieldWalks=[
  {side:1,edge:-216,spans:[[-1742,-35],[-19,142]]},
  {side:-1,edge:birchLane,spans:[[-1742,142]]}
];
export const walkDepth=2.2,walkCenter=halfRoad+walkDepth/2;
