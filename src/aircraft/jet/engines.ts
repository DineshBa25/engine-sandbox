// SI units, except spool speeds (% of reference rpm), EGT (C) and fuel (kg/h).
export const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
export const follow=(value:number,target:number,tau:number,dt:number)=>
  value+(target-value)*-Math.expm1(-dt/tau);
export const rad=Math.PI/180;
export const rpm={fan:5175,core:14460};
export const fanBlades=24;
export const engineOffset=5.72; // lateral distance from centreline in metres
export function atmosphere(height:number){
  const t=1-2.25577e-5*Math.min(height,11000);
  const sigma=t**4.25588*Math.exp(-Math.max(0,height-11000)/6342);
  return {sigma,rho:1.225*sigma,sound:340.29*Math.sqrt(t),temperature:288.15*t-273.15};
}
export function turbofan(power=0,lit=true){
  const n1=lit ? 21+power*77:0;
  const n2=lit ? coreDemand(power):0;
  return {enabled:lit,lit,n1,n2,egt:lit ? 395+475*power:15,thrust:0,flow:0,
    fanAngle:0,coreAngle:0,reverse:0};
}
export type Turbofan=ReturnType<typeof turbofan>;
const coreDemand=(p:number)=>60+40*p*(1.57-.57*p);
export function netThrust(n1:number,sigma:number,mach:number){
  // Fan pressure rise scales roughly with tip speed squared. Static thrust
  // falls with density; ram drag bites proportionally harder at idle.
  const fraction=n1/98;
  return 116000*sigma**.84*(fraction*fraction*(1-.39*mach)-mach*.099*fraction);
}
export function spool(engine:Turbofan,lever:number,fuel:number,reverse:boolean,
  atm:ReturnType<typeof atmosphere>,mach:number,dt:number){
  const e=engine;
  const run=e.enabled && fuel>0;
  e.lit=run && e.n2>=20;
  e.reverse=clamp(e.reverse+(reverse ? .76:-1.18)*dt);
  const target=reverse ? e.reverse>.935 ? .75:0:e.reverse>.08 ? 0:clamp(lever);
  const windmill=clamp(mach/.74);
  // Starter turns the high spool first. Fuel is introduced at light-off;
  // the low spool follows the gas generator, not the throttle directly.
  const gas=run ? e.n2<54 ? 64:coreDemand(target):windmill*29;
  e.n2=follow(e.n2,gas,!run ? 5.9:e.n2<54 ? 4.7:gas<e.n2 ? 1.39:1.15,dt);
  const demand=clamp((1.57-Math.sqrt(1.57**2-2.28*clamp((e.n2-60)/40)))/1.14);
  const fan=e.lit ? 21*clamp((e.n2-20)/39)+77*demand:windmill*24;
  e.n1=follow(e.n1,fan,e.lit ? .84:6.1,dt);
  const work=e.n1/98;
  const staticN=netThrust(e.n1,atm.sigma,mach);
  e.thrust=e.lit ? staticN*(1-1.47*e.reverse):-8700*mach*mach;
  e.flow=e.lit ? (263+366*demand+2770*work**2.27)*atm.sigma**.73:0;
  e.egt=follow(e.egt,e.lit ? 386+460*demand+134*Math.max(0,target-demand)+
    158*clamp((55-e.n2)/32)+atm.temperature*.54:atm.temperature,e.lit ? 1.48:24,dt);
}
export function spin(e:Turbofan,dt:number){
  e.fanAngle=(e.fanAngle+dt*e.n1*.01*rpm.fan*Math.PI/30)%(2*Math.PI);
  e.coreAngle=(e.coreAngle+dt*e.n2*.01*rpm.core*Math.PI/30)%(2*Math.PI);
}
