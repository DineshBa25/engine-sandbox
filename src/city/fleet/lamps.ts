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

export function fogLayout(kind:RoadModel) {
  if(kind==="sierra")return {front:2.285,y:.538,z:.81};
  if(kind==="integra")return {front:2.235,y:.276,z:.735};
}

export type BeamMode="auto"|"low"|"high"|"fog";
type Selection={base:"auto"|"low";high:boolean;fog:boolean};

// A high-beam selection dips back to the previous setting. Remember
// the fog switch across a high-beam interval without lighting both.
export function lampSwitch() {
  const listeners=new Set<()=>void>();
  let choice:Selection={base:"auto",high:false,fog:false};
  function set(next:Selection) {
    choice=next;
    listeners.forEach(run=>run());
  }
  return {
    read:()=>choice,
    subscribe(run:()=>void) { listeners.add(run);return ()=>{listeners.delete(run);}; },
    select(base:"auto"|"low") { set({base,high:false,fog:base==="low" && choice.fog}); },
    toggleHigh() { set({...choice,high:!choice.high}); },
    toggleFog() { set({base:"low",high:false,fog:!choice.fog}); },
    mode(kind:RoadModel,running:boolean):BeamMode {
      if(choice.high)return "high";
      if(choice.fog && (kind==="integra" || (kind==="sierra" && running)))return "fog";
      return choice.base;
    },
  };
}
export type LampSwitch=ReturnType<typeof lampSwitch>;
