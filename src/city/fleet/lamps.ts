import {roadBodies,type RoadModel} from "./specs";

// Rig-space centres in metres. The moving fleet uses its own transformed
// lamp geometry, including the centred origin of the traffic pickup.
type Lens={x:number;y:number;z:number};
export type TurnLenses={front:Lens;rear:Lens;reverse?:Lens;side?:Lens};
export const driverSignals:Partial<Record<RoadModel,TurnLenses>>={
  integra:{
    front:{x:-2.004,y:.743,z:.852},rear:{x:2.023,y:.831,z:.759},
    reverse:{x:2.27,y:.8,z:.52},
  },
  sierra:{
    front:{x:-2.246,y:1.116,z:.81},rear:{x:3.63,y:.992,z:.864},
    reverse:{x:3.63,y:.934,z:.864},side:{x:-2.096,y:1.097,z:.987},
  },
};

// The bus mesh faces +X. Express its lenses in the same nose-negative
// coordinates used by the other vehicles, reflecting the lateral axis.
export const coachSignals:TurnLenses={
  front:{x:-3.986,y:.72,z:.786},rear:{x:3.998,y:1.364,z:.964},
  side:{x:-1.067,y:.801,z:1.19},
};

export const hazardsLit=(time:number)=>time*1.42%1<.54;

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
