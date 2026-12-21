export const titles=["Alder Ridge","Midnight Passage","Rings of Dawn"];
export type Screening={reel:number;time:number;volume:number};

const music=[
  {rate:2.2,bass:[45,41,48,43],line:[64,0,69,72,76,0,67,0,65,69,72,0,64,62,60,0]},
  {rate:1.5,bass:[38,34,41,36],line:[74,81,0,77,69,0,72,0,74,76,0,77,81,0,72,69]},
  {rate:3,bass:[40,37,33,35],line:[52,59,64,71,76,0,71,59,66,69,83,76,71,0,59,66]},
];

type Play=(at:number,start:number,end:number,duration:number,gain:number,shape?:OscillatorType)=>void;
export function soundtrack(play:Play){
  let last=-1,film=-1;
  return (show?:Screening)=>{
    if(!show){last=-1;return;}
    const {reel,time,volume}=show;
    const {rate,bass,line}=music[reel];
    const beat=Math.floor(time*rate);
    if(last===beat && reel===film)return;
    last=beat;
    film=reel;
    const pitch=line[beat%line.length];
    if(pitch){
      const hz=440*2**((pitch-69)/12);
      play(0,hz,hz,2.66/rate,.044*volume);
      play(.034,hz*2.01,hz*2,.682,.009*volume);
    }
    if(beat%4===0){
      const key=bass[Math.floor(beat/8)%bass.length];
      const hz=440*2**((key-69)/12);
      play(0,hz*.997,hz,5.9/rate,.035*volume,"triangle");
      play(.094,hz*1.503,hz*1.5,5.72/rate,.021*volume);
    }
  };
}
