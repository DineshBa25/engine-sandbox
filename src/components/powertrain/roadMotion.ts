// A positive turn goes right: local +Z is the driver's left. The speed from
// the transmission is the mean speed of the driven tires, not the rig origin.
export function roadMotion(wheelbase:number,halfTrack:number,frontDrive:boolean,lock=.78) {
  const left={steer:0,front:1,rear:1}, right={...left};
  const motion={left,right,steer:0,curvature:0,travel:1,turn};
  function turn(angle:number,gain:number) {
    const limit=1/(halfTrack+wheelbase/Math.tan(lock));
    const k=Math.max(-limit,Math.min(limit,Math.tan(angle)*gain/wheelbase));
    const lateral=wheelbase*k;
    const inner=1-halfTrack*k, outer=1+halfTrack*k;
    const a=Math.hypot(outer,lateral), b=Math.hypot(inner,lateral);
    const ratio=frontDrive ? 2/(a+b):1;
    motion.curvature=k;
    motion.steer=-Math.atan(lateral);
    motion.travel=ratio;
    left.steer=-Math.atan2(lateral,outer);
    right.steer=-Math.atan2(lateral,inner);
    left.front=a*ratio;
    right.front=b*ratio;
    left.rear=outer*ratio;
    right.rear=inner*ratio;
  }
  return motion;
}

export type RoadMotion=ReturnType<typeof roadMotion>;
