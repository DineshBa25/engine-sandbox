import * as T from "three";
import {shoreClip} from "./shoreline";
import {bay} from "../../aircraft/gannet";
import {coastalTerrain} from "../../aircraft/coastalTerrain";
import {instances,model} from "../harbor/model";
import type {Lamp} from "./bayLights";
import type {Solids} from "./bayBuildings";
import {surface} from "./bayPavement";

const {smoothstep}=T.MathUtils;
const white="#e3e8e7",grey="#637582",red="#b54233";
type Point=[number,number,number];

// Local coordinates are measured east and south of the 09L threshold.
// Leave the extended centrelines clear between the two flanks of the sound.
const headlands=[
  // centre u, centre v, half length, half width, peak, seed
  [-4910,-8940,4150,2270,1260,6],
  [2830,-10100,2960,2160,936,9],
  [11790,-7260,1970,1690,540,7],
  [16240,-4350,2130,2980,942,11],
  [14100,5410,4060,2130,1170,3],
  [8480,4530,1240,1180,323,12],
];

function island(root:T.Group,[u,v,length,width,peak,seed]:number[]){
  const cols=44,rows=26;
  const points:number[]=[],colors:number[]=[],index:number[]=[];
  const forest=new T.Color("#295640"),brush=new T.Color("#719856"),stone=new T.Color("#817e77");
  const snow=new T.Color("#e9f2f3"),sand=new T.Color("#dbbd84"),tint=new T.Color();
  const sq=(n:number)=>n*n;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const a=2*i/cols-1,b=2*j/rows-1;
    const ribbon=b+.16*Math.sin(6*a+seed)+.07*Math.cos(a*14-seed);
    const side=.93-sq(a)-sq(ribbon*1.19)+.057*Math.sin(i*1.7+j*.83)+.053*Math.cos(.35*i-j*.93);
    const shoulder=.37+.63*Math.exp(-sq((a-.27*Math.cos(seed))*1.65));
    const folds=.69+.18*Math.cos(a*13+b*3+seed)+.099*Math.sin(i*.92-j*.63)+.073*Math.cos(i*1.97+j*.77);
    const energy=peak*shoulder*folds*Math.exp(-sq(ribbon*2.3));
    const shelf=Math.min(side,.13*(Math.min(i,j,cols-i,rows-j)-.44));
    const height=-2+Math.min(5.1,shelf*70)+energy*smoothstep(shelf,.07,.53);
    points.push(v+b*width,height,-u-a*length);
    tint.copy(forest).lerp(brush,.28+.2*Math.sin(i+j*2)+.08*Math.sin(i*9))
      .lerp(stone,smoothstep(height+folds*75,318,690))
      .lerp(snow,smoothstep(height+66*Math.cos(i*.71+j*.36),644,866))
      .lerp(sand,1-smoothstep(height,2,16));
    colors.push(tint.r,tint.g,tint.b);
  }
  const triangle=shoreClip(points,colors);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=j*(cols+1)+i,k=a+cols+2;
    triangle(index,a,k-1,k);triangle(index,a,k,a+1);
  }
  const geometry=new T.BufferGeometry();
  const positions=new T.Float32BufferAttribute(points,3);
  geometry.setAttribute("position",positions);
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(index);geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,coastalTerrain(true));
  mesh.name="Outer Gannet Bay · headland "+seed;
  root.add(mesh);
  // Match the diagonal actually drawn by the two triangles in the cell.
  return (east:number,south:number)=>{
    const c=((east-u)/length+1)*cols/2,r=((south-v)/width+1)*rows/2;
    if(c<0 || c>=cols || r<0 || r>=rows)return -Infinity;
    const i=Math.floor(c),j=Math.floor(r),t=c-i,w=r-j,k=j*(cols+1)+i;
    const low=k+cols+1;
    const y=positions.getY(k)*(1-Math.max(t,w))+positions.getY(low+1)*Math.min(t,w)+
      (w>t ? positions.getY(low)*(w-t):positions.getY(k+1)*(t-w));
    return y<=-2 ? -Infinity:y;
  };
}

// Two staggered strings of turbines. Hub 105 m above water, 164 m rotor.
// Each rotor uses one instanced mesh with a different phase and shaft speed.
function windFarm(root:T.Group,lamp:Lamp,solids:Solids){
  const group=new T.Group();
  group.name="Tern Strait · offshore wind";
  root.add(group);
  const hubs:Point[]=[],base=model(),rotor=model();
  for(let row=0;row<2;row++)for(let col=0;col<6;col++){
    const u=5700+col*737+row*301,v=-6060-row*835-145*Math.sin(col*.83);
    base.addOwned(new T.CylinderGeometry(2.8,5.4,96,10),white,[v,55,-u]);
    base.addOwned(new T.CylinderGeometry(5.7,6,11,12),"#edaf2b",[v,2.5,-u]);
    base.addOwned(new T.CylinderGeometry(7.9,7.9,1,12),grey,[v,8.04,-u]);
    base.box(white,[v,103,-u],8,7.9,16);
    base.box(grey,[v,107,-u-3],5,.7,7);
    base.box(red,[v,108,-u-5],1,1.4,1);
    lamp(u+5,v,109,"#ff4a26",2.2);
    lamp(u+5,v+6,10,"#ffb742",1.1);
    hubs.push([v,103,-u+11]);
    solids.add(bay.x+v,bay.z-u,12,16,108);
    solids.add(bay.x+v,bay.z-u+11,164,5,185,21);
  }
  surface(group,base);
  rotor.addOwned(new T.SphereGeometry(4.25,10,7),white,[0,0,0]);
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    const blade=(x:number,y:number,z:number):Point=>
      [x*Math.cos(a)-y*Math.sin(a),y*Math.cos(a)+x*Math.sin(a),z];
    const outline=[[2,1.9,0],[12,3,.55],[27,2.5,1],[53,1.84,1.65],[77,.91,2.56],[82,.31,3.24]];
    for(let j=1;j<outline.length;j++){
      const [y,w,bend]=outline[j-1],[end,r,tip]=outline[j];
      const p=blade(bend-w,y,.89),q=blade(bend+w,y,-.75);
      const s=blade(tip-r,end,.89),t=blade(tip+r,end,-.75);
      rotor.faces(j===5 ? red:white,[p,q,t,p,t,s]);
    }
  }
  const blades=instances(group,rotor.finish(),hubs.length,
    new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide}));
  const transform=new T.Matrix4();
  blades.frustumCulled=false;
  return (u:number,v:number,seconds:number)=>{
    group.visible=Math.hypot(u-7690,v+6500)<8700;
    if(!group.visible)return;
    for(let i=0;i<hubs.length;i++){
      transform.makeRotationZ(seconds*(.769+.064*Math.sin(i*83))+i*1.72);
      transform.setPosition(...hubs[i]);
      blades.setMatrixAt(i,transform);
    }
    blades.instanceMatrix.needsUpdate=true;
  };
}

export function outerBay(root:T.Group,lamp:Lamp,solids:Solids){
  const edges=headlands.map(data=>island(root,data));
  const turn=windFarm(root,lamp,solids);
  return {
    update(x:number,z:number,seconds:number){turn(bay.z-z,x-bay.x,seconds);},
    elevation(x:number,z:number){
      let y=-Infinity;
      for(const edge of edges)y=Math.max(y,edge(bay.z-z,x-bay.x));
      return y;
    },
  };
}
