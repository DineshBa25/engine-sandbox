import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {type Builder,soft,turn,ring} from "../../highlands/interiors/decor";
import type {Kit} from "../kit";
import {verger} from "../sites";
import {counter,sweets} from "./plan";

export const spruce="#173933",green="#356c59",petal="#eb9489",chalk="#fff0d6",wine="#8e2b4c",brass="#d99b4f",
  light="#ffdf9b",teak="#684231",berry="#b74c52",fawn="#bc7856";
export const front=-Math.PI/2;

function flutes(b:Builder,x:number,z:number,w:number,h:number){
  const n=Math.ceil(w/.092);
  for(let i=0;i<n;i++)b.box(green,[x,h/2,z+w*((i+.5)/n-.5)],.057,h,.053);
}
export function gardenFront({b,lit,sign}:Kit){
  const {entry:x,centre:z,door}=verger;
  b.box(spruce,[x,3.784,z],.846,1.407,8.47);
  for(const d of [-1,1]){
    const v=z+d*3.198;
    b.box(spruce,[x-.343,1.581,v],.419,3.19,2.218);
    flutes(b,x-.56,v,2.13,3.081);
    sign(x-.649,1.558,v,1.896,.599,front,d>0 ? "PETITS FOURS":"AFTERNOON TEA",d>0 ? "FRESHLY BAKED":"GARDEN TABLES",petal);
    for(const a of [-1,1])b.box(brass,[x-.623,1.501,v+a*.99],.117,3.002,.076);
    lit.box(light,[x-.691,1.511,z+d*(door-.064)],.027,3.021,.054);
  }
  for(let i=-16;i<=16;i++){
    const v=z+i*.256,color=i%2 ? chalk:wine;
    b.add(new T.BoxGeometry(.412,.132,.256).rotateZ(.427),color,[x-.474,3.106,v]);
    b.add(new T.CylinderGeometry(.13,.13,.164,12).rotateZ(Math.PI/2),color,[x-.649,2.98,v]);
  }
  sign(x-.559,3.78,z,4.481,1.077,front,"LE  VERGER","ORCHARD HOUSE   /   TEA ROOM   /   B3",brass);
  for(const d of [-1,1]){
    b.box(brass,[x-.463,3.767+d*.641,z],.158,.092,8.375);
    for(let j=0;j<8;j++)lit.add(new T.IcosahedronGeometry(.06),light,[x-.505,3.811+.313*Math.sin(.81*j),z+d*(2.41+j*.225)]);
  }
}

function lettering(root:T.Group){
  const map=canvasMap(1536,336,c=>{
    c.fillStyle=spruce;c.fillRect(0,0,1536,336);c.strokeStyle=brass;
    c.lineWidth=5;c.strokeRect(10,10,1516,316);
    c.lineWidth=2;c.strokeRect(24,24,1488,288);
    c.textAlign="center";c.fillStyle=chalk;c.font="italic 178px Georgia,serif";
    c.fillText("Le Verger",768,196,898);
    c.fillStyle=light;c.font="36px Georgia,serif";c.fillText("P A T I S S E R I E      /      S A L O N   D E   T H E",768,276);
    for(const s of [-1,1]){
      c.save();c.translate(768+539*s,144);c.strokeStyle=brass;c.lineWidth=5;
      c.beginPath();c.arc(0,0,62,0,Math.PI*2);c.stroke();
      for(let i=0;i<6;i++){
        c.fillStyle=petal;c.beginPath();c.ellipse(0,-24,11,23,0,0,2*Math.PI);c.fill();c.rotate(Math.PI/3);
      }
      c.fillStyle=light;c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.fill();c.restore();
    }
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(5.872,1.281),new T.MeshBasicMaterial({map}));
  mesh.position.set(13.727,3.061,0);mesh.rotation.y=front;
  root.add(mesh);
}

function arcade({b,lit}:Kit){
  for(let i=0;i<4;i++){
    const x=1.81+i*3.717;
    for(const d of [-1,1]){
      const z=d*6.941;
      for(const offset of [-1.729,1.729]){
        const u=x+offset;
        b.box(green,[u,1.961,z],.174,3.922,.161);
        b.box(brass,[u,1.961,z-d*.086],.03,3.879,.031);
      }
      b.add(new T.TorusGeometry(1.621,.077,6,24,Math.PI),brass,[x,2.154,z]);
      lit.add(new T.TorusGeometry(1.527,.024,6,24,Math.PI),light,[x,2.154,z]);
      for(let k=-3;k<=3;k++){
        const a=k*.3927;
        b.span(green,[x,2.154,z],[x+1.532*Math.sin(a),2.154+1.532*Math.cos(a),z],.054);
      }
      for(const y of [1.08,2.154,3.953])b.box(brass,[x,y,z],3.641,.059,.111);
      b.box(spruce,[x,.446,d*6.723],3.721,.898,1.08);
      b.box(green,[x,.967,d*6.724],3.721,.139,1.169);
      b.box(brass,[x,.807,d*6.17],3.722,.053,.068);
    }
  }
}

export function salon(k:Kit) {
  const {b,lit,sign,root}=k;
  const {door,half}=verger;
  b.box("#ddd2b5",[7.5,-.088,0],15,.186,2*half);
  b.box(spruce,[7.5,4.388,0],15,.138,2*half);
  b.box(spruce,[14.85,2.146,0],.3,4.292,half*2);
  b.box(spruce,[.123,3.732,0],.574,1.316,4.497);
  sign(.428,3.691,0,2.788,.671,-front,"GARAGE","ORCHARD HOUSE     /     B3",brass);
  for(const s of [-1,1]){
    b.box(green,[.238,2.15,s*(door+half)*.5],.151,4.3,half-door);
    b.box(brass,[.342,1.537,s*door],.183,3.074,.193);
    b.box(teak,[.342,.57,s*(door+half)*.5],.116,1.14,half-door);
    b.box(brass,[.397,1.147,s*(door+half)*.5],.091,.047,half-door);
    for(let i=0;i<12;i++){
      const z=s*(door+.22+i*.434);
      b.box(spruce,[.41,.601,z],.06,.899,.348);
      b.box(green,[.439,.601,z],.042,.811,.279);
    }
    for(let j=0;j<2;j++){
      const z=s*(3.133+j*1.778);
      b.box(brass,[.347,2.301,z],.087,1.86,1.372);
      b.box(spruce,[.392,2.301,z],.053,1.769,1.281);
      b.box(chalk,[.418,2.301,z],.048,1.661,1.183);
      const blossom=j===0 ? s>0 ? "#ed823a":berry:s>0 ? petal:green;
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        b.add(new T.CircleGeometry(.157,13).scale(1.47,.658,1).rotateZ(a).rotateY(-front),
          blossom,[.46,2.448+.271*Math.sin(a),z-.271*Math.cos(a)]);
      }
      b.add(new T.CircleGeometry(.133,20).rotateY(-front),brass,[.475,2.448,z]);
      sign(.464,1.827,z,.91,.214,-front,j ? s>0 ? "ROSE":"MINT":s>0 ? "ORANGE":"BERRY","",brass);
      b.box(brass,[.461,3.318,z],.246,.081,1.149);
      lit.box(light,[.537,3.269,z],.118,.034,1.091);
    }
    b.box("#93afa2",[7.5,2.137,s*7.262],15,4.301,.286);
    b.box(spruce,[7.5,4.135,s*5.23],15,.399,4.053);
    b.box(brass,[7.5,3.918,s*4.719],15,.046,3.104);
    for(let j=0;j<16;j++){
      const x=.464+j*.935;
      b.box(green,[x,3.934,s*5.22],.819,.096,3.236);
      lit.box(light,[x,3.876,s*5.54],.079,.023,2.145);
    }
    lit.box(light,[7.498,4.024,s*2.985],14.88,.072,.074);
    b.box(spruce,[7.498,4.132,s*3.054],14.99,.212,.098);
  }
  arcade(k);
  for(let i=0;i<13;i++)b.box(green,[.223+i*1.202,4.207,0],.084,.207,6.288);
  for(let j=-3;j<=3;j++)b.box(brass,[7.485,4.269,j*.783],14.93,.101,.053);
  for(const x of [3.37,7.98])for(const v of [-2.594,2.594]){
    for(let j=0;j<7;j++){
      const u=x+.515*Math.sin(j*.8976),z=v+.515*Math.cos(j*.8976),y=2.94+.212*Math.cos(j*2);
      b.span(brass,[u,y,z],[x,4.207,v],.018);
      turn(b,brass,[u,y,z],[[.111,.07],[.116,.14],[.043,.21],[.043,.273]]);
      lit.add(new T.SphereGeometry(.152,10,7).scale(1,1.318,1),chalk,[u,y-.082,z]);
    }
    ring(b,brass,[x,3.378,v],.348,.024);
  }
  b.box(spruce,[13.958,3.144,0],.42,1.651,6.118);
  lettering(root);
  for(const s of [-1,1]){
    b.box(teak,[13.948,1.518,4.917*s],1.126,3.053,2.184);
    b.box(spruce,[13.349,1.996,4.917*s],.098,2.287,2.132);
    b.box(brass,[13.181,3.149,4.917*s],.577,.116,2.321);
    for(let i=0;i<4;i++){
      const y=.861+.734*i;
      b.box(brass,[13.161,y,4.917*s],.447,.047,2.203);
      if(i===3)continue;
      lit.box(light,[13.102,y+.695,4.917*s],.185,.026,1.881);
      for(let j=-2;j<=2;j++){
        const v=4.917*s+.383*j,h=.297+.052*Math.cos(i*j);
        const tone=[chalk,fawn,wine,petal,green][(i+2+j)%5];
        b.box(tone,[13.117,y+h*.5+.025,v],.29,h,.31);
        b.box(brass,[13.117,y+h+.053,v],.311,.064,.329);
        b.box(chalk,[12.962,y+.179,v],.022,.096,.193);
      }
    }
    sign(13.078,.428,4.917*s,1.741,.476,front,s>0 ? "JASMINE":"EARL GREY","LOOSE LEAF   /   TINS",brass);
  }
}

export function cases({b,lit,sign,root}:Kit){
  const x=counter;
  b.box(spruce,[x+.648,.299,0],1.233,.594,8.188);
  flutes(b,x+.031,0,8.079,.557);
  b.box(brass,[x-.011,.146,0],.101,.122,8.167);
  b.box(chalk,[x+.624,.604,0],1.36,.111,8.337);
  for(const [i,item] of sweets.entries()){
    sign(x-.051,.343,item.v,1.63,.389,front,item.name,i===1 ? "BERRY   /   PISTACHIO":i===2 ? "ROSE   /   LEMON":"PEAR   /   VANILLA",item.color);
    for(const t of [0,1]){
      const u=x+.512+t*.066,y=.694+.337*t;
      b.box(chalk,[u,y,item.v],.832,.052,2.416);
      b.box(brass,[u-.427,y,item.v],.034,.034,2.442);
      lit.box(light,[u,y+.267,item.v],.642,.026,2.347);
    }
  }
  for(const t of [-1,1])for(const r of [1.265,3.884]){
    const z=t*r;
    b.box(brass,[x+.051,1.008,z],.053,.768,.041);
    b.box(brass,[x+1.108,1.008,z],.043,.768,.041);
    b.box(brass,[x+.582,1.395,z],1.087,.044,.041);
  }
  for(const u of [.051,1.107])b.box(brass,[x+u,1.383,0],.055,.048,7.847);
  const cover=new T.Mesh(new T.BoxGeometry(1.042,.723,7.756),
    new T.MeshStandardMaterial({color:"#c2efe7",transparent:true,opacity:.086,roughness:.224,depthWrite:false}));
  cover.position.set(x+.575,1.018,0);root.add(cover);
  soft(b,teak,[14.353,.559,0],.711,1.105,6.875,.059);
  b.box(chalk,[14.318,1.144,0],.778,.109,7.051);
  for(let j=-5;j<=5;j++){
    const v=j*.611;
    b.box(spruce,[14.659,1.767,v],.064,1.126,.582);
    turn(b,j%2 ? petal:green,[14.212,1.204,v],[[.12,0],[.128,.33],[.104,.36],[0,.36]]);
    b.box(brass,[14.212,1.584,v],.255,.077,.26);
  }
}
