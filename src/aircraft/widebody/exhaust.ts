import {coreLoad,type Core} from "./core";

const unit=(x:number)=>Math.max(0,Math.min(1,x));

// A proxy for the two coaxial streams, not nozzle thermometry. TGT is
// measured upstream of the LP turbine (EASA E.012, note 6). Use the
// temperature rise and HP speed to represent the heat carried out. Hot
// metal alone cannot sustain a plume once the core stops pumping.
export function exhaustStream(core:Pick<Core,"n3"|"egt"|"lit">,n1:number,reverse:number,speed:number){
  const spool=unit(core.n3/59),power=unit(coreLoad(core.n3));
  const heat=unit((core.egt-15)/782)*spool*(core.lit ? 1:spool*.46);
  // Estimated velocity excess over the free stream. The translating
  // sleeve diverts the fan duct alone. The hot jet still exits aft.
  const primary=unit((.45*spool+.55*power)-speed/435)*(core.lit ? 1:0);
  const bypass=unit(n1/93-speed/318)*(1-reverse);
  const mixed=.24*primary+.76*bypass;
  return {heat,primary,bypass,mixed};
}
