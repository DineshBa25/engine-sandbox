import {cvt,pulleyRatio} from "../vehicles";

// Acura's Step Shift holds a pulley ratio during a hard pull. The next
// ratio is selected from wheel speed, so the engine and belt slow together.
// The calibration is an estimate around the 1.5T's 6,000 rpm power peak.
export function integraVariator() {
  let held=0,elapsed=0;
  const state={
    torque:1,
    reset(){held=elapsed=0;state.torque=1;},
    advance(wheel:number,ratio:number,load:number,brake:number,cruise:number,dt:number){
      const secondary=Math.max(0,wheel)*cvt.final;
      const turbine=secondary*ratio;
      let target:number;
      let response=6;
      if(load>=(held ? .76:.89) && brake===0){
        if(!held || (elapsed===0 && held<cvt.low && turbine<3650))held=pulleyRatio(wheel,5160,false);
        // The converter has some residual slip at full pedal. Command a
        // pulley change before reaching the mechanical speed limit.
        if(turbine>=5980 && elapsed===0 && held>cvt.high){
          held=pulleyRatio(wheel,held>2 ? 4560:4770,false);
          elapsed=.21;
        }
        target=held;
        response=15;
        state.torque=1-.26*Math.sin(Math.PI*elapsed/.21);
        elapsed=Math.max(0,elapsed-dt);
      }else{
        state.reset();
        const pull=cruise+(5800-cruise)*load;
        // Keep the belt coupled on lift. Increase engine braking as the
        // service brake is applied, then unwind the ratio approaching rest.
        const coast=Math.min(2450,cruise+secondary*.21);
        const drag=coast+Math.min(930,secondary*.36)*brake;
        target=pulleyRatio(wheel,Math.max(pull,drag),false);
        if(target<ratio && load<.8)response=2.2;
      }
      return ratio+(target-ratio)*(1-Math.exp(-dt*response));
    },
  };
  return state;
}
