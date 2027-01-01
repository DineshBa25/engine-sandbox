import * as T from "three";
import {seeded} from "../plan";
import {trailhead} from "../orchardEntry";
import {berryBay,windmill,fieldRise,gateOrchard,pickingTrees,pickingBoard,homesteads,orchardEntry,orchardLane,swales,yards,meadowGate as opening,rake,tractor,driveOrchard} from "./farmGround";
import type {Lighting} from "../lighting";
import {lightCrops} from "./yardLamps";
import {sprays} from "./foliage";
import {orchardEdges} from "./orchardEdges";
import {pasture,visitorMap,visitorTurn,packingHouse,frontFence,flowerGate,driveSurface} from "./farmGround";
import {meadowHedge,runs,rolls,shelterRow} from "./hayMeadow";
import {meadowUV,type MeadowTracks} from "./meadowTracks";
import {kitchenPlants} from "./kitchenYard";
import {roseBeds} from "./roseWalk";
import {cottageFlowers,drainRoots,groundCover,type FlowerGroup} from "./farmFlowers";
import {trainRoses} from "./orchardArbor";
import {wagonPlanting} from "./flowerWagon";
import {headlandTrack} from "./sunflowerPlot";
import {bins,tripods} from "./harvestLane";
import {cuts,cutStems} from "./cutFields";
import type {FarmDetail} from "./farmDetail";

// Draw the planting and its contact on the soil from the same roots.
// Continue the original random sequence for the vegetable rows beyond.
export function frontBeds(tuft:ReturnType<typeof sprays>["tuft"],rng=seeded(183618)){
  const flowers=(x:number,y:number,z:number,w:number,h:number,rose:boolean)=>{
    tuft(rose ? 3:5,x,y,z,w,h,rng()*3,"#fff0e8",3);
  };
  for(const sign of [-1,1]){
    for(let i=0;i<19;i++){
      // Underplant the hydrangeas. Even the leaning sides of the low
      // sprays start inside the raised bed, clear of the stair pots.
      const x=sign*(2.4+i*.23);
      const h=.52+rng()*.33;
      tuft(2,x,.034,-8.04+rng()*.21,.69+rng()*.19,h,rng()*3,"#87c4a8");
      flowers(x,.061,-8.106-rng()*.079,.391,.288+rng()*.19,i%6===1);
    }
    // Geraniums flank the stairs and trail out of the hanging baskets.
    flowers(sign*1.83,.51,-8.14,.99,.81,true);
    for(const box of [2.72,5.3]){
      for(let i=-2;i<3;i++){
        flowers(sign*box+i*.267,3.74,-5.2,.47,.39+i*i*.027,i%2===0);
      }
      flowers(sign*box,2.03,-7.26,.89,.59,true);
    }
    const {length,tree}=frontFence(sign);
    for(let i=0;i<109;i++){
      const x=(1.72+rng()*(length-.11))*sign,z=-12.13+(rng()-.5)*1.38;
      const h=rng()**2*.4+.24;
      tuft(i%5===0 ? 5:4,x,-.102,z,h*1.85,h,rng()*3,"#fdffdd",2);
    }
    for(let i=0;i<35;i++){
      const a=i*2.4,r=.65+rng()*.84;
      tuft(i%6 ? 2:5,tree+Math.sin(a)*r,-.12,-8.5+Math.cos(a)*r,1.2,.51+rng()*.58,a);
    }
    for(let i=0;i<32;i++)flowers(sign*(1.34+rng()*.29),-.08,-8.6-rng()*3.24,.46,.34+rng()*.28,i%8===2);
  }
}

function beds(){
  const rng=seeded(183618),brush=sprays();
  frontBeds(brush.tuft,rng);
  groundCover(brush.tuft);
  kitchenPlants(brush);
  // Kitchen garden. Separate cabbage heads, two rows of corn and a herb border.
  for(let j=0;j<5;j++){
    for(let i=0;i<15;i++){
      const y=j<2 ? .71:j===2 ? 1.18:.53;
      brush.tuft(j===2 ? 6:j<2 ? 2:4,10+j*1.46+rng()*.1,.16,-2+i*.719,.86,y+rng()*.17,i*2.43,j<2 ? "#bde8bb":"#e0ee93");
    }
  }
  // Orchard understory and a standing crop across the foreground from the porch.
  const grain=seeded(692103);
  for(const sign of [-1,1])for(let j=0;j<14;j++){
    for(let i=0;i<27;i++){
      const x=-23+sign*(4.61+i*1.467+.33*rng());
      const z=-55.52+j*1.018+.39*rng();
      const height=1.16+rng()*.21,angle=rng()*1.55;
      for(const d of [-1,1]){
        brush.tuft(6,x+d*.38,-.142,z+.35*(grain()-.5),1.22,height+grain()*.095,
          angle+d*.53,grain()<.5 ? "#f6dda7":"#fff0cb",2);
      }
    }
  }
  for(const sign of [-1,1]){
    for(let i=0;i<45;i++){
      const x=-23+sign*(3.55+rng()*1.2);
      brush.tuft(i%7===1 ? 5:4,x,-.086,-44-i*.786,1.51,.43+rng()*.41,rng()*3,"#e5edae",2);
    }
  }
  // The other farms use a straight strip of grass at the field edge.
  // Keep its indices together so the mill can use its own planted verge.
  const vergeStart=brush.indexCount;
  for(let i=0;i<320;i++){
    const x=rng()*55-31;
    const z=-38.08-rng()*3.4;
    if(Math.abs(x+23)<8)continue;
    brush.tuft(i%7===0 ? 5:4,x,-.11,z,1.06,rng()*.36+.48,i*1.64,"#fff1c2",2);
  }
  // Also beyond the cut for the sloping hayfield at Orchard.
  roseBeds(brush);
  return {geometry:brush.finish(),vergeStart};
}

// Local metres from the farmhouse yard. The soil and the visible shoots
// use the same roots, including the gap that leads to the brake lever.
export function millBorder(grow:(x:number,z:number,h:number,flower:boolean)=>void){
  const rng=seeded(35315),mx=windmill.x-yards[0].x,mz=windmill.z-yards[0].z;
  function plant(x:number,z:number,h:number,flower:boolean){
    const u=x-mx,v=z-mz;
    if(Math.max(Math.abs(u),Math.abs(v))<2.18+.49*h)return;
    if(v>0 && Math.abs(.617*(u+1.17)+.787*(v-1))<1.01+.58*h)return;
    grow(x,z,h,flower);
  }
  // Tall seed heads at the crop, short shoots in the wheel spray.
  // Stagger the mown edge and leave a few gaps among the tufts.
  for(let i=0;i<642;i++){
    const x=6+rng()*38,t=rng();
    const edge=3.32+.24*Math.sin(1.84*x)+.37*Math.sin(.78*x);
    const z=mz+.98+t*(edge-.98);
    const height=(.46+.52*rng())*(1-.74*t*t);
    plant(x,z,height,i%9===0 && t<.77);
    if(i%4===0)plant(x,mz+edge+.68*rng(),.127+.184*rng(),false);
  }
  for(let i=0;i<120;i++){
    const a=i*2.41,r=2.62+.66*rng();
    if(Math.sin(a)>.38)continue;
    plant(mx+r*Math.cos(a),mz+r*Math.sin(a),.41+rng()*.51,i%6===0);
  }
}

// Stagger rushes and drifts of daisies along the hollows. Each strip
// breaks before the turn. The drive, the middle track and the parking
// space stay clear, including the side the player steps out on.
export function swalePlants(grow:(x:number,z:number,h:number,angle:number,tint:string,flower:boolean)=>void){
  const rng=seeded(28462);
  for(const [i,line] of swales.entries()){
    for(let j=0;j<315;j++){
      const x=10.1+rng()*16.84,t=rng()*2-1;
      const edge=.73+.18*Math.sin(x*1.4)+.14*Math.sin(x*.83);
      const z=line+edge*t+.12*Math.cos(x*.88);
      const patch=Math.sin(x*1.12+2.1*i)+.41*Math.cos(x*3.41-t);
      const low=1-t*t;
      const h=.184+(.23+.21*rng())*low+.116*patch;
      const flower=patch>.33 && j%3===0;
      const tint=flower ? i ? "#f4d6ff":"#ffe9ba":j%4 ? "#c2d898":"#f8db9e";
      grow(x,z,Math.max(.153,h),rng()*Math.PI,tint,flower);
    }
  }
}

function gardenTrees(brush:ReturnType<typeof sprays>){
  // Carry the two crowns either side of the porch on solid trunks. The
  // fork stays above head height and the spreading limbs clear the walk.
  const rng=seeded(83317);
  for(const side of [-1,1]){
    const x=23+frontFence(side).tree,z=5.5,r=side<0 ? 4.52:4;
    const tint=side<0 ? "#d8db8b":"#bfdf9b";
    brush.limb(x,z,-.21,2.89,.117*r,.079*r,12,x,z);
    for(let i=0;i<8;i++){
      const a=i*2.4+side,k=Math.cos(a),j=Math.sin(a);
      const p=(u:number,y:number,v=0)=>new T.Vector3(x+u*k-j*v,y,z+u*j+k*v);
      brush.bough(p(.18,.46+rng()*.47),p(.68+.27*rng(),-.18),.214,.075,7);
      const h=1.84+.9*rng(),bend=p(1.02,h+.54+rng()*.31);
      const fork=p(1.76+rng()*.28,bend.y+.39+.48*rng(),rng()-.5);
      brush.bough(p(.04,h),bend,.209,.134,8);
      brush.bough(bend,fork,.149,.086,7);
      for(const sign of [-1,1]){
        const tip=p(.64*r+.43*rng(),fork.y+.1+.51*rng(),sign*(.38+rng()*.43));
        brush.bough(fork,tip,.083,.018);
        const size=1.47+.72*rng();
        brush.tuft(8,tip.x,tip.y-.56,tip.z,size,1.14+.41*rng(),a,tint,2);
        brush.card(8,fork.x,fork.y-.32,fork.z,1.38,.99,a+sign*.73,tint,.48);
      }
    }
  }
}

// Keep the low grass rooted in the actual hollows. Short tufts on the
// aggregate edge break up the wide view from the cab without obscuring
// the tread marks. Leave room to carry the bins to the truck.
function driveBanks(brush:ReturnType<typeof sprays>){
  const yard=yards[0],rng=seeded(91217);
  for(const side of [-1,1])for(let i=0;i<255;i++){
    const v=-95.4+(i+rng())*.259;
    const wave=.5+.5*Math.sin(v*.79+side*1.51);
    if(wave+rng()<.43)continue;
    const u=side*(3.57+.58*rng()+.09*wave);
    const y=driveSurface(yard.x+u,yard.z+v)-yard.level;
    const path=bins.some(b=>side*(b.x-yard.x)>0 && Math.abs(b.z-yard.z-v)<1.82) ||
      tripods.some(t=>side===t.s && Math.abs(t.hinge.z-yard.z-v)<1.8);
    const h=(.15+.29*wave+.19*rng())*(path ? .35:1);
    brush.tuft(4,u,y-.043,v,.37+.22*rng(),h,1.91*i,"#cddc9b",2);
    if(!path && i%4===1)
      brush.tuft(5,u,y-.036,v,.41,h+.11,1.6*i,i%3 ? "#fff3b2":"#fff5ea",2);
    const edge=side*(2.57+.64*rng());
    brush.card(4,edge,driveSurface(yard.x+edge,yard.z+v)-yard.level-.029,v,
      .18+.22*rng(),.091+.12*rng(),3.14*rng(),"#e3d296",.034,1.87);
  }
  // Roses and low mounds of leaves below the three packing room sills.
  for(const window of [-9,0,9])for(let i=0;i<20;i++){
    const u=packingHouse.x-yard.x+window-1.39+.146*i;
    const v=packingHouse.z-yard.z-8.55-.51*rng();
    const h=.72+.61*rng();
    brush.tuft(2,u,-.14,v,1.12,h,1.67*i,"#cadb92",3);
    brush.tuft(i%4 ? 3:5,u,-.13,v-.24,.88,h*.93,i*2.28,i%2 ? "#ffb1a5":"#fff6db",3);
  }
  for(let i=0;i<27;i++){
    const u=visitorTurn.x-yard.x-1.23+i*.092,v=visitorTurn.z-yard.z-.24-rng()*.27;
    brush.tuft(i%3 ? 2:5,u,-.12,v,.53,.47+.32*rng(),i*2.41,i%3 ? "#deeba9":"#ffe599",3);
  }
}

// Mow a narrow shoulder and the walking route. Taller grass follows
// the hollows, with dense clumps under the rails and between the trees.
function drivePlanting(){
  const brush=sprays(),rng=seeded(39571),yard=yards[0];
  gardenTrees(brush);
  driveBanks(brush);
  trainRoses(brush);
  wagonPlanting(brush);
  // Low thyme, pinks and trailing leaves under the two enamel faces.
  // Keep these on their own seed so the rest of the drive stays put.
  const flowers=seeded(43255);
  for(let i=0;i<22;i++){
    const x=visitorMap.x-yard.x,z=visitorMap.z-yard.z-1.013+i*.096;
    const a=flowers()*Math.PI,h=.184+flowers()*.191;
    brush.tuft(2,x,.208,z,.41,.23,a,"#b2cf85",2);
    brush.tuft(i%3 ? 3:5,x+.086*Math.cos(i),.232,z,.326,h,a,i%4 ? "#ffdcd6":"#ffa099",3);
    for(const side of [-1,1])if(i%3!==1)
      brush.tuft(2,x+.219*side,.148,z,.21,.19,a+side,"#a6c88e",2);
  }
  function clump(x:number,z:number,h:number,flower=false){
    const y=fieldRise(yard.x+x,yard.z+z)-yard.level;
    const warm=rng()>.72;
    brush.tuft(flower ? 5:4,x,y-.127,z,h*(1.49+.61*rng()),h,rng()*Math.PI,
      warm ? "#ffe5ac":"#dde8b1",2);
  }
  for(const s of [-1,1]){
    for(let i=0;i<353;i++){
      const z=-94+rng()*63;
      const width=1.17+1.16*(.5+.5*Math.sin(z*.38+s))+rng();
      const d=rng()*width,growth=.64+.36*Math.sin(.55*z+s*3.72);
      const mown=Math.min(1,d/1.21);
      clump(s*(3.59+d),z,.18+growth*mown*(.13+.57*rng()),d>1.06&&i%14===0);
    }
    for(let i=0;i<128;i++){
      const offset=rng()*1.05-.56,d=rng()*13.53;
      // Keep the high seed heads and the existing random sequence on
      // the fence returns. Shorter stems beneath the painted boards.
      const z=orchardEntry.z-yard.z+offset;
      const h=(.35+rng()*.49)*(d<3.61 ? .71:1);
      clump(s*(4.36+d),z,h,i%9===0);
    }
    // Keep the flowers on the uncut strips, out of the wheel tracks.
    // Spread the existing plants over all five rows without changing
    // the seed sequence for the garden and the machinery shed.
    const trees=driveOrchard[s<0 ? 0:1];
    for(let i=0;i<316;i++){
      const {x:u,z:v}=trees[i%trees.length];
      const t=2.39996*Math.floor(i/trees.length)+u+v,stretch=1.19+1.58*rng();
      const x=u+Math.sign(Math.cos(t))*(.84+.31*rng()),z=v+Math.sin(t)*stretch;
      clump(x,z,.162+rng()*.28,i%7===0);
    }
  }
  for(let i=0;i<200;i++){
    const x=13.4+rng()*22;
    if(Math.abs(x-23)<1.54 || x>26.75 && x<31.3)continue;
    clump(x,.24+rng()*1.07,.21+rng()*.29,i%8===1);
  }
  // Short grass at the wheel track, taller flowers beyond the rolls.
  // Keep cut hay visible at ankle height along both sides of the stack.
  for(let i=0;i<180;i++){
    const x=33.89+rng()*8.9,z=-21.46+rng()*4.62;
    const front=z> -17.95 || x<34.7;
    if(front){
      const h=.157+rng()*.26,a=rng()*Math.PI;
      for(const sign of [-1,1]){
        brush.card(i%9 ? 4:6,x,-.132,z,h*.53,h,a+sign*.785,"#d7c994",h*.22*sign,2.54);
      }
    }else clump(x,z,.29+rng()*.27,i%14===0);
  }
  // Shorter, broken drifts either side of the mulch in the visitor row.
  for(const {x,z} of gateOrchard){
    const phase=rng()*Math.PI*2;
    for(let i=0;i<24;i++){
      const a=i*2.4+phase,d=.81+rng()*.39;
      const h=.16+.22*rng()+.076*Math.sin(a+phase);
      clump(x+d*Math.sign(Math.cos(a)),z+2.59*Math.sin(a),h,i%7===0 && h>.26);
    }
  }
  // Narrow the base to a bunch of stems, fanning out at the top.
  millBorder((x,z,h,flower)=>{
    const y=fieldRise(yard.x+x,yard.z+z)-yard.level-.118;
    const angle=rng()*Math.PI,tint=rng()>.69 ? "#ffe4ad":"#dae9bb";
    for(const side of [-1,1]){
      brush.card(flower ? 5:4,x,y,z,h*.69,h,angle+side*.785,tint,side*h*.09,2.84);
    }
  });
  swalePlants((x,z,h,angle,tint,flower)=>{
    const y=fieldRise(yard.x+x,yard.z+z)-yard.level-.136;
    for(const sign of [-1,1])
      brush.card(flower ? 5:4,x,y,z,.78*h,h,angle+.785*sign,tint,.11*h*sign,2.21);
  });
  const ditch=seeded(2472);
  for(const plant of drainRoots){
    for(let i=0;i<12;i++){
      const u=plant.x+(ditch()-.5)*1.28,v=plant.z+(ditch()-.5)*.86;
      const h=.24+.3*ditch();
      const y=fieldRise(yard.x+u,yard.z+v)-yard.level-.127;
      brush.tuft(4,u,y,v,.25+.61*h,h,i*2.4,i%3 ? "#abcfb0":"#e2da8a",2);
    }
  }
  for(const {x,z} of pickingTrees.slice(1)){
    // Ragged ribbons between the mulch rings leave a mown aisle on
    // either side. The cut ends at the cross path to the sunflower gate.
    for(let i=0;i<51;i++){
      const u=x+.24+.43*Math.sin(.13*i+z)+.67*(rng()-.5);
      const v=z-1.03-.084*i-.09*rng();
      clump(u,v,.22+.18*rng(),i%13===0);
    }
  }
  // Low growth behind the apple sign leaves room to lift the crates
  // and a clear walk past the lamp along the visitor aisle.
  const herb=seeded(34805);
  for(let i=0;i<39;i++){
    const d=herb()*2.54-1.27;
    const x=pickingBoard.x+.445+herb()*.24-.27*Math.abs(d)**3;
    const z=pickingBoard.z+d;
    const h=.19+.28*herb();
    brush.tuft(i%6 ? 4:5,x,-.114,z,h*1.25,h,herb()*Math.PI,"#edebb1",2);
  }
  // A ragged strip of yarrow and grass along the machine shed. Keep
  // the loading apron and the path around the flatbed clear.
  for(const s of [-1,1]){
    for(let i=0;i<93;i++){
      const x=-14.63+i*.149;
      const growth=.5+.5*Math.sin(.82*x+s);
      const z=17+s*(3.89+.29*Math.sin(.46*x)+rng()*(.5+.88*growth));
      clump(x,z,.18+.14*growth+rng()*.21,i%7===2);
    }
    for(let i=0;i<42;i++){
      const z=17+s*(4.68+1.89*rng());
      const h=.25+rng()*.48;
      clump(-14.63+rng()*.74,z,h,i%3===0);
    }
  }
  // Patches of flowering cover along the orchard. Leave breaks beside
  // the ladders and bins for pickers bringing fruit back to the drive.
  const cover=seeded(492836);
  for(const s of [-1,1]){
    for(let i=0;i<53;i++){
      const v=-47.4-.84*i+(cover()-.5)*.6;
      const z=yard.z+v;
      if(bins.some(b=>s*(b.x-yard.x)>0 && Math.abs(b.z-z)<1.85) ||
        tripods.some(t=>s===t.s && Math.abs(t.hinge.z-z)<1.8))continue;
      const u=s*(4.8+.47*Math.sin(v*.49)+.27*cover());
      const h=.48+.17*Math.cos(v*.65)+.2*cover();
      const y=driveSurface(yard.x+u,z)-yard.level;
      brush.tuft(i%4 ? 3:2,u,y-.05,v,1.39,h,cover()*3,"#ebf2c3",3);
      for(let j=0;j<5;j++){
        const w=u+s*(cover()-.78),t=v+.89*(cover()-.5);
        brush.tuft(5,w,driveSurface(yard.x+w,yard.z+t)-yard.level-.03,t,.49+.53*cover(),.28+cover()*.45,j*1.75,
          j%2 ? "#ffe997":"#feedf6",2);
      }
    }
    // Hide the square end of the drill at the headland under a mix
    // of loose stems, seed heads and shorter, ripe ears.
    for(let i=0;i<89;i++){
      const u=s*(3.93+.74*cover()+.27*Math.cos(i*.27)),v=-29.3-i*.151;
      brush.tuft(6,u,driveSurface(yard.x+u,yard.z+v)-yard.level-.055,v,.41,.69+.54*cover(),cover()*3,
        i%3 ? "#f2d399":"#fff0b6",2);
    }
  }
  // A double drift of low roses, with an opening for the mail carrier.
  for(const s of [-1,1])for(const face of [-1,1]){
    for(let i=0;i<16;i++){
      const t=i/15,d=.32+t*2.75;
      if(s>0 && face<0 && d<1.45)continue;
      const x=s*(orchardEntry.half+d),z=orchardEntry.z-yard.z+face*(.51+.21*Math.sin(t*Math.PI)+rng()*.18);
      const y=fieldRise(x+yard.x,z+yard.z)-yard.level;
      const h=.33+.22*rng()+.128*Math.sin(t*6+s);
      brush.tuft(i%4===1 ? 2:3,x,y-.089,z,.59,h,3*rng(),i%3 ? "#ffe6c8":"#d6e3c6",2);
      clump(x,z+.331*face,.2+.21*rng(),i%3===0);
    }
  }
  return brush.finish();
}

function windrows(brush:ReturnType<typeof sprays>){
  const rng=seeded(19783);
  // Broken ribbons of dry stems left by the baler. Vary the depth of
  // each row, leaving the shelterbelt and the path between the trees.
  for(let row=1;row<=11;row++){
    if(row===4)continue;
    const end=42+2*rng();
    for(let x=-43+rng()*3;x<end;x+=.37+rng()*.29){
      const z=row*rake.pitch-rake.bend*Math.sin(x*rake.frequency);
      if(Math.abs(x)<2.35 && z<30)continue;
      const amount=.48+.31*Math.sin(row*5+x*.42)+.19*Math.sin(x*1.41+row);
      if(rng()>amount+.43)continue;
      for(let i=0;i<3;i++){
        const v=z+(rng()-.5)*(.2+.34*amount);
        const h=.108+rng()*.067+amount*(i===0 ? .174:.083);
        const angle=(rng()-.5)*.83+(i===2 ? 1.37:0);
        // Lay the stems over in both directions. The outer layers form
        // the sloping sides, with a few loose ends crossing the crown.
        brush.card(6,x,-.112,v,.74+.36*rng(),h,angle,
          i===2 ? "#dfcb82":i ? "#fff3bd":"#fff6db",(i===1 ? -1:1)*(.267+.34*rng()));
      }
    }
  }
  // Shorter tufts in the grassy centre and a soft lip on either side
  // of the two wheel paths. Leave both tire contact strips uncovered.
  for(let i=0;i<223;i++){
    const z=-6.1+rng()*32.9;
    const x=tractor.bend*Math.sin(z*tractor.frequency);
    const side=i%2 ? -1:1;
    const edge=i%3!==0;
    const u=edge ? side*(tractor.halfTrack+.63+rng()*.58):rng()*.64-.32;
    const height=.125+rng()*(edge ? .19:.068);
    brush.tuft(4,x+u,-.119,z,height*2.42,height,rng()*Math.PI,"#e5da9d",3);
  }
}

export function fenceGrass(plant:(x:number,z:number,h:number,tile:number,color:string,angle:number)=>void,
  rng=seeded(89141)){
  for(const posts of runs){
    const a=posts[0].x,b=posts[posts.length-1].x;
    for(let i=0;i<318;i++){
      const x=a+(b-a)*rng(),d=.5+.5*Math.cos(x*.86);
      const z=opening.z+(rng()-.54)*(1.04+d);
      const h=.257+rng()*.536+.13*d;
      plant(x,z,h,i%9 ? 4:5,i%3 ? "#dce592":"#f6e6be",rng()*Math.PI);
      if(i%4===1)plant(x,z-.66,.21+rng()*.31,i%3 ? 5:3,"#ffebc2",rng()*Math.PI);
    }
  }
}

function meadowBorder(){
  const rng=seeded(89141),brush=sprays();
  function bloom(x:number,z:number,h:number,tile:number,color:string,angle=rng()*Math.PI){
    const y=fieldRise(x,z)-.143;
    brush.tuft(tile,x-opening.x,y,z-opening.z,h*1.44,h,angle,color,2);
  }
  fenceGrass(bloom,rng);
  meadowHedge((x,z,h,a,i)=>{
    const u=x-opening.x,v=z-opening.z,y=fieldRise(x,z)-.09;
    // Low branches meet in the shadow beneath the leaf tips.
    brush.tuft(8,u,y-h*.14,v,1.14*h,h,a,"#bccd93",3);
    brush.card(i%7 ? 8:3,u,y+h*.22,v,.77*h,h*.81,a+.78,"#efeac9",.21*h);
    for(const side of [-1,1]){
      const dx=.43*h*side*Math.sin(a),dz=.43*h*side*Math.cos(a);
      const ground=fieldRise(x+dx,z+dz)-.16;
      brush.tuft(i%8 ? 4:5,u+dx,ground,v+dz,.72,.25+.12*h,a,"#e5daae",2);
    }
  });
  for(const {center} of rolls)for(let i=0;i<22;i++){
    const a=rng()*6.28,r=.77+rng()*.72;
    bloom(center.x+Math.cos(a)*r,center.z+Math.sin(a)*r,.22+.19*rng(),i%3 ? 4:6,"#ead18f");
  }
  // The mower leaves a strip of longer grass around the root flares.
  for(const p of shelterRow(yards[0].x,yards[0].z,1))for(let i=0;i<26;i++){
    const a=i*2.4,r=.39+rng()*.43;
    bloom(p.x+Math.cos(a)*r,p.z+Math.sin(a)*r,.19+.26*rng(),i%9 ? 4:5,"#cbd998");
  }
  const baseCount=brush.indexCount;
  windrows(brush);
  const geometry=brush.finish(),points=geometry.attributes.position;
  // Follow the actual terrain at both ends of each spray and at the
  // tips of leaning stems. A single centre height floats on the downhill side.
  const stems=new Uint8Array(points.count);
  for(let i=baseCount/6*4;i<points.count;i++){
    const y=fieldRise(opening.x+points.getX(i),opening.z+points.getZ(i));
    stems[i]=Math.max(0,Math.round((points.getY(i)+.09)*255));
    points.setY(i,y+points.getY(i));
  }
  geometry.setAttribute("stemHeight",new T.Uint8BufferAttribute(stems,1,true));
  geometry.computeBoundingSphere();
  return {geometry,baseCount};
}

// The short hedgerows run behind the two landings. Keep everything
// below the sign face and away from the open side of the benches.
function verge(brush:ReturnType<typeof sprays>,mid:number){
  const rng=seeded(103746);
  for(const s of [-1,1]){
    for(let i=0;i<102;i++){
      const z=10.68+i*.202;
      const x=754.9+.12*Math.sin(i*.35)+rng()*.27;
      const h=.35+.3*rng()+.22*Math.sin(z*1.8);
      if(Math.abs(-1150+s*z-trailhead.z)<trailhead.opening/2+.15)continue;
      brush.tuft(i%6===2 ? 3:2,x-mid,-.179,s*z,.97,h,i*1.13,"#bdd18b",2);
      if(i%3===0)brush.tuft(5,x-mid-.31,-.095,s*z,.61,h*.74,i,"#fff5df",2);
    }
    for(let i=0;i<42;i++){
      const x=751.4+rng()*4.16,z=s*(19.25+rng()*1.54);
      brush.tuft(i%4===1 ? 5:4,x-mid,-.105,z,.84,.31+rng()*.51,i,"#dfedbe",2);
    }
    // Stagger the edge of the unmown strip around the fence posts.
    for(let i=0;i<80;i++){
      const x=756+rng()*10,z=s*(4.74+rng()*1.16);
      brush.tuft(i%6===0 ? 5:4,x-mid,-.1,z,.67,.27+rng()*.32,i,"#d6ebc2",2);
    }
  }
  for(let i=0;i<30;i++)brush.tuft(i%3 ? 2:3,755.49-mid,-.12,
    5.67+i*.153,.85,.52+.51*rng(),i,"#ecd99b",2);
}

// Cut the pump pad out of the one field that has a tower. Keep the same
// planted rows and buffers everywhere else. The two bottom corners of
// each four-vertex card give its root position even on tilted stalks.
function clearWell(garden:T.BufferGeometry,vergeStart:number){
  const index=garden.index!,p=garden.attributes.position;
  const entrance=homesteads[0],indices:number[]=[];
  for(let i=0;i<vergeStart;i+=6){
    const a=index.getX(i),b=index.getX(i+1);
    const u=entrance.x+(p.getX(a)+p.getX(b))*.5-windmill.x;
    const v=entrance.z+(p.getZ(a)+p.getZ(b))*.5-windmill.z;
    if(Math.abs(u)<2.68 && Math.abs(v)<2.81)continue;
    for(let j=0;j<6;j++)indices.push(index.getX(i+j));
  }
  const cut=new T.BufferGeometry().setIndex(indices);
  for(const [name,attr] of Object.entries(garden.attributes))cut.setAttribute(name,attr);
  return cut;
}

// All eight homes share the same plants. Cull the low plants beyond the
// surrounding fields and split the long approach at the bend.
export function gardens(area:T.Group,leaves:T.MeshLambertMaterial,light:Lighting,marks:MeadowTracks,detail?:FarmDetail){
  const {geometry,vergeStart}=beds();
  const patches:{mesh:T.Mesh;x:number;z:number;range:number}[]=[];
  function plot(land:T.BufferGeometry,x:number,y:number,z:number,side:number,range:number,material=leaves){
    const mesh=new T.Mesh(land,material);
    mesh.name="South Inlet / garden";
    mesh.position.set(x,y,z);
    mesh.scale.z=side;
    mesh.receiveShadow=true;
    area.add(mesh);
    patches.push({mesh,x,z,range});
    return mesh;
  }
  // The moving tips in ruralLeaves can travel 103 mm past the card.
  const flowers=leaves.clone();
  flowers.onBeforeCompile=leaves.onBeforeCompile;
  lightCrops(flowers,light,"garden");
  for(const h of homesteads){
    const local=h===homesteads[0];
    const bed=plot(local ? clearWell(geometry,vergeStart):geometry,h.x,h.level,h.z,h.side,260,flowers);
    detail?.(bed,bed,.11,local ? 0:"shared");
  }
  // No two homes come within 164 m. Move one batch of individual
  // petals and leaves to the active site before either camera culls it.
  const pickets:FlowerGroup[]=[],channels:FlowerGroup[]=[];
  const spikes=new T.Mesh(cottageFlowers(false,pickets),flowers);
  spikes.name="South Inlet / cottage border";
  spikes.receiveShadow=true;
  area.add(spikes);
  detail?.(spikes,spikes,0,pickets);
  const entrance=yards[0];
  const vergeLeaves=leaves.clone();
  vergeLeaves.onBeforeCompile=leaves.onBeforeCompile;
  lightCrops(vergeLeaves,light,"verge");
  const path=plot(drivePlanting(),entrance.x,entrance.level,entrance.z,1,243,vergeLeaves);
  // A single authored run of scattered verge plants spans both lenses.
  // Cull small patches, including their full sway, per view instead.
  detail?.(path,path,.11,4);
  const fringe=orchardEdges();
  const rows=plot(fringe.geometry,entrance.x,entrance.level,entrance.z,1,132,vergeLeaves);
  rows.name="Orchard Farm / apple roots and meadow edge";
  detail?.(rows,rows,.062,fringe.groups);
  const drifts=plot(cottageFlowers(true,channels),entrance.x,entrance.level,entrance.z,1,89,vergeLeaves);
  drifts.name="Orchard Farm / drainage flowers";
  detail?.(drifts,drifts,0,channels);
  const border=meadowBorder();
  const cutHay=leaves.clone();
  cutHay.onBeforeCompile=leaves.onBeforeCompile;
  lightCrops(cutHay,light,"verge",new T.Vector3(opening.x-entrance.x,-entrance.level,opening.z-entrance.z));
  const prepare=cutHay.onBeforeCompile;
  cutHay.customProgramCacheKey=()=>"orchard-windrows";
  cutHay.onBeforeCompile=(shader,renderer)=>{
    prepare.call(cutHay,shader,renderer);
    shader.uniforms.wheelMarks=marks.mask;
    shader.vertexShader="attribute float stemHeight; uniform sampler2D wheelMarks;\n"+
      shader.vertexShader.replace("#include <project_vertex>",`
        vec2 meadow=position.xz;
        transformed.y-=.89*stemHeight*texture2D(wheelMarks,${meadowUV}).g;
        #include <project_vertex>`);
  };
  plot(border.geometry,opening.x,0,opening.z,1,195,cutHay);
  for(const cut of cuts){
    const crop=plot(cutStems(cut),cut.x,0,orchardLane(cut.x),1,143);
    crop.name="Orchard Walk / cut hay";
    detail?.(crop,crop,.11,10);
  }
  const rng=seeded(412459);
  for(let row=0;row<5;row++){
    const brush=sprays(),mid=805+row*100,start=mid-50;
    if(row===0)verge(brush,mid);
    for(let k=0;k<370;k++){
      const x=start+rng()*100,s=k%2===0 ? 1:-1;
      const road=orchardLane(x);
      const z=road+s*(4.12+rng()*3.45);
      if(x<766 || s>0 && (Math.abs(x-995)<9 || Math.abs(x-1154)<10))continue;
      if(s>0 && Math.abs(x-headlandTrack)<2.86)continue;
      const h=.47+rng()*.58,plant=k%9===2 ? 5:4;
      const a=rng()*3.14;
      if(s>0 && (x>1243 || Math.abs(x-flowerGate)<4.86))continue;
      if(s<0 && (Math.abs(x-headlandTrack)<2.73 || Math.abs(x-berryBay.x)<berryBay.taper))continue;
      brush.tuft(plant,x-mid,fieldRise(x,z)-.225,z+1150,1.41,h*.85,a,"#f1ebc5",2);
    }
    // An irregular strip of dog rose, grasses and young trees in the
    // lee of the fence. Keep the sight triangles and tractor gaps open.
    const hedge=seeded(2467+row*33);
    for(let i=0;i<118;i++){
      const x=start+hedge()*100,side=i%2===0 ? 1:-1;
      if(x<758 || side>0 && (Math.abs(x-995)<13 || Math.abs(x-1154)<15) ||
        Math.abs(x-840)<8 || Math.abs(x-931)<6 || Math.abs(x-1056)<6)continue;
      if(Math.abs(x-headlandTrack)<(side>0 ? 3.5:4))continue;
      const z=orchardLane(x)+side*(6.32+hedge()*1.38);
      const height=(.51+.37*Math.cos(.18*x)+hedge()*.71)*(side>0 ? .83:1);
      const tint=i%6===0 ? "#d8e69a":"#b3c47c";
      const width=1.75+.56*hedge(),angle=hedge()*3.14;
      if(side>0 && x>1243)continue;
      if(side<0 && Math.abs(x-berryBay.x)<berryBay.taper)continue;
      brush.tuft(i%12===3 ? 3:2,x-mid,fieldRise(x,z)-.23,z+1150,width,height,angle,tint,2);
    }
    // Keep the rail visible in front of the flowers. Short clumps
    // wrap the two ends, clear of the sight line past the stop sign.
    if(row===4)for(let i=0;i<96;i++){
      const x=1164.42+hedge()*22;
      const z=i%2 ? orchardLane(x)+4.78+hedge()*1.07:orchardEntry.z-1.27+hedge()*.86;
      brush.tuft(i%4 ? 4:5,x-mid,fieldRise(x,z)-.185,z+1150,.89,.37+.23*hedge(),
        hedge()*Math.PI,"#f4e0c7",2);
    }
    if(row===2){
      // Low grasses along the two returns. The taller shrubs start
      // beyond the corner so an approaching bonnet stays in sight.
      for(let i=0;i<260;i++){
        const side=i%2 ? 1:-1,x=995+side*(4.24+hedge()*3.4);
        const z=-1101+hedge()*34;
        const rose=z> -1094 && Math.abs(x-995)>6 && i%4<2;
        brush.tuft(rose ? 3:i%5 ? 4:5,x-mid,fieldRise(x,z)-.19,z+1150,
          rose ? 2.14:1.24,(rose ? .89:.34)+.43*hedge(),hedge()*Math.PI,"#e1daab",2);
      }
    }
    const strip=plot(brush.finish(),mid,0,-1150,1,178);
    detail?.(strip,strip,.11,10);
  }
  const bank=sprays(),seed=seeded(92731);
  for(let i=0;i<1360;i++){
    const x=pasture.start+seed()*(pasture.end-pasture.start);
    const border=i<630;
    const d=pasture.front+(border ? seed()*2.74-1.57:seed()*(pasture.back-pasture.front));
    if(d<15 && (Math.abs(x-pasture.tank)<2.2 || Math.abs(x-pasture.gate)<3.8))continue;
    const z=orchardLane(x)+d;
    const height=border ? .26+seed()*.48:.18+seed()*.21;
    bank.tuft(i%7 ? 4:5,x-1280,fieldRise(x,z)-.166,z+1160,.74+.64*seed(),height,seed()*3.14,
      i%4 ? "#bfdc98":"#fff3ce",2);
  }
  const clover=plot(bank.finish(),1280,0,-1160,1,146);
  clover.name="Dairy pasture / clover";
  detail?.(clover,clover,.12,8);
  return (x:number,z:number)=>{
    for(const p of patches)p.mesh.visible=(x-p.x)**2+(z-p.z)**2<p.range**2;
    const site=homesteads.find(h=>(x-h.x)**2+(z-h.z)**2<82**2);
    spikes.visible=!!site;
    if(site){
      spikes.position.set(site.x,site.level,site.z);
      spikes.scale.z=site.side;
    }
    const near=(x-opening.x)**2+(z-opening.z-21)**2<103**2;
    border.geometry.setDrawRange(0,near ? Infinity:border.baseCount);
  };
}
