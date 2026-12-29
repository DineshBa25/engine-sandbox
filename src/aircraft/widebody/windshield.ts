import {windshield,type WiperStop} from "../jet/windshield";

// A380 training, ATA 30 p. 38. Independent electrical drives, with
// automatic selection standing in for the crew on a guided circuit.
const modes=["Auto","Slow","Fast","Stop"] as const;
type Mode=typeof modes[number];
function select(mode:Mode,rain:number,knots:number):WiperStop{
  if(mode==="Auto"){
    if(rain<.04 || knots>255)return "Park";
    return rain>.72 && knots>85 ? "High":"Low";
  }
  return mode==="Stop" ? "Park":mode==="Fast" ? "High":"Low";
}
// Side windows sit nearly parallel to the airflow. Gravity drains the
// larger beads at the gate. Above an estimated adhesion threshold, air
// carries them aft. Integrate travel in half-metre texture repeats.
export class PaneWater{
  film=0;
  aft=0;
  down=0;
  flow=0;
  advance(dt:number,rain:number,speed:number){
    if(!rain && !this.film)return;
    const u=Math.min(1,Math.max(0,(speed-6)/72));
    this.flow=u*u*(3-2*u);
    const target=rain*(1-.43*this.flow);
    const rate=target>this.film ? 1.55:.052+.59*this.flow;
    this.film+=(target-this.film)*(1-Math.exp(-rate*dt));
    if(!rain && this.film<.003)this.film=0;
    this.aft=(this.aft+dt*.68*this.flow)%1;
    this.down=(this.down+dt*(.032+.052*this.film))%1;
  }
}

export class Windshield{
  readonly panes=new PaneWater();
  readonly selectors:Mode[]=["Auto","Auto"];
  readonly #sweep=windshield({slow:83,fast:125});
  readonly state=this.#sweep(0,0,0,{});
  rain=0;
  cycle(i:number){
    this.selectors[i]=modes[(modes.indexOf(this.selectors[i])+1)%modes.length];
  }
  advance(elapsed:number,precipitation:number,height:number,knots:number){
    // Follow the same lower rain layer through climb and descent.
    const t=Math.min(1,Math.max(0,(height-640)/340));
    this.rain=precipitation*(1-t*t*(3-2*t));
    this.#sweep(elapsed,this.rain,knots,{
      left:select(this.selectors[0],this.rain,knots),
      right:select(this.selectors[1],this.rain,knots),
    });
  }
}
