import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {orchard} from "../inside/marketSigns";
import {orchardFruit} from "../retail/orchardFruit";
import {seeded,type Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import {pickingTrees as row,pickingBoard,windmill,yards} from "./farmGround";
import {lightCrops,millBase,yardLights} from "./yardLamps";
import {sprays} from "./foliage";

const length=row[row.length-1].z-row[0].z;
const start=new T.Vector3(yards[0].x+row[0].x,yards[0].level-.09,yards[0].z+row[0].z);
const reds=["#ec4223","#bc1d1b","#f38432","#dd2813","#b8232c"];

function pickingSign(){
  const map=canvasMap(768,336,c=>{
    c.fillStyle="#153b32";c.fillRect(0,0,768,336);
    c.strokeStyle="#d4a35e";c.lineWidth=5;c.strokeRect(12,12,744,312);
    c.strokeStyle="#ebc989";c.lineWidth=2;c.strokeRect(22,22,724,292);
    c.fillStyle="#ffd087";c.font="bold 56px Georgia, serif";c.textAlign="center";
    c.fillText("Pick your own",478,115,429);
    c.fillStyle="#fff2d6";c.font="bold 110px Georgia, serif";
    c.fillText("APPLES",478,241,452);
    c.strokeStyle="#c78843";c.lineWidth=6;c.beginPath();
    c.moveTo(337,143);c.lineTo(624,143);c.stroke();
    function oval(x:number,y:number,w:number,h:number,tilt:number,color:string){
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,tilt,0,2*Math.PI);c.fill();
    }
    c.strokeStyle="#f3c87d";c.lineWidth=11;
    c.beginPath();c.moveTo(141,148);c.quadraticCurveTo(148,91,111,66);c.stroke();
    oval(172,87,43,16,-.47,"#afc457");
    oval(112,192,55,76,-.28,"#d64428");
    oval(168,192,55,76,.28,"#e25229");
    oval(101,161,11,22,.51,"#ff9956");
    for(const x of [43,725])for(const y of [43,293])oval(x,y,6,6,0,"#cfb581");
  });
  map.anisotropy=4;
  const board=new T.Mesh(new T.PlaneGeometry(1.803,.785),new T.MeshLambertMaterial({
    map,emissiveMap:map,emissive:"#ffe2ad",emissiveIntensity:0
  }));
  board.name="Orchard Farm / Pick your own";
  board.rotation.y=-Math.PI/2;
  board.position.set(yards[0].x+pickingBoard.x-.171,start.y+1.59,yards[0].z+pickingBoard.z);
  return board;
}

// The low branches extend the existing crowns on the visitor side.
// Each spur ends at the tip of the stem on the packing house apple.
function lowBranches(){
  const wood=sprays(),rng=seeded(36852),roots=seeded(6107);
  const fruit:{point:T.Vector3;size:number;red:string}[]=[];
  for(const {h,z} of row){
    const v=z-row[0].z;
    for(let i=0;i<6;i++){
      const a=i*2.4+v,k=Math.sin(a),j=Math.cos(a),w=.065+roots()*.035;
      const elbow=new T.Vector3(.235*k,.044,v+.235*j);
      const d=.32+.28*roots(),bend=roots()*.16-.08;
      wood.bough(new T.Vector3(.043*k,.19+roots()*.19,v+.043*j),elbow,w,.066);
      wood.bough(elbow,new T.Vector3(d*k+j*bend,-.048,v+d*j-k*bend),.072,.023);
      wood.tuft(4,.49*k,-.042,v+.49*j,.35,.113+.071*roots(),a,"#d7c98a",2);
    }
    for(const side of [-1,1]){
      const joint=new T.Vector3(-.53,1.56+.24*rng(),v+side*.33);
      const fork=new T.Vector3(-1.13,1.72+.15*rng(),v+side*(.37+rng()*.23));
      wood.bough(new T.Vector3(0,h*(.204+.056*rng()),v),joint,.093,.058,8);
      wood.bough(joint,fork,.066,.037);
      wood.tuft(8,fork.x,1.58,fork.z,.94,.64,.67*side,"#adca84");
      for(let j=0;j<3;j++){
        const n=j-1;
        const spur=new T.Vector3(-1.83+.19*n+.28*rng(),1.41+.35*rng(),v+side*(.6+.344*n+.17*(rng()-.5)));
        const bend=fork.clone().lerp(spur,.62);
        bend.y+=.11;
        bend.z+=.23*(rng()-.5);
        wood.bough(fork,bend,.029,.016,5);
        wood.bough(bend,spur,.018,.006,5);
        const size=.697+rng()*.126;
        fruit.push({point:spur.clone().sub(new T.Vector3(.014,.079,0).multiplyScalar(size)),
          size,red:reds[Math.floor(rng()*reds.length)]});
        const spray=spur.clone().add(new T.Vector3(-.06,.11+.19*rng(),side*.08));
        wood.bough(spur,spray,.01,.004,4);
        wood.card(8,spray.x,spray.y-.17,spray.z,.65,.38,side*(1.19+.59*rng()),"#b1d385",.17);
        wood.card(8,spur.x+.12,spur.y-.082,spur.z,.44,.31,side*.29,"#8da964",-.18);
        wood.card(8,bend.x,bend.y-.16,bend.z,.61,.31,side*1.15,"#8aa776",.02);
      }
    }
  }
  return {geometry:wood.finish(),fruit};
}

export function pickingRow(area:T.Group,leaves:T.MeshLambertMaterial,light:Lighting){
  const {geometry,fruit}=lowBranches();
  const root=new T.Group();
  root.position.copy(start);
  root.name="Orchard Farm / picking row";
  const sign=pickingSign();
  area.add(root,sign);
  const shoots=leaves.clone();
  shoots.onBeforeCompile=leaves.onBeforeCompile;
  lightCrops(shoots,light,"picking",start);
  const branches=new T.Mesh(geometry,shoots);
  branches.receiveShadow=true;
  root.add(branches);
  const sample=model();
  orchardFruit("apple")(sample,0,0,0,"#ffffff",1);
  const shape=sample.finish();
  // Instance colour only tints the skin. Keep the stem and leaf the
  // same colours as those of the fruit on the packing line.
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.34});
  material.customProgramCacheKey=()=>"orchard-ripe";
  material.onBeforeCompile=s=>{
    s.uniforms.darkness=light.lamps;
    s.uniforms.rowOrigin={value:start.clone().sub(new T.Vector3(windmill.x,millBase,windmill.z))};
    s.vertexShader=yardLights+"uniform vec3 rowOrigin; varying float warm;\n"+s.vertexShader.replace(
      "#include <color_vertex>",`#include <color_vertex>
        if(color.r<.99)vColor.rgb=color.rgb;
        else vColor.rgb*=mix(vec3(.52,.31,.25),vec3(1.23,1.7,1.24),smoothstep(-.046,.054,position.y));
        vec3 toLamp=yardLight4-rowOrigin-(instanceMatrix*vec4(position,1.)).xyz;
        warm=shadedPool(-toLamp)*(.16+max(0.,dot(normalize(toLamp),normalize(mat3(instanceMatrix)*normal))));`);
    s.fragmentShader="uniform float darkness; varying float warm;\n"+s.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.35,.86,.49)*warm*darkness;`);
  };
  const apples=new T.InstancedMesh(shape,material,fruit.length);
  apples.name="Orchard Farm / ripe apples";
  apples.receiveShadow=true;
  root.add(apples);
  const matrix=new T.Matrix4(),color=new T.Color();
  function place(i:number){
    const {size,point,red}=fruit[i];
    apples.setMatrixAt(i,matrix.makeScale(size,size,size).setPosition(point));
    apples.setColorAt(i,color.set(red));
  }
  for(let i=0;i<fruit.length;i++)place(i);
  apples.computeBoundingSphere();
  apples.boundingSphere!.radius+=.55;
  const p=new T.Vector3();
  let lifting:{i:number;at:number}|undefined;
  function advance(now:number){
    if(!lifting)return;
    const {i,at}=lifting,t=T.MathUtils.clamp((now-at)/.48,0,1);
    if(t<1){
      const {size,point}=fruit[i];
      const lift=T.MathUtils.smoothstep(t,0,.47),drop=T.MathUtils.smoothstep(t,.47,1);
      matrix.makeRotationZ(-1.9*lift).scale(p.setScalar(size*(1-drop)));
      matrix.setPosition(point.x-.09*lift-.25*drop,point.y+.097*lift-.38*drop,point.z);
      apples.setMatrixAt(i,matrix);
    }else{
      // Compact only this batch. A picked apple stays off the tree
      // when the player boards a car or walks out of sight and back.
      const last=fruit.pop()!;
      apples.count=fruit.length;
      if(i<fruit.length){
        fruit[i]=last;
        place(i);
        apples.instanceColor!.needsUpdate=true;
      }
      lifting=undefined;
    }
    apples.instanceMatrix.needsUpdate=true;
  }
  return (x:number,z:number,now:number,walker?:Pose):Encounter|undefined=>{
    advance(now);
    sign.visible=(x-sign.position.x)**2+(z-sign.position.z)**2<168**2;
    sign.material.emissiveIntensity=light.lamps.value*.83;
    root.visible=Math.abs(x-start.x)<70 && z-start.z> -70 && z-start.z<length+70;
    if(!root.visible || !walker || lifting || Math.abs(walker.height-start.y)>.46)return;
    const u=walker.x-start.x,v=walker.z-start.z;
    if(u< -3.72 || u>-.64 || v< -3 || v>length+3)return;
    const fx=-Math.cos(walker.heading),fz=-Math.sin(walker.heading);
    let best=Infinity,which=-1;
    for(let i=0;i<fruit.length;i++){
      const point=fruit[i].point,a=point.x-u,b=point.z-v,d=a*a+b*b;
      const forward=a*fx+b*fz,miss=a*fz-b*fx;
      if(d>1.61**2 || forward<.54*Math.sqrt(d))continue;
      const score=miss*miss+d*.18;
      if(score<best){best=score;which=i;}
    }
    if(which<0)return;
    const item=fruit[which],name="Orchard Farm";
    return {x:start.x+item.point.x,z:start.z+item.point.z,name,line:"Picking row",
      action:"Pick apple",fruit:{item:orchard[0],market:name},reply:"Apple in your bag.",
      pick(){
        if(lifting || fruit[which]!==item)return false;
        lifting={i:which,at:now};
        return true;
      }};
  };
}
