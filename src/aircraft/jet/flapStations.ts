// Number transmissions from the left tip across the aircraft. The two
// root drives at 4 and 5 have their own cutaway next to the wheel wells.
export const tracks=[1,2,3,6,7,8] as const;
export type Track=typeof tracks[number];
export const wingSide=(track:Track)=>track<4 ? 1:-1;
export const trackBay=(track:Track)=>track<4 ? 3-track:track-6;
export const trackLabel=(track:Track)=>track<4 ? "L"+track:"R"+track;
