// Each boat has a staggered gust on the sheltered reach. A good trim
// at the windward gate gives the red boat a faster run to the next buoy.
export const pennants=["Coral","Jade","Gold"];
export const sails=["#ff5033","#26b498","#ffb816"];
const lap=8.1;
export const gate=.22,reach=.55;
export function regatta() {
  let time=-1,trim=0,last=-1,first=-1;
  const progress=[0,0,0];
  const gains=[0,0,0];
  function advance(delta:number){
    if(time<0 || first!==-1)return;
    const t=time;
    time+=delta;
    let fraction=1;
    for(let j=0;j<3;j++){
      const p=progress[j];
      const wind=j===0 ? (trim>0 ? 1.52:.913):j===1 ? .993:.97;
      const gain=(1+.11*Math.sin(3*t+2*j))*wind*delta/lap;
      gains[j]=gain;
      if(p+gain>=2 && (2-p)/gain<=fraction){
        first=j;
        fraction=(2-p)/gain;
      }
    }
    // Stop every hull at the instant the first bow passed the line.
    for(let j=0;j<3;j++)progress[j]+=gains[j]*fraction;
    trim=Math.max(0,trim-delta);
  }
  function control(){
    if(time<0 || first!==-1)return {
      line:time<0 ? "Two laps / Sail the red boat":pennants[first]+" wins / Two laps",
      action:time<0 ? "Start race":"Race again",use:()=>{
        time=trim=0;last=first=-1;progress.fill(0);
        return "Trim Coral at the green buoys";
      }};
    const circuit=Math.floor(progress[0]),u=progress[0]-circuit;
    const ready=last!==circuit && u>=gate && u<=reach;
    const lead=progress.indexOf(Math.max(...progress));
    return {line:"Lap "+(circuit+1)+" / "+(ready ? "In the gate!":pennants[lead]+" leads"),
      action:ready ? "Trim now!":trim>0 ? "Sail full":"Trim sail",use:()=>{
        if(!ready || last===circuit)return trim>0 ? "Catching the wind!":"Wait for the green buoys";
        last=circuit;trim=1.72;
        return "Coral catches the wind!";
      }};
  }
  return {progress,advance,control,get winner(){return first;},get racing(){return time>=0 && first===-1;}};
}
