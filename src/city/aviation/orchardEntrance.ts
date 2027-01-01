import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {Lighting} from "../lighting";
import type {obstacles} from "../plan";
import type {Lamp} from "./bayLights";
import type {Batch} from "./bayPavement";
import {fieldRise,mailboxPost,orchardEntry,packingHouse,visitorSign,visitorTurn} from "./farmGround";
import {sandstone} from "./farmFinishes";
import {applePanel,paintBoard,paintFruit,paintTurn} from "./orchardBoard";

const {x,z,half,bay,bulb}=orchardEntry;
const brass="#d2a150",iron="#213936",oak="#89613d",cedar="#a87143";
const ground=(u:number,v:number)=>fieldRise(u,v)-.09;
type Solids=ReturnType<typeof obstacles>;
type V=[number,number,number];

// Half stones alternate on the returns. A recessed core shows through
// the mortar gaps, and the cap overhangs the last course on four sides.
function pier(b:Batch,u:number,y:number){
  b.box("#716351",[u,y+.306,z],.454,.724,.454);
  for(let i=0;i<4;i++){
    const w=.518-.016*i,h=y+.043+i*.178;
    for(const s of [-1,1]){
      const color=sandstone[(i+(s<0 ? 2:1))%4];
      if(i%2)b.box(color,[u+s*w/4,h,z],w/2-.012,.166,w);
      else b.box(color,[u,h,z+s*w/4],w,.166,w/2-.012);
    }
  }
  b.box(sandstone[1],[u,y+.711,z],.57,.086,.57);
  b.box(sandstone[3],[u,y+.773,z],.513,.038,.513);
  b.box(iron,[u,y+.843,z],.318,.112,.318);
  b.box(oak,[u,y+1.37,z],.272,.97,.272);
  for(const h of [.927,1.806])b.box(brass,[u,y+h,z],.284,.032,.284);
  b.box(iron,[u,y+1.89,z],.366,.094,.366);
}

function lantern(b:Batch,lamp:Lamp,u:number,y:number){
  const h=y+bulb;
  b.box(brass,[u,h-.156,z],.29,.062,.29);
  b.box("#ffd688",[u,h,z],.227,.26,.227);
  for(const s of [-1,1])for(const t of [-1,1])
    b.box(iron,[u+s*.111,h,z+t*.111],.028,.283,.028);
  b.box(iron,[u,h+.147,z],.418,.052,.418);
  b.addOwned(new T.CylinderGeometry(.071,.292,.132,4).rotateY(Math.PI/4),iron,[u,h+.238,z]);
  b.box(brass,[u,h+.333,z],.102,.069,.102);
  for(const s of [-1,1])lamp(-z+s*.119,u,h,"#ffcb78",.61);
}

// A curved steel shell with a rolled rim, a separate end door and
// carrier flag. Its mouth faces the drive, clear of the STOP post.
function mailbox(b:Batch,solids:Solids){
  const u=mailboxPost.x-.19,v=mailboxPost.z,y=ground(u,v);
  const red="#ad3829",clasp="#efb868",h=y+1.092;
  b.box(oak,[u+.19,y+.49,v],.149,1.136,.149);
  b.box(cedar,[u,h-.059,v],.692,.114,.174);
  b.span(oak,[u+.19,y+.629,v],[u-.185,y+1.014,v],.081);
  b.box(iron,[u,h+.017,v],.638,.038,.28);
  b.box(red,[u,h+.112,v],.606,.169,.256);
  function arc(dx:number,i:number,r:number):V{
    const a=i*Math.PI/10;
    return [u+dx,h+.196+r*Math.sin(a),v+r*Math.cos(a)];
  }
  for(let i=0;i<10;i++){
    const a=arc(-.303,i,.128),c=arc(.303,i+1,.128);
    b.faces(red,[a,arc(.303,i,.128),c,a,c,arc(-.303,i+1,.128)]);
    for(const s of [-1,1]){
      const p=arc(s*.318,i,.138),q=arc(s*.318,i+1,.138);
      b.faces(s<0 ? "#c44730":red,[p,q,[p[0],h+.196,v]]);
      b.faces(clasp,[p,arc(s*.299,i,.127),q,q,arc(s*.299,i,.127),arc(s*.299,i+1,.127)]);
    }
  }
  for(const s of [-1,1]){
    b.box(red,[u+s*.31,h+.11,v],.016,.172,.27);
    for(const t of [-1,1])b.box(clasp,[u+s*.309,h+.112,v+t*.134],.018,.168,.009);
  }
  b.box(iron,[u-.294,h+.343,v],.142,.018,.047);
  b.box(clasp,[u-.362,h+.318,v],.024,.071,.062);
  b.box(iron,[u-.103,h+.137,v-.139],.089,.089,.029);
  b.box("#ec441c",[u-.103,h+.311,v-.163],.036,.354,.019);
  b.box("#ec441c",[u-.037,h+.463,v-.164],.11,.093,.023);
  b.box(clasp,[u-.103,h+.139,v-.178],.033,.033,.011);
  solids.add(u,v,.73,.36,y+1.61,y-.06);
}

function fenceReturns(b:Batch,solids:Solids,lamp:Lamp){
  for(const side of [-1,1]){
    let u=x+side*half,h=ground(u,z);
    pier(b,u,h);
    lantern(b,lamp,u,h);
    solids.add(u,z,.57,.57,h+2.49,h-.1);
    for(let i=0;i<4;i++){
      const a=u+side*bay,y=ground(a,z);
      if(!i && side<0){
        pier(b,a,y);
        b.box(brass,[a,y+1.95,z],.312,.038,.312);
        solids.add(a,z,.57,.57,y+1.97,y-.1);
      }else{
        b.box(oak,[a,y+.7,z],.211,1.58,.211);
        b.box("#dfcda1",[a,y+1.52,z],.247,.076,.247);
        for(const rail of [.5,.919,1.31])
          b.span(cedar,[u,h+rail,z+.046],[a,y+rail,z+.046],.116);
        if(!i)b.span(oak,[u,h+.44,z-.075],[a,y+1.31,z-.075],.115);
      }
      solids.add((u+a)/2,z,bay+.21,.27,Math.max(h,y)+(i || side>0 ? 1.56:1.96),Math.min(h,y)-.1);
      u=a;h=y;
    }
  }
}

// The two double-sided signs and both yard panels share one opaque draw.
// Keep the sign separate from the timber rails, even on the return trip.
export function entranceBoards(b:Batch,solids:Solids,lamp:Lamp,light:Lighting){
  fenceReturns(b,solids,lamp);
  mailbox(b,solids);
  const captions=[["APPLES   &   CIDER"],["ORCHARD WALK","left"],["VISITORS  ·  25 m","right"],["ORCHARD WALK","ahead"]] as const;
  const map=canvasMap(896,2030,c=>{
    c.scale(.875,.875);
    for(const [i,[caption,arrow]] of captions.entries()){
      paintBoard(c,!!(i%2),caption,arrow);
      c.translate(0,320);
    }
    paintTurn(c);c.translate(0,320);
    paintFruit(c);
  });
  map.anisotropy=8;
  const points:number[]=[],uv:number[]=[],index:number[]=[];
  function face(i:number,a:number,y:number,v:number,nx:number,nz:number,w:number,rows=1){
    const first=points.length/3;
    for(const j of [0,1])for(const k of [0,1]){
      const offset=(k-.5)*w;
      points.push(a+nz*offset+nx*.098,y+(j-.5)*w*.3125*rows,v-nx*offset+nz*.098);
      uv.push(k,1-(i+.005+(1-j)*(rows-.01))/7.25);
    }
    index.push(first,first+1,first+2,first+2,first+1,first+3);
  }
  const mid=x-half-bay/2,h=ground(mid,z)+1.287;
  b.box(iron,[mid,h,z],3.128,.99,.173);
  for(const s of [-1,1]){
    b.box(cedar,[mid,h+s*.527,z],3.138,.092,.249);
    b.box(brass,[mid,h+s*.501,z],3.082,.022,.261);
    face(s<0 ? 0:1,mid,h,z,0,s,3.062);
  }
  b.box(iron,[mid,h+.593,z],3.136,.073,.386);
  // Recess the lead-in board behind the road fence. Its two feet
  // descend independently, so neither floats over the falling verge.
  const {x:turn,z:v,post}=visitorSign,y=ground(turn,v)+2.09;
  b.box(iron,[turn,y,v],.173,1.095,3.44);
  for(const s of [-1,1]){
    const p=v+s*post,foot=ground(turn,p)-.097;
    b.box(oak,[turn,(foot+y+.68)/2,p],.224,y+.68-foot,.224);
    b.box(iron,[turn,y+.716,p],.283,.076,.283);
    b.box(cedar,[turn,y+s*.586,v],.226,.097,3.42);
    b.span(oak,[turn,y-1.164,p],[turn,y-.581,p-s*.654],.104);
    solids.add(turn,p,.235,.235,y+.76,foot);
    face(s<0 ? 2:3,turn,y,v,s,0,3.287);
  }
  solids.add(turn,v,.23,3.35,y+.66,y-.66);
  // Approaching from Orchard Walk, increasing X is on the driver's left.
  // Keep the near post behind the gravel lip and the other off the barn.
  const {x:tx,z:tz,level:foot}=visitorTurn;
  for(const s of [-1,1]){
    const a=tx+1.22*s;
    b.box(oak,[a,foot+1.06,tz+.144],.163,2.33,.166);
    b.box(iron,[a,foot+2.234,tz+.144],.193,.056,.189);
    b.span(cedar,[a,foot+.66,tz+.145],[a-.41*s,foot+1.128,tz+.145],.093);
    solids.add(a,tz+.144,.17,.17,foot+2.27,foot);
  }
  b.box(iron,[tx,foot+1.61,tz],2.874,.939,.17);
  b.box(cedar,[tx,foot+1.095,tz],2.945,.092,.223);
  b.box(iron,[tx,foot+2.125,tz-.124],2.963,.089,.468);
  b.box("#ffdc96",[tx,foot+2.064,tz-.253],2.51,.05,.076);
  solids.add(tx,tz,2.96,.42,foot+2.18,foot+1.041);
  face(4,tx,foot+1.61,tz,0,-1,2.797);
  // Recess a signboard between the first window and the downpipe.
  const a=packingHouse.x+applePanel.x,hp=packingHouse.level+applePanel.y,wall=packingHouse.z+applePanel.z;
  b.box(oak,[a,hp,wall],4.249,3.045,.16);
  for(const s of [-1,1])b.box(iron,[a,hp+s*1.513,wall],4.31,.071,.263);
  face(5,a,hp,wall,0,-1,4.194,2.25);
  b.box(iron,[a,hp+2.157,wall-.31],.074,.074,.82);
  b.span(iron,[a,hp+1.813,wall],[a,hp+2.149,wall-.51],.06);
  b.addOwned(new T.CylinderGeometry(.072,.295,.19,12),iron,[a,hp+2.022,wall-.692]);
  b.addOwned(new T.SphereGeometry(.107,10,6),"#ffe3a3",[a,hp+applePanel.bulb,wall-.692]);
  lamp(-wall+.692,a,hp+applePanel.bulb,"#ffd492",.85);
  const g=new T.BufferGeometry().setIndex(index);
  g.setAttribute("position",new T.Float32BufferAttribute(points,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const mat=new T.MeshBasicMaterial({map,toneMapped:false});
  mat.onBeforeCompile=s=>{
    s.uniforms.night=light.lamps;
    s.fragmentShader="uniform float night;\n"+s.fragmentShader.replace("#include <map_fragment>",
      `#include <map_fragment>
       float row=4.-(1.-vMapUv.y)*7.25;
       float along=row>3. ? vMapUv.x:1.-vMapUv.x;
       float pool=1.-smoothstep(0.,1.2,length(vec2(along,.39*(1.-fract(row)))));
       vec3 paintLight=row>2. ? vec3(.94,.74,.49)*(.35+.65*pool):vec3(.46,.42,.32);
       if(row<0.){
         float t=row< -1. ? (-1.-row)/2.25:-row;
         float r=length(vec2((vMapUv.x-.5)*1.54,t));
         paintLight=vec3(1.,.77,.48)*(.24+.96*(1.-smoothstep(.0,1.36,r)));
       }
       diffuseColor.rgb*=mix(vec3(1.),paintLight,night);`);
  };
  const signs=new T.Mesh(g,mat);
  signs.name="Orchard Walk / farm entrance";
  return signs;
}
