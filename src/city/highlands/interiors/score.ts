// MIDI pitches; one event clock drives both the felt hammers and Web Audio.
const chords=[
  [38,45,53,57,62,65],[34,41,50,53,57,65],[41,48,53,57,60,69],[36,43,52,55,62,64],
  [31,43,50,58,62,70],[34,41,50,53,62,69],[33,40,49,55,64,67],[38,45,53,57,62,65],
];
const figure=[0,2,3,5,4,3,1,2,4,5,3,2];
export function nocturne(seconds:number) {
  const beat=Math.floor(seconds*4.25);
  const chord=chords[Math.floor(beat/figure.length)%chords.length];
  return {beat,pitch:chord[figure[beat%figure.length]]};
}
