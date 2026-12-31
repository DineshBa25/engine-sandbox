import * as T from "three";
import {sign} from "./concourse";
import type {Tree} from "./foliage";
import {orchardBoard} from "./orchardBoard";
import {farmTruck} from "./farmTruck";
import {hayMeadow,shelterRow} from "./hayMeadow";
import {farmhouse} from "./farmhouse";
import {yards,fieldRise,footway,gateOrchard,orchardLane,roads,visitorBay,driveOrchard} from "./farmGround";
import {seeded,type obstacles} from "../plan";
import {ridge} from "./sunflowerPlot";
import type {Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";

type V=[number,number,number];

const leaf=["#cadcae","#b5cbbf","#c9d9ca","#f0df9c","#ffefaf","#93bfbf"];
const appleLeaf=["#e9f5c4","#c2dec8","#d2ebd2","#f5efb5","#fff6ce","#b3d6da"];
const roof=["#813e2b","#555957","#aa5036","#768688","#9d8872"];
export function steadings(b:Batch,c:CanvasRenderingContext2D,solids:ReturnType<typeof obstacles>,
  lamp:Lamp,trees:Tree[],bales:T.Vector3[][]){
  const rng=seeded(111357);
  function clear(x:number,z:number){
    return yards.every(y=>Math.abs(x-y.x)>86 || Math.abs(z-y.z)>70 &&
      (Math.abs(x-y.x)>14 || (z-y.z)*(z-y.z+y.d)>0));
  }
  function tree(x:number,z:number,h:number,apple=false){
    const r=h*(apple ? .43+rng()*.093:.224+rng()*.238);
    c.fillStyle="#1a2b2386";
    c.beginPath();c.ellipse(x+h*.27,z-h*.19,r*1.62,r*1.16,-.62,0,Math.PI*2);c.fill();
    const palette=apple ? appleLeaf:leaf;
    const tint=palette[Math.floor(rng()*palette.length)];
    const y=fieldRise(x,z);
    const turn=rng()*Math.PI*2;
    if(x<998 && Math.abs(z-footway(x))<9 || roads.some(road=>Math.abs(z-road(x))<7))return;
    const alder=!apple && Math.abs(x-yards[0].x)<72 && Math.abs(z-yards[0].z)<55;
    trees.push({x,z,y,r,h,tint,turn,apple,alder});
    solids.add(x,z,.22*r,.22*r,y+h);
    solids.add(x,z,1.45*r,1.45*r,y+h,y+h*.36);
  }
  function barn(b:Batch,x:number,z:number,l:number,w:number,h:number,tin:string,wall:string,y=0){
    const peak=y+h+Math.min(5,w*.19);
    const a:V=[x-l/2,y+h,z-w/2],d:V=[x+l/2,y+h,z-w/2];
    const u:V=[x-l/2,y+h,z+w/2],v:V=[x+l/2,y+h,z+w/2];
    const g:V=[x-l/2,peak,z],k:V=[x+l/2,peak,z];
    c.fillStyle="#27301b85";c.fillRect(x-l/2+3,z-w/2-4,l,w);
    b.box(wall,[x,y+h/2-.05,z],l,h+.1,w);
    b.faces(tin,[a,g,d,g,k,d,u,v,g,g,v,k]);
    b.faces(wall,[a,u,g,d,k,v]);
    b.box("#505a53",[x,peak,z],l+.26,.26,.32);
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
      b.box("#dedac2",[x,y+h-.11,z+sign*w*.5],l,.24,.31);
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
        b.box("#d3ceb8",[bx,y+h*.54,bz+.16*sign],.14,h*.26,.086);
        b.box("#e8e1cb",[bx,y+h*.54,bz+.17*sign],l*.13,.083,.089);
      }
      for(const i of [-1,1]){
        b.box("#e8ddbc",[side,y+h*.32,z+i*w*.22],.44,h*.65,.26);
        b.span("#f6ead3",[side+.161*sign,y+h*.05,z+i*w*.204],[side+.161*sign,y+h*.61,z],.134);
        if(l>28)b.span("#f6ead3",[side+.178*sign,y+h*.61,z+i*w*.204],[side+.178*sign,y+h*.05,z],.121);
        b.span("#f9edda",[side+.13*sign,y+h-.021,z+i*w*.51],[side+.13*sign,peak+.044,z],.227);
        b.box("#fff4db",[side,y+h*.5,z+i*(w*.5-.06)],.228,h,.235);
      }
    }
    solids.add(x,z,l,w,peak+(l>28 ? 2.22:.14));
  }
  function* build(group:(x:number,z:number)=>Batch){
    for(const {x,z,d,kind,level:y} of yards){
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
      if(visitor)hayMeadow(b,solids);
      if(visitor){
        c.fillStyle="#27301b85";c.fillRect(x-36,z-21,32,16);
      }else barn(b,x-23,z-9*s,32,16,6,kind==="house" ? "#495553":color,kind==="house" ? "#a64433":"#d4cdaf",y);
      if(visitor){
        c.fillStyle="#27301b85";c.fillRect(x-32,z+6.5,20,13);
      }else barn(b,x-25,z+17*s,20,13,5,"#515659","#cdc8b5",y);
      const pad=kind==="dairy";
      if(pad){
        barn(b,x+25,z+s*12,43,22,8,"#ac503b","#cbbaa2",y);
        for(const v of [17,31]){
          b.addOwned(new T.CylinderGeometry(5,5,15,12),"#b7baba",[x+v,y+7.42,z-s*16]);
          b.addOwned(new T.ConeGeometry(5.3,3,12),"#818887",[x+v,y+16.4,z-s*16]);
          solids.add(x+v,z-s*16,10,10,y+18);
        }
      }else if(kind==="grower"){
        // Translucent-looking hoops with a long skylight at the ridge.
        for(let i=0;i<4;i++){
          const x1=x+10+i*13;
          b.addOwned(new T.CylinderGeometry(5.6,5.6,61,8,1,false,-Math.PI/2,Math.PI)
            .rotateX(-Math.PI/2),"#c5d4c7",[x1,y-.09,z]);
          b.box("#e3e4d9",[x1,y+5.54,z],2,.18,60);
          solids.add(x1,z,11.2,61,y+5.66);
        }
      }else{
        farmhouse(b,c,solids,lamp,x+23,y,z+14*s,s);
        for(const i of [-1,1]){
          const a=x+23+i*11.5,d=z+s*5.5;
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
      if(visitor)farmTruck(b,truck,y,z);
      else{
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
      if(visitor)solids.add(truck,z-.155,2.51,8.17,y+2.68);
      else solids.add(truck,z,2.45,7.94,y+2.68);
      for(const sign of [-1,1]){
        const gx=x+sign*4.31,gz=z-d+14*s,level=fieldRise(gx,gz);
        b.box("#805b37",[gx,level+.73,gz],.28,1.72,.28);
        b.box("#dcdab9",[gx,level+1.59,gz],.32,.19,.32);
        solids.add(gx,gz,.31,.31,level+1.68);
      }
      b.box("#60594b",[x-7,y+2.16,z+6*s],.19,4.56,.19);
      b.box("#39464a",[x-6.6,y+4.4,z+6*s],1.04,.14,.34);
      lamp(-z-s*6,x-6.24,y+4.25,"#ffc581",1.24);
      solids.add(x-7,z+6*s,.19,.19,y+4.55);
      if(kind!=="house")lamp(-z-s*23,x+24,y+(pad ? 8:5),"#ffd995",1.09);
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
  function bridge(x:number,z:number,angle:number){
    const deck=(length:number,h:number,w:number,y:number,side:number,tint:string,along=0)=>{
      const g=new T.BoxGeometry(length,h,w).translate(along,0,side).rotateY(-angle);
      b.addOwned(g,tint,[x,y,z]);
    };
    deck(62,.63,9,.2,0,"#636562");
    for(const sign of [-1,1]){
      deck(62,1.26,.6,.97,4.31*sign,"#c7c6b6");
      const slope=new T.BoxGeometry(6.05,.28,9).rotateZ(-sign*Math.atan2(.605,6))
        .translate(34*sign,.076,0).rotateY(-angle);
      b.addOwned(slope,"#858784",[x,0,z]);
      lamp(-z-sign*4,x+sign*29,1.85,"#ffc480",.87);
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
    for(const side of [-1,1]){
      for(let i=0;i<7;i++){
        const v=-1150+side*(10.92+3.31*i);
        b.box("#815535",[755.74,.595,v],.194,1.44,.194);
        b.box("#d7b97e",[755.74,1.345,v],.243,.078,.243);
        if(i)for(const y of [.42,.93])b.box("#ae8050",[755.62,y,v-side*1.655],.103,.152,3.31);
      }
      solids.add(755.68,-1150+20.85*side,.32,20.08,1.39);
    }
    // Delineators face the oncoming driver. Leave gaps at both turns.
    for(let x=764;x<1180;x+=24)for(const side of [-1,1]){
      if(side>0 && (Math.abs(x-995)<13 || Math.abs(x-1154)<13))continue;
      const z=orchardLane(x)+4.1*side,y=fieldRise(x,z);
      b.box("#e9e6cc",[x,y+.39,z],.075,1.01,.125);
      b.box("#233438",[x,y+.735,z],.086,.22,.13);
      b.box("#f8c776",[x-.048*side,y+.756,z],.02,.095,.085);
      lamp(-z,x-side*.064,y+.756,"#ffd887",.31);
    }
    const turn=1127,tz=orchardLane(turn)+5.6,ty=fieldRise(turn,tz);
    b.box("#765639",[turn,ty+.97,tz],.18,2.26,.18);
    b.box("#224438",[turn,ty+2,tz],.15,1.08,3.22);
    sign(root,[turn-.102,ty+2,tz],3.18,1.03,"Orchard Farm  →","Visitors     /     25 m",-Math.PI/2,"#224438");
    solids.add(turn,tz,.18,.18,ty+2.55);
    // Frame the turn off Orchard Walk with short fence returns. Step
    // the rails with the slope and leave the gravel drive open.
    const first=yards[0],gateZ=first.z-first.d+14;
    for(const side of [-1,1]){
      let gx=first.x+side*4.31,gy=fieldRise(gx,gateZ);
      const stain="#805b37";
      if(side===-1){
        const mid=gx-1.68,base=fieldRise(mid,gateZ);
        b.box("#f1dbaf",[mid,base+1.18,gateZ],3.26,1.05,.132);
        b.box("#244339",[mid,base+1.18,gateZ],3.17,.95,.16);
        sign(root,[mid,base+1.18,gateZ-.092],3.09,.89,"Orchard Farm","House and garden",Math.PI,"#244339");
        b.box("#4b4839",[mid,base+1.756,gateZ],3.45,.1,.36);
      }
      for(let i=0;i<4;i++){
        const nx=gx+side*3.36,ny=fieldRise(nx,gateZ);
        b.box(stain,[nx,ny+.64,gateZ],.216,1.55,.216);
        b.box("#dcdab9",[nx,ny+1.432,gateZ],.246,.104,.246);
        for(const h of [.41,.83,1.19])b.span("#a37d52",[gx,gy+h,gateZ+.042],[nx,ny+h,gateZ+.042],.116);
        if(i===0 && side===1)b.span("#805b37",[gx,gy+.37,gateZ-.02],[nx,ny+1.2,gateZ-.02],.118);
        solids.add((gx+nx)/2,gateZ,3.44,.24,Math.max(gy,ny)+1.47);
        gx=nx;gy=ny;
      }
    }
    // Only mark the arrival end. The other end crosses the garden walk.
    const px=visitorBay.x-3.56,pz=visitorBay.z+2.15,py=visitorBay.height;
    b.box("#785639",[px,py+.55,pz],.164,1.32,.164);
    b.box("#f1dbaf",[px,py+.714,pz],.189,.113,.189);
    solids.add(px,pz,.17,.17,py+1.76);
    b.box("#254539",[px,py+1.36,pz],.14,.69,1.58);
    sign(root,[px-.09,py+1.36,pz],1.54,.64,"P   Visitors","Garden gate  →",-Math.PI/2,"#254539");
    b.box("#4c4639",[px,py+1.73,pz],.31,.08,1.67);
    lamp(-pz,px-.16,py+1.662,"#ffe6ac",.55);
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
        tree(x,footway(x)-10.3-row*8,5.95+Math.sin(i*2.35+row)*.9,true);
      }
    }
    for(let i=0;i<4;i++){
      const x=765+8.4*i;
      tree(x,footway(x)+9.6,7.5+.7*Math.cos(i));
    }
    // Low orchard rows frame the approach. Keep the cross lane, the
    // sight lines at the turn and a tractor headland by the wheat clear.
    for(const group of driveOrchard)for(const {x,z,h} of group)tree(first.x+x,first.z+z,h,true);
    for(let i=0;i<17;i++){
      const x=1018+i*6.28;
      for(let j=0;j<3;j++)tree(x,orchardLane(x)-13.6-j*6.2,4.48+.58*Math.cos(i+j*2),true);
    }
    for(const {x,z,h} of gateOrchard)tree(first.x+x,first.z+z,h,true);
    // Two staggered rows along the high edge of the grain field. Leave
    // the turn strip open around the ends of the planted rows.
    const belt=seeded(4410);
    for(let i=0;i<21;i++){
      const u=ridge.x+ridge.length+4.6+i%2*4.3+belt()*1.9;
      const v=ridge.z-5+4.2*i+belt()*1.32;
      tree(u,v,7.8+belt()*5.4);
    }
    for(const side of [-1,1])for(let i=0;i<6;i++){
      const x=758.7+Math.sin(i*2.1+side),z=-1150+side*(15.5+i*5.98);
      tree(x,z,5.12+.53*Math.cos(i+side),true);
    }
    // Plant in loose groups along the ridge, with breaks for the views
    // from both junctions and room to turn machinery above the cuts.
    const edge=seeded(34919);
    for(let i=0;i<48;i++){
      if(i%11===6 || i%15===2)continue;
      const x=923+i*6.27+edge()*2.8;
      const z=orchardLane(x)-79-8*Math.cos(i*.4)-edge()*5.5;
      tree(x,z,7.14+edge()*4.5);
      if(i%3!==0)tree(x+3.28,z+5.1,3.6+edge()*3.5);
    }
    for(const side of [-1,1])for(let i=0;i<11;i++){
      const x=995+side*(17+edge()*7.1);
      tree(x,-1087+i*6.13,6.47+edge()*4.16);
    }
  }
  return {clear,tree,yards:build,bridge,pump,path};
}
