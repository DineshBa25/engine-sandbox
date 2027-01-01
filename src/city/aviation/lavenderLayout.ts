import {fieldRise,flowerGate,footway} from "./farmGround";

// Metres from the middle of the existing break in the split rail fence.
// The level turning loop stays on the apron at the foot of the hill.
export const flowerRoad=footway(flowerGate);
export function plotPoint(u:number,v:number){
  const x=flowerGate+u,z=flowerRoad+v;
  return {x,z,y:fieldRise(x,z)-.09};
}
// The incoming path passes on the road side of the seat.
export const flowerBench=plotPoint(-68,23.15);
export const dryingShed=plotPoint(-15.6,29.1);
export const lamps=[
  [-4.38,4.54,1.74],[4.38,6.39,1.74],
  [-12.84,27.5,2.23],[-12.84,30.7,2.23],
  [-20.54,20.35,1.03],[-34.15,23.58,1.03],[-49.25,20.4,1.03],
  [-66.62,24.21,1.18],[.14,23.24,1.19],[10.85,29.3,1.1]
].map(([u,v,h])=>({...plotPoint(u,v),u,v,h}));

// A pair of rectangular beds, split by a visitor path up the hill.
// Leave the old tree belt near the far corner and a machinery headland.
export const rowGap=2.28,plantGap=1.04;
export const lavenderRows=[
  ...Array.from({length:22},(_,i)=>{
    const v=22+Math.sign(i-4.5)*(2.87+(Math.abs(i-4.5)-.5)*rowGap);
    return {u:-22.9,v,across:true,count:82};
  }),
  ...Array.from({length:9},(_,i)=>({u:17.6+i*rowGap,v:16,across:false,count:44})),
  // All transverse rows advance towards -X. Start at the east end so
  // this block fills the land behind the loop, clear of the main crop.
  ...Array.from({length:8},(_,i)=>({u:11.86,v:44+i*rowGap,across:true,count:30}))
];
export function inLavender(u:number,v:number){
  return u> -109 && u<40 && v>3 && v<65;
}
