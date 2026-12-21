// Fixed-step cloth simulation in table metres, independent of render rate.
export const ballRadius=.047;
export const limits={x:1.609,z:.834};
export function poolShot() {
  const balls=Array.from({length:16},()=>({x:0,z:0,vx:0,vz:0,sunk:false}));
  const sound={stroke:0,collision:0,pocket:0,rail:0};
  let elapsed=0,running=false;
  function rack(shoot=false) {
    elapsed=0;
    running=shoot;
    let k=0;
    for(const b of balls){b.vx=b.vz=0;b.sunk=false;}
    Object.assign(balls[k++],{x:-1.18,z:-.009,vx:shoot ? 6.9:0});
    for(let i=0;i<5;i++) for(let j=0;j<=i;j++)
      Object.assign(balls[k++],{x:.469+i*.0823,z:(j-i/2)*.0951});
  }
  rack();
  function strike(angle:number,speed:number){
    if(running || !(speed>0) || !Number.isFinite(speed+angle))return;
    elapsed=0;
    running=true;
    sound.stroke++;
    balls[0].vx=speed*Math.cos(angle);
    balls[0].vz=speed*Math.sin(angle);
  }
  function replaceCue(){
    // Start at the head spot and find clear baize, never respawn in another ball.
    for(let i=0;i<16;i++){
      const x=-1.18+(i%8)*.305,z=i<8 ? 0:.31;
      if(balls.some(b=>!b.sunk && Math.hypot(x-b.x,z-b.z)<.115))continue;
      Object.assign(balls[0],{x,z,sunk:false,vx:0,vz:0});
      return;
    }
  }
  const tick=1/240;
  function step() {
    let moving=false;
    for(let i=0;i<balls.length;i++){
      const a=balls[i];
      if(a.sunk)continue;
      a.x+=a.vx*tick;a.z+=a.vz*tick;
      const dx=Math.min(Math.abs(a.x),Math.abs(Math.abs(a.x)-1.637));
      if(Math.hypot(dx,.883-Math.abs(a.z))<.094){
        a.sunk=true;
        a.vx=a.vz=0;
        sound.pocket++;
        continue;
      }
      for(const axis of ["x","z"] as const)if(Math.abs(a[axis])>limits[axis]){
        const v=axis==="x" ? "vx":"vz";
        if(a[axis]*a[v]>0){
          if(Math.abs(a[v])>.29)sound.rail++;
          a[v]*=-.809;
        }
        a[axis]=Math.sign(a[axis])*limits[axis];
      }
      const speed=Math.hypot(a.vx,a.vz);
      if(speed>0){
        const drag=Math.max(0,1-(.277+.17*speed)*tick/speed);
        a.vx*=drag;a.vz*=drag;moving=true;
      }
      for(let j=0;j<i;j++){
        const b=balls[j];
        if(b.sunk)continue;
        const u=a.x-b.x,v=a.z-b.z,d2=u*u+v*v;
        if(d2>=(2*ballRadius)**2 || !d2)continue;
        const r=Math.sqrt(d2),nx=u/r,nz=v/r,overlap=ballRadius-r/2;
        a.x+=nx*overlap;b.x-=nx*overlap;
        a.z+=nz*overlap;b.z-=nz*overlap;
        const impulse=.977*((b.vx-a.vx)*nx+(b.vz-a.vz)*nz);
        if(impulse<=0)continue;
        if(impulse>.177)sound.collision++;
        a.vx+=nx*impulse;b.vx-=nx*impulse;
        a.vz+=nz*impulse;b.vz-=nz*impulse;
      }
    }
    running=moving;
  }
  function advance(time:number) {
    if(!running)return false;
    const before=elapsed;
    while(running && elapsed+tick<=time && elapsed<20){
      step();elapsed+=tick;
    }
    if(elapsed>=20)running=false;
    if(!running && balls[0].sunk)replaceCue();
    return before!==elapsed;
  }
  return {balls,rack,advance,strike,sound,get running(){return running;}};
}
