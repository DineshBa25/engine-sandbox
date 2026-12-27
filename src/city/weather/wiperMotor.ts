// The crank completes one revolution per outward and return sweep.
// The speed ranges below are simulator tuning, in cycles per minute.
export type WiperMotion={
  truck:boolean;phase:number;cpm:number;turns:number;water:number;rest:number;
};
export function wiperMotor(truck:boolean) {
  const low=truck ? 38:40,high=truck ? 56:60;
  const motion:WiperMotion={truck,phase:0,cpm:0,turns:0,water:0,rest:1};
  let wait=0;
  function update(rain:number,dt:number,occupied:boolean,remote?:number,speed=0) {
    const m=motion;
    if(remote!==undefined){
      m.phase=remote;
      m.water=rain;
      m.cpm=remote ? low:0;
      m.rest=remote ? 0:1;
      return;
    }
    // Falling water controls the sensor. Water already on the glass is
    // removed by the final stroke even after the vehicle reaches cover.
    m.water=Math.max(rain,m.water-dt*(m.cpm ? 1.25:.52));
    const load=occupied ? rain*(.81+Math.min(1,Math.abs(speed)/14)*.34):0;
    const wanted=load>.08;
    if(!wanted || load>=.4)wait=0;
    else wait=Math.max(0,wait-dt);
    if(!m.cpm && (!wanted || wait>0)){
      m.rest=Math.min(1,m.rest+dt);
      return;
    }
    // Change gear at the bottom of a stroke. Hysteresis prevents
    // chattering along the drip line. Finish the return before parking.
    const choose=()=>load>(m.cpm===high ? .83:.94) ? high:low;
    if(!m.cpm)m.cpm=choose();
    m.rest=0;
    const before=m.phase;
    m.phase+=Math.max(0,dt)*m.cpm/60;
    if(before<.5 && m.phase>=.5)m.turns++;
    if(m.phase>=1){
      m.turns++;
      wait=wanted && load<.4 ? (.4-load)*9:0;
      if(!wanted || wait>0)m.phase=m.cpm=0;
      else {
        const left=(m.phase-1)/m.cpm;
        m.cpm=choose();
        m.phase=(left*m.cpm)%1;
      }
    }
  }
  return {motion,update};
}
