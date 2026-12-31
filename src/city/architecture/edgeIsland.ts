import * as T from "three";
import { model } from "../harbor/model";
import { seeded, type obstacles } from "../plan";
import type { cityView } from "../visibility";
import { hedgeGeometry, hedgeMaterial, streetTree, type turfMaterial } from "./planting";
import { streetGardens, gardenTree, shrub } from "./gardenTrees";
import { houseNumbers, mailbox, wheelCart, type Letterbox } from "./mailbox";
import { border, irisBorder } from "./meadow";
import { curbHeight, lawnHeight } from "../paving";
import type { groundShade } from "../shade";
import { garden } from "./pine";
import { centralAvenue } from "../central";
import { pineAvenue } from "../junctions";

const radius=(garden.outer-garden.inner)/2;
const half=(garden.end-garden.start)/2-radius;
const offset=(garden.inner+garden.outer)/2;
type Point=[number,number,number];

// Leave 1.86 x 1.22 m of soil open around the trunk. The cap is set
// above a darker reveal and the mulch is 50 mm below the lip.
const pit={length:2,depth:1.36};
function treeBed(){
  const m=model(),{length,depth}=pit;
  m.box("#503c2e",[0,.054,0],length-.14,.132,depth-.14);
  function rim(y:number,h:number,paint:string,w:number){
    for(const sign of [-1,1]){
      m.box(paint,[0,y,sign*(depth-w)/2],length,h,w);
      m.box(paint,[sign*(length-w)/2,y,0],w,h,depth-2*w);
    }
  }
  rim(.048,.122,"#454b48",.066);
  rim(.119,.02,"#996d47",.052);
  rim(.1495,.041,"#d1be9f",.07);
  const rng=seeded(9307);
  for(let i=0;i<44;i++){
    const x=(rng()-.5)*1.68,z=(rng()-.5)*1.09;
    const tip=x+.031+rng()*.07;
    m.faces(i%3 ? "#714d31":"#362f1c",[[x,.12,z],[tip,.126,z+.017],[tip,.12,z-.008]]);
  }
  return m.finish();
}

// Round the two ends of the precast rim. Use the same capsule in the
// obstacle grid so a turning wheel can pass the tips of the island.
function islandGeometry(warm:boolean){
  const m=model();
  const ring=(r:number,y:number)=>{
    const points:Point[]=[];
    for(const side of [1,-1])for(let i=-4;i<=4;i++){
      const a=i*Math.PI/8;
      points.push([side*(half+r*Math.cos(a)),y,side*r*Math.sin(a)]);
    }
    return points;
  };
  const base=ring(radius,0),lip=ring(radius,.129),edge=ring(radius-.026,.155);
  const inner=ring(radius-.17,.155),soil=ring(radius-.17,.105);
  for(let i=0;i<base.length;i++){
    const j=(i+1)%base.length;
    function join(paint:string,a:Point[],b:Point[]){
      m.faces(paint,[a[i],b[i],b[j],a[i],b[j],a[j]]);
    }
    join("#938f86",base,lip);
    join("#d2ccba",lip,edge);
    join("#c8c1b0",edge,inner);
    join("#736654",inner,soil);
    m.faces("#4f3e2f",[soil[i],[0,.105,0],soil[j]]);
  }
  // Group grasses in low, irregular clumps below a child's sight line.
  const rand=seeded(1942),leaves=["#4e6535","#6d823f","#90a44a","#b2a14e"];
  for(let j=0;j<21;j++){
    const x=-2.53+j*.254,z=(j%2 ? -.24:.24)+rand()*.16-.08;
    const scale=.6+.4*rand();
    for(let i=0;i<8;i++){
      const angle=i*2.4+j,c=Math.cos(angle),s=Math.sin(angle);
      const height=(.17+.21*rand())*scale,reach=(.22+.18*rand())*scale;
      const a:Point=[x+.095*s,.101,z-.095*c],b:Point=[x-.095*s,.101,z+.095*c];
      const tip:Point=[x+c*reach,.11+height,z+s*reach];
      m.faces(leaves[Math.floor(rand()*4)],[a,tip,b]);
      m.faces("#354d2f",[b,tip,a]);
    }
  }
  const flowers=seeded(warm ? 7394:1609);
  const leaf=(paint:string,x:number,y:number,z:number,w:number,h:number,d:number)=>
    m.addOwned(new T.IcosahedronGeometry(.5).scale(w,h,d),paint,[x,y,z]);
  for(let i=0;i<9;i++){
    const u=-2.26+i*.56,v=(flowers()-.5)*.24;
    const h=.23+.15*flowers();
    leaf(i%2 ? "#465e3a":"#62834c",u,.1+h/2,v,.78,h,.76);
    for(const d of [-1,1]){
      leaf(i%3 ? warm ? "#f8bd42":"#e88b82":"#e2e5c7",u+.111*d,.1+h,v+.059*d,.16,.112,.134);
    }
  }
  // Fit each reflective collar to the post with no overlapping surfaces.
  for(const d of [-1,1]){
    const u=d*(half+.209);
    function post(paint:string,width:number,a:number,b:number){
      m.addOwned(new T.CylinderGeometry(width/2,width/2,b-a,9,1,a>.105 && b<.823),paint,[u,(a+b)/2,0]);
    }
    post("#373d3d",.243,.105,.222);
    post("#ebe9de",.098,.222,.58);
    post("#3b4746",.098,.58,.614);
    post("#fff6c9",.098,.614,.662);
    post("#3b4746",.098,.662,.724);
    post("#fff6c9",.098,.724,.772);
    post("#ebe9de",.098,.772,.823);
  }
  return m.finish();
}

// Keep the rim, planting and posts together through the camera and
// mirror passes. A second flower colour shares the same culling pass.
export function pinePlanting(world:T.Group,view:ReturnType<typeof cityView>,
    solids:ReturnType<typeof obstacles>,material:T.MeshStandardMaterial,
    shade:ReturnType<typeof groundShade>,noise:T.Texture,branches:T.Material,contact:ReturnType<typeof turfMaterial>["contact"]){
  const hedgeRows:T.Matrix4[]=[];
  const laurel=["#94bb9c","#b9ceab","#abc48f"].map(c=>new T.Color(c));
  const row=()=>new Map<T.Matrix4,T.Color>();
  const plants={shrub:row(),blossom:row(),maple:row(),douglas:row()};
  const sculptures:{name:string;geometry:T.BufferGeometry;location:T.Matrix4}[]=[];
  function sculpture(name:string,geometry:T.BufferGeometry,x:number,z:number){
    sculptures.push({name,geometry,location:new T.Matrix4().makeTranslation(x,0,z)});
  }
  function plant(shape:keyof typeof plants,matrix:T.Matrix4,tint:T.Color){
    plants[shape].set(matrix.clone(),tint);
    const a=matrix.elements;
    if(shape==="shrub" && a[13]<.75)contact(a[12],a[14],a[0]*.43,a[10]*.41,.46,.58);
  }
  const surrounds:T.Matrix4[]=[];
  const petals=["#ff925d","#ffd049","#eb8092","#edead0"].map(c=>new T.Color(c));
  function surround(x:number,z:number,ground=curbHeight,yaw=0){
    if(!streetGardens(x,z))return false;
    const pose=new T.Matrix4().makeRotationY(yaw).setPosition(x,ground,z);
    surrounds.push(pose);
    const {length,depth}=pit;
    solids.add(x,z,yaw ? depth:length,yaw ? length:depth,ground+.17);
    const seed=Math.abs(Math.round(x*61+z*29));
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4,s=Math.sin(angle),c=Math.cos(angle);
      const leaf=new T.Matrix4().makeRotationY(angle+seed*.47)
        .scale(new T.Vector3(.63,.44+.08*s,.53)).setPosition(.68*c,.252,.387*s);
      plants.shrub.set(leaf.premultiply(pose),laurel[(seed+i)%laurel.length]);
      const flowers=new T.Matrix4().makeRotationY(angle)
        .scale(new T.Vector3(.31,.28,.306)).setPosition(.704*c,.419+.047*c,.422*s);
      plants.blossom.set(flowers.premultiply(pose),petals[i%3===1 ? 3:seed%3]);
    }
    return true;
  }
  const addresses:Letterbox[]=[],posts:T.Matrix4[][]=[[],[]],carts:T.Matrix4[][]=[[],[]];
  function delivery(address:Letterbox,style:number,garage:number){
    const {x,z,side}=address;
    const face=(a:number,b:number)=>new T.Matrix4().makeRotationY(side>0 ? 0:Math.PI).setPosition(a,lawnHeight,b);
    addresses.push(address);
    posts[Number(style===4)].push(face(x,z));
    solids.add(x,z,.33,.65,1.41);
    contact(x,z-.115*side,.092,.092,.43,.89);
    if(style===2)return;
    const u=garage-2.9,v=z-side*1.23;
    carts[Number(style===0)].push(face(u,v));
    solids.add(u,v,.67,.77,lawnHeight+1.01);
    contact(u,v,.46,.49,.46,.84);
  }
  const borders:T.Matrix4[][]=[[],[]];
  function irisBed(x:number,z:number,side:number,style:number){
    const pose=new T.Matrix4().makeRotationY(side>0 ? 0:Math.PI).setPosition(x,lawnHeight,z);
    borders[style%2].push(pose);
    solids.add(x,z,border.length,border.depth,lawnHeight+border.lip);
    contact(x,z,border.length-.24,border.depth-.22,.47,.84);
    // Low ground cover fills the gaps between fans without masking the flowers.
    for(let i=0;i<17;i++){
      const turn=i*2.4+style;
      const m=new T.Matrix4().makeRotationY(turn)
        .scale(new T.Vector3(.56,.34+.06*Math.sin(turn),.52))
        .setPosition((i-8)*.357,.295,i%2 ? .187:-.187);
      plants.shrub.set(m.premultiply(pose),laurel[(style+i)%3]);
    }
  }
  function hedge(x:number,z:number,side:number){
    hedgeRows.push(new T.Matrix4().makeRotationY(side>0 ? 0:Math.PI).setPosition(x,0,z));
    contact(x,z,5.89,.67,.76);
    // Keep the dense clipped core. Stagger sprays along both shoulders
    // so the silhouette breaks up equally from the sidewalk and porch.
    for(let i=0;i<21;i++){
      const turn=i*2.4+x*.23,end=Math.abs(i-10)/10;
      const m=new T.Matrix4().makeRotationY(.35*Math.sin(turn))
        .scale(new T.Vector3(1.09,.91+.1*Math.cos(turn),.86))
        .setPosition(x+(i-10)*.29,.555-.09*end**6,z+(i%2 ? .34:-.34));
      plants.shrub.set(m,laurel[i%3]);
    }
    for(const s of [-1,1])for(const t of [-1,1]){
      const cap=new T.Matrix4().makeRotationY(s*t*.42)
        .scale(new T.Vector3(.72,.87,.95)).setPosition(x+s*3.04,.49,z+t*.236);
      plants.shrub.set(cap,laurel[1+s]);
    }
  }
  const beds=[false,true].map(warm=>({warm,list:[] as T.Matrix4[]}));
  function island(x:number,side:number,axis=pineAvenue){
    const z=axis+side*offset;
    const index=Math.abs(Math.round(x*10)+(side>0 ? 1:0))%2;
    beds[index].list.push(new T.Matrix4().makeRotationY(side>0 ? 0:Math.PI).setPosition(x,0,z));
    solids.add(x,z,2*(half+radius),radius*2,.48,-Infinity,(a,b,r)=>
      Math.hypot(Math.max(0,Math.abs(x-a)-half),z-b)<radius+r);
  }
  const trees:T.Matrix4[]=[],growth=seeded(16084);
  function canopy(x:number,z:number,y:number,yaw:number,w:number,height:number){
    trees.push(new T.Matrix4().makeRotationY(yaw)
      .scale(new T.Vector3(w,height,w)).setPosition(x,y,z));
    solids.add(x,z,.39*w,.39*w,y+height*7.92);
    shade.foliage(x,z,y+height*9.6);
  }
  function treeIsland(z:number,side:number){
    const x=centralAvenue+side*offset;
    beds[Number(side>0)].list.push(new T.Matrix4().makeRotationY(side*Math.PI/2).setPosition(x,0,z));
    solids.add(x,z,radius*2,2*(half+radius),.48,-Infinity,(a,b,r)=>
      Math.hypot(x-a,Math.max(0,Math.abs(z-b)-half))<radius+r);
    const height=1+growth()*.155,w=.81+growth()*.33;
    canopy(x,z,0,growth()*Math.PI*2,w,height);
  }
  function finish(){
    function group(name:string,geometry:T.BufferGeometry,paint:T.Material,list:T.Matrix4[],
        colors?:Map<T.Matrix4,T.Color>,range:"garden"|"tree"|"detail"="garden"){
      const mesh=new T.InstancedMesh(geometry,paint,list.length);
      mesh.name=name;
      mesh.receiveShadow=range==="tree";
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      world.add(mesh);
      const metres=range==="tree" ? 1450:range==="detail" ? 132:216;
      return {batch:view.batch(mesh,colors),list,limit:metres**2};
    }
    const groups=beds.filter(b=>b.list.length).map(({warm,list})=>
      group("Pine Avenue / planted islands",islandGeometry(warm),material,list));
    if(surrounds.length)groups.push(group("Crown Center / tree beds",treeBed(),material,surrounds));
    if(sculptures.length){
      const bronze=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48,metalness:.18});
      shade.receive(bronze,.58);
      for(const {name,geometry,location} of sculptures)groups.push(group(name,geometry,bronze,[location]));
    }
    const plates=addresses.length ? houseNumbers(addresses):undefined;
    if(plates || borders.some(list=>list.length)){
      const paint=new T.MeshLambertMaterial({vertexColors:true});
      shade.receive(paint);
      for(const i of [0,1]){
        if(posts[i].length)groups.push(group("Pine Hills / mailboxes",mailbox(!!i),paint,posts[i]));
        if(carts[i].length)groups.push(group("Pine Hills / carts",wheelCart(!!i),paint,carts[i]));
        // Only the low stonework and flowers need the short range.
        // Leave their shrub canopy visible for the full garden distance.
        if(borders[i].length)groups.push(group("Meadow Road / iris beds",irisBorder(!!i),paint,borders[i],undefined,"detail"));
      }
    }
    if(plates){
      shade.receive(plates.material);
      world.add(plates);
    }
    for(const shape of ["shrub","blossom"] as const){
      const colors=plants[shape];
      if(colors.size)groups.push(group("Pine Hills / "+shape,shrub(shape==="blossom"),branches,[...colors.keys()],colors));
    }
    // Preserve the full skyline distance, but clip each tree to the
    // union of the current view and the mirrors, even on a camera pan.
    for(const shape of ["maple","douglas"] as const){
      const colors=plants[shape];
      if(colors.size)groups.push(group("Pine Hills / "+shape,gardenTree(shape==="douglas"),branches,
        [...colors.keys()],colors,"tree"));
    }
    if(hedgeRows.length || trees.length){
      const leaves=hedgeMaterial(shade,noise);
      if(hedgeRows.length)groups.push(group("Pine Hills / front gardens",hedgeGeometry(),leaves,hedgeRows));
      if(trees.length)groups.push(group("Central Avenue / street trees",streetTree(),branches,trees));
    }
    const last=new T.Vector3(Infinity,Infinity,Infinity);
    return (eye:T.Vector3)=>{
      const refresh=eye.distanceToSquared(last)>5**2;
      if(refresh)last.copy(eye);
      if(plates && refresh)plates.visible=addresses.some(p=>(p.x-eye.x)**2+(p.z-eye.z)**2+eye.y**2<85**2);
      for(const {batch,list,limit} of groups){
        if(refresh){
          batch.candidates.length=0;
          for(const m of list){
            const a=m.elements;
            if((a[12]-eye.x)**2+(a[14]-eye.z)**2+eye.y**2<limit)batch.candidates.push(m);
          }
        }
        batch.draw(refresh);
      }
    };
  }
  return {island,treeIsland,canopy,hedge,irisBed,plant,surround,delivery,sculpture,finish};
}
