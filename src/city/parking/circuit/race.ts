// Positions are fractions of the measured centreline, not spline indices.
// Two passing opportunities per lap. Late braking trades grip for time;
// missing the braking board altogether costs an exit-speed penalty.
export const zones=[{start:.062,end:.179},{start:.543,end:.66}];
export const laps=2;
export function timeTrial(){
  const race={red:0,blue:0,elapsed:0,best:0,running:false,won:false,clean:0};
  let last=-1,notice="",until=0,penalty=0,gain=0;
  function corner(){
    const lap=Math.floor(race.red),p=race.red-lap;
    return zones.findIndex(({start,end},j)=>p>=start && p<end && last!==lap*2+j);
  }
  function say(text:string,duration:number){
    notice=text;until=race.elapsed+duration;
    return text;
  }
  function press(){
    if(!race.running){
      Object.assign(race,{red:0,blue:0,elapsed:0,running:true,won:false,clean:0});
      last=-1;until=penalty=gain=0;
      return say("Brake in the amber zones",.527);
    }
    const j=corner();
    if(j===-1){
      penalty=.56;gain=0;
      return say("Early brake",.439);
    }
    last=2*Math.floor(race.red)+j;
    const {start,end}=zones[j];
    const fraction=(race.red%1-start)/(end-start);
    gain=.8+.674*fraction;
    race.clean++;
    return say(fraction>.65 ? "Perfect apex":"Clean corner",1.216);
  }
  function tick(dt:number){
    const step=dt/10.84;
    const red=step*(penalty>0 ? .42:gain>0 ? 1.37:.937);
    const blue=step*(1+.076*Math.cos(race.blue*4*Math.PI));
    const f=Math.min(1,(laps-race.red)/red,(laps-race.blue)/blue);
    const previous=race.red;
    race.elapsed+=f*dt;
    race.red+=f*red;
    race.blue+=f*blue;
    gain-=dt;penalty-=dt;
    for(const [j,zone] of zones.entries()){
      const end=Math.floor(previous)+zone.end;
      if(previous<end && race.red>=end && last!==Math.floor(previous)*2+j){
        penalty=1.18;
        say("Ran wide",1.18);
      }
    }
    if(f<1 || Math.max(race.red,race.blue)>=laps){
      race.running=false;
      race.won=race.red>=race.blue;
      if(race.won && (!race.best || race.elapsed<race.best))race.best=race.elapsed;
    }
  }
  function advance(dt:number){
    while(race.running && dt>0){
      const slice=Math.min(dt,1/120);
      tick(slice);
      dt-=slice;
    }
  }
  function service(){
    const action=race.running ? corner()>=0 ? "Brake now":"Brake":race.elapsed ? "Race again":"Start race";
    const best=race.best ? " / Best "+race.best.toFixed(2)+"s":"";
    const result=race.won ? "Red wins":"Blue wins";
    const feedback=corner()>=0 ? "Brake now!":race.elapsed<until ? notice:race.red>=race.blue ? "Leading":"Chasing blue";
    const line=race.running ? "Lap "+(1+Math.floor(race.red))+" / "+feedback:
      race.elapsed ? result+" / "+race.elapsed.toFixed(2)+"s"+best:"Red car / Brake on amber";
    const title=race.running ? race.elapsed.toFixed(1)+"s   /   "+race.clean+" of 4 corners":"Hillclimb Club";
    // Don't cover the live timing cue with a three-second dialogue reply.
    return {line,action,use:press,name:title};
  }
  return {race,service,advance,corner};
}
export type Trial=ReturnType<typeof timeTrial>;
