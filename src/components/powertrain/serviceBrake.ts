// One equivalent wheel for straight-line ABS. The two axles share the
// available force in proportion to normal load. Pressure is a fraction of
// full hydraulic pressure, slip is (road speed - tread speed) / road speed.
export function serviceBrake(inertiaRatio:number) {
  const brake={slip:0,pressure:0,active:false,pulses:0,step,reset};
  let release=false,slip=0;
  function reset(pedal=0) {
    brake.pressure=pedal;
    brake.slip=slip=0;
    brake.active=release=false;
  }
  // All longitudinal forces here are per unit vehicle mass. Driveline
  // drag uses the same tire capacity, but the valves can only relieve
  // service pressure. Keep low-speed holding independent of wheel slip.
  function step(dt:number,speed:number,pedal:number,full:number,grip:number,drag:number) {
    if(!pedal || speed<=1.5 || dt<=0 || pedal*full+drag<=0) {
      reset(pedal);
      return pedal*full;
    }
    const peak=.14,reapply=.121;
    const roll=Math.min(1,(speed-1.5)/1.5);
    // Relax wheel speed toward the stable branch of a parabolic slip
    // curve. Excess torque above the peak spins the wheel down until
    // a pressure release lets it recover. Substep independently of FPS.
    const steps=Math.ceil(dt*600),h=dt/steps;
    const inertia=inertiaRatio*speed;
    let total=0;
    for(let i=0;i<steps;i++) {
      if(!release && slip>=peak*.98) {
        brake.pulses++;
        release=brake.active=true;
      }
      if(slip<reapply)release=false;
      if(!brake.active)brake.pressure=pedal;
      else {
        brake.pressure=Math.min(pedal,Math.max(0,brake.pressure+h*(release ? -6:2.8)));
        if(brake.pressure===pedal && slip<reapply)brake.active=false;
      }
      const request=brake.pressure*full+drag;
      const x=slip/peak;
      const capacity=grip*(x<1 ? x*(2-x):1-.24*(slip-peak));
      const delta=Math.max(0,request)-capacity;
      const slope=2*grip/peak*Math.max(0,1-x);
      // Semi-implicit integration damps near-zero speed chatter.
      slip=Math.min(1,Math.max(0,slip+h*delta/(inertia+h*slope)));
      total+=Math.max(0,Math.min(grip,capacity)-drag);
    }
    brake.slip=slip*roll;
    return (1-roll)*pedal*full+roll*total/steps;
  }
  return brake;
}
