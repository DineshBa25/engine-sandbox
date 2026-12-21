import * as T from "three";
import {model} from "../../harbor/model";
import {ring,turn} from "../../highlands/interiors/decor";
import {type Kit,ivory} from "../kit";
import {lights} from "./hall";
import {lanes,head,rail} from "./plan";
import {game} from "./game";
import type {LaneSounds} from "./sound";

function pinTable(k:Kit){
  const b=model();
  turn(b,ivory,[0,0,0],[[.059,0],[.087,.066],[.101,.152],[.096,.196],[.054,.296],
    [.042,.352],[.059,.399],[.062,.433],[.044,.479],[0,.496]],14);
  for(const y of [.307,.353])ring(b,"#b91a29",[0,y,0],y<.34 ? .053:.043,.014);
  const pins=new T.InstancedMesh(b.finish(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),30);
  pins.name="Rialto / Pins";
  pins.frustumCulled=false;
  pins.instanceMatrix.setUsage(T.DynamicDrawUsage);
  k.root.add(pins);
  const dummy=new T.Object3D();
  return (i:number,x:number,z:number,tilt:number,fall:number,hidden:boolean)=>{
    dummy.position.set(x,.175+.085*fall,z);
    dummy.rotation.set(0,tilt,-1.559*fall,"YXZ");
    dummy.scale.setScalar(hidden ? 0:1);
    dummy.updateMatrix();
    pins.setMatrixAt(i,dummy.matrix);
    pins.instanceMatrix.needsUpdate=true;
  };
}

function arm(k:Kit,z:number,index:number,sound:LaneSounds){
  const tint=lights[index],b=model();
  b.box("#202036",[0,0,0],.13,.16,2.28);
  b.box(tint,[-.072,.01,0],.038,.062,2.217);
  for(const s of [-1,1])b.box("#24232d",[0,.611,s*1.035],.066,1.247,.089);
  const sweep=new T.Mesh(b.finish(),new T.MeshBasicMaterial({vertexColors:true}));
  k.root.add(sweep);
  const orb=model();
  orb.add(new T.SphereGeometry(.128,20,12),tint,[0,0,0]);
  orb.add(new T.TorusGeometry(.126,.006,5,24).rotateX(.693),ivory,[0,0,0]);
  const ball=new T.Mesh(orb.finish(),new T.MeshStandardMaterial({vertexColors:true,emissive:tint,emissiveIntensity:.34,roughness:.19}));
  ball.name="Rialto / Ball "+(index+1);
  k.root.add(ball);
  const beam=model();
  for(let j=0;j<20;j++)beam.box(j<5 ? "#fff2c3":tint,[.254+.373*j,0,0],.189,.006,.029);
  beam.faces(ivory,[[7.49,0,0],[7.071,0,.103],[7.071,0,-.103]]);
  const guide=new T.Mesh(beam.finish(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  guide.name="Rialto / Aim "+(index+1);
  guide.position.set(rail,.183,z);
  k.root.add(guide);
  const state=game(index);
  const titles=Array.from({length:3},(_,j)=>Array.from({length:3},(_,i)=>({
    title:"RACK "+(j+1)+"    /    BALL "+(i+1),line:"ROLL WHEN THE ARROW LINES UP",tone:tint
  }))).flat();
  const set=k.board(11.689,2.261,z,2.673,.648,-Math.PI/2,
    [...titles,{title:"GAME OVER",line:"PLAY AGAIN?",tone:tint}]);
  const display=k.board(11.688,1.73,z,1.682,.421,-Math.PI/2,
    Array.from({length:46},(_,n)=>({title:String(n).padStart(2,"0")+"  PTS",line:"",tone:tint})));
  let fallen=0;
  let previous=state.phase;
  function update(dt:number,put:ReturnType<typeof pinTable>){
    state.advance(dt);
    const {sweep:cycle,phase,rack,bowl,roll,round,score}=state;
    const push=T.MathUtils.smoothstep(cycle,.272,.719);
    sweep.position.set(12.219+2.124*push,1.596-1.292*(T.MathUtils.smoothstep(cycle,0,.247)-T.MathUtils.smoothstep(cycle,.684,1)),z);
    guide.visible=phase==="aim";
    guide.rotation.y=-Math.atan2(state.target(),head-rail);
    ball.visible=guide.visible || phase==="rolling" && bowl.x<14.423;
    ball.position.set(guide.visible ? rail:bowl.x,Math.abs(bowl.z)>.902 && !guide.visible ? .249:.304,z+(guide.visible ? 0:bowl.z));
    ball.rotation.z=-bowl.x/.128;
    let count=0;
    for(const [j,p] of rack.entries()){
      if(p.down)count++;
      const x=p.down ? Math.max(sweep.position.x+.146,p.x):p.x;
      put(index*10+j,x,z+p.z,p.tilt,Math.min(1,p.down*4.79),p.cleared || x>14.35);
    }
    if(phase==="rolling" && previous!=="rolling")sound.launch++;
    if(phase==="sweep" && previous==="rolling"){
      sound.sweep++;
      if(count===10 && roll===1)sound.strike++;
    }
    sound.hits+=Math.max(0,count-fallen);
    fallen=count;
    previous=phase;
    set(phase==="finished" ? 9:(round-1)*3+roll-1);
    display(score);
  }
  return {update,service:state.service};
}

export function machines(k:Kit){
  const pins=pinTable(k);
  const sound:LaneSounds={launch:0,hits:0,sweep:0,strike:0};
  const games=lanes.map((z,i)=>arm(k,z,i,sound));
  return {games,sound,update(dt:number){for(const g of games)g.update(dt,pins);}};
}
