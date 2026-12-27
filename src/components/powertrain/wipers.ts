import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { samples } from "./bodyGeometry";
import { rainGlass } from "./rainGlass";
import { wiperMotor } from "../../city/weather/wiperMotor";

const pivots=[.69,-.025];
const names=["DriverWiper","PassengerWiper"];
const frames=12, period=1.45;
const arc={base:.027,start:.032,swing:1.55,inner:.054,outer:.692};

// Use the glass's own grid as a chart for the rubber, articulated arms and
// droplet shader. Neither the truck nor the liftback has a planar windshield.
export function windshield(pane:T.Mesh,cols:number,detail:T.Group,rubber:T.Material,scale=1) {
  pane.name="Windshield";
  const glass=pane.geometry.getAttribute("position");
  const rows=glass.count/cols;
  const uv=new T.BufferAttribute(new Float32Array(glass.count*2),2);
  for(let i=0;i<glass.count;i++) uv.setXY(i,i%cols/(cols-1),Math.floor(i/cols)/(rows-1));
  pane.geometry.setAttribute("uv",uv);

  function at(z:number,h:number,offset:number) {
    const u=(z/1.6+.5)*(cols-1), v=h/.84*(rows-1);
    const i=Math.floor(u), j=Math.floor(v), k=i+j*cols;
    const read=(n:number)=>new T.Vector3().fromBufferAttribute(glass,n);
    const a=read(k), across=read(k+1).sub(a), up=read(k+cols).sub(a);
    const normal=new T.Vector3().crossVectors(across,up).normalize();
    const s=u-i,t=v-j;
    // The triangles share the diagonal running from k to k+cols+1.
    return a.multiplyScalar(1-Math.min(s,t)).addScaledVector(read(k+cols+1),Math.min(s,t))
      .addScaledVector(across,Math.max(0,s-t)).addScaledVector(up,Math.max(0,t-s))
      .addScaledVector(normal,offset*scale);
  }

  function shape(pivot:number,fraction:number) {
    const angle=arc.start+fraction*arc.swing;
    const x=Math.cos(angle),y=Math.sin(angle);
    function tube(arm:boolean) {
      const points=samples(arm ? 0:arc.inner,arm ? .379:arc.outer,arm ? 9:19,r=>{
        const lift=arm ? .009+.012*Math.sin(Math.PI*r/.53):.007;
        return at(pivot-r*x,arc.base+r*y,lift);
      });
      return new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length-1,(arm ? .007:.005)*scale,6);
    }
    return mergeGeometries([tube(false),tube(true)]);
  }
  for(const [i,pivot] of pivots.entries()) {
    const geo=shape(pivot,0);
    const targets=samples(1,frames,frames-1,k=>shape(pivot,k/frames));
    for(const attr of ["position","normal"] as const)
      geo.morphAttributes[attr]=targets.map(g=>g.attributes[attr] as T.BufferAttribute);
    const blade=new T.Mesh(geo,rubber);
    blade.name=names[i];
    detail.add(blade);
  }
}

// A full outward and return stroke; the same absolute shape keys are used
// by the standalone GLB and the weather controller in the live scene.
export function wiperClip() {
  const times:number[]=[], values:number[]=[];
  for(let k=0;k<=frames*2;k++) {
    const index=frames-Math.abs(k-frames);
    const phase=Math.acos(1-2*index/frames)/(2*Math.PI);
    times.push(period*(k<=frames ? phase:1-phase));
    for(let i=1;i<=frames;i++) values.push(Number(i===index));
  }
  return new T.AnimationClip("Wipers",period,names.map(name=>
    new T.NumberKeyframeTrack(name+".morphTargetInfluences",times,values)));
}

export function automaticWipers(root:T.Object3D,truck=false) {
  const pane=root.getObjectByName("Windshield") as T.Mesh | undefined;
  if(!pane) return;
  const blades=names.map(name=>(root.getObjectByName(name) as T.Mesh).morphTargetInfluences!);
  const beads=rainGlass(pane.material as T.MeshStandardMaterial,pivots,arc);
  const motor=wiperMotor(truck);
  function update(rain:number,time:number,dt:number,occupied:boolean,remote?:number,speed=0) {
    motor.update(rain,dt,occupied,remote,speed);
    const {phase,water,rest}=motor.motion;
    const amount=.5*(1-Math.cos(phase*2*Math.PI))*frames;
    for(const weights of blades) {
      for(let i=0;i<frames;i++) weights[i]=Math.max(0,1-Math.abs(i+1-amount));
    }
    beads(water,time,rest<1 ? phase:-1,rest);
  }
  return {update,motion:motor.motion,get phase(){return motor.motion.phase;}};
}
