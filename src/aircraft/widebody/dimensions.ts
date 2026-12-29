import {bay} from "../gannet";

// Metres from the nose, ramp and centreline respectively. Airbus AC A380
// §2.2–2.3, nominal loaded attitude. Door stations and contours are estimates.
export const length=72.73,span=79.75,noseGear=4.97,wingGear=noseGear+28.605,bodyGear=noseGear+31.881;
export const mainTrunnion=3.77,wingTrack=6.228;
// The body truck rocks about a journal above its centre axle. Raise the
// upper pivot by the same amount to retain tire travel and stowed height.
export const bodyJournal=.475;
export const mainDoor={x:6.7,y:5.1,z:3.27},upperDoor={x:17.1,y:7.87,z:3.12};
export const windowPitch=.81;
export const cabinHalfWidth=(upper:boolean)=>upper ? 2.78:3.24;
// Approximate lighting stations from AC A380 §2-10-0.
export const beaconX=27.25,scanStations=[16.54,18.55];
export const windowStation=(index:number)=>7.83+index*windowPitch;
export const floorLevel=(upper:boolean,x:number)=>(upper ? upperDoor:mainDoor).y+.002*(x-7);
export const b3={u:bay.gate+96,stop:315,halfWidth:46};
export const parkingNose=b3.stop+noseGear;
export const engines=[
  {x:28.8,y:4.074,z:25.7},{x:21.4,y:3.15,z:14.8},
  {x:21.4,y:3.15,z:-14.8},{x:28.8,y:4.074,z:-25.7},
];
// AC A380 §7-2-0. Track is the distance between the two tire centres
// on each axle. The middle pair on the six-wheel trucks is set wider.
// Bridgestone APR06912 and APR07011. Use the midpoint of the published
// grown static loaded radius range at rated load. Ramp squash is an
// estimate for the lighter 395 t aircraft at service inflation pressure.
const main={radius:.70,width:.53,rim:.2921,ratedRadius:22.975*.0254,squash:.078};
export const trucks=[
  {x:noseGear,z:0,axles:[0],track:[1.05],radius:.635,width:.455,rim:.2794,ratedRadius:21.025*.0254,squash:.083},
  ...[-1,1].flatMap(side=>[
    {x:wingGear,z:side*wingTrack,axles:[-.85,.85],track:[1.35,1.35],...main},
    {x:bodyGear,z:side*2.632,axles:[-1.7,0,1.7],track:[1.53,1.55,1.53],...main},
  ]),
];
