// Survey the tops of drivable slabs when their geometry is built. Heights
// are in city metres; underground parking and ramps take priority over these.
type Slab={x:number;z:number;halfX:number;halfZ:number;y:number;gradeX?:number;gradeZ?:number};
export const lawnHeight=.127,curbHeight=.06,pathTop=.154,walkWidth=2.5;
// Shared between the ramp casting and people using its level landing.
export const curbRamp={run:.75,flare:.625,opening:1.4};
export const rampOffset=curbRamp.run+curbRamp.flare+curbRamp.opening/2;
// Street interactions follow people up the curb, across the lawn and
// along the raised footpaths. Exclude basements, platforms and decks.
export const atStreetLevel=(height:number)=>height>=0 && height<=pathTop+1e-6;
export function pavement(){
  const cells=new Map<number,Slab[]>();
  const index=(v:number)=>Math.floor(v/32);
  const key=(x:number,z:number)=>x*1024+z;
  function add(x:number,z:number,width:number,depth:number,y:number,gradeX?:number,gradeZ?:number){
    const slab={x,z,halfX:width/2,halfZ:depth/2,y,gradeX,gradeZ};
    // Include the tire's leading edge in the same bucket as its hub.
    for(let i=index(x-width/2-1);i<=index(x+width/2+1);i++)
      for(let j=index(z-depth/2-1);j<=index(z+depth/2+1);j++){
        const id=key(i,j);
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id)!.push(slab);
      }
  }
  function height(x:number,z:number,radius=0){
    const slabs=cells.get(key(index(x),index(z)));
    if(!slabs)return;
    let best:number|undefined;
    for(const s of slabs){
      let top=s.y;
      if(s.gradeX)top+=s.gradeX*Math.max(-s.halfX,Math.min(s.halfX,x-s.x));
      if(s.gradeZ)top+=s.gradeZ*Math.max(-s.halfZ,Math.min(s.halfZ,z-s.z));
      if(best!==undefined && best>=top)continue;
      const a=Math.max(0,Math.abs(x-s.x)-s.halfX),b=Math.max(0,Math.abs(z-s.z)-s.halfZ);
      const gap=a*a+b*b;
      if(gap>radius*radius)continue;
      // A rolling tire reaches the corner before the axle crosses a curb.
      const y=gap ? top-radius+Math.sqrt(radius*radius-gap):top;
      if(best===undefined || y>best)best=y;
    }
    return best;
  }
  return {add,height};
}
