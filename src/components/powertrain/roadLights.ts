import * as T from "three";

export type Signal="left"|"right"|"hazards";

export function indicatorState() {
  let elapsed=0, turned=false;
  const state={mode:null as Signal|null, left:false, right:false, phase:0, select, tick};
  function select(mode:Signal|null) {
    state.mode=mode===state.mode ? null:mode;
    elapsed=0;
    turned=false;
    tick(0,0);
  }
  function tick(dt:number,steer:number) {
    const direction=state.mode==="left" ? 1:state.mode==="right" ? -1:0;
    if (direction && steer*direction>.17) turned=true;
    if (turned && steer*direction<.045) {
      state.mode=null;
      turned=false;
    }
    elapsed=(elapsed+dt)%.72;
    state.left=!!state.mode && direction>=0 && elapsed<.38;
    state.right=!!state.mode && direction<=0 && elapsed<.38;
    state.phase=state.left || state.right ? Math.min(3,1+Math.floor(elapsed/.085)):0;
  }
  return state;
}

export type Indicators=ReturnType<typeof indicatorState>;

export function lampFinishes() {
  const lamp=(color:number,emissive:number)=>new T.MeshStandardMaterial({
    color,emissive,emissiveIntensity:0,side:T.DoubleSide,metalness:.28,roughness:.24
  });
  const leftSignal=lamp(0x90410f,0xff6700);
  const rightSignal=leftSignal.clone();
  const reverseLamp=lamp(0x69707b,0xf0f9ff);
  return {leftSignal,rightSignal,reverseLamp};
}

export function updateLights(m:ReturnType<typeof lampFinishes>,indicators:Pick<Indicators,"left"|"right">,reverse:boolean) {
  m.leftSignal.emissiveIntensity=indicators.left ? 3.4:0;
  m.rightSignal.emissiveIntensity=indicators.right ? 3.4:0;
  m.reverseLamp.emissiveIntensity=reverse ? 2.5:0;
}

// Each model batches the left and right optics by finish. Recover their
// sides before the player rig is transformed, without splitting draw calls.
export function optics(root:T.Group) {
  const lamps:Array<{name:string; color:T.BufferAttribute; side:Float32Array}>=[];
  const point=new T.Vector3();
  root.updateMatrixWorld(true);
  root.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh)) return;
    // The door frames and hood returns are single skins. Match the two-sided
    // export and traffic batches so they are also visible from the seat.
    mesh.material.side=T.DoubleSide;
    const name=mesh.material.name;
    if(!["brake","signal","sequential"].includes(name)) return;
    const positions=mesh.geometry.getAttribute("position");
    const side=new Float32Array(positions.count);
    for(let i=0;i<positions.count;i++) {
      side[i]=point.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld).z;
    }
    const color=new T.BufferAttribute(new Float32Array(3*side.length),3);
    mesh.geometry.setAttribute("color",color);
    mesh.material=new T.MeshBasicMaterial({name,side:T.DoubleSide,vertexColors:true,toneMapped:false});
    lamps.push({name,color,side});
  });
  let last=-1;
  return (brake:boolean,left:boolean,right:boolean,phase:number)=>{
    const key=Number(brake)+2*Number(left)+4*Number(right)+8*phase;
    if(key===last) return;
    last=key;
    for(const {name,color,side} of lamps) {
      for(let i=0;i<side.length;i++) {
        const on=side[i]>0 ? left:right;
        const zone=Math.abs(side[i])<.44 ? 1:Math.abs(side[i])<.577 ? 2:3;
        if(name==="signal") color.setXYZ(i,on ? 2:.21,on ? .54:.043,.005);
        else if(name==="sequential" && on && phase>=zone) color.setXYZ(i,2,.16,.005);
        else color.setXYZ(i,brake ? 2:.32,brake ? .033:.003,brake ? .015:.007);
      }
      color.needsUpdate=true;
    }
  };
}
