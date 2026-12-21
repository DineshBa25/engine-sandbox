// Both the player piano and the room audio follow this clock. The long
// and short subdivisions of swing are not evenly spaced eighth notes.
const sets=[
  {
    name:"Night Ferry",tempo:126,beats:4,swing:.66,
    changes:[
      [38,53,60,64,69,72,76,77,76,72,69,0],[43,53,59,64,71,74,76,0,71,0,67,65],
      [36,52,59,62,67,69,71,72,74,0,71,67],[33,55,61,65,69,0,76,73,72,69,67,0],
      [38,53,60,64,65,69,72,0,76,77,81,0],[43,53,59,62,79,77,76,74,71,0,69,67],
      [36,52,59,64,64,0,67,71,72,0,0,0],[33,55,61,64,73,72,69,0,67,64,61,0],
    ],
  },
  {
    name:"Lake Waltz",tempo:94,beats:3,swing:.5,
    changes:[
      [41,52,57,60,69,0,72,76,77,0],[40,52,55,59,79,0,76,74,71,0],
      [38,53,57,60,69,0,65,67,69,72],[36,52,55,59,67,0,64,0,0,0],
      [34,53,57,62,65,0,69,72,74,0],[36,52,58,62,76,0,79,76,72,70],
      [41,52,57,60,69,0,72,0,65,0],[36,52,58,62,67,65,64,67,70,0],
    ],
  },
];
export function phrase(track:number,elapsed:number){
  const {name,tempo,beats,swing,changes}=sets[track];
  const pulse=elapsed*tempo/60,beat=Math.floor(pulse);
  const bar=Math.floor(beat/beats)%changes.length,step=beat%beats;
  const row=changes[bar],off=pulse-beat>=swing;
  const bass=off ? 0:row[0]+(beats===3 ? step===0 ? 0:step===2 ? 7:12:[0,4,7,9][step]);
  const chord=(!off && step===1 || off && beats===4 && step===2 || !off && beats===3 && step===2) ? row.slice(1,4):[];
  return {track,name,beat,id:2*beat+Number(off),phase:pulse-beat,lead:row[4+2*step+Number(off)],bass,chord};
}
export type Phrase=ReturnType<typeof phrase>;

export function trio(play:(at:number,a:number,b:number,duration:number,gain:number,type?:OscillatorType)=>void){
  let previous:Phrase|undefined;
  const hz=(midi:number)=>440*2**((midi-69)/12);
  return (q?:Phrase)=>{
    if(q && (previous?.id!==q.id || previous.track!==q.track)){
      if(q.bass){
        const b=hz(q.bass);
        play(0,1.018*b,b,.94,.147,"triangle");
        play(0,2*b,2*b,.34,.051);
        play(0,240,85,.143,.043);
      }
      for(const [i,n] of q.chord.entries())play(i*.009,hz(n),hz(n),1.16,.045);
      if(q.lead){
        const f=hz(q.lead);
        play(0,f,f,1.35,.078);
        play(.002,f*2.004,f*2,.4,.033);
        play(0,f*3.01,f*3,.17,.016);
      }
      if(q.bass || q.beat%2===1){
        for(const f of [3652,4861,5779])play(0,f,f*.986,q.bass ? .27:.127,.0055,"triangle");
      }
    }
    previous=q;
  };
}
