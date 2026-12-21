export type LaneSounds={launch:number;hits:number;sweep:number;strike:number};
type Tone=(at:number,start:number,end:number,duration:number,gain:number,shape?:OscillatorType)=>void;

// Pin contacts can arrive in a single physics step. Limit voices and
// stagger them slightly so a whole rack sounds different from one pin.
export function laneSounds(play:Tone){
  let last:LaneSounds|undefined;
  return (sound:LaneSounds|undefined)=>{
    if(!sound){last=undefined;return;}
    if(last){
      if(last.launch!==sound.launch){
        play(0,184,59,.185,.072,"triangle");
        play(.07,72,49,1.31,.043,"triangle");
      }
      for(let i=0;i<Math.min(6,sound.hits-last.hits);i++){
        const tone=580+(sound.hits*63+i*137)%510;
        play(i*.027,tone,tone*.246,.076,.054,"triangle");
        play(i*.027,tone*.54,126,.112,.033);
      }
      if(last.strike!==sound.strike){
        [523,659,784,1047].forEach((tone,i)=>play(.092*i,tone,tone,.428,.035,"triangle"));
      }else if(last.sweep!==sound.sweep)play(.12,121,66,.342,.031,"triangle");
    }
    if(last)Object.assign(last,sound);
    else last={...sound};
  };
}
