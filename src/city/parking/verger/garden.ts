import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {seeded} from "../../plan";
import {soft,flowers,turn,leaf,type Builder} from "../../highlands/interiors/decor";
import type {Kit} from "../kit";
import {tables,teacup} from "./plan";
import {wine,petal,green,brass,teak,light,berry,chalk} from "./architecture";
import {teapot,china} from "./pastry";

// Light boxes in the arches carry a continuous, backlit painted orchard.
// A foreground of real branches and citrus provides parallax up close.
function orchardMural(root:T.Group){
  const rand=seeded(982);
  const map=canvasMap(2048,512,c=>{
    const sky=c.createLinearGradient(0,0,0,512);
    for(const [i,color] of ["#67979c","#ffd597","#ffecaf","#b0bf88"].entries())sky.addColorStop(i/3,color);
    c.fillStyle=sky;c.fillRect(0,0,2048,512);
    c.fillStyle="#fff6c5";c.beginPath();c.arc(740,218,83,0,2*Math.PI);c.fill();
    for(let i=0;i<4;i++){
      c.beginPath();c.moveTo(0,514);
      for(let u=0;u<=2052;u+=4){
        c.lineTo(u,216+i*53+Math.cos(u/105+i*3)*46+Math.sin(u/45+2*i)*17+rand()*9);
      }
      c.lineTo(2052,514);c.fillStyle=["#a6aba1","#74978a","#436f62","#b3c264"][i];c.fill();
    }
    for(let i=0;i<55;i++){
      const x=rand()*2048,y=386+56*Math.cos(x/118+2),h=41+rand()*126;
      c.fillStyle=i%2 ? "#265942":"#456e54";
      c.fillRect(x-2,y-h,4,h);
      c.beginPath();c.ellipse(x,y-h*.63,h*.097,h*.592,.035,0,Math.PI*2);c.fill();
    }
    for(let i=0;i<8;i++){
      const x=35+281*i;
      c.fillStyle="#524035";c.fillRect(x-15,135,31,407);
      for(let j=0;j<236;j++){
        const a=j*2.398,r=rand()**.65;
        c.fillStyle=["#446447","#506642","#d77864","#ffaf89","#ffdaa6"][Math.floor(rand()*5)];
        c.beginPath();c.arc(x+196*r*Math.cos(a),134+124*r*Math.sin(a),9+rand()*26,0,Math.PI*2);c.fill();
      }
    }
  });
  const sign=new T.MeshBasicMaterial({map});
  for(const d of [-1,1]){
    const mural=new T.Mesh(new T.PlaneGeometry(14.97,3.137),sign);
    mural.position.set(7.494,2.486,d*7.079);mural.rotation.y=d<0 ? 0:Math.PI;
    root.add(mural);
  }
}

function citrus(b:Builder,lit:Builder,x:number,z:number){
  turn(b,teak,[x,0,z],[[.299,.007],[.458,.632],[.494,.636],[.498,.758],[0,.758]]);
  turn(b,brass,[x,0,z],[[.459,.588],[.469,.629]]);
  b.span(teak,[x,.759,z],[x+.069,2.486,z],.105);
  for(let i=0;i<13;i++){
    const t=i*2.377,r=.597-i*.026,u=x+r*Math.cos(t),v=z+r*Math.sin(t),h=1.624+.101*i;
    b.span(teak,[x,h-.756,z],[u,h,v],.052);
    for(let j=0;j<13;j++)leaf(b,[u,h,v],j*2.391,.496-j*.021,.126+.022*j,.119,j%2 ? green:"#73a85d");
    b.add(new T.IcosahedronGeometry(.094),i%2 ? "#ff811c":"#efaa21",[u,h-.087,v]);
    if(i%3===0)lit.add(new T.IcosahedronGeometry(.037),light,[u+.123,h+.189,v+.104]);
  }
}

export function garden({b,lit,root}:Kit){
  orchardMural(root);
  for(const d of [-1,1]){
    for(const x of [1.37,5.662,10.03])citrus(b,lit,x,d*5.632);
    for(let i=0;i<62;i++){
      const x=.512+i*.224,z=(6.447+.156*Math.cos(i))*d;
      for(let j=0;j<10;j++)leaf(b,[x,1.022,z],i+j*2.411,.521-.031*j,.127+.039*j,.09,j%2 ? "#92a744":green);
      if(i%3) {
        const y=1.503+.162*Math.sin(i);
        b.span(green,[x,1.076,z],[x,y,z],.024);
        b.add(new T.DodecahedronGeometry(.099).scale(1,.787,1.381),i%2 ? berry:petal,[x,y,z]);
      }
    }
  }
}

export function dining({b}:Kit){
  for(const {x,z} of tables){
    const s=z>0 ? 1:-1;
    turn(b,brass,[x,.012,z],[[.412,0],[.412,.065],[.104,.137],[.07,.564],[.224,.679],[.293,.708]]);
    turn(b,teak,[x,.694,z],[[0,0],[.592,.021],[.675,.111],[0,.117]],28);
    turn(b,chalk,[x,.766,z],[[.686,0],[.687,.067],[0,.067]],32);
    flowers(b,x+.196,.833,z+s*.369,.073,wine);
    teapot(b,x+.197,.835,z-.188*s);
    const cup=teacup({x,z});
    china(b,cup.x,cup.z,-1);
    for(const side of [-1,1]){
      const u=x+side*1.052;
      for(const t of [-1,1])for(const i of [-1,1]){
        b.span(brass,[u+t*.29,0,z+i*.291],[u+t*.252,.497,z+i*.244],.048);
      }
      const color=(x>5)=== (s>0) ? wine:green;
      soft(b,color,[u,.561,z],.805,.202,.896,.092);
      soft(b,color,[u+side*.359,.887,z],.164,.767,.916,.079,0,0,-side*.108);
      b.box(brass,[u+side*.44,.936,z],.016,.078,.871);
    }
  }
}
