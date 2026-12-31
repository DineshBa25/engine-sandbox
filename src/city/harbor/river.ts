import * as T from "three";
import { harbor, river, seeded } from "../plan";
import { instances, model } from "./model";
import { cap, face, grip, hip, lock, oar, rower, shell, shoe, shoulder, spacing } from "./scull";
import { crews, row, stroke } from "./course";
import type { cityView } from "../visibility";

function disturbedWater() {
  const b=model(),rand=seeded(152);
  for(const side of [-1,1]) {
    for(let j=0;j<14;j++) {
      const x=rand()*1.9,z=side*(.4+rand()*.25);
      b.faces("#c4edee",[[x,0,z],[x+.64,0,z-.067*side],[x+.15,0,z+.08*side]]);
    }
  }
  return b.finish();
}

// The last wake sample is at most 13.32 m astern along the path.
// Allow for stroke modulation, the foam strip and the turn at the wall.
const reach=18;

// At the far bank even the caps stay below -0.7 m, while both side
// walls reach street level. Similar triangles give a conservative test
// for seeing over the nearer wall. The harbor end is open to the sea.
function aboveBank(eye:T.Vector3,x?:number){
  if(eye.z<harbor || eye.z>river.end || eye.y<0)return true;
  const gap=Math.max(eye.x-river.south,river.north-eye.x);
  if(gap<=0)return true;
  const wall=eye.x<river.north ? river.north:river.south;
  const distance=x===undefined ? river.south-river.north:Math.abs(x-wall)+reach;
  return gap*.7 <= distance*eye.y;
}

export function riverTraffic(world:T.Group,view?:ReturnType<typeof cityView>) {
  const root=new T.Group();
  root.name="Alder scullers";
  world.add(root);
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const cloth=new T.MeshLambertMaterial();
  const foam=new T.MeshBasicMaterial({color:"#e8faff",vertexColors:true,
    side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.55});
  foam.forceSinglePass=true;
  const rowers=crews.reduce((n,c)=>n+c.seats,0);
  const doubles=crews.filter(c=>c.seats===2).length;
  const boats=[instances(root,shell(2),doubles,paint),instances(root,shell(4),crews.length-doubles,paint)];
  const shirts=instances(root,rower(),rowers,paint);
  const heads=instances(root,face(),rowers,paint);
  const hats=instances(root,cap(),rowers,paint);
  const limbs=instances(root,new T.BoxGeometry(),rowers*8,cloth);
  const blades=instances(root,oar(),rowers*2,paint);
  const trails=instances(root,disturbedWater(),crews.length*5,foam);
  const bounds=new T.Sphere(new T.Vector3((river.north+river.south)/2,-2,(river.end+harbor)/2),630);
  for(const child of root.children) (child as T.InstancedMesh).boundingSphere=bounds;
  const skins=["#804127","#d28b5e","#faaf78","#975431","#dda072"].map(c=>new T.Color(c));
  const ivory=new T.Color("#fff9ec"),shorts=new T.Color("#1e3146");
  let first=0;
  const fleet=crews.map(crew=>{
    const team={crew,type:crew.seats===2 ? 0:1,first,shirt:new T.Color(crew.color)};
    first+=crew.seats;
    return team;
  });
  // Pack each visible crew into contiguous slots. Remember the original
  // rower indices so that a changing view never changes uniforms or faces.
  const previous=new Int32Array(rowers).fill(-1);
  const hulls=boats.map(b=>new Int32Array(b.count).fill(-1));
  function kit(slot:number,index:number,shirt:T.Color,cap:T.Color){
    if(previous[slot]===index)return false;
    previous[slot]=index;
    const skin=skins[index%skins.length];
    shirts.setColorAt(slot,shirt);
    heads.setColorAt(slot,skin);
    hats.setColorAt(slot,cap);
    for(let k=0;k<8;k++)limbs.setColorAt(slot*8+k,k%4<2 ? skin:shorts);
    return true;
  }

  const boat=new T.Matrix4(),local=new T.Matrix4(),body=new T.Matrix4();
  const rot=new T.Quaternion(),euler=new T.Euler(),size=new T.Vector3();
  const up=new T.Vector3(0,1,0),dir=new T.Vector3(),origin=new T.Vector3();
  const joint=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
  function bone(i:number,u:T.Vector3,v:T.Vector3,w:number) {
    dir.subVectors(v,u);
    origin.lerpVectors(u,v,.5);
    size.set(w,dir.length()+w*.46,w);
    rot.setFromUnitVectors(up,dir.normalize());
    limbs.setMatrixAt(i,local.compose(origin,rot,size).premultiply(boat));
  }
  function rig(person:number,x:number,pose:ReturnType<typeof stroke>) {
    const {lean,seat,sweep,dip,feather}=pose;
    body.makeRotationZ(lean).setPosition(x+seat,hip,0).premultiply(boat);
    shirts.setMatrixAt(person,body);
    heads.setMatrixAt(person,body);
    hats.setMatrixAt(person,body);
    for(let j=0;j<2;j++) {
      const side=j ? 1:-1;
      const blade=person*2+j;
      local.makeRotationFromEuler(euler.set(dip,j ? sweep:Math.PI-sweep,side*feather,"YXZ"))
        .setPosition(x+lock.x,lock.y,side*lock.z);
      // Read the handle directly from the oar transform, then solve the elbow
      // and knee in the hull frame so the hands and feet never slide off.
      b.set(0,0,-grip).applyMatrix4(local);
      blades.setMatrixAt(blade,local.premultiply(boat));
      a.set(x+seat-shoulder*Math.sin(lean),hip+shoulder*Math.cos(lean),side*.195);
      joint.lerpVectors(a,b,.5);
      const bend=Math.sqrt(Math.max(0,.34**2-a.distanceToSquared(b)*.25));
      joint.z+=side*bend*.64;
      joint.x+=bend*.62;
      joint.y-=bend*.45;
      bone(blade*4,a,joint,.091);
      bone(blade*4+1,joint,b,.075);
      a.set(x+seat,hip,side*.092);
      b.set(x+shoe.x,shoe.y+.05,side*.105);
      joint.lerpVectors(a,b,.5);
      joint.y+=Math.sqrt(Math.max(0,.487**2-a.distanceToSquared(b)*.25));
      bone(blade*4+2,a,joint,.142);
      bone(blade*4+3,joint,b,.105);
    }
  }
  const course=new T.Box3(new T.Vector3(river.north,-3,harbor),new T.Vector3(river.south,0,river.end));
  let teamX=0,time=0;
  const overWall=(eye:T.Vector3)=>aboveBank(eye,teamX);
  function draw() {
    root.visible=!view || (view.intersects(course) && view.fromCamera(aboveBank));
    if(!root.visible)return;
    let person=0,foamIndex=0,changed=false;
    for(const mesh of boats)mesh.count=0;
    for(let i=0;i<fleet.length;i++) {
      const {crew,type,shirt,first}=fleet[i];
      const {x,z,heading,phase}=row(crew,time);
      teamX=x;
      if(view && (!view.sees(x,-2,z,reach) || !view.fromCamera(overWall)))continue;
      const index=boats[type].count++;
      if(hulls[type][index]!==i){
        hulls[type][index]=i;
        boats[type].setColorAt(index,shirt);
        changed=true;
      }
      const pose=stroke(phase);
      boat.makeRotationY(-heading).setPosition(x,-2+.019*Math.sin(phase+.43),z);
      boats[type].setMatrixAt(index,boat);
      for(let j=0;j<crew.seats;j++){
        if(kit(person,first+j,shirt,j%2 ? shirt:ivory))changed=true;
        rig(person++,(j-(crew.seats-1)/2)*spacing,pose);
      }
      // Sample the path backwards instead of attaching a rigid wake to a
      // turning shell. This also reconstructs trails after a cross-tab sync.
      for(let k=0;k<5;k++) {
        const prev=row(crew,time-(crew.seats+1+2.08*k)/crew.speed);
        local.makeRotationY(-prev.heading).scale(size.set(1,1,1+k*.47)).setPosition(prev.x,-1.971,prev.z);
        trails.setMatrixAt(foamIndex++,local);
      }
    }
    shirts.count=heads.count=hats.count=person;
    blades.count=2*person;
    limbs.count=8*person;
    trails.count=foamIndex;
    for(const m of root.children){
      const mesh=m as T.InstancedMesh;
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      const attr=mesh.instanceMatrix;
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,mesh.count*16);
      attr.needsUpdate=true;
      if(changed && mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
  function update(seconds:number) {
    // Positions, strokes and wake samples are absolute functions of time.
    // First frame back in view reconstitutes every crew at its current pose.
    time=seconds;
    if(!view?.waitForCamera(draw))draw();
  }
  update(0);
  return update;
}
