// Four strokes occupy two crank revolutions. Phase zero of an individual
// cylinder is intake TDC. The crank datum is cylinder 1 firing TDC.
export const firingOrder=[1,3,4,2] as const;
export const inlineFours={
  integra:{cc:1498,bore:73,stroke:89.5},
  sierra:{cc:2727,bore:92.25,stroke:102},
};
export type InlineFour=keyof typeof inlineFours;
export function cylinderPhase(index:number) {
  const event=firingOrder.findIndex(number=>number===index+1);
  return ((6-event)%4)*Math.PI;
}

// Scale the bore/stroke ratio to the cutaway's piston diameter. Keep the
// crown below the closed valves. The wrist pin stays inside the skirt.
export const shaftY=-.98,wristOffset=.052;
export function sliderCrank(model:InlineFour) {
  const {bore,stroke}=inlineFours[model];
  const radius=.31*stroke/bore;
  const length=.548-wristOffset-shaftY-radius;
  return {radius,length};
}
export function pinRise(length:number,z:number) {
  return Math.sqrt(length*length-z*z);
}
