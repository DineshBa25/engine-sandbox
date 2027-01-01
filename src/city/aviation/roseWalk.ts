import * as T from "three";
import {seeded,type obstacles,type Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {Batch} from "./bayPavement";
import type {sprays} from "./foliage";
import {homesteads,waterButt,type Homestead} from "./farmGround";
import {flagstone} from "./farmFinishes";

// The seven level gardens have space for a walk behind the tap. The
// first farm has a rising hayfield and stock fence here instead.
export const hasWalk=(h:Homestead)=>h!==homesteads[0];
const axis=waterButt.x,posts=[15.17,17.65],seat=21.43,half=1.41;
const cedar="#845631",gold="#c18b54",wood="#a87141",iron="#293c39";
const bed={center:4.26,width:5.48,z:16.21,depth:1.17};
const sides=[-1,1];

export function roseWalk(b:Batch){
  const box=(tone:string,u:number,y:number,z:number,l:number,h:number,w:number)=>
    b.box(tone,[axis+u,y,z],l,h,w);
  // Separate, bevelled flags with a grass joint on both sides.
  for(let i=0;i<15;i++){
    const z=12.865+.605*i,cut=.127*Math.sin(i*2.4);
    for(const s of sides)flagstone(b,axis+s*.31+cut*.5,z,.603-s*cut,.587,i+(s+1)/2);
  }
  for(const side of sides){
    const a=side*half;
    for(const z of posts){
      box(iron,a,.091,z,.205,.272,.205);
      box(cedar,a,1.455,z,.157,2.493,.157);
      box(gold,a,.244,z,.184,.056,.184);
      box(wood,a,2.59,z,.247,.098,.254);
      b.span(wood,[axis+a,2.141,z],[axis+a*.61,2.69,z],.109);
      b.span(wood,[axis+a,2.141,z],[axis+a,2.69,z+(z<16 ? .55:-.55)],.109);
    }
    box(cedar,a,2.74,16.41,.179,.178,3.37);
    for(let j=0;j<5;j++)box(wood,a,.52+j*.43,16.41,.063,.061,2.398);
    for(let i=0;i<4;i++){
      const z=15.45+i*.643;
      b.span("#65402a",[axis+a,-.06,z],[axis+a+.075,1.07,z-.1],.042);
      b.span("#65402a",[axis+a+.075,1.07,z-.1],[axis+a,2.74,z+.18],.032);
    }
    // Low raised beds with an open timber espalier. Recess the metal
    // ties into the rails and leave room to weed along both faces.
    const u=side*bed.center;
    box("#432f1f",u,.125,bed.z,5.39,.459,1.07);
    for(const s of sides){
      const z=bed.z+s*.557;
      for(let j=0;j<3;j++)box(j===2 ? gold:cedar,u,.044+.143*j,z,bed.width,.136,.059);
      box(cedar,u+2.702*s,.185,bed.z,.067,.421,1.05);
      for(let j=-2;j<=2;j++)box(iron,u+j*1.269,.177,z+.039*s,.074,.374,.029);
    }
    for(let j=-1;j<=1;j++){
      box(wood,u+2.58*j,1.163,16.51,.123,1.756,.123);
      box(gold,u+2.58*j,2.073,16.51,.181,.067,.181);
    }
    for(let i=0;i<4;i++)box(cedar,u,.765+.393*i,16.43,5.396,.052,.051);
    for(let i=-7;i<=7;i++)if(i!==0)box(wood,u+.324*i,1.142,16.39,.036,1.76,.034);
    // Hooded brass lanterns face the garden. The dark corner bars
    // remain visible against the same glass used by the path lamps.
    const z=posts[0]-.214;
    box(iron,a,2.046,posts[0]-.14,.062,.066,.22);
    box("#ffd688",a,1.882,z,.162,.262,.162);
    for(const i of sides)for(const j of sides)
      box(iron,a+i*.084,1.882,z+j*.084,.018,.273,.018);
    for(const i of sides)box(iron,a,1.882+i*.142,z,.218,.034,.218);
    b.addOwned(new T.ConeGeometry(.207,.114,4).rotateY(Math.PI/4),"#89613d",[axis+a,2.091,z]);
    // Slatted oak seat, with its cup rest to the right.
    const leg=.822*side;
    box(iron,leg,.342,seat,.082,.088,.638);
    for(const i of sides)box(iron,leg,.158,seat+.221*i,.079,.455,.087);
    box(iron,leg,.715,seat+.274,.068,.769,.068);
    box(iron,leg,.504,seat-.197,.067,.408,.062);
    box(wood,leg,.719,seat,.14,.056,.573);
  }
  for(let j=0;j<9;j++)box(j%2 ? gold:wood,0,2.883,14.89+j*.38,3.754,.132,.087);
  for(let j=0;j<4;j++){
    box(j%2 ? gold:wood,0,.415,seat-.205+j*.126,1.845,.059,.117);
    box(wood,0,.586+.152*j,seat+.211,1.851,.135,.047);
  }
}

// Plant in short runs. The garden's existing camera partition can skip
// the far bed and rear shrubs when looking across one window box.
export function roseBeds({tuft}:ReturnType<typeof sprays>){
  const rng=seeded(52032);
  for(const side of sides){
    for(let j=0;j<32;j++){
      const x=axis+side*(1.7+.165*j);
      const height=1.42+.387*Math.cos(.492*j+side)+rng()*.43;
      tuft(2,x,.32,16.264,.68,height,rng()*3,"#bfd88e",2);
      if(j%2)tuft(3,x,height-.266,16.091,.735,.686,rng()*3,"#ffe5d7",2);
      tuft(j%3 ? 5:4,x,.326,15.899,.46,.34+.25*rng(),rng()*3,"#ffe8ac",2);
    }
    // Train several canes across each screen. Short sprays avoid
    // stretching the leaf artwork across the height of a whole post.
    for(let stem=0;stem<4;stem++)for(let i=0;i<11;i++){
      const z=15.45+stem*.643+.151*Math.sin(i*.67+stem);
      const x=axis+side*(half+.135*Math.sin(i*1.17+stem*2.8));
      const h=.21+.229*i;
      const size=.417+.298*rng();
      const bloom=i>1 && (i+stem*2)%3===1;
      tuft(bloom ? 3:2,x,h,z,size,.86*size,.81*i+stem,bloom ? "#ffcfdb":"#c5e291",2);
    }
    for(let j=0;j<26;j++){
      const z=12.58+.315*j;
      const x=axis+side*(.847+rng()*.211);
      if(z<15.72 || z>17.2)tuft(j%5 ? 4:5,x,-.078,z,.51,.29+rng()*.258,rng()*3,"#ffedcf",2);
    }
    for(let i=0;i<24;i++){
      const x=axis+side*(1.4+.308*i);
      const z=21.11+1.36*Math.sin(i*.19)+.65*rng();
      const h=1.1+rng()*.94+.74*Math.cos(.4*i+side);
      tuft(i%6 ? 2:3,x,-.09,z,1.58,h,rng()*3,"#c3dd9f");
    }
  }
  for(let i=0;i<9;i++)for(let j=-4;j<=4;j++){
    const x=axis+j*.38+.23*(rng()-.5),z=14.91+i*.38+.2*(rng()-.5);
    tuft(2,x,2.797,z,.73,.326+rng()*.285,rng()*3,"#c0dc95",2);
    if(!i || i===8 || Math.abs(j)===4)
      tuft(3,x,2.5+rng()*.335,z+(i===0 ? -.136:.128),.587,.546,rng()*3,"#ffe1c9",2);
  }
}

export function borderWalk(h:Homestead,solids:ReturnType<typeof obstacles>){
  if(!hasWalk(h))return;
  const add=(u:number,z:number,l:number,w:number,top:number,bottom=-1)=>
    solids.add(h.x+axis+u,h.z+h.side*z,l,w,h.level+top,h.level+bottom);
  for(const side of sides){
    add(side*bed.center,bed.z,bed.width,bed.depth,2.1);
    add(side*half,16.41,.198,2.69,2.74);
  }
  add(0,16.41,3.75,3.36,3.16,2.64);
  add(0,seat,1.89,.652,1.1);
}

export function roseSeat(h:Homestead,p:Pose):Encounter|undefined{
  const x=h.x+axis,z=h.z+h.side*seat,front=(z-p.z)*h.side;
  if(!hasWalk(h) || front<.56 || front>2.17 || Math.abs(p.x-x)>1.22 || Math.abs(p.height-h.level)>.084)return;
  const name="Kitchen garden";
  return {x,z,name,line:"Rose walk",action:"Sit in garden",reply:"",
    place:{name,stool:{x,z},picnic:true,heading:h.side*Math.PI/2,pitch:-.018,
      cup:{x:x+.822,z,y:h.level+.747}}};
}
