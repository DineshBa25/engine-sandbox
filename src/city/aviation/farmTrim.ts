import * as T from "three";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {farmFinishes,flagstone} from "./farmFinishes";
import {surface} from "./bayPavement";
import {porchLights} from "./porchLights";
import {basket,porchPot,potWall,stairPot} from "./porchPots";
import {frontGables} from "./farmGables";
import {downstairs,fieldRise,homesteads,porchSteps,frontFence,frontPier} from "./farmGround";
import {lightPost,picket} from "./gardenGate";
import {kitchenYard} from "./kitchenYard";
import {pathStones} from "./kitchenWalk";
import {hasWalk,roseWalk} from "./roseWalk";
import type {FarmDetail} from "./farmDetail";

type V=[number,number,number];
const trim="#fff0d6",shade="#b3a890",iron="#293636",glass="#426787";

// The last course meets the apple stand apron. Keep the same 2.024 m
// envelope and vary the joints inside two runs of kiln-fired edging.
function frontWalk(b:ReturnType<typeof model>){
  const joints=[[-.22,.37],[.098],[-.371,.28],[-.104],[-.55,.155]];
  const clay=["#955a3d","#a56442","#b47651","#925439","#b16a48"];
  b.box("#564938",[0,-.066,-11.415],2.043,.089,6.254);
  for(let i=0;i<11;i++){
    const z=-8.57-.569*i;
    const course=[-.834,...joints[i%joints.length],.834];
    for(let j=1;j<course.length;j++){
      const l=course[j-1],r=course[j];
      flagstone(b,(l+r)/2,z,r-l-.015,.551,(i*7+j*3+Math.floor(i/4))%4);
    }
    for(const s of [-1,1])for(const half of [-1,1]){
      const index=(i*7+half+s*2+5)%clay.length;
      flagstone(b,s*.93,z+half*.14225,.164,.27,clay[index]);
    }
  }
}

// A single near model is shared by the eight homesteads. All offsets are
// measured from the main block, with negative local Z toward the road.
export function farmTrim(root:T.Group,light:Lighting,detail?:FarmDetail){
  const b=model();
  const block=(tone:string,x:number,y:number,z:number,l:number,h:number,w:number)=>
    b.box(tone,[x,y,z],l,h,w);
  frontGables(b);
  for(const i of [-1,1]){
    const x=3.61*i;
    porchPot(b,i*1.83,-8.14,stairPot);
    // Two projecting dormers with a small double sash and sill.
    block(trim,x,7.36,-3.115,2.04,1.74,2.51);
    block(iron,x,7.46,-4.392,1.29,1.37,.103);
    block(glass,x,7.46,-4.453,1.12,1.18,.056);
    block(trim,x,7.46,-4.487,.066,1.29,.051);
    block(trim,x,7.46,-4.487,1.21,.064,.051);
    block(trim,x,6.766,-4.483,1.53,.12,.32);
    for(const offset of [-.91,.91])block(shade,x+offset,7.36,-4.39,.061,1.44,.091);
    for(const z of [-4.93,4.93]){
      block(iron,i*7.25,3.09,z,.1,6.23,.11);
      block(shade,i*7.25,.32,z,.14,.41,.14);
    }
    for(const x of [2.72*i,5.3*i]){
      block("#694331",x,3.827,-5.118,1.56,.21,.49);
      block("#af7951",x,3.915,-5.27,1.65,.087,.28);
      const hook:V=[x,3.054,-7.22];
      b.addOwned(potWall(basket),"#9a4a2c",[x,basket.center,-7.24]);
      b.addOwned(new T.CylinderGeometry(.236,.23,.024,18),"#392921",[x,2.15,-7.24]);
      b.addOwned(new T.CylinderGeometry(.157,.133,.028,18),"#79351e",[x,1.929,-7.24]);
      porchPot(b,x,-7.24,basket);
      block(iron,x,2.981,-7.215,.049,.32,.053);
      for(const side of [-1,1]){
        b.span(iron,hook,[x+.25*side,2.14,-7.24],.013);
        block(iron,x+.59*side,3.716,-5.08,.07,.21,.37);
      }
    }
    const {bays}=frontFence(i);
    for(let k=0;k<=bays;k++){
      const x=i*(frontPier.offset+k*2.85);
      if(k===0)lightPost(b,i);
      else{
        block(trim,x,1.231,frontPier.z,.343,.108,.345);
        b.addOwned(new T.ConeGeometry(.234,.121,4).rotateY(.785),trim,[x,1.34,frontPier.z]);
      }
      if(k<bays)for(let j=1;j<8;j++)picket(b,x+i*j*.356);
    }
  }
  for(const x of [-5.3,-2.72,0,2.72,5.3]){
    for(const h of [1.96,4.83]){
      if(!x && h<3)continue;
      block(trim,x,h+.945,-4.95,1.57,.11,.24);
      block(shade,x,h-.928,-4.95,1.48,.109,.31);
      for(const s of [-1,1]){
        block(trim,x,h+s*.398,-4.97,1.13,.037,.057);
        block("#a09679",x+.878*s,h-.73,-4.928,.308,.067,.038);
        block("#9c9d87",x+.878*s,h+.73,-4.928,.308,.067,.038);
      }
    }
  }
  for(const x of [-6.72,-3.95,-1.35,1.35,3.95,6.72]){
    block(trim,x,1.016,-7.06,.426,.108,.44);
    block(trim,x,2.942,-7.06,.454,.126,.45);
    block(shade,x,2.828,-7.06,.323,.082,.323);
    for(const k of [-1,1])if(Math.abs(x+k*.67)<6.95)
      b.span(trim,[x,2.396,-7.06],[x+k*.632,3.011,-7.06],.101);
  }
  porchLights(b);
  kitchenYard(b);
  // Real laps around the door, above the board siding. Leave the clear
  // opening and the swept volume of the inward-swinging door intact.
  for(const side of [-1,1]){
    block(shade,.867*side,1.796,-5.006,.043,2.318,.055);
    block(trim,.858*side,1.792,-5.029,.026,2.309,.028);
    block(trim,.754*side,1.797,-5.009,.025,2.308,.026);
    block(trim,.79*side,.799,-5.013,.203,.305,.08);
  }
  block(shade,0,2.965,-5.014,1.844,.037,.066);
  block(trim,0,3.123,-5.012,1.921,.073,.174);
  // The walking surface is at 640 mm. The dark substrate shows only
  // through the open joints of the fourteen full-width deck boards.
  const plank=2.5/14;
  const {edge,rise,run,half,count}=porchSteps;
  for(let i=0;i<14;i++)block(i%3 ? "#c18b54":"#a87141",0,downstairs-.027,-edge+(i+.5)*plank,13.86,.054,plank-.007);
  for(let i=0;i<count;i++){
    const y=downstairs-(i+1)*rise,z=-edge-(i+.5)*run;
    block("#76614b",0,y-.038,z,2*half-.012,.02,run-.009);
    const cut=i%2 ? .59:.407;
    for(const side of [-1,1]){
      block("#baa586",side*(half+cut)*.5,y-.014,z,half-cut-.006,.028,run);
    }
    block("#c2ae92",0,y-.014,z,2*cut-.006,.028,run);
    block("#786952",0,y-.054,z-run/2,2*half-.042,.012,.012);
  }
  // Landing posts and stair rails share the existing side barriers.
  // The full flight and the swinging door stay clear between them.
  const foot=edge+count*run;
  for(const side of [-1,1]){
    const x=1.35*side;
    block(trim,x,.568,-foot,.154,1.126,.154);
    block(shade,x,.113,-foot,.188,.234,.188);
    block(trim,x,.241,-foot,.195,.041,.195);
    block(shade,x,1.116,-foot,.19,.043,.19);
    block(trim,x,1.161,-foot,.224,.054,.224);
    b.addOwned(new T.ConeGeometry(.151,.075,4).rotateY(Math.PI/4),trim,[x,1.224,-foot]);
    const rail=(z:number)=>1.036+(foot-z)*rise/run;
    const start=edge-.128;
    for(const [tone,y,w] of [[shade,-.792,.063],[trim,-.049,.076],["#754027",.011,.099],["#bd8755",.049,.058]] as const)
      b.span(tone,[x,rail(start)+y,-start],[x,rail(foot-.062)+y,-foot+.062],w);
    for(let j=1;j<=7;j++){
      const z=start+j*(foot-start)/8;
      block(trim,x,rail(z)-.42,-z,.05,.718,.05);
    }
    // Fill the gaps between the original widely spaced pickets.
    for(let k=-1;k<=31;k++){
      const u=1.65+k*.47/3;
      if(k%3 && Math.abs(u-3.95)>.14)block(trim,u*side,1.12,-7.08,.063,.64,.069);
    }
    for(const [left,right] of [[1.445,3.855],[4.045,6.625]]){
      const mid=(left+right)*.5*side;
      block("#754027",mid,1.544,-7.08,right-left,.055,.185);
      block("#bd8755",mid,1.575,-7.08,right-left,.015,.159);
    }
  }
  // Brass threshold and a coir mat outside the door arc.
  block("#ab8049",0,.647,-4.926,1.391,.019,.289);
  for(const i of [-1,0,1])block("#e1b680",0,.659,-4.96+i*.032,1.368,.007,.009);
  block("#463429",0,.65,-5.518,1.414,.021,.739);
  block("#bc8b53",0,.664,-5.518,1.38,.011,.7);
  for(const a of [2.34,4.46]){
    block("#693824",a,1.286,-5.666,.102,.49,.113);
    block("#aa6631",a,1.527,-5.475,.144,.096,.79);
  }
  frontWalk(b);
  // Split rails at the headland, leaving a clear truck entrance.
  for(const sign of [-1,1]){
    const x=(d:number)=>-23+sign*d;
    for(let j=0;j<14;j++){
      const d=4.55+3*j;
      block("#79583d",x(d),.48,-57.43,.184,1.228,.184);
      if(j<13)for(const h of [.38,.89])block("#a68a61",x(d+1.5),h,-57.43,3.04,.116,.114);
    }
  }
  // Roadside mailbox. Both rolled edges and the carrier flag can be
  // seen from the porch. The hinge and pull face the visitor drive.
  const brass="#d7a756",enamel="#4e7673";
  block("#77492c",-1.97,.232,-12.636,.14,1.56,.15);
  block("#9d6941",-1.97,.991,-12.63,.181,.083,.652);
  b.span("#93623c",[-1.97,.694,-12.663],[-1.97,.986,-12.89],.08);
  block(iron,-1.97,1.041,-12.626,.448,.033,.612);
  block("#30545b",-1.97,1.183,-12.626,.421,.27,.591);
  b.addOwned(new T.CylinderGeometry(.216,.216,.59,12,1,false,-Math.PI/2,Math.PI).rotateX(-Math.PI/2),
    "#375e63",[-1.97,1.299,-12.626]);
  for(const s of [-1,1]){
    const end=-12.626+.292*s;
    b.addOwned(new T.TorusGeometry(.216,.013,4,14,Math.PI),enamel,[-1.97,1.299,end]);
    for(const k of [-1,1])block(enamel,-1.97+k*.216,1.179,end,.026,.25,.026);
    b.addOwned(new T.CylinderGeometry(.039,.039,.044,10).rotateZ(Math.PI/2),
      brass,[-1.97+s*.232,1.194,-12.746]);
  }
  b.addOwned(new T.CylinderGeometry(.025,.025,.271,8).rotateZ(Math.PI/2),brass,[-1.97,1.071,-12.941]);
  block(iron,-1.97,1.42,-12.939,.069,.115,.036);
  block(brass,-1.97,1.446,-12.968,.158,.03,.057);
  // Enamel stamp on the closed end facing the garden.
  block("#ebd7ab",-1.97,1.348,-12.319,.197,.125,.011);
  for(const s of [-1,1])b.span(iron,[-1.97+s*.094,1.406,-12.311],[-1.97,1.335,-12.311],.009);
  block("#c03c1a",-1.736,1.415,-12.746,.044,.487,.048);
  block("#ee5f37",-1.732,1.635,-12.685,.053,.12,.176);
  const start=b.vertices;
  pathStones(b);
  const end=b.vertices,meadowCount=b.drawCount;
  roseWalk(b);
  const template=surface(new T.Group(),b),items:T.Mesh[]=[];
  farmFinishes(template,light,"fixed");
  for(const h of homesteads){
    const {x,z,side,level}=h;
    let geometry=template.geometry;
    // Only Orchard backs onto a rising field. Conform the flags and
    // lanterns to the same triangles as the walker, leaving the house
    // level. Share the static attributes and keep a single draw.
    if(!hasWalk(h)){
      const positions=geometry.getAttribute("position").clone();
      const meadow=geometry.index!.array.slice(0,meadowCount);
      geometry=new T.BufferGeometry().setIndex(new T.BufferAttribute(meadow,1));
      for(const [name,data] of Object.entries(template.geometry.attributes))
        geometry.setAttribute(name,name==="position" ? positions:data);
      for(let i=start;i<end;i++){
        const ground=fieldRise(x+positions.getX(i),z+positions.getZ(i)*side);
        positions.setY(i,positions.getY(i)+ground-level);
      }
    }
    const item=new T.Mesh(geometry,template.material);
    item.name="South Inlet / porch and dormers";
    item.position.set(x,level,z);
    item.scale.z=side;
    item.receiveShadow=true;
    detail?.(item,item,0,h===homesteads[0] ? 0:"shared");
    items.push(item);root.add(item);
  }
  return (x:number,z:number)=>{
    for(const m of items)m.visible=(x-m.position.x)**2+(z-m.position.z)**2<560**2;
  };
}
