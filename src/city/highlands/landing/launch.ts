import * as T from "three";
import {model} from "../../harbor/model";
import {canvasMap} from "../../../aircraft/geometry";
import {soft,type Builder} from "../interiors/decor";
import type {House} from "../houseKit";
import {instruments} from "./instruments";

type V=[number,number,number];
const teak="#a5552a",cream="#fff0d7",gold="#dfab5f",chrome="#cedfe3",line="#2c2023",navy="#123743",blue="#246572";
// Stations at the sheer line, with the deck cut out around the cockpit.
const frames=[
  [-3.97,.974,.751],[-3.72,1.08,.782],[-3.18,1.161,.789],[-2.47,1.229,.811],[-1.75,1.281,.826],
  [-.9,1.316,.847],[0,1.331,.871],[.78,1.316,.891],[1.24,1.288,.918],[1.72,1.228,.939],
  [2.16,1.143,.968],[2.64,1.006,1.014],[3.16,.781,1.063],[3.55,.536,1.115],
  [3.83,.321,1.156],[4.129,.021,1.217]
];

function planking(b:Builder,metal:Builder) {
  const paints=["#8c371c","#af5221","#883918","#923f26","#a45123","#9b4124"];
  const strips:[number,number,string][]=[
    [-.56,.32,navy],[-.072,.741,navy],[.05,.796,cream],[.104,.821,teak],[.13,.835,gold],
    [.168,.848,"#6b291b"],[.423,.944,"#793222"],[.68,.988,"#85381e"],[.909,1,teak],[.975,1,line],[1,.993,teak]
  ];
  const quad=(color:string,a:V,c:V,d:V,e:V)=>b.faces(color,[a,c,d,a,d,e]);
  for(const s of [-1,1]) {
    for(let i=1;i<frames.length;i++){
      const [x,r,y]=frames[i-1],[u,w,v]=frames[i];
      const point=(n:number,j:number):V=>{
        const [l,f,h]=frames[n],[height,width]=strips[j];
        return [l-Math.max(0,l-2)*.277*(1-height),height*h,s*f*width];
      };
      for(let j=1;j<strips.length;j++) {
        const a=point(i-1,j-1),c=point(i,j-1),d=point(i,j),e=point(i-1,j);
        quad(strips[j][2],a,c,d,e);
        if(i===1)quad(strips[j][2],a,e,[x,e[1],0],[x,a[1],0]);
        if(i===frames.length-1)quad(strips[j][2],c,d,[c[0],d[1],0],[c[0],c[1],0]);
      }
      metal.span(chrome,[x,y-.041,r*s],[u,v-.041,w*s],.043);
      const cabin=x>=-2.47 && u<=1.24;
      // Cut each longitudinal plank at the outside curve, leaving the
      // inlays parallel even where the bow narrows to a point.
      function deck(j:number,d:number):V {
        const [l,f,h]=frames[j];
        return [l,h,s*Math.min(.993*f,d)];
      }
      const start=cabin ? 1:0;
      for(let k=cabin ? 10:0;k<14;k++){
        const a=.1*k,c=a+.094;
        quad(paints[k%6],deck(i-1,a),deck(i,a),deck(i,c),deck(i-1,c));
        quad("#e6bc82",deck(i-1,c),deck(i,c),deck(i,c+.006),deck(i-1,c+.006));
      }
      if(cabin) {
        quad(teak,deck(i-1,start),deck(i,start),[u,.093,s],[x,.093,s]);
        b.span(cream,[x,y,s],[u,v,s],.069);
      }
    }
    soft(b,blue,[-.706,.512,.961*s],3.438,.524,.09,.041);
    metal.box(chrome,[-.706,.579,.91*s],3.12,.034,.023);
    for(const [x,y,v] of [[-3.56,.814,.863],[.746,.912,1.17],[3.15,1.091,.563]]){
      metal.box(chrome,[x,y+.071,v*s],.255,.031,.051);
      for(const a of [-1,1])metal.box(chrome,[x+a*.066,y+.027,v*s],.031,.076,.035);
    }
    for(let j=0;j<5;j++)metal.box(chrome,[-3.526+.095*j,.795,.832*s],.033,.012,.319);
    metal.add(new T.CylinderGeometry(.072,.082,.132,18).rotateZ(1.571),chrome,[-4.032,.244,.687*s]);
    b.add(new T.CircleGeometry(.058,18).rotateY(-Math.PI/2),line,[-4.101,.244,.687*s]);
  }
  b.box(teak,[-.521,.159,0],4.316,.193,2.12);
  b.box(teak,[-2.402,.475,0],.151,.667,2.021);
  for(let j=-8;j<=8;j++)b.box(j%2 ? "#cc9563":"#a7653c",[-.65,.266,j*.107],3.502,.039,.099);
  soft(b,cream,[-3.082,.874,0],1.109,.185,1.292,.083,0,0,.035);
  for(let j=-5;j<=5;j++)soft(b,cream,[-3.088,.916,j*.112],1.056,.117,.105,.037,0,0,.035);
  for(let i=0;i<4;i++)b.box(teak,[-4.058-.119*i,.112,0],.106,.056,1.842);
  for(const s of [-1,1])metal.box(chrome,[-4.162,.071,s*.757],.544,.067,.077);
  for(let j=9;j<frames.length;j++){
    const [x,,y]=frames[j-1],[u,,v]=frames[j];
    metal.span(j===frames.length-1 ? chrome:"#eac68c",[x,y+.012,0],[u,v+.012,0],.036);
  }
}

function cockpit(b:Builder,metal:Builder,glass:Builder) {
  for(const [x,z,w] of [[-1.851,0,1.827],[-.055,-.464,.813],[-.055,.464,.813]]) {
    soft(b,blue,[x,.408,z],.778,.262,w,.061);
    soft(b,cream,[x,.564,z],.773,.132,w,.06);
    soft(b,blue,[x-.369,.799,z],.182,.671,w,.071,0,0,.137);
    soft(b,cream,[x-.29,.801,z],.161,.605,w-.058,.062,0,0,.137);
    const n=Math.floor(w/.107),step=(w-.132)/n;
    for(let i=0;i<n;i++){
      const v=z+(i+.5-n/2)*step;
      soft(b,cream,[x-.223,.807,v],.105,.509,step-.005,.031,0,0,.137);
      soft(b,cream,[x+.04,.621,v],.574,.068,step-.004,.023);
    }
    for(const side of [-1,1]){
      soft(b,blue,[x,.654,z+side*(w/2-.031)],.794,.079,.056,.026);
      metal.box(chrome,[x-.462,.862,z+side*w*.334],.056,.048,.049);
    }
    metal.box(chrome,[x-.486,.86,z],.03,.028,w*.691);
  }
  b.box(teak,[1.141,.578,0],.254,.68,2.052);
  soft(b,navy,[1.121,.902,0],.339,.082,2.081,.033);
  // Swept, wraparound windscreen in two panes with a continuous steel rim.
  for(const s of [-1,1]) {
    const base:V[]=[[1.359,.938,0],[1.317,.932,s*.474],[1.209,.925,s*.889],[.991,.91,s*1.072],[.466,.889,s*1.127],[.071,.882,s*1.129]];
    const top:V[]=[[1.068,1.522,0],[1.018,1.512,s*.473],[.912,1.476,s*.867],[.696,1.399,s*1.031],[.246,1.087,s*1.102],[.071,.882,s*1.129]];
    for(let j=1;j<base.length;j++){
      glass.faces("#add9dd",[base[j-1],base[j],top[j-1],top[j-1],base[j],top[j]]);
      metal.span(chrome,base[j-1],base[j],.031);
      metal.span(chrome,top[j-1],top[j],.03);
    }
    metal.span(chrome,base[3],top[3],.029);
  }
  metal.span(chrome,[1.359,.938,0],[1.068,1.522,0],.029);
  for(let j=0;j<5;j++) {
    const x=.97,z=-.247+j*.093;
    metal.add(new T.CylinderGeometry(.024,.024,.022,10).rotateZ(1.571),chrome,[x,.617,z]);
    b.add(new T.SphereGeometry(.015,8,6),j===0 ? "#952e16":navy,[x-.019,.617,z]);
  }
  for(const v of [-.88,-.42]){
    metal.add(new T.CylinderGeometry(.074,.074,.036,16).rotateZ(1.571),chrome,[1.003,.641,v]);
    for(let j=-2;j<=2;j++)b.box(navy,[.981,.641+.019*j,v],.014,.012,.112);
  }
  metal.span(chrome,[.98,.752,-.836],[.98,.752,-.453],.038);
  for(const v of [-.836,-.453])metal.box(chrome,[.995,.753,v],.061,.054,.044);
  for(const s of [-1,1]){
    const c=s<0 ? "#ca3227":"#289d66";
    soft(b,c,[3.462,1.158,s*.053],.188,.07,.101,.032);
  }
  metal.box(chrome,[3.474,1.202,0],.214,.027,.23);
  metal.span(chrome,[-3.812,.689,-.788],[-4.171,1.824,-.788],.031);
  b.faces(navy,[[-4.178,1.788,-.788],[-4.075,1.441,-.788],[-4.669,1.615,-.71]]);
  b.faces(gold,[[-4.208,1.731,-.796],[-4.292,1.548,-.786],[-4.374,1.637,-.764]]);
}

export function launch(h:House) {
  const hull=new T.Group(),b=model(),metal=model(),glass=model();
  h.root.add(hull);
  hull.name="Vesper / Lake Alder";
  planking(b,metal);
  cockpit(b,metal,glass);
  const glossy=new T.MeshStandardMaterial({vertexColors:true,roughness:.27,side:T.DoubleSide});
  const steel=new T.MeshStandardMaterial({vertexColors:true,roughness:.189,metalness:.54});
  h.movable(hull,b,"Vesper / African mahogany",glossy).castShadow=true;
  h.movable(hull,metal,"Vesper / polished rails",steel);
  h.movable(hull,glass,"Vesper / windscreen",new T.MeshStandardMaterial({
    vertexColors:true,roughness:.138,side:T.DoubleSide,transparent:true,opacity:.194,depthWrite:false}));
  const map=canvasMap(768,134,c=>{
    c.fillStyle="#80341d";c.fillRect(0,0,768,134);
    c.fillStyle="#f8dd94";c.font="italic 92px Georgia,serif";c.textAlign="center";c.fillText("V e s p e r",384,98);
  });
  const badge=new T.Mesh(new T.PlaneGeometry(.955,.177),new T.MeshBasicMaterial({map}));
  badge.rotation.y=-Math.PI/2;
  badge.position.set(-3.975,.551,0);
  hull.add(badge);
  const helm=instruments(h,hull,steel);
  return {hull,helm};
}
