import type {House} from "../houseKit";

type Channel={title:string;switchName:string;view:[number,number,number,number,number,number]};
// Mounts and sight lines in metres relative to the front door. A channel
// uses the walking camera instead of opening a second city render pass.
export const zones:Channel[]=[
  {title:"Hearth",switchName:"Great room / hearth",view:[16.21,2.43,-.47,18,1.54,4.09]},
  {title:"House lights",switchName:"Foyer / lighting",view:[12.616,3.134,2.86,6.59,1.62,-.257]},
  {title:"Grand piano",switchName:"Gallery / concert grand",view:[7.911,2.36,.653,6.659,1.206,2.321]},
  {title:"Pool lights",switchName:"Infinity pool",view:[32.844,4.092,-10.833,39.67,.24,-.681]},
  {title:"Spa jets",switchName:"Cedar spa / jets",view:[25.41,2.983,6.658,28.3,1.055,9.478]},
  {title:"Fountain",switchName:"Sculpture court",view:[3.688,2.927,-20.371,9,1.49,-22.93]},
  {title:"Orchid mist",switchName:"Orchid house / irrigation",view:[-9.43,2.377,-7.22,-8.67,1.83,-12.92]},
  {title:"Silk lanterns",switchName:"Lotus bridge",view:[19.735,2.609,18.115,26.941,2.793,21.009]},
  {title:"Koi pond",switchName:"Water garden / koi",view:[20.377,12.533,-2.387,17.22,9.717,-5.154]},
  {title:"Roof shade",switchName:"Rooftop / sail shade",view:[13.591,13.98,-8.316,7.4,12.313,-4.778]},
];
export function connect(h:House){
  return zones.map(zone=>{
    const device=h.actions.find(a=>a.label===zone.switchName);
    if(!device)throw new Error("No house switch for "+zone.title);
    return {...zone,device};
  });
}
export type ChannelList=ReturnType<typeof connect>;
