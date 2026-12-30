import * as T from "three";
import {model} from "../harbor/model";
import {orchardFruit} from "../retail/orchardFruit";
import {orchard} from "../inside/marketSigns";
import type {Encounter} from "../sidewalks";
import {seeded,type obstacles} from "../plan";
import {packingHouse as site} from "./farmGround";
import type {Batch} from "./bayPavement";
import type {Lighting} from "../lighting";

const pine="#c18b54",oak="#805a38",iron="#344446",green="#276450",gold="#e7a632";
const fruit=["#a92e1b","#c83f22","#ea5626","#bc2717","#d93e24"];
const apple=orchardFruit("apple");
const rngColor=(rng:()=>number)=>fruit[Math.floor(rng()*fruit.length)];
const start=-4.27,pitch=.44,lanes=.29,stagger=.039;

// Stackable orchard bins with open fork pockets and a slatted deck.
function bin(b:Batch,x:number,y:number,z:number){
  for(const i of [-1,0,1])b.box(oak,[x+i*.553,y+.053,z],.122,.17,1.19);
  b.box(pine,[x,y+.168,z],1.274,.067,1.178);
  for(const s of [-1,1]){
    for(const d of [-1,1])b.box(oak,[x+s*.541,y+.471,z+d*.487],.087,.653,.109);
    for(let i=0;i<4;i++){
      const h=y+.284+.148*i;
      b.box(i===2 ? "#d3a065":pine,[x,h,z+s*.57],1.248,.127,.053);
      b.box(i===1 ? "#bd814a":pine,[x+s*.598,h,z],.06,.127,1.079);
    }
    b.box("#315946",[x-.303,y+.578,z+s*.6],.344,.113,.01);
    for(let j=0;j<3;j++)b.box("#efe0ae",[x-.411+.074*j,y+.578,z+s*.607],.029,.061,.006);
  }
}

export function packingLine(b:Batch,solids:ReturnType<typeof obstacles>,light:Lighting){
  const block=(x:number,z:number,w:number,d:number,h:number)=>
    solids.add(x+site.x,z+site.z,w,d,h+site.level);
  const rng=seeded(641328);
  // Bundles of stacked field bins, with forklift clearance down the aisle.
  for(const i of [-1,1])for(const x of [-13.73,-12.36,-10.99,-9.62,9.53,10.9,12.27,13.64]){
    const height=1+Math.floor(rng()*3);
    for(let j=0;j<height;j++)bin(b,x,j*.836,i*6.35);
    block(x,6.35*i,1.274,1.204,height*.836);
  }
  // Conveyor from the covered feed hopper into the sample bin.
  const z=4.22;
  for(const s of [-1,1]){
    b.box(green,[0,.966,z+s*.589],10,.212,.108);
    b.box(gold,[0,1.061,z+s*.602],10,.041,.112);
    for(const x of [-4.7,-2.35,0,2.35,4.7]){
      b.box(iron,[x,.42,z+s*.459],.082,.919,.082);
      b.box(iron,[x,.015,z+s*.459],.187,.082,.191);
    }
  }
  b.box("#494d46",[0,.931,z],10,.048,1.099);
  const roller=new T.CylinderGeometry(.057,.057,1.081,10).rotateX(Math.PI/2);
  for(let i=0;i<82;i++)b.add(roller,i%2 ? "#978b76":"#aeaa98",[-4.86+.12*i,.972,z]);
  b.box(green,[-4.643,1.39,z],1.34,.216,1.282);
  for(const s of [-1,1]){
    b.box(iron,[-4.653,1.216,z+s*.601],1.31,.34,.089);
    b.addOwned(new T.BoxGeometry(1.35,.664,.074).rotateX(s*.49),green,[-4.64,1.746,z+s*.748]);
    b.addOwned(new T.BoxGeometry(.072,.665,1.643).rotateZ(-s*.49),green,[-4.64+s*.824,1.746,z]);
  }
  b.box("#542919",[-4.64,1.841,z],1.614,.185,1.542);
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
    apple(b,-4.64+.131*i,1.972+.05*rng(),z+.131*j,rngColor(rng),rng()-.5);
  }
  block(0,z,10.12,1.3,1.121);
  block(-4.64,z,2.11,1.826,2.08);
  // Start and stop buttons face into the aisle. The green pilot follows the drive.
  b.box(iron,[1.16,1.04,z-.73],.506,.406,.215);
  b.box("#b4b3a2",[1.16,1.053,z-.829],.471,.365,.044);
  for(const i of [-1,1])b.addOwned(new T.CylinderGeometry(.067,.067,.065,12).rotateX(Math.PI/2),
    i===1 ? "#b33926":"#349553",[1.16+.105*i,1.046,z-.876]);
  block(1.16,z-.79,.522,.27,1.26);
  const binX=5.524;
  bin(b,binX,0,z);
  block(binX,z,1.32,1.22,.86);
  b.box("#7a3021",[binX,.503,z],1.148,.371,1.054);
  for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
    apple(b,binX+.123*i,.727+rng()*.047,z+.129*j,rngColor(rng),rng()-.5);
  }
  // The return-side workbench has a scale, cartons, and a heavy tape roll.
  b.box(pine,[0,.915,-5.453],9.5,.14,1.12);
  for(const x of [-4.49,-2.246,0,2.246,4.49]){
    for(const d of [-1,1])b.box(iron,[x,.428,-5.453+d*.43],.094,.924,.093);
    b.box(green,[x,.263,-5.453],.092,.086,.925);
  }
  block(0,-5.453,9.5,1.12,.992);
  for(const x of [-3.88,-2.89,1.97,2.972,3.974]){
    b.box("#b7804c",[x,1.208,-5.464],.925,.45,.774);
    b.box("#ebcc8e",[x,1.432,-5.464],.135,.012,.758);
    b.box("#efe4c8",[x,1.214,-5.073],.394,.167,.013);
    for(let j=0;j<13;j++)b.box(iron,[x-.151+j*.025,1.214,-5.064],.007+rng()*.013,.104,.009);
  }
  b.box(green,[-.4,1.096,-5.44],.782,.225,.67);
  b.box(iron,[-.4,1.225,-5.44],.824,.042,.706);
  b.box("#c4d5ae",[-.4,1.092,-5.09],.409,.108,.018);
  b.addOwned(new T.TorusGeometry(.083,.024,6,16).rotateX(Math.PI/2),gold,[.43,1.013,-5.44]);
  // Batch the moving apples into one instanced draw. Hide their wrap
  // underneath the hopper and below the fruit in the collection bin.
  const moving=model();
  apple(moving,0,0,0,"#ffffff",.75);
  const n=66,phase={value:0};
  const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.54});
  finish.onBeforeCompile=s=>{
    s.uniforms.workLamps=light.lamps;
    s.vertexShader="varying float litFruit;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vec3 overhead=normalize(vec3(-2.25-instanceMatrix[3].x,3.18,3.5-instanceMatrix[3].z));
      float facing=max(0.,dot(mat3(instanceMatrix)*normal,overhead));
      litFruit=.19+.45*facing;
    `);
    s.fragmentShader="uniform float workLamps; varying float litFruit;\n"+s.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.714,.403)*workLamps*litFruit;
      `);
  };
  const load=new T.InstancedMesh(moving.finish(),finish,n);
  load.name="Orchard Farm / roller conveyor";
  const m=new T.Matrix4(),origins=Array.from({length:n},(_,i)=>{
    load.setColorAt(i,new T.Color(rngColor(rng)));
    return {start:Math.floor(i/3)*pitch+i%3*stagger,z:z+(i%3-1)*lanes};
  });
  load.boundingSphere=new T.Sphere(new T.Vector3(.32,1,z),5.37);
  let running=false;
  function advance(dt:number){
    const length=n/3*pitch;
    phase.value=(phase.value+dt*.77)%length;
    for(let i=0;i<n;i++){
      const a=origins[i],x=start+(a.start+phase.value)%length;
      const drop=Math.max(0,x-4.918);
      m.makeRotationZ(-x/.061);
      m.setPosition(x,1.088-2.24*drop*drop,a.z);
      load.setMatrixAt(i,m);
    }
    load.instanceMatrix.needsUpdate=true;
  }
  advance(0);
  const pilot=new T.Mesh(new T.SphereGeometry(.042,10,6),new T.MeshBasicMaterial({color:"#96ff71"}));
  pilot.position.set(1.16,1.257,z-.754);pilot.visible=false;
  const name="Orchard Farm";
  function offer(x:number,v:number):Encounter|undefined{
    if(v>3.64 || v<1.87)return;
    if(Math.abs(x-1.16)<1.13){
      return {x:site.x+1.16,z:site.z+z-.876,name,line:"Packing line",action:running ? "Stop rollers":"Start rollers",
        reply:"",use(){running=!running;pilot.visible=running;return running ? "Sorting apples":"Rollers stopped";}};
    }
    if(Math.abs(x-binX)<1.03){
      return {x:site.x+binX,z:site.z+z-.57,name,line:"Sample bin",action:"Take apple",
        fruit:{market:name,item:orchard[0]},reply:"Fresh from the orchard."};
    }
  }
  return {load,pilot,offer,phase,start,z,pitch,lanes,stagger,update(dt:number){if(running)advance(dt);}};
}
