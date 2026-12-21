export const channels=[
  {name:"Orca clicks",color:"#52ffdd",period:3.25},
  {name:"Whale song",color:"#ffaaed",period:5.3},
  {name:"Echo sonar",color:"#ffcf75",period:2.61},
  {name:"Mute",color:"#7097ab",period:1},
];
export type Listening={channel:number;cycle:number;gain:number};
type Tone=(at:number,a:number,b:number,len:number,gain:number,shape?:OscillatorType)=>void;

// One short phrase per sweep, not a new oscillator on every render frame.
export function underwaterAudio(play:Tone){
  let last=-1;
  return (signal?:Listening)=>{
    if(!signal){last=-1;return;}
    const {cycle,channel,gain}=signal;
    if(last===cycle)return;
    last=cycle;
    if(channel===0){
      for(let j=0;j<9;j++)play(.097*j-.0047*j*j,3860,912,.049,.052*gain,"triangle");
      play(.81,1012,2350,.501,.036*gain);
      play(.949,1431,512,.694,.057*gain);
    }else if(channel===1){
      for(const n of [1,2,3,4]){
        const v=.085*gain/n;
        play(0,94*n,388*n,1.88,v);
        play(.796,183*n,95*n,1.53,v);
        play(1.852,175*n,44*n,2.202,v);
      }
    }else if(channel===2){
      for(let i=0;i<4;i++)play(.288*i,984,965,1.377,gain*.096/(1+2*i));
    }
  };
}
