const smooth=(v:number)=>{
  const u=Math.min(1,Math.max(0,v));
  return u*u*(3-2*u);
};
// Parameterise both directions by one reversible actuator. Reversing the
// handle mid-cycle cannot close a powered door on a passing truck.
export function gearMotion(down:number){
  const travel=1-down,open=smooth(travel/.138),close=smooth((1-travel)/.138);
  const door=open*close;
  // The centre panel folds into the well for the extended leg. Its
  // opposite fairing stays tucked until all three axles have passed.
  const centre=1-smooth((travel-.088)/.137);
  const fairing=(1.84+1.628*door)*(1-smooth((travel-.674)/.178));
  // The forward body axle is under the inboard wing door when down.
  // Move it aft before swinging that door. Reverse on extension.
  return {travel,door,centre,fairing,wingDoor:smooth((travel-.318)/.129)*close,strut:close,
    fold:smooth((travel-.145)/.71),wingFold:smooth((travel-.452)/.403)};
}
