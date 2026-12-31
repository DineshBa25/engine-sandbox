import * as T from "three";
import {seeded,type obstacles,type Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {Batch} from "./bayPavement";
import {fieldRise,hayIsland as island,oakBench as bench} from "./farmGround";
import {sprays} from "./foliage";
import type {FarmDetail} from "./farmDetail";

const {x,z}=island;
const grade=(u:number,v:number)=>fieldRise(u,v)-.09;
const floor=grade(x,z);
const seat=grade(bench.x,bench.z)+.465;

export function oakSeat(p:Pose):Encounter|undefined{
  if(Math.abs(p.x-bench.x)>1.28 || p.z<bench.z || p.z>bench.z+1.86 || Math.abs(p.height-seat)>.72)return;
  const name="Orchard Farm";
  return {...bench,name,line:"Hay ridge",action:"Sit under oak",reply:"",
    place:{name,stool:bench,picnic:true,heading:-1.33,pitch:-.067,
      cup:{x:bench.x+.94,y:seat+.217,z:bench.z}}};
}

// An open-grown Garry oak. A short bole forks into crooked spreading
// limbs. Use the same outer sprays for dappled shade on the sloping turf.
function oakForm(){
  const point=(a:number,r:number,y:number)=>new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
  const rand=seeded(68428);
  const limbs:{a:T.Vector3;b:T.Vector3;r:number;tip:number}[]=[];
  const tips:{pos:T.Vector3;size:number;angle:number}[]=[];
  const stem=(a:T.Vector3,b:T.Vector3,r:number,tip:number)=>limbs.push({a,b,r,tip});
  const fork=new T.Vector3(-.11,2.64,.18);
  for(let i=0;i<11;i++){
    const angle=2.4*i,reach=1.55+rand()*.76;
    const end=point(angle+.14,reach,0);
    end.y=grade(x+end.x,z+end.z)-floor-.09;
    stem(point(angle,.32,.4+rand()*.42),end,.25,.042);
  }
  // Spread the lower tiers over the grass. Shorter upright leaders
  // complete the crown and keep the view open from the seat.
  for(let i=0;i<13;i++){
    const a=2.4*i+.22*rand(),level=i/12;
    const reach=5.41+rand()*.83-4.4*level**3;
    const bend=point(a-.23,.94+rand()*.55,3.33+level*2.54);
    const elbow=point(a+.14,reach*.57,3.82+.48*rand()+3.94*level);
    const end=point(a,reach,4.53+rand()+5.86*level);
    const collar=fork.clone().lerp(bend,.38);
    collar.y+=.31;
    stem(fork,collar,.294-.12*level,.244);
    stem(collar,bend,.249,.183);
    stem(bend,elbow,.206,.126);
    stem(elbow,end,.136,.048);
    for(const side of [-1,0,1]){
      const pos=side ? point(a+.41*side,reach*(.72+.21*rand()),end.y-.47+1.8*rand()):end;
      if(side){
        const knuckle=point(a+.24*side,reach*.71,elbow.y+.73*rand());
        stem(elbow,knuckle,.112,.074);
        stem(knuckle,pos,.076,.028);
      }
      tips.push({pos,size:3.83+rand()*1.12,angle:a+side});
    }
  }
  return {limbs,tips};
}
const form=oakForm();
export const oakCrown=form.tips;

export function pastureOak(root:T.Group,leaves:T.Material,b:Batch,solids:ReturnType<typeof obstacles>,detail?:FarmDetail){
  const tree=sprays(new T.Color("#89735b")),rng=seeded(108475);
  // Boughs map each length onto the bark tile. The orchard's limb
  // helper expects unit-height trunks, while this tree uses metres.
  const foot=new T.Vector3(0,-.26,0),collar=new T.Vector3(0,.49,0);
  tree.bough(foot,collar,.81,.56,14);
  tree.bough(collar,new T.Vector3(-.11,2.88,.18),.58,.43,14);
  for(const {a,b,r,tip} of form.limbs)tree.bough(a,b,r,tip,r>.18 ? 9:6);
  for(const {pos:p,size:w,angle} of form.tips){
    const tint=p.y>8 ? "#fff8cf":"#cfdda6";
    tree.tuft(0,p.x,p.y-w*.29,p.z,w,w*.83,angle,tint,2);
    tree.card(0,p.x,p.y-.2,p.z,w,.34*w,angle+.83,tint,w*.83);
    for(let i=0;i<4;i++){
      // Keep the finer sprays on the outside of the crown. Preserve
      // the random sequence for the flowers below it.
      const a=i*1.57+angle,growth=rng();
      if(p.x*Math.cos(a)+p.z*Math.sin(a)<0)continue;
      tree.card(8,p.x+w*.39*Math.cos(a),p.y-w*.33,p.z+w*.39*Math.sin(a),
        w*.61,w*(.48+.23*growth),a+1.57,"#eff4bd",.61);
    }
  }
  solids.add(x,z,1.24,1.27,floor+4);
  for(let i=0;i<238;i++){
    const a=i*2.4,r=i%3 ? 1.24+.86*rng():4.84+1.85*rng();
    const u=r*Math.cos(a),v=r*Math.sin(a);
    if(v>1.34 && Math.abs(u+.54)<1.81)continue;
    const h=.21+.49*rng();
    tree.tuft(i%7 ? 4:5,u,grade(x+u,z+v)-floor-.05,v,.75+.66*rng(),h,a,"#e8efbf",2);
  }
  for(let i=0;i<82;i++){
    const a=i*2.4,r=2.27+rng()*3.68;
    const u=r*Math.cos(a),v=r*Math.sin(a);
    if(v>0 && Math.abs(u+.54)<2.07)continue;
    tree.tuft(i%4 ? 5:3,u,grade(x+u,z+v)-floor-.05,v,1.08,.45+.46*rng(),a,"#ffecd0",2);
  }
  const oak=new T.Mesh(tree.finish(),leaves);
  oak.name="Orchard Walk / pasture oak";
  oak.position.set(x,floor,z);
  oak.receiveShadow=true;
  root.add(oak);
  detail?.(oak,oak,.11,2);

  // The bench is level across the slope. Set each stone separately.
  const {x:u,z:v}=bench,oakWood="#945934",honey="#c18b54",iron="#384243";
  for(let i=0;i<5;i++){
    const wood=i%2 ? oakWood:honey;
    b.box(wood,[u,seat-.026,v+(i-2)*.114],2.21,.052,.105);
    b.box(wood,[u,seat+.118+.095*i,v-.287-.019*i],2.21,.084,.056);
  }
  for(const side of [-1,1]){
    const post=u+side*.92;
    for(const s of [-1,1]){
      const at=v+s*.211,foot=grade(post,at);
      b.box("#8c8170",[post,foot+.019,at],.21,.166,.218);
      b.box(iron,[post,(foot+seat+.222)/2,at],.066,seat+.092-foot,.072);
    }
    b.box(iron,[post,seat-.09,v],.088,.085,.613);
    b.span(iron,[post,seat-.13,v-.296],[post,seat+.544,v-.425],.076);
    b.box(honey,[post,seat+.187,v],.19,.06,.652);
    for(let i=0;i<5;i++)b.box("#594f3e",[post,seat+.118+.095*i,v-.256-.019*i],.023,.022,.011);
  }
  solids.add(u,v-.044,2.22,.77,seat+.56);
  return (u:number,v:number)=>{oak.visible=(x-u)**2+(z-v)**2<532**2;};
}
