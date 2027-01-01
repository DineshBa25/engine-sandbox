import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {Lighting} from "../lighting";
import {orchard} from "../inside/marketSigns";
import {distantApples,ripeApples,stalkHeight,type Harvest} from "../retail/ripeApple";
import {seeded,type Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {cityView} from "../visibility";
import type {FarmDetail} from "./farmDetail";
import type {FlowerGroup} from "./farmFlowers";
import {driveOrchard,driveRows,fieldRise,pickingTrees as row,pickingBoard,windmill,yards} from "./farmGround";
import {lightCrops,millBase,yardLights} from "./yardLamps";
import {sprays} from "./foliage";
import {harvestLight} from "./harvestLane";

const length=row[row.length-1].z-row[0].z;
const start=new T.Vector3(yards[0].x+row[0].x,yards[0].level-.09,yards[0].z+row[0].z);
const blushes=["#fff4da","#e7a9bc","#ffffae","#ffb095","#eebddd"];
type Apple=Harvest & {point:T.Vector3;yaw:number};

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
  const fruit:Apple[]=[];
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

// Low, spreading branches on the inside of the two rows bordering the
// drive. Work in the picking row's frame so all the fruit can share
// one skin, one light origin and the same picking and basket behaviour.
function aisleBranches(){
  const wood=sprays(new T.Color("#9b7253")),fruit:Apple[]=[],rng=seeded(74156);
  // Draw the foreground sprays as individual leaves all the way around
  // the stem. Keep their random stream independent of the fruit sockets.
  const bud=seeded(37259);
  const tones=["#64833c","#79963d","#9eb448","#618740","#94ac57","#4e7139"].map(c=>new T.Color(c));
  const runs:{first:number;leaves:number;middle:number[];far:number[]}[]=[];
  for(const block of driveOrchard)for(const {x,z,h} of block){
    if(Math.abs(x)!==driveRows.x)continue;
    const buds:{a:T.Vector3;b:T.Vector3;count:number}[]=[];
    const run={first:wood.indexCount,leaves:0,middle:[] as number[],far:[] as number[]};
    runs.push(run);
    const s=-Math.sign(x),y=fieldRise(yards[0].x+x,yards[0].z+z)-yards[0].level;
    const p=(d:number,b:number,v:number)=>new T.Vector3(x-row[0].x+s*d,y+b,z-row[0].z+v);
    const lean=.52*(rng()-.5),spread=.91+rng()*.18;
    const elbow=p(.71,h*.334,lean),fork=p(1.27,1.76+rng()*.18,lean);
    wood.bough(p(0,h*.216,0),elbow,.096,.069,7);
    wood.bough(elbow,fork,.078,.055);
    wood.tuft(8,fork.x,fork.y-.22,fork.z,1.14,.81,.41*s,"#9ebb77",2);
    for(const k of [-1,0,1]){
      const reach=spread*(2.14-.28*k*k+.17*rng());
      const v=lean+k*(.65+.29*rng());
      const end=p(reach,1.32+.43*rng(),v);
      const bend=p(.64*reach+.51,end.y-y+.38+rng()*.14,v*.61);
      wood.bough(fork,bend,.046,.023,5);
      wood.bough(bend,end,.026,.006,5);
      // Drooping fruit at the outer edge, with a fan of shoots over
      // the branch. The spur and folded leaves stay after picking.
      const shoot=p(reach+.291*rng(),end.y-y+.46+.37*rng(),v+.41*k);
      wood.bough(bend,shoot,.018,.005,4);
      buds.push({a:end,b:bend,count:15},{a:bend,b:shoot,count:10});
      for(let j=0;j<5;j++){
        const a=j<2 ? end.clone().lerp(bend,.32+j*.41):bend.clone().lerp(shoot,.25+(j-2)*.36);
        const yaw=(j%2 ? 1:-1)*(.52+1.43*bud()),d=.236+.178*bud();
        const b=a.clone().add(new T.Vector3(s*d*Math.cos(yaw),.022+.228*bud(),d*Math.sin(yaw)));
        wood.bough(a,b,.009,.0025,4);
        buds.push({a,b,count:10});
      }
      const size=.71+.092*rng();
      fruit.push({point:end.clone().sub(new T.Vector3(0,stalkHeight*size,0)),
        size,tint:blushes[Math.floor(rng()*blushes.length)],yaw:6.28*rng()});
    }
    run.leaves=wood.indexCount;
    for(const {a,b,count} of buds){
      const phase=bud()*6.28;
      for(let i=0;i<count;i++){
        const at=a.clone().lerp(b,(i+.56)/count);
        const t=tones[Math.floor(bud()*tones.length)];
        wood.leaf(at,phase+i*2.4,.95*bud()-.29,.091+.067*bud(),t,run);
      }
    }
  }
  const geometry=wood.finish(),source=geometry.index!.array,point=new T.Vector3();
  const Indices=geometry.attributes.position.count<65535 ? Uint16Array:Uint32Array;
  const groups:FlowerGroup[]=runs.map(({first,leaves,middle,far},i)=>{
    const full=source.subarray(first,runs[i+1]?.first ?? source.length) as Uint16Array|Uint32Array;
    const box=new T.Box3();
    for(const v of full)box.expandByPoint(point.fromBufferAttribute(geometry.attributes.position,v));
    const trim=(tips:number[])=>{
      const indices=new Indices(leaves-first+tips.length);
      indices.set(source.subarray(first,leaves));
      indices.set(tips,leaves-first);
      return indices;
    };
    return {box,full,middle:trim(middle),far:trim(far)};
  });
  return {geometry,fruit,groups};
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
    s.vertexShader=yardLights+harvestLight+"uniform vec3 rowOrigin; varying float warm;\n"+s.vertexShader.replace(
      "#include <color_vertex>",`#include <color_vertex>
        vec3 fruit=(instanceMatrix*vec4(position,1.)).xyz;
        vec3 yard=fruit+vec3(${row[0].x.toFixed(4)},-.09,${row[0].z.toFixed(4)});
        bool aisle=yard.z< -35.;
        vec3 toLamp=aisle ? harvestBulb(yard.x)-yard:yardLight4-rowOrigin-fruit;
        float energy=aisle ? harvestPool(-toLamp)+.52*aisleSpill(yard):shadedPool(-toLamp);
        warm=energy*(.16+max(0.,dot(normalize(toLamp),normalize(mat3(instanceMatrix)*normal))));`);
    s.fragmentShader="uniform float darkness; varying float warm;\n"+s.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.35,.86,.49)*warm*darkness;`);
  };
  apples.name="Orchard Farm / ripe apples";
  const aisle=aisleBranches(),drive=new T.Group();
  drive.name="Orchard Farm / harvest lane";
  drive.position.copy(start);
  const limbs=new T.Mesh(aisle.geometry,shoots);
  limbs.receiveShadow=true;
  drive.add(limbs);
  area.add(drive);
  detail?.(limbs,drive,0,aisle.groups);
  const crop=new T.InstancedMesh(apples.geometry,material,aisle.fruit.length);
  crop.name="Orchard Farm / lane apples";
  const garden=harvest(root,apples,fruit,view);
  const lane=harvest(drive,crop,aisle.fruit,view,view && distantApples(crop));
  return (x:number,z:number,now:number,walker?:Pose)=>{
    sign.visible=(x-sign.position.x)**2+(z-sign.position.z)**2<168**2;
    sign.material.emissiveIntensity=light.lamps.value*.83;
    root.visible=Math.abs(x-start.x)<70 && z-start.z> -70 && z-start.z<length+70;
    const v=z-yards[0].z-driveRows.z;
    drive.visible=Math.abs(x-yards[0].x)<84 && v> -76 && v<76+driveRows.step*(driveRows.count-1);
    const atStand=garden(now,walker);
    const inLane=lane(now,walker);
    return atStand??inLane;
  };
}

function harvest(root:T.Group,apples:T.InstancedMesh,fruit:Apple[],view?:ReturnType<typeof cityView>,
  far?:T.InstancedMesh){
  const bounds=new T.Box3().setFromPoints(fruit.map(f=>f.point)).expandByScalar(1.61);
  const matrix=new T.Matrix4(),color=new T.Color(),p=new T.Vector3();
  const turn=new T.Matrix4(),lifted=new T.Matrix4();
  let lifting:{i:number;at:number}|undefined;
  // The view is shared with the mirrors. Keep selection separate from
  // the harvest state, including while one fruit rolls off a spur.
  if(far)far.name=apples.name+" / distant";
  const batches=(far ? [apples,far]:[apples]).map(mesh=>{
    mesh.receiveShadow=true;
    mesh.frustumCulled=false;
    root.add(mesh);
    return {mesh,visible:[] as Apple[],count:0,changed:false};
  });
  const box=new T.Box3();
  function frame(){
    for(const batch of batches){
      batch.count=0;
      batch.changed=false;
    }
    for(let i=0;i<fruit.length;i++){
      const item=fruit[i],{size,point,tint,yaw}=item;
      const moving=lifting?.i===i;
      box.min.copy(start).add(point);
      box.max.copy(box.min);
      box.expandByScalar(moving ? .58:.08);
      const mask=view?.boxMask(box)??1;
      if(!mask)continue;
      const small=far && view && !moving && view.detailDistance(box,mask)>10;
      const batch=batches[small ? 1:0],{visible,mesh}=batch,count=batch.count++;
      if(moving || visible[count]!==item){
        visible[count]=item;
        mesh.setMatrixAt(count,moving ? lifted:matrix.makeRotationY(yaw).scale(p.setScalar(size)).setPosition(point));
        mesh.setColorAt(count,color.set(tint));
        batch.changed=true;
      }
    }
    for(const {mesh,count,changed,visible} of batches){
      visible.length=mesh.count=count;
      mesh.visible=count>0;
      if(changed){
        mesh.instanceMatrix.needsUpdate=true;
        mesh.instanceColor!.needsUpdate=true;
      }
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
  return (now:number,walker?:Pose):Encounter|undefined=>{
    advance(now);
    if((root.visible || !view) && !view?.waitForCamera(frame))frame();
    if(!root.visible || !walker || lifting || Math.abs(walker.height-start.y)>.46)return;
    const u=walker.x-start.x,v=walker.z-start.z;
    if(u<bounds.min.x || u>bounds.max.x || v<bounds.min.z || v>bounds.max.z)return;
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
    // Aim the existing idle glance at the same apple the hand will lift.
    return {x:start.x+item.point.x,z:start.z+item.point.z,pickHeight:start.y+item.point.y,name,line:"Picking row",
      action:"Pick apple",fruit:{item:orchard[0],market:name,picked:{size:item.size,tint:item.tint}},
      reply:"Apple in your basket.",
      pick(){
        if(lifting || fruit[which]!==item)return false;
        lifting={i:which,at:now};
        return true;
      }};
  };
}
