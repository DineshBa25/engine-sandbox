// Exact damped response to a fixed target during this substep.
// Keep the velocity through a reversal or a change of playback speed.
export class DampedMode{
  position=0;
  rate=0;
  constructor(private decay:number,private frequency:number){}
  advance(target:number,dt:number,impulse=0){
    const x=this.position-target,v=this.rate+impulse;
    if(Math.abs(x)+Math.abs(v)<1e-6){
      this.position=target || 0;this.rate=0;
      return;
    }
    const k=this.decay,w=this.frequency;
    const decay=Math.exp(-k*dt),cos=Math.cos(w*dt),sin=Math.sin(w*dt)/w;
    this.position=target+decay*(x*cos+(v+k*x)*sin);
    this.rate=decay*(v*cos-(k*v+(w*w+k*k)*x)*sin);
  }
}
