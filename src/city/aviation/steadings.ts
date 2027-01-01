import type {barnBoards} from "./barnBoards";
import * as T from "three";
import {strip} from "../../aircraft/flight";
import type {Tree} from "./foliage";
import {orchardBoard} from "./orchardBoard";
import {fenceReturns,trailhead} from "../orchardEntry";
import {farmTruck} from "./farmTruck";
import {flowerWagon} from "./flowerWagon";
import {growerLane} from "./growerLane";
import {hayMeadow,shelterRow} from "./hayMeadow";
import {farmhouse} from "./farmhouse";
import {yards,fieldRise,footway,gateOrchard,orchardLane,roads,driveOrchard,frontFence} from "./farmGround";
import {seeded,type obstacles} from "../plan";
import {ridge} from "./sunflowerPlot";
import type {Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";

type V=[number,number,number];

const leaf=["#cadcae","#b5cbbf","#c9d9ca","#f0df9c","#ffefaf","#93bfbf"];
const appleLeaf=["#e9f5c4","#c2dec8","#d2ebd2","#f5efb5","#fff6ce","#b3d6da"];
const roof=["#813e2b","#555957","#aa5036","#768688","#9d8872"];
export function steadings(b:Batch,c:CanvasRenderingContext2D,solids:ReturnType<typeof obstacles>,
  lamp:Lamp,trees:Tree[],bales:T.Vector3[][],boards:ReturnType<typeof barnBoards>){
  const rng=seeded(111357);
  function clear(x:number,z:number){
    return yards.every(y=>Math.abs(x-y.x)>86 || Math.abs(z-y.z)>70 &&
      (Math.abs(x-y.x)>14 || (z-y.z)*(z-y.z+y.d)>0));
  }
  function tree(x:number,z:number,h:number,row?:"apple"|"shelter"|"fir"|"alder"){
    const apple=row==="apple";
    const fir=row==="fir";
    const r=h*(apple ? .43+rng()*.093:fir ? .186+rng()*.075:.224+rng()*.238);
    c.fillStyle="#1a2b2386";
    c.beginPath();c.ellipse(x+h*.27,z-h*.19,r*1.62,r*1.16,-.62,0,Math.PI*2);c.fill();
    const palette=apple ? appleLeaf:leaf;
    const tint=palette[Math.floor(rng()*palette.length)];
    const y=fieldRise(x,z);
    const turn=rng()*Math.PI*2;
    if(x<998 && Math.abs(z-footway(x))<9 || roads.some(road=>Math.abs(z-road(x))<7))return;
    const alder=row==="alder" || !row && Math.abs(x-yards[0].x)<72 && Math.abs(z-yards[0].z)<55;
    trees.push({x,z,y,r,h,tint,turn,apple,alder,fir,shelter:row==="shelter"});
    solids.add(x,z,.22*r,.22*r,y+h);
    solids.add(x,z,1.45*r,1.45*r,y+h,y+h*(fir ? .14:.36));
  }
  function barn(b:Batch,x:number,z:number,l:number,w:number,h:number,tin:string,wall:string,y=0){
    const peak=y+h+Math.min(5,w*.19);
    const a:V=[x-l/2,y+h,z-w/2],d:V=[x+l/2,y+h,z-w/2];
    const u:V=[x-l/2,y+h,z+w/2],v:V=[x+l/2,y+h,z+w/2];
    const g:V=[x-l/2,peak,z],k:V=[x+l/2,peak,z];
    c.fillStyle="#27301b85";c.fillRect(x-l/2+3,z-w/2-4,l,w);
    boards.walls(b,x,y,z,l,w,h,wall);
    // Extend the slope to the rain gutter on each side. The gable ends
    // remain flush with the siding below the overhanging roof.
    const eave=y+h-.38*.383;
    for(const side of [-1,1]){
      const edge=(k:number):V=>[x+k*(l/2+.32),eave,z+side*(w/2+.383)];
      const ridgeCap=(k:number):V=>[x+k*(l/2+.32),peak,z];
      b.faces(tin,[edge(-side),edge(side),ridgeCap(side),ridgeCap(side),ridgeCap(-side),edge(-side)]);
      for(const i of [-1,1])b.span("#ebdfc3",edge(i),ridgeCap(i),.19);
    }
    b.faces(wall,[a,u,g,d,k,v]);
    b.box("#505a53",[x,peak,z],l+.75,.26,.32);
    // Vented ridge boxes on the long hay and dairy barns.
    if(l>28)for(const off of [-.22,.22]){
      const u=x+off*l;
      b.box("#d9d6bb",[u,peak+.37,z],1.86,1.77,1.79);
      for(let k=0;k<3;k++)b.box("#49524e",[u,peak+.42+.22*k,z],1.91,.11,1.84);
      b.addOwned(new T.ConeGeometry(1.73,.98,4).rotateY(Math.PI/4),tin,[u,peak+1.73,z]);
    }
    for(const sign of [-1,1]){
      const side=x+sign*(l/2+.05);
      b.box(wall==="#a64433" ? "#7c3429":"#363935",[side,y+h*.32,z],.24,h*.64,w*.43);
      b.box("#cac9b9",[side,y+h*.67,z],.46,.58,w*.46);
      b.box("#bbc4b8",[side,y+h*.32,z],.36,h*.64,.13);
      const drip=z+sign*(w*.5+.381);
      b.box("#dedac2",[x,y+h-.11,z+sign*w*.5],l,.24,.31);
      b.box("#d1ba94",[x,eave-.075,drip-sign*.14],l+.57,.194,.089);
      b.box("#3a403d",[x,eave-.104,drip],l+.74,.168,.165);
      for(const i of [-1,1]){
        const drain=x+i*(l*.5-.39),base=z+sign*(w*.5+.147);
        b.box("#444841",[drain,y+h*.45,base],.15,h*.92,.143);
        b.span("#4c524e",[drain,y+h*.91,base],[drain,eave-.106,drip],.14);
        for(const t of [.11,.74])b.box("#939588",[drain,y+h*t,base],.17,.084,.178);
      }
      b.box("#8a8271",[x,y+.17,z+sign*w*.5],l,.52,.18);
      b.box("#e9e2ca",[side,y+h,z],.19,.158,w);
      b.box("#f6f0d8",[side+sign*.19,y+h+.785,z],.16,1.346,1.77);
      b.box("#384444",[side+sign*.29,y+h+.785,z],.108,1.13,1.554);
      b.box("#f4e9ce",[side+sign*.357,y+h+.785,z],.065,1.19,.083);
      b.box("#f4e9ce",[side+sign*.357,y+h+.785,z],.065,.081,1.59);
      b.box("#332f25",[side+sign*.18,y+h*.71,z],.14,.089,w*.71);
      for(const i of [-1,1]){
        b.box("#e4d8b8",[side+sign*.165,y+h*.607,z+i*w*.11],.11,.145,w*.21);
        b.box("#e4d8b8",[side+sign*.165,y+.21,z+i*w*.11],.11,.15,w*.21);
      }
      for(const i of [-1,0,1]){
        const bx=x+l*.28*i,bz=z+sign*(w*.5+.06);
        b.box("#ede1cb",[bx,y+h*.54,bz],l*.147,h*.31,.12);
        b.box("#384444",[bx,y+h*.54,bz+.081*sign],l*.128,h*.249,.1);
        // Six lights sit behind a projecting head flashing and timber sill.
        for(const k of [-1,1])b.box("#eddec2",[bx+k*l*.021,y+h*.54,bz+.16*sign],.083,h*.26,.086);
        b.box("#573828",[bx,y+h*.54-h*.177,bz+.043*sign],l*.151,.102,.188);
        b.box("#d6c09b",[bx,y+h*.54-h*.156,bz+.098*sign],l*.156,.116,.365);
        b.box("#404c43",[bx,y+h*.54+h*.159,bz+.088*sign],l*.156,.091,.323);
        b.box("#e8e1cb",[bx,y+h*.54,bz+.17*sign],l*.13,.083,.089);
      }
      for(const i of [-1,1]){
        b.box("#e8ddbc",[side,y+h*.32,z+i*w*.22],.44,h*.65,.26);
        b.span("#f6ead3",[side+.161*sign,y+h*.05,z+i*w*.204],[side+.161*sign,y+h*.61,z],.134);
        if(l>28)b.span("#f6ead3",[side+.178*sign,y+h*.61,z+i*w*.204],[side+.178*sign,y+h*.05,z],.121);
        b.box("#6c5035",[side+.188*sign,y+h*.285,z+i*.221],.06,.55,.087);
        b.box("#282f2d",[side+.236*sign,y+h*.28,z+i*.221],.091,.361,.067);
        b.box("#fff4db",[side,y+h*.5,z+i*(w*.5-.06)],.228,h,.235);
      }
    }
    solids.add(x,z,l,w,peak+(l>28 ? 2.22:.14)).overhang=0;
  }
  function* build(group:(x:number,z:number)=>Batch){
    for(const lot of yards){
      const {x,z,d,kind,level:y}=lot;
      const b=group(x,z);
      const s=Math.sign(d);
      c.fillStyle="#a29477";c.fillRect(x-3,Math.min(z,z-d),6,Math.abs(d));
      c.fillStyle="#7e8551";c.fillRect(x-71,z-51,142,102);
      c.fillStyle="#b1a88c";c.fillRect(x-50,z-34,100,68);
      c.fillRect(x-4,Math.min(z,z-55*s),8,55);
      c.fillStyle="#87745c";
      for(const i of [-1,1])c.fillRect(x-1+i*1.47,Math.min(z,z-d),1.33,Math.abs(d));
      const color=roof[Math.floor(rng()*roof.length)];
      // The visitor farm has a hollow timber building with sliding doors.
      const visitor=x===yards[0].x && z===yards[0].z;
      if(visitor){
        hayMeadow(b,solids);
        flowerWagon(b,solids);
        c.fillStyle="#27301b85";c.fillRect(x-36,z-21,32,16);
      }else barn(b,x-23,z-9*s,32,16,6,kind==="house" ? "#495553":color,kind==="house" ? "#a64433":"#d4cdaf",y);
      if(visitor){
        c.fillStyle="#27301b85";c.fillRect(x-32,z+6.5,20,13);
      }else barn(b,x-25,z+17*s,20,13,5,"#515659","#cdc8b5",y);
      const pad=kind==="dairy";
      if(kind==="grower")growerLane(b,lot,solids,trees,lamp);
      if(pad){
        barn(b,x+25,z+s*12,43,22,8,"#ac503b","#cbbaa2",y);
        for(const v of [17,31]){
          b.addOwned(new T.CylinderGeometry(5,5,15,12),"#b7baba",[x+v,y+7.42,z-s*16]);
          b.addOwned(new T.ConeGeometry(5.3,3,12),"#818887",[x+v,y+16.4,z-s*16]);
          solids.add(x+v,z-s*16,10,10,y+18).overhang=0;
        }
      }else if(kind==="house"){
        farmhouse(b,c,solids,lamp,x+23,y,z+14*s,s);
        for(const i of [-1,1]){
          const a=x+23+frontFence(i).tree,d=z+s*5.5;
          trees.push({x:a,y,z:d,r:i===-1 ? 4.52:4,h:i===-1 ? 9.46:8.4,tint:i===-1 ? "#d5d782":"#accd91",turn:i*.8});
          solids.add(a,d,.76,.76,y+9.46);
          solids.add(a,d,6.82,6.82,y+9.46,y+2.34);
        }
        const stack:T.Vector3[]=[];
        for(let i=0;i<7;i++){
          const u=x+35+2.03*(i%4)+.11*rng(),v=z-(18+2.1*Math.floor(i/4)+.18*rng())*s;
          stack.push(new T.Vector3(u,fieldRise(u,v)+.67,v));
          solids.add(u,v,1.61,1.61,y+1.53);
        }
        bales.push(stack);
      }
      // Service apron, parked flatbed and a sheltered yard entrance.
      const truck=x-4.55;
      const vineyard=lot===yards[3];
      if(visitor)farmTruck(b,truck,y,z);
      else if(!vineyard){
        b.box("#334240",[truck,y+.7,z],2.08,.48,7.82);
        b.box("#bc5332",[truck,y+1.18,z-s*2.63],2.38,.89,2.52);
        b.box("#2f414a",[truck,y+2.07,z-s*2.47],2.22,.93,2.07);
        b.box("#edd9be",[truck,y+2.58,z-s*2.47],2.44,.14,2.34);
        b.box("#a44428",[truck,y+1.14,z-s*3.763],2.21,.664,.57);
        b.box("#c86b49",[truck,y+1.468,z-s*3.763],2.26,.11,.631);
        b.box("#363f41",[truck,y+1.115,z-s*4.06],1.116,.458,.111);
        b.box("#a5a69a",[truck,y+.719,z-s*4.01],2.41,.181,.27);
        for(let i=0;i<4;i++)b.box("#c1c1b5",[truck,y+.96+.095*i,z-s*4.123],1.12,.03,.039);
        b.box("#823f28",[truck,y+2.079,z-s*3.51],.045,.91,.071);
        b.box("#95816b",[truck,y+1.12,z+s*1.41],2.42,.44,5.11);
        for(const i of [-1,1]){
          b.box("#f5de9f",[truck+.83*i,y+1.177,z-s*4.089],.384,.24,.12);
          b.box("#973b27",[truck+i*1.103,y+2.046,z-s*3.456],.129,.937,.14);
          b.box("#ab412c",[truck+i*1.074,y+2.046,z-s*1.496],.131,.905,.16);
          b.box("#5e605a",[truck+i*1.22,y+1.447,z-s*1.96],.09,.081,.231);
          b.box("#35393a",[truck+i*1.314,y+1.923,z-s*3.198],.186,.32,.198);
          b.box("#e2d2ba",[truck+i*1.12,y+1.51,z+s*1.41],.1,.35,5.11);
          for(let j=-1;j<=1;j++)b.box("#6f6a54",[truck+i*1.191,y+1.391,z+s*(1.41+j*2.37)],.089,.63,.11);
          for(const axle of [-2.61,1.66,2.86]){
            b.addOwned(new T.CylinderGeometry(.53,.53,.41,14).rotateZ(Math.PI/2),"#272927",
              [truck+i*1.02,y+.45,z+axle*s]);
            b.addOwned(new T.CylinderGeometry(.316,.316,.042,12).rotateZ(Math.PI/2),"#abb1aa",
              [truck+i*1.244,y+.45,z+axle*s]);
          }
        }
      }
      if(visitor || vineyard)solids.add(truck,z-.155*s,2.51,8.17,y+2.68);
      else solids.add(truck,z,2.45,7.94,y+2.68);
      if(!visitor)for(const sign of [-1,1]){
        const gx=x+sign*4.31,gz=z-d+14*s,level=fieldRise(gx,gz);
        b.box("#805b37",[gx,level+.73,gz],.28,1.72,.28);
        b.box("#dcdab9",[gx,level+1.59,gz],.32,.19,.32);
        solids.add(gx,gz,.31,.31,level+1.68);
      }
      b.box("#60594b",[x-7,y+2.16,z+6*s],.19,4.56,.19);
      b.box("#39464a",[x-6.6,y+4.4,z+6*s],1.04,.14,.34);
      lamp(-z-s*6,x-6.24,y+4.25,"#ffc581",1.24);
      solids.add(x-7,z+6*s,.19,.19,y+4.55);
      if(pad)lamp(-z-s*23,x+24,y+8,"#ffd995",1.09);
      for(let i=0;i<14;i++)tree(x-62+4*rng(),z-47+i*7,8+7*rng());
      for(let i=0;i<8;i++){
        // Leave the cross aisle between the sunflowers and wheat open.
        const offset=visitor && i===1 ? 5.5:0;
        tree(x+65+5*rng(),z-42+i*12+offset,6+7*rng());
      }
      if(kind==="house")for(const p of shelterRow(x,z,s))tree(p.x,p.z,6+4*rng());
      yield;
    }
  }
  function pump(x:number,z:number){
    c.fillStyle="#8b836d";c.fillRect(x-55,z-12,39,62);
    barn(b,x-36,z+9,21,16,6,"#706556","#c1b695");
    for(let j=-2;j<=2;j++)b.box("#666964",[x+j*7,1,z],1.5,3.8,15);
    b.box("#a5aaa9",[x,3,z],32,1.2,4);
    lamp(-z,x,5.3,"#ffd38c",1.3);
  }
  function path(root:T.Group){
    for(let x=756;x<990;x+=8){
      if(x>780 && x<979 && x%24===4)tree(x,footway(x)+10,7.5);
    }
    orchardBoard(root,b,lamp,solids,756,footway(756)+5.48);
    // Keep shrubs and the first apple trees behind the sight triangles.
    // Short fence returns separate the seating pads from the two orchards.
    function rail(a:number,end:number,bays:number){
      const step=(end-a)/bays,x=trailhead.fence;
      for(let i=0;i<=bays;i++){
        const v=a+step*i;
        // The two gateposts are part of the timber arch.
        if(Math.abs(Math.abs(v-trailhead.z)-trailhead.opening/2)>.001){
          b.box("#815535",[x,.595,v],.194,1.44,.194);
          b.box("#d7b97e",[x,1.345,v],.243,.078,.243);
        }
        if(i)for(const y of [.42,.93])b.box("#ae8050",[x-.12,y,v-step/2],.103,.152,step);
      }
      solids.add(x-.06,(a+end)/2,.32,end-a+.22,1.39);
    }
    for(const [a,end,bays] of fenceReturns)rail(a,end,bays);
    // Delineators face the oncoming driver. Leave gaps at both turns.
    for(let x=764;x<1180;x+=24)for(const side of [-1,1]){
      if(side>0 && (Math.abs(x-995)<13 || Math.abs(x-1154)<13))continue;
      // Leave the turn into the flower field clear across the full gap.
      const u=side>0 && x===932 ? 924:x;
      const z=orchardLane(u)+4.1*side,y=fieldRise(u,z);
      b.box("#e9e6cc",[u,y+.39,z],.075,1.01,.125);
      b.box("#233438",[u,y+.735,z],.086,.22,.13);
      b.box("#f8c776",[u-.048*side,y+.756,z],.02,.095,.085);
      lamp(-z,u-side*.064,y+.756,"#ffd887",.31);
    }
    // Orchard blocks follow the hillside. Leave the approaches to each
    // steading and the planted bank of the canal unobstructed.
    for(const [x,z] of [[1082,539],[1510,227],[2920,-866],[3510,-1032]]){
      for(let i=0;i<9;i++)for(let j=0;j<7;j++){
        const u=x+9*i,v=z+8*j;
        if(!clear(u,v) || roads.some(road=>Math.abs(v-road(u))<17))continue;
        tree(u,v,4.72+.65*Math.sin(i+j));
      }
    }
    // Old apple rows run along the outside of the bend. Leave a gap
    // between blocks for the tractor and keep the farm road in sight.
    for(let i=0;i<23;i++){
      if(i===8 || i===9 || i===18)continue;
      for(let row=0;row<4;row++){
        const x=762+9.35*i+.42*Math.sin(i+row);
        tree(x,footway(x)-10.3-row*8,5.95+Math.sin(i*2.35+row)*.9,"apple");
      }
    }
    for(let i=0;i<4;i++){
      const x=765+8.4*i;
      tree(x,footway(x)+9.6,7.5+.7*Math.cos(i));
    }
    // Low orchard rows frame the approach. Keep the cross lane, the
    // sight lines at the turn and a tractor headland by the wheat clear.
    const first=yards[0];
    for(const group of driveOrchard)for(const {x,z,h} of group)tree(first.x+x,first.z+z,h,"apple");
    for(let i=0;i<17;i++){
      const x=1018+i*6.28;
      for(let j=0;j<3;j++)tree(x,orchardLane(x)-13.6-j*6.2,4.48+.58*Math.cos(i+j*2),"apple");
    }
    for(const {x,z,h} of gateOrchard)tree(first.x+x,first.z+z,h,"apple");
    // Two staggered rows along the high edge of the grain field. Leave
    // the turn strip open around the ends of the planted rows.
    const belt=seeded(4410);
    for(let i=0;i<21;i++){
      const u=ridge.x+ridge.length+4.6+i%2*4.3+belt()*1.9;
      const v=ridge.z-5+4.2*i+belt()*1.32;
      // The outer row is mostly fir. Keep a few young firs among the
      // broadleaf trees on the field side and gaps in the high canopy.
      const fir=i%2===1 && i!==7 || i===2 || i===12 || i===18;
      const h=fir ? 12.45+2.92*Math.sin(.71*i)+4.1*belt():7.8+5.4*belt();
      // Keep the highest needles below the 1 in 50 approach surface.
      // Allow six metres for the runway-facing edge of the crown.
      const ceiling=(u-strip.start-6)/50-fieldRise(u,v)-.35;
      tree(u,v,Math.min(h,ceiling),fir ? "fir":"alder");
    }
    for(const side of [-1,1])for(let i=0;i<6;i++){
      const x=758.7+Math.sin(i*2.1+side),z=-1150+side*(15.5+i*5.98);
      tree(x,side>0 && i===0 ? trailhead.z-3.38:z,5.12+.53*Math.cos(i+side),"apple");
    }
    // Plant in loose groups along the ridge, with breaks for the views
    // from both junctions and room to turn machinery above the cuts.
    const windbreak=(x:number,z:number,h:number)=>tree(x,z,h,"shelter");
    const edge=seeded(34919);
    for(let i=0;i<48;i++){
      if(i%11===6 || i%15===2)continue;
      const x=923+i*6.27+edge()*2.8;
      const z=orchardLane(x)-79-8*Math.cos(i*.4)-edge()*5.5;
      windbreak(x,z,7.14+edge()*4.5);
      if(i%3!==0)windbreak(x+3.28,z+5.1,3.6+edge()*3.5);
    }
    for(const side of [-1,1])for(let i=0;i<11;i++){
      const x=995+side*(17+edge()*7.1);
      tree(x,-1087+i*6.13,6.47+edge()*4.16);
    }
    // Windbreaks follow the short ends of the two fields rather than
    // the road. Keep an open turning strip outside the last seed drill.
    for(const side of [-1,1])for(let i=0;i<(side<0 ? 11:8);i++){
      if(i===4)continue;
      // Ease the windbreak away from the outside of the hay turn.
      // Leave room for a pickup's front overhang as it follows the ruts.
      const setback=side<0 ? 3.72*(1-T.MathUtils.smoothstep(Math.abs(i-6.5),.5,2.5)):0;
      const x=(side<0 ? 1213:1224)+Math.sin(i*.7)*2.2+edge()*2.5+setback;
      const z=orchardLane(x)+side*(11.8+5.4*i+2.2*edge());
      windbreak(x,z,7.2+edge()*5.4);
      if(i%3===1)windbreak(x+3.54,z+side*1.76,3.62+edge()*2.43);
    }
  }
  return {clear,tree,yards:build,pump,path};
}
