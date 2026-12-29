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
export class Windshield{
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
