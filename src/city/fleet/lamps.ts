import {roadBodies,type RoadModel} from "./specs";

// Lens coordinates in metres from the vehicle rig. The Sierra's origin
// sits forward of the body center. These offsets follow its bumper meshes.
export function lampLayout(kind:RoadModel) {
  if(kind==="sierra")return {
    front:2.28,frontY:1.04,frontZ:.807,back:3.66,backY:.97,backZ:.893,
  };
  if(kind==="integra")return {
    front:2.34,frontY:.703,frontZ:.657,back:2.33,backY:.767,backZ:.716,
  };
  const {length,height,width}=roadBodies[kind];
  return {front:length*.5,frontY:height*.45,frontZ:width*.36,
    back:length*.5,backY:height*.54,backZ:width*.36};
}
