import { buildNow } from "../entry";
import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { model } from "../harbor/model";
import { partition } from "../partition";
import { seeded } from "../plan";
import { reflectiveFace } from "../routeSigns";
import type { City } from "../scenery";
import { center, edge, groundAt, heightsSign, roadWidth, rowAt, stride, summit, trailStart } from "./route";
import type {ForestFloor} from "./forestFloor";
import {granite} from "./granite";
import {understory} from "./understory";
import {crownRadius,douglasFir,forestMaterial} from "./douglasFir";
import {highwaySigns,trailBoards} from "./warnings";
import {trailhead} from "./trailhead";
import {passBay} from "./highway";
import {crestStand,lodgeEntrance} from "./alderHeights";
import {creek,camp} from "./trailMap";

const ink="#283640",timber="#84583b",iron="#697785",white="#f6f1db",yellow="#ffb834";
const matte=()=>new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});

function placard(city:City,group:T.Group,x:number,y:number,z:number,title:string,subtitle:string) {
  const map=canvasMap(768,276,c=>{
    c.fillStyle="#0a453b";c.fillRect(0,0,768,276);
    c.strokeStyle="#f7f6e9";c.lineWidth=7;c.beginPath();c.roundRect(12,12,744,252,17);c.stroke();
    c.save();
    c.translate(110,138);
    if(z<trailStart) {
      c.fillStyle="#f7f6e9";c.beginPath();c.roundRect(-64,-73,128,146,15);c.fill();
      c.fillStyle="#142420";c.font="bold 122px sans-serif";c.textAlign="center";c.fillText("8",0,43);
    } else {
      c.rotate(Math.PI/4);c.fillStyle="#ffbe25";c.beginPath();c.roundRect(-53,-53,106,106,8);c.fill();
      c.rotate(-Math.PI/4);c.fillStyle="#172021";c.font="bold 85px sans-serif";c.textAlign="center";c.fillText("!",0,30);
    }
    c.restore();
    c.fillStyle="#fffef2";c.font="bold 66px sans-serif";
    c.fillText(title,203,125,517);
    c.fillStyle="#ffe1a3";c.font="bold 46px sans-serif";
    c.fillText(subtitle,205,205,515);
  });
  const face=new T.Mesh(new T.PlaneGeometry(4.18,1.5),reflectiveFace(city,map));
  face.name=title;
  face.position.set(x,y,z);
  face.rotation.y=Math.PI;
  group.add(face);
}

// The shoulders can turn sharply over a few metres. Measure to the actual
// road edge segments, since a setback along X alone can overlap the next bend.
function treeSpread(x:number,z:number,side:number,h:number) {
  const reach=h*crownRadius/.72;
  let distance2=reach*reach;
  const low=Math.max(edge,z-reach),step=stride(low);
  let a=rowAt(edge+step*Math.floor((low-edge)/step));
  while(a.z<z+reach) {
    const b=rowAt(a.z+stride(a.z));
    const offset=x-(a.x+side*a.w),along=z-a.z;
    const dx=b.x-a.x+side*(b.w-a.w),dz=b.z-a.z;
    const t=Math.max(0,Math.min(1,(offset*dx+along*dz)/(dx*dx+dz*dz)));
    distance2=Math.min(distance2,(offset-t*dx)**2+(along-t*dz)**2);
    a=b;
  }
  return Math.min(h,.72*Math.sqrt(distance2)/crownRadius);
}

export const wilderness=buildNow(buildWilderness);

export function* buildWilderness(city:City,floor?:ForestFloor) {
  const roadside=highwaySigns(city);
  const scrub=seeded(3914);
  const random=seeded(716532),foliage=douglasFir(),distant=douglasFir(true);
  const {shape:rock,material:stone}=granite();
  const stands:{mid:number;mesh:T.InstancedMesh;trees:boolean;draw:(refresh:boolean)=>void}[]=[];
  const needles=yield* forestMaterial();
  // Only one version might be attached when leaving the city.
  needles.addEventListener("dispose",()=>{foliage.dispose();distant.dispose();});
  const leaf=matte(),anchor=new T.Object3D();
  const groups:{group:T.Group;mid:number;range:number}[]=[];
  const verges:{group:T.Group;trim:ReturnType<typeof partition>}[]=[];
  const zone=(mid:number,range:number)=>{
    const group=new T.Group();
    group.name="Cedar Pass / "+mid;
    city.world.add(group);
    groups.push({group,mid,range});
    return group;
  };
  for(let start=edge;start<6240;start+=200) {
    yield;
    const mountain=start>=trailStart-200;
    const group=zone(start+100,520);
    const slope=model(),plants=understory(start);
    const grass=["#597337","#b39c52","#849246"].map(paint=>({
      paint,blades:[] as [number,number,number][],
    }));
    const far=zone(start+100,1100);
    for(const [geometry,count,parent] of [
      [foliage,mountain ? 148:85,group],[foliage,130,far],
      [rock,mountain ? 75:32,group],[null,mountain ? 106:32,group],
    ] as const) {
      const trees=geometry===foliage;
      const additions=geometry && parent===group ? crestStand(start,trees):[];
      const instances=geometry && new T.InstancedMesh(geometry,trees ? needles:stone,count+additions.length);
      const colors=new Map<T.Matrix4,T.Color>();
      const batch=instances && city.view.batch(instances,colors);
      function plant(side:number,d:number,z:number,h:number,roll:()=>number){
        if(parent!==far && (trees || h>=1 || Math.abs(z-heightsSign.z)>3))d=roadside.clearance(d,z,side,trees ? h*crownRadius:h*.72);
        const x=center(z)+side*d,y=groundAt(x,z);
        if(trees) {
          const spread=parent===far ? h:treeSpread(x,z,side,h);
          anchor.scale.set(spread,h,spread);
        } else anchor.scale.set(h,h*.84,h*.81);
        floor?.shade(x,z,h,trees ? anchor.scale.x*crownRadius:h*.54,trees);
        anchor.rotation.y=roll()*6.28;
        if(!batch){
          plants.shrub(x,z,h,.65+roll()*.53);
          return;
        }
        if(trees && parent!==far && d>roadWidth(z)+4.2)plants.roots(x,z,h);
        anchor.position.set(x,y+(trees ? -.26:h*.19),z);
        anchor.updateMatrix();
        const matrix=anchor.matrix.clone();
        const color=new T.Color(trees ? 0xffffff:0x92918a);
        color.multiplyScalar(.54+roll()*.74);
        colors.set(matrix,color);
        batch.candidates.push(matrix);
        if(d<=53 && (trees || geometry===rock && h>.82))
          city.solids.add(x,z,trees ? .46:h*.81,trees ? .46:h*.81,y+h);
      }
      for(let i=0;i<count;i++) {
        const z=start+random()*200;
        if(z>=6242) continue;
        const side=random()>.5 ? 1:-1;
        let d=parent===far ? 54+random()*240:roadWidth(z)+(trees ? 4:1.7)+random()**2*(trees ? 39:14);
        // Move vegetation and rocks beyond the Westview landings without
        // changing the sequence of placements farther up the highway.
        if(z<edge+4.2 && d<18.5)d+=9.5;
        if(z<2110 && d<105 && z>1575 || side>0 && z>1450 && z<2050 && d>104 ||
          Math.abs(z-5280)<25 || z>6100 && d<33 ||
          Math.abs(z-trailStart)<49 && d<22 || Math.abs(z-5730)<24 && d<24) continue;
        const h=trees ? 6+random()*17:geometry===rock ? .29+random()**2*2.53:.61+random()*.97;
        plant(side,d,z,h,random);
      }
      const roll=seeded(trees ? 5734:2917);
      for(const [u,z,h] of additions)plant(Math.sign(u),Math.abs(u),z,h,roll);
      if(instances && batch?.candidates.length){
        if(trees)instances.name="Ridge Highway / Douglas-firs";
        batch.draw(true);
        // Preserve the whole stand's bounds for the individual mirror
        // and forward passes after the shared visibility selection.
        instances.computeBoundingSphere();
        instances.frustumCulled=true;
        stands.push({mid:start+100,mesh:instances,trees,draw:batch.draw});
        parent.add(instances);
      }
    }
    const verge=plants.finish(group,needles);
    if(verge)verges.push({group,trim:partition(verge,v=>Math.floor(v.x/16)+256*Math.floor(v.z/16))});
    yield;
    for(let z=start;z<Math.min(start+200,6160);z+=4) {
      if(z>1632 && z<2110 || Math.abs(z-5280)<23) continue;
      for(const side of [-1,1]) {
        const u=side*(roadWidth(z)+1.04),x=center(z)+u,y=groundAt(x,z);
        if(z<trailStart-75 && z>2140 && side* Math.sin(z/133)>.35) {
          const nx=center(z+4)+u;
          slope.box(iron,[x,y+.39,z],.13,.93,.14);
          slope.span("#a2a7a5",[x,y+.716,z],[nx,groundAt(nx,z+4)+.716,z+4],.218);
          if(z%16===0) slope.box(yellow,[x,y+.897,z],.149,.18,.095);
        } else if(z%32===0 && !(side<0 && Math.abs(z-passBay.z)<passBay.halfLength)) {
          slope.box(mountain ? timber:white,[x,y+.535,z],.127,1.18,.114);
          slope.box(mountain ? yellow:ink,[x,y+.954,z],.135,.196,.12);
          if(z<trailStart)roadside.marker(x,y,z,side);
        }
        if(z>trailStart+38 && z<6120) {
          // Random clumps of blades, broken shale and moss at the edge
          // of the worn path. Keep a separate stream from collidable trees.
          for(let j=0;j<6;j++) {
            const v=z+scrub()*4,px=center(v)+side*(3.06+scrub()*2.67);
            const py=groundAt(px,v);
            for(let k=0;k<6;k++) {
              const q=(scrub()-.5)*.86,t=.12+scrub()*.438;
              grass[k%3].blades.push(
                [px+q-.096,py-.05,v-.087],[px+q+.096,py-.05,v+.087],[px+q*1.44,py+t,v+.15]);
            }
            if(z>5500 && z<5620 && j%2) {
              slope.add(new T.DodecahedronGeometry(.19+.43*scrub()).scale(1,.74,1.4),
                j%3 ? "#737473":"#544d48",[px,py,v]);
            }
          }
          for(let i=0;i<8;i++) {
            const v=z+random()*4,px=center(v)+side*(1.87+random()*1.47);
            const size=.062+random()*.177;
            slope.add(new T.IcosahedronGeometry(size*.5).scale(1,.38,1),i%2 ? "#9e876b":"#796a58",
              [px,groundAt(px,v),v]);
          }
        }
      }
    }
    for(const {paint,blades} of grass) if(blades.length) slope.faces(paint,blades);
    roadside.install(slope,start,start+200);
    if(heightsSign.z>=start && heightsSign.z<start+200)lodgeEntrance(city,group,slope,floor);
    roadside.finish(group);
    if(slope.vertices) group.add(new T.Mesh(slope.finish(),leaf));
  }
  for(const [z,name,info] of trailBoards) {
    const x=center(z)-roadWidth(z)-3.22,y=groundAt(x,z),posts=model(),group=zone(z,320);
    for(const d of [-1,1]) {
      const px=x+d*1.69,base=groundAt(px,z);
      posts.box(timber,[px,(base+y+3.05)/2,z],.203,y+3.35-base,.202);
      posts.box("#756753",[px,base+.19,z],.39,.58,.39);
      posts.box("#b8ae95",[px,base+.5,z],.43,.071,.43);
      city.solids.add(px,z,.39,.39,y+3.2);
    }
    posts.box(timber,[x,y+2.537,z],4.38,1.694,.236);
    posts.box("#483728",[x,y+3.431,z],4.54,.108,.42);
    posts.box("#bd925a",[x,y+1.654,z],4.46,.094,.32);
    group.add(new T.Mesh(posts.finish(),leaf));
    placard(city,group,x,y+2.537,z-.131,name,info);
    city.solids.add(x,z,4.46,.32,y+3.49,y+1.607);
  }

  yield;
  const updateGuide=trailhead(city,zone(passBay.z,225),leaf,floor);
  const bridge=zone(creek,530),b=model();
  const deck=(z:number)=>groundAt(center(z),z);
  for(let i=0;i<110;i++) {
    const z=5258.2+i*.4;
    b.box(i%3 ? "#815b40":"#997050",[center(z),deck(z)-.056,z],6.84,.156,.389);
  }
  for(const d of [-1,1]) {
    const x=-1000+d*3.28;
    for(let z=5258;z<5302;z+=4) {
      const h=deck(z);
      b.box(timber,[x,h-5.11,z],.335,12.4,.329);
      for(const dy of [.46,1.04]) b.span(timber,[x,h+dy,z],[x,deck(z+4)+dy,z+4],.167);
      b.span(iron,[x,h+.38,z],[x,deck(z+4)+.95,z+4],.068);
    }
    city.solids.add(x,5280,.21,44,deck(5302)+1.22);
  }
  b.box("#468d9e",[-1000,deck(5280)-3.32,5280],114,.14,24);
  for(let i=0;i<150;i++) b.box(i%3===0 ? "#cbded4":"#65b7bc",[-1056+random()*112,deck(5280)-3.236,5270+random()*20],random()*2,.032,.093);
  bridge.add(new T.Mesh(b.finish(),leaf));
  for(const z of [camp,summit]) {
    const site=zone(z,365),kit=model(),x=center(z)+roadWidth(z)+4.87,h=groundAt(x,z);
    for(const side of [-1,1]) {
      kit.box(timber,[x+side*.69,h+.44,z],.35,.086,2.5);
      for(const v of [-.86,.86]) kit.span(timber,[x+side*.658,h-.15,z+v],[x+side*.169,h+.788,z+v],.12);
    }
    for(let i=-2;i<=2;i++) kit.box("#c18556",[x+.155*i,h+.814,z],.143,.076,2.5);
    city.solids.add(x,z,1.7,2.52,h+1);
    if(z===summit) {
      for(let i=-16;i<=16;i+=2) kit.box(timber,[-1000+i,h+.502,z+14],.112,1.11,.112);
      kit.box(timber,[-1000,h+1,z+14],32,.135,.125);
      kit.box(iron,[-1000,h+.487,z+14],32,.045,.045);
      city.solids.add(-1000,z+14,32,.12,h+1.1);
      placard(city,site,-1000,h+2.1,z+13.9,"EAGLE LOOKOUT","Port Alder  /  Elevation 307 m");
      for(const s of [-1,1]) kit.box(timber,[-1000+s*1.56,h+1.39,z+14],.135,2.842,.135);
    } else {
      kit.add(new T.ConeGeometry(2,2.13,5),"#d98339",[x+1.5,h+.89,z-4]);
      kit.faces(ink,[[x-.47,h-.09,z-5],[x+1.43,h+1.91,z-4],[x-.47,h-.09,z-3]]);
      const campStone=new T.DodecahedronGeometry(.26);
      for(let i=0;i<13;i++) kit.add(campStone,"#65716d",[x-2+.8*Math.sin(i*.483),h+.17,z-3+.8*Math.cos(i*.483)]);
      city.solids.add(x+1.5,z-4,3.6,3.6,h+2);
    }
    site.add(new T.Mesh(kit.finish(),leaf));
  }
  // Each verge spans both sides of 200 m of road. Keep its draw call,
  // but submit only the cells that either camera can see. The walking
  // lens is resolved after simulation, just like the tree instances.
  function frameVerges(){
    for(const {group,trim} of verges)if(group.visible)trim(city.view.intersects);
  }
  return (z:number)=>{
    for(const {group,mid,range} of groups) group.visible=Math.abs(mid-z)<range;
    if(!city.view.waitForCamera(frameVerges))frameVerges();
    updateGuide();
    // Only simplify trees whose entire 200 m cell is at least 240 m
    // away. Their shared profiles and anchors do not move on a switch.
    for(const {mid,mesh,trees,draw} of stands)if(mesh.parent!.visible){
      if(trees)mesh.geometry=Math.abs(mid-z)>340 ? distant:foliage;
      draw(false);
    }
  };
}
