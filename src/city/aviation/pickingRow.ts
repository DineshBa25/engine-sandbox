import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {Lighting} from "../lighting";
import {orchard} from "../inside/marketSigns";
import {ripeApples,stalkHeight,type Harvest} from "../retail/ripeApple";
import {seeded,type Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {cityView} from "../visibility";
import type {FarmDetail} from "./farmDetail";
import {pickingTrees as row,pickingBoard,windmill,yards} from "./farmGround";
import {lightCrops,millBase,yardLights} from "./yardLamps";
import {sprays} from "./foliage";

const length=row[row.length-1].z-row[0].z;
const start=new T.Vector3(yards[0].x+row[0].x,yards[0].level-.09,yards[0].z+row[0].z);
const blushes=["#fff4da","#e7a9bc","#ffffae","#ffb095","#eebddd"];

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
// Attach the leaf rosette to the spur. It remains behind after harvest.
function lowBranches(){
  const wood=sprays(),rng=seeded(36852),roots=seeded(6107);
  const fruit:(Harvest & {point:T.Vector3;yaw:number})[]=[];
  const plant=seeded(17421);
  const leaves=["#627934","#85a540","#c3cd57","#799938","#aebe40"].map(c=>new T.Color(c));
  function rosette(at:T.Vector3,count:number){
    const rotation=6.28*plant();
    for(let k=0;k<count;k++){
      const pitch=k%3===0 ? .51+plant()*.57:plant()*.55-.18;
      wood.leaf(at,rotation+k*2.4,pitch,.079+plant()*.058,leaves[Math.floor(plant()*leaves.length)]);
    }
  }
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
        fruit.push({point:spur.clone().sub(new T.Vector3(0,stalkHeight*size,0)),
          size,tint:blushes[Math.floor(rng()*blushes.length)],yaw:6.28*plant()});
        rosette(spur,7);
        rosette(bend.clone().lerp(spur,.67),5);
        const spray=spur.clone().add(new T.Vector3(-.06,.11+.19*rng(),side*.08));
        wood.bough(spur,spray,.01,.004,4);
        rosette(spur.clone().lerp(spray,.56),4);
        wood.card(8,spray.x,spray.y-.15,spray.z,.65,.38,side*(1.19+.59*rng()),"#eef4b7",.17);
        wood.card(8,spur.x+.16,spur.y+.012,spur.z,.44,.31,side*.29,"#afc984",-.18);
        wood.card(8,bend.x,bend.y-.16,bend.z,.61,.31,side*1.15,"#8aa776",.02);
      }
    }
  }
  return {geometry:wood.finish(),fruit};
}

export function pickingRow(area:T.Group,leaves:T.MeshLambertMaterial,light:Lighting,
  view?:ReturnType<typeof cityView>,detail?:FarmDetail){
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
  detail?.(branches,root);
  const apples=ripeApples(fruit.length);
  const {material}=apples,prepare=material.onBeforeCompile;
  material.customProgramCacheKey=()=>"orchard-ripe-row";
  material.onBeforeCompile=(s,renderer)=>{
    prepare.call(material,s,renderer);
    s.uniforms.darkness=light.lamps;
    s.uniforms.rowOrigin={value:start.clone().sub(new T.Vector3(windmill.x,millBase,windmill.z))};
    s.vertexShader=yardLights+"uniform vec3 rowOrigin; varying float warm;\n"+s.vertexShader.replace(
      "#include <color_vertex>",`#include <color_vertex>
        vec3 toLamp=yardLight4-rowOrigin-(instanceMatrix*vec4(position,1.)).xyz;
        warm=shadedPool(-toLamp)*(.16+max(0.,dot(normalize(toLamp),normalize(mat3(instanceMatrix)*normal))));`);
    s.fragmentShader="uniform float darkness; varying float warm;\n"+s.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.35,.86,.49)*warm*darkness;`);
  };
  apples.name="Orchard Farm / ripe apples";
  apples.receiveShadow=true;
  root.add(apples);
  const matrix=new T.Matrix4(),color=new T.Color(),p=new T.Vector3();
  const turn=new T.Matrix4(),lifted=new T.Matrix4();
  let lifting:{i:number;at:number}|undefined;
  // The view is shared with the mirrors. Keep selection separate from
  // the harvest state, including while one fruit rolls off a spur.
  const visible:typeof fruit=[];
  apples.frustumCulled=false;
  function frame(){
    let count=0,changed=false;
    for(let i=0;i<fruit.length;i++){
      const item=fruit[i],{size,point,tint,yaw}=item;
      const moving=lifting?.i===i;
      if(view && !view.sees(start.x+point.x,start.y+point.y,start.z+point.z,moving ? .58:.08))continue;
      if(moving || visible[count]!==item){
        visible[count]=item;
        apples.setMatrixAt(count,moving ? lifted:matrix.makeRotationY(yaw).scale(p.setScalar(size)).setPosition(point));
        apples.setColorAt(count,color.set(tint));
        changed=true;
      }
      count++;
    }
    visible.length=count;
    apples.count=count;
    if(changed){
      apples.instanceMatrix.needsUpdate=true;
      apples.instanceColor!.needsUpdate=true;
    }
  }
  frame();
  function advance(now:number){
    if(!lifting)return;
    const {i,at}=lifting,t=T.MathUtils.clamp((now-at)/.48,0,1);
    if(t<1){
      const {size,point,yaw}=fruit[i];
      const lift=T.MathUtils.smoothstep(t,0,.47),drop=T.MathUtils.smoothstep(t,.47,1);
      lifted.makeRotationZ(-1.9*lift).multiply(turn.makeRotationY(yaw)).scale(p.setScalar(size*(1-drop)));
      lifted.setPosition(point.x-.09*lift-.25*drop,point.y+.097*lift-.38*drop,point.z);
    }else{
      fruit.splice(i,1);
      lifting=undefined;
    }
  }
  return (x:number,z:number,now:number,walker?:Pose):Encounter|undefined=>{
    advance(now);
    sign.visible=(x-sign.position.x)**2+(z-sign.position.z)**2<168**2;
    sign.material.emissiveIntensity=light.lamps.value*.83;
    root.visible=Math.abs(x-start.x)<70 && z-start.z> -70 && z-start.z<length+70;
    if((root.visible || !view) && !view?.waitForCamera(frame))frame();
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
      action:"Pick apple",fruit:{item:orchard[0],market:name,picked:{size:item.size,tint:item.tint}},
      reply:"Apple in your basket.",
      pick(){
        if(lifting || fruit[which]!==item)return false;
        lifting={i:which,at:now};
        return true;
      }};
  };
}
