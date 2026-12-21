import * as T from "three";
import {model} from "../../harbor/model";
import {ring,turn} from "../../highlands/interiors/decor";
import {gold,ivory,type Kit} from "../kit";
import {plinth as x} from "./plan";

const orbits=[
  [.227,.026,"#e3ba99"],[.328,.043,"#ffc76d"],[.462,.049,"#479cea"],
  [.568,.038,"#e5572a"],[.748,.091,"#efb070"],[.987,.078,"#e6c695"],
] as const;
const brass="#ecc174",walnut="#723824",ebony="#122234";
const tau=Math.PI*2;

export function orrery({b,lit,root,sign}:Kit){
  turn(b,walnut,[x,0,0],[[.86,.01],[.864,.138],[.78,.204],[.63,.295],[.537,.81],
    [.672,.923],[1.029,1.024],[1.033,1.157],[0,1.157]],48);
  for(const [h,r,t] of [[.13,.851,.022],[.238,.732,.034],[.807,.541,.043],
    [.917,.684,.021],[1.051,1.032,.021],[1.139,1.033,.026]])ring(b,brass,[x,h,0],r,t);
  turn(b,ebony,[x,0,0],[[1.004,1.154],[.997,1.181],[0,1.181]],64);
  for(let i=0;i<120;i++){
    const a=tau*i/120,c=Math.cos(a),s=Math.sin(a);
    const r=i%5===0 ? .911:.953;
    b.span(brass,[x+c*r,1.184,s*r],[x+c*.978,1.184,s*.978],i%5===0 ? .013:.006);
    if(i%4===0)b.span(gold,[x+c*.631,.295,s*.631],[x+c*.541,.8,s*.541],.022);
  }
  sign(x-1.069,1.061,0,.758,.162,-Math.PI/2,"SOLAR   /   VI","",brass);
  turn(b,gold,[x,0,0],[[.166,1.184],[.117,1.225],[.064,1.264],[.064,1.597],[0,1.597]],32);
  lit.add(new T.SphereGeometry(.139,32,16),"#ffbe50",[x,1.697,0]);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    lit.add(new T.TorusGeometry(.141,.003,5,32,Math.PI).rotateZ(Math.PI/2).rotateY(a),ivory,[x,1.697,0]);
  }
  for(const angle of [-.57,.57])
    b.add(new T.TorusGeometry(.169,.006,6,48).rotateY(angle).rotateX(.42),brass,[x,1.697,0]);

  const planets=orbits.map(([r,size,tint],i)=>{
    turn(b,gold,[x,0,0],[[r-.003,1.184],[r+.003,1.184]],80);
    const m=model(),h=1.527-.047*i;
    m.span(brass,[.035,h,0],[r,h,0],.014);
    m.span(gold,[r,h,0],[r,1.676,0],.015);
    turn(m,brass,[0,h,0],[[.072,-.018],[.079,-.013],[.079,.013],[.072,.018]],18);
    m.add(new T.SphereGeometry(size,24,15),tint,[r,1.692,0]);
    if(i===2){
      m.add(new T.SphereGeometry(.017,12,9),"#bdbbb2",[r,1.723,.104]);
      m.span(brass,[r,1.692,.039],[r,1.723,.104],.005);
      for(const z of [-1,1])m.add(new T.IcosahedronGeometry(.029,1),"#66aa68",[r+.014,1.703,z*.019]);
    }
    if(i===4)for(const v of [-.47,-.27,.21,.4])ring(m,v<0 ? "#a75134":ivory,[r,1.692+v*size,0],size*Math.sqrt(1-v*v),.005);
    if(i===5) m.add(new T.RingGeometry(.09,.134,32).rotateX(1.16),ivory,[r,1.692,0]);
    const spin=new T.Mesh(m.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.354,
      side:T.DoubleSide,emissive:"#2b170a"}));
    spin.name="Aurora / Orbit "+(i+1);
    spin.position.x=x;
    root.add(spin);
    return spin;
  });
  return (time:number)=>planets.forEach((planet,i)=>planet.rotation.y=i*2.42+time*1.13/Math.pow(i+1,1.35));
}
