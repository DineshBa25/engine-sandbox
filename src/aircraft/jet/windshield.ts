// 737NG forward overhead, Anti-Ice and Rain §3.10. The seven-second
// interval is specified. Continuous speeds and water rates are estimates.
export const stops=["Park","Int","Low","High"] as const;
export type WiperStop=typeof stops[number];
export type WiperSelection={left?:WiperStop;right?:WiperStop};
export function automaticWiper(rain:number):WiperStop{
  return rain<.04 ? "Park":rain<.32 ? "Int":rain<.72 ? "Low":"High";
}

export const bins=128;
const outward=Float64Array.from({length:bins},(_,i)=>Math.acos(1-2*(i+.5)/bins)/(2*Math.PI));
export const span=1.465,heel=.221,tip=.945;
const saturate=(n:number)=>Math.max(0,Math.min(1,n));

// Number of half strokes through a point on the running or intermittent
// clock. The six-second dwell contributes no reversals.
function reversals(t:number,period:number){
  return 2*Math.floor(t/period)+Math.min(2,Math.floor(2*(t%period)));
}
function motor(slow:number,fast:number){
  let phase=0;
  const motion={phase:0,cpm:0,turns:0,water:0};
  const film=new Float32Array(bins);
  function reset(rain:number){
    phase=motion.turns=0;
    film.fill(rain);
  }
  function advance(stop:WiperStop,dt:number,gain:number,wet:boolean,water:number){
    const period=stop==="Int" ? 7:1,cpm=stop==="High" ? fast:slow,rate=cpm/60;
    // A selection change during the intermittent dwell starts at rest.
    // Park finishes the moving stroke once, even across a long frame.
    const start=phase>=period ? 0:phase;
    const end=start+dt*rate;
    const park=stop==="Park";
    const limit=park ? (start===0 ? 0:Math.min(1,end)):end;
    if(wet && dt>0){
      // Solve the inverse cosine sweep in both directions. Use the most
      // recent contact even if the whole stroke fell between frames at 4x.
      const turn=Math.floor(limit/period)*period;
      for(let i=0;i<bins;i++){
        const a=turn+outward[i],b=turn+1-outward[i];
        const hit=b<=limit ? b:a<=limit ? a:b-period;
        film[i]=saturate(hit>start ? gain*(end-hit)/rate:film[i]+gain*dt);
      }
    }
    phase=park ? (limit===1 ? 0:limit):end%period;
    motion.turns+=reversals(limit,period)-reversals(start,period);
    motion.phase=phase>=1 ? 0:phase;
    motion.cpm=phase>=1 || (park && !phase) ? 0:cpm;
    motion.water=water;
    return .5-.5*Math.cos(2*Math.PI*motion.phase);
  }
  return {advance,reset,film,motion};
}

export function windshield({slow,fast}={slow:60,fast:92.4}){
  const left=motor(slow,fast),right=motor(slow,fast);
  let last=-1;
  const state={left:0,right:0,water:0,flow:0,leftFilm:left.film,rightFilm:right.film,
    motors:[left.motion,right.motion] as const};
  function advance(elapsed:number,rain:number,ias:number,selection:WiperSelection){
    if(elapsed===0 || last<0 || elapsed<last){
      left.reset(rain);right.reset(rain);
      state.water=rain;
      state.flow=0;
      last=0;
    }
    const dt=elapsed-last;
    last=elapsed;
    const speed=saturate(ias/140);
    const gain=rain>0 ? rain*(.52+.43*speed):-(.14+.38*speed);
    const wet=state.water>0 || rain>0;
    state.water=saturate(state.water+dt*gain);
    state.flow+=dt*speed;
    const auto=automaticWiper(rain);
    state.left=left.advance(selection.left??auto,dt,gain,wet,state.water);
    state.right=right.advance(selection.right??auto,dt,gain,wet,state.water);
    return state;
  }
  return advance;
}
export type Windshield=ReturnType<ReturnType<typeof windshield>>;
