import * as T from "three";
import { harbor, pier, seeded } from "../plan";
import { instances, model, submit } from "./model";
import { harborLink } from "../ferry/harborLink";
import type { cityView } from "../visibility";

const white="#fff5d8",ink="#223b4a";
type View=ReturnType<typeof cityView>;

function yacht() {
  const hull=model(),canvas=model();
  for (const s of [-1,1]) {
    hull.faces(white,[
      [-4.4,1,s*1.55],[2.65,1,s*1.55],[1,-.68,s*.92],
      [-4.4,1,s*1.55],[1,-.68,s*.92],[-4,-.68,s*.9],
      [2.65,1,s*1.55],[5.65,1.4,0],[1,-.68,s*.92],
      [5.65,1.4,0],[3,-.68,0],[1,-.68,s*.92],
      [2.65,1,s*1.55],[2.65,1,0],[5.65,1.4,0],
    ]);
    hull.span(ink,[-4.43,.91,s*1.57],[2.65,.91,s*1.57],.11);
    hull.span(ink,[2.65,.91,s*1.57],[5.6,1.28,0],.11);
    hull.box(ink,[-.8,1.47,s*1.1],3.21,.29,.071);
  }
  hull.box(white,[-.85,.985,0],7.1,.13,3.11);
  hull.box(white,[-4.36,.48,0],.13,1.1,3.02);
  hull.box(white,[-.66,1.3,0],4,.72,2.18);
  hull.box(ink,[.48,7.2,0],.12,13,.12);
  hull.box("#9a5938",[-1.56,2.28,.21],4.37,.14,.14);
  hull.span(ink,[5.5,1.4,0],[.48,13.7,0],.032);
  hull.faces(white,[[.65,12.56,0],[5.23,1.87,0],[.95,2.33,.75]]);
  canvas.faces(white,[[.35,13.4,0],[-3.91,2.42,.12],[.33,2.4,.78]]);
  hull.faces(white,[[.3,12.23,.145],[-.51,10.33,.125],[.33,10.33,.255]]);
  return [hull.finish(),canvas.finish()];
}

function gulls(root:T.Group,material:T.Material,view?:View) {
  const wing=model();
  wing.faces(white,[[0,0,.02],[.09,.22,.55],[-.22,.18,.54],[0,0,0],[-.22,.18,.54],[-.28,0,0]]);
  wing.faces(ink,[[.09,.22,.55],[-.22,.18,.54],[-.3,.075,.96]]);
  const body=model();
  body.add(new T.DodecahedronGeometry(.16).scale(2.1,.82,.76),white,[-.03,0,0]);
  body.box("#f8ba30",[.31,.04,0],.18,.074,.049);
  const count=31;
  const birds=instances(root,body.finish(),count,material), wings=instances(root,wing.finish(),count*2,material);
  const region=new T.Sphere(new T.Vector3(pier.x,17,pier.wheelZ),200);
  wings.boundingSphere=birds.boundingSphere=region;
  const pose=new T.Matrix4(),bend=new T.Matrix4(),mirror=new T.Vector3(1,1,1);
  return (time:number)=>{
    let visible=0;
    for(let i=0;i<count;i++) {
      const a=i*9.3+time*(.135+.008*(i%6));
      const radius=20+i%5*4.65;
      const x=pier.x+Math.cos(a)*radius+((i%3)-1)*56;
      const z=harbor-(i%2 ? 108:18)+Math.sin(a)*radius*.43;
      const y=8+(i%9)*1.75+3*Math.cos(a*2.2);
      if(view && !view.sees(x,y,z,1.2))continue;
      pose.makeRotationY(-Math.atan2(Math.cos(a)*.43,-Math.sin(a))).setPosition(x,y,z);
      birds.setMatrixAt(visible,pose);
      const angle=Math.sin(a*4)>0 ? .52*Math.sin(i+time*8.4):.06;
      for (let j=0;j<2;j++) {
        mirror.z=j===0 ? -1:1;
        bend.makeRotationX(angle*mirror.z).scale(mirror).premultiply(pose);
        wings.setMatrixAt(2*visible+j,bend);
      }
      visible++;
    }
    submit(birds,visible);
    submit(wings,visible*2);
  };
}

export function bay(world:T.Group,view?:View) {
  const material=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.68});
  const [hull,sail]=yacht();
  const boats=instances(world,hull,48,material);
  const sails=instances(world,sail,48,material);
  const rand=seeded(56432);
  const colors=["#e4623c","#ffeab2","#fff6ec","#3f8bbd","#ddae35","#fbf5ea"];
  const fleet=Array.from({length:48},(_,i)=>{
    const row=Math.floor(i/12);
    const color=new T.Color(colors[Math.floor(colors.length*rand())]);
    return {x:i%12*260+rand()*175, z:harbor-189-row*91-rand()*32, angle:rand()*Math.PI*2,
      speed:(1.45+row*.81)*(row%2 ? -1:1), size:.88+rand()*.58,color};
  });
  boats.boundingSphere=sails.boundingSphere=new T.Sphere(new T.Vector3(-900,0,harbor-340),1660);
  const shuttle=harborLink(world);
  const flock=gulls(world,material,view);
  const transform=new T.Matrix4(),size=new T.Vector3(),rotation=new T.Euler();
  const slots=new Int32Array(fleet.length).fill(-1);
  let time=0;
  function draw(){
    let visible=0,changed=false;
    for(let i=0;i<fleet.length;i++) {
      const boat=fleet[i], a=boat.angle+time*.43;
      const x=(boat.x+(boat.speed*time)%3120+3120)%3120-2460;
      // Include the full height of the mast, even with the hull out of view.
      if(view && !view.sees(x,-2+6*boat.size,boat.z,10*boat.size))continue;
      if(slots[visible]!==i){
        slots[visible]=i;
        sails.setColorAt(visible,boat.color);
        changed=true;
      }
      transform.makeRotationFromEuler(rotation.set(.068*Math.sin(a),boat.speed<0 ? Math.PI:0,.044*Math.cos(a)))
        .scale(size.setScalar(boat.size)).setPosition(x,-2+.13*Math.cos(a),boat.z);
      boats.setMatrixAt(visible,transform);
      sails.setMatrixAt(visible++,transform);
    }
    submit(boats,visible);
    submit(sails,visible);
    if(changed)sails.instanceColor!.needsUpdate=true;
    flock(time);
  }
  function update(seconds:number) {
    time=seconds;
    if(!view?.waitForCamera(draw))draw();
    // The player's ferry can supply the final camera position itself.
    return shuttle(seconds);
  }
  update(0);
  return update;
}
