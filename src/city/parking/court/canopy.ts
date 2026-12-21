import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {model} from "../../harbor/model";
import {seeded} from "../../plan";
import {leaf} from "../../highlands/interiors/decor";
import type {City} from "../../scenery";
import {charcoal,cedar,ivory,gold,sand,type Kit} from "../kit";

const width=4.5,first=-1.23,centre=first+width*3;
const sage="#799142",pine="#415e38",bronze="#88532e",patina="#226361";

// One cell texture for both banks. All module dividers are modelled so
// the bright anodised edges still catch the sun at a grazing angle.
function collector(root:T.Group,b:Kit["b"]) {
  const map=canvasMap(256,256,c=>{
    c.fillStyle="#879da4";c.fillRect(0,0,256,256);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++) {
      c.fillStyle=["#1d394e","#254459","#25425c","#223c55"][(i*11+j*3)%4];
      const x=64*i,y=64*j;
      c.beginPath();c.roundRect(x+1,y+1,62,62,6);c.fill();
      c.fillStyle="#678996";
      for(let a=0;a<3;a++)c.fillRect(x+11+20*a,y+1,1.4,62);
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(10.5,3.5);
  const panel=new T.InstancedMesh(new T.PlaneGeometry(6.914,2.137),
    new T.MeshStandardMaterial({map,metalness:.31,roughness:.27}),6);
  panel.name="Glasshouse / photovoltaic canopy";
  const steel="#b8c4bb",pitch=.146;
  let index=0;
  for(const s of [-1,1])for(const x of [centre-7.55,centre,centre+7.55]){
    const z=1.464*s;
    const tilt=s*pitch;
    const m=new T.Matrix4().makeRotationX(tilt-Math.PI/2).setPosition(x,4.864,z);
    panel.setMatrixAt(index++,m);
    b.add(new T.BoxGeometry(7,.111,2.226).rotateX(tilt),charcoal,[x,4.799,z]);
    for(let i=-3;i<=3;i++)
      b.add(new T.BoxGeometry(i%3 ? .032:.052,.076,2.207).rotateX(tilt),steel,[x+1.156*i,4.861,z]);
    for(const d of [-1,1]){
      b.add(new T.BoxGeometry(6.978,.085,.055).rotateX(tilt),steel,[x,4.866-d*.158*s,z+1.066*d]);
      for(const k of [-1,1])b.box(charcoal,[x+2.96*k,4.587,z+d*.782],.121,.389-d*s*.219,.111);
    }
  }
  root.add(panel);
}

function plantedRoof({b}:Kit) {
  b.box("#81796b",[11.48,4.403,0],29.615,.048,9.375);
  for(const s of [-1,1]){
    b.box(bronze,[11.49,4.213,s*4.831],29.961,.42,.129);
    b.box(gold,[11.49,4.39,s*4.848],29.983,.047,.172);
    b.box(patina,[11.49,4.518,s*3.793],29.621,.251,1.805);
    b.box(pine,[11.49,4.652,s*3.793],29.43,.102,1.63);
    const x=11.49+s*13.362;
    b.box(patina,[x,4.532,0],2.883,.254,5.785);
    b.box(sage,[x,4.675,0],2.709,.108,5.73);
    b.box(gold,[11.49+s*14.922,4.405,0],.153,.064,9.717);
  }
}

function border(b:Kit["b"],x:number,y:number,z:number,s:number,key:number) {
  const rng=seeded(key);
  for(let i=0;i<18;i++){
    const u=x+(i%9-4)*.461+(rng()-.5)*.266;
    const v=z+(Math.floor(i/9)-.5)*.568*s;
    const size=.312+rng()*.264;
    const hue=[pine,"#52743b",sage,"#92a95d"][(i+key)%4];
    b.add(new T.IcosahedronGeometry(size).scale(1,.64,1),hue,[u,y+.043,v]);
    if(i%2)continue;
    for(let j=0;j<5;j++){
      const a=j*2.4;
      leaf(b,[u,y+.155,v],a,.273,.193+rng()*.241,.104,j%2 ? "#577852":"#90ac68");
    }
    for(let j=-1;j<=1;j++) {
      const length=.413+rng()*.239;
      b.span(pine,[u,y+.192,v],[u+.114*j,y+length,v+.065*j],.018);
      b.add(new T.OctahedronGeometry(.077).scale(1,2.19,1),
        ["#d8b6e7","#ac88be","#f7c77c"][(key+i)%3],[u+.114*j,y+length,v+.065*j]);
    }
  }
}

function facade(k:Kit,city:City) {
  const {g,b,lit}=k;
  for(const s of [-1,1]){
    // A shallow brass grille wraps the retaining wall and lines up with
    // the planters. Leave the service path along the estate fence open.
    b.box(sand,[centre,.214,s*5.324],27.968,.468,1.215);
    b.box(pine,[centre,.461,s*5.324],27.783,.052,1.064);
    city.solids.add(g.x+centre,g.z+s*5.324,27.968,1.218,g.base+.962,g.base-.16);
    for(let j=0;j<=6;j++){
      const x=first+j*width;
      b.box(sand,[x,2.216,s*4.778],.351,3.612,.265);
      b.box(bronze,[x,2.171,s*4.914],.159,2.893,.059);
      lit.box("#ffd597",[x,2.244,s*4.958],.061,2.503,.037);
      if(j===6)continue;
      const u=x+width/2;
      b.box(j%2 ? patina:charcoal,[u,2.238,s*4.76],3.886,3.177,.081);
      for(const d of [-1,1]){
        b.box(gold,[u+d*1.68,2.266,s*4.81],.056,2.786,.051);
        b.box(gold,[u,2.266+d*1.394,s*4.81],3.411,.056,.051);
      }
      if(j%2===0){
        for(let i=-8;i<=8;i++)
          b.box(cedar,[u+.179*i,2.241,s*4.856],.095,2.579,.131);
      } else {
        for(let i=-4;i<=4;i++){
          const dx=i*.336;
          const dy=.179+.792*Math.cos(i*.324);
          b.box(bronze,[u+dx,2.271,s*4.849],.227,dy*2,.082);
          lit.box(i%2 ? "#e49b46":ivory,[u+dx,2.271,s*4.893],.046,dy*1.72,.014);
        }
      }
    }
  }
  b.box(sand,[26.164,2.002,0],.144,4.011,9.501);
  city.solids.add(g.x+26.232,g.z,.388,9.501,g.base+4.1,g.base-.12);
  b.box(charcoal,[26.246,2.135,0],.098,2.047,7.692);
  for(let j=-6;j<=6;j++)
    b.add(new T.BoxGeometry(.137,.081,7.491).rotateZ(-.36),bronze,[26.33,2.135+j*.147,0]);
}

export function canopy(k:Kit,city:City) {
  facade(k,city);
  plantedRoof(k);
  const details=new T.Group();
  details.name="Glasshouse / living roof";
  k.root.add(details);
  const b=model();
  collector(details,b);
  for(const s of [-1,1]){
    for(let i=0;i<7;i++)
      border(b,11.49+(i-3)*4.178,4.676,s*3.814,s,144+i*18+s);
    for(let i=0;i<6;i++)
      border(b,first+width*(i+.5),.509,s*5.387,s,528+i*2+s);
  }
  const mesh=new T.Mesh(b.finish(),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.receiveShadow=true;
  details.add(mesh);
  return details;
}
