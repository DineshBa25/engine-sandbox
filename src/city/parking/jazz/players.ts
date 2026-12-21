import type {Group} from "three";
import {crowd,type Resident} from "../../people";
import type {City} from "../../scenery";
import type {Phrase} from "./score";

const lineup:Resident[]=[
  {id:631,x:11.23,z:-2.497,height:.318,seated:true,facing:0,act:"grand",walking:false,shirt:"#f2e9d9"},
  {id:622,x:13.19,z:.239,height:.317,seated:true,facing:Math.PI,act:"clubDrums",walking:false,shirt:"#2d4b54"},
  {id:663,x:12.456,z:2.572,height:.317,facing:Math.PI,act:"upright",walking:false,shirt:"#a1384a"},
  {id:617,x:5.14,z:5.206,height:0,facing:-Math.PI/2,walking:false,barista:true},
  {id:602,x:7.1,z:3.332,height:.392,facing:Math.PI/2,walking:false,seated:true},
  {id:635,x:2.109,z:3.324,height:.392,facing:Math.PI/2,walking:false,seated:true},
  {id:650,x:3.733,z:-4.637,height:.175,facing:0,walking:false,seated:true},
  {id:643,x:5.586,z:-4.637,height:.175,facing:Math.PI,walking:false,seated:true},
];

export function players(city:City,world:Group){
  // Street actors belong to the outdoor scene, culled below B1. Batch this
  // ensemble with the room instead, in metres relative to the stage.
  const actors=crowd({...city,world},true);
  let frame=-1;
  return (t:number,song?:Phrase)=>{
    const now=Math.floor(t*30);
    if(now===frame)return;
    frame=now;
    const rhythm=song ? Math.PI*(song.beat+song.phase):0;
    actors.begin();
    for(const resident of lineup)actors.draw({...resident,rhythm,sheltered:true},t,true);
    actors.finish();
  };
}
