import * as T from "three";
import {seeded,type obstacles} from "../plan";
import type {Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";

type V=[number,number,number];
type Roads=((x:number)=>number)[];
// Road, station, driveway length and farm type. A negative driveway
// leads towards the sea. Keep the centre of the approach free of roofs.
const lots:[number,number,number,"dairy"|"grower"|"house"][]=[
  [0,1154,112,"house"],[0,1642,-121,"grower"],[0,1948,101,"dairy"],
  [0,2610,-92,"house"],[0,3090,133,"grower"],[0,3240,-137,"house"],
  [1,1238,-148,"dairy"],[1,1675,116,"house"],[1,1842,-84,"house"],
  [1,2690,-134,"grower"],[1,3004,103,"dairy"],[1,3245,92,"house"],
  [2,1107,-97,"grower"],[2,1390,113,"house"],[2,1890,-130,"dairy"],
  [2,2166,93,"house"],[2,2437,-126,"grower"],[2,3112,122,"dairy"]
];
const leaf=["#3c592e","#344d32","#415934","#536834","#536d42","#355642"];
const roof=["#813e2b","#555957","#aa5036","#768688","#9d8872"];
export function steadings(b:Batch,c:CanvasRenderingContext2D,solids:ReturnType<typeof obstacles>,
  lamp:Lamp,roads:Roads){
  const rng=seeded(111357);
  const trees:{x:number;z:number;r:number;h:number;tint:string;turn:number}[]=[];
  const yards=lots.map(([i,x,d,kind])=>({x,z:roads[i](x)+d,d,kind}));
  function clear(x:number,z:number){
    return yards.every(y=>Math.abs(x-y.x)>86 || Math.abs(z-y.z)>70 &&
      (Math.abs(x-y.x)>14 || (z-y.z)*(z-y.z+y.d)>0));
  }
  function tree(x:number,z:number,h:number){
    const r=h*(.224+rng()*.238);
    c.fillStyle="#1a2b2386";
    c.beginPath();c.ellipse(x+h*.27,z-h*.19,r*1.62,r*1.16,-.62,0,Math.PI*2);c.fill();
    const tint=leaf[Math.floor(rng()*leaf.length)];
    trees.push({x,z,r,h,tint,turn:rng()*Math.PI*2});
    solids.add(x,z,1.1*r,1.1*r,h);
  }
  // Write the crown only once. All windbreaks share the same normals
  // and vary in diameter, height, colour and orientation.
  function windbreaks(root:T.Group){
    const top:V=[.16,1,-.12],vertices:number[]=[];
    const point=(i:number,radius:number,y:number):V=>{
      const angle=i*2*Math.PI/5;
      return [Math.cos(angle)*radius,y,-Math.sin(angle)*radius];
    };
    for(let i=0;i<5;i++){
      const a=point(i,1,.62),d=point(i+1,1,.62),p=point(i,.51,-.02),q=point(i+1,.51,-.02);
      vertices.push(...top,...a,...d,...p,...q,...d,...p,...d,...a);
    }
    const geometry=new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    geometry.computeVertexNormals();
    const grove=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:1}),trees.length);
    const matrix=new T.Matrix4(),scale=new T.Vector3(),paint=new T.Color();
    trees.forEach(({x,z,r,h,tint,turn},i)=>{
      grove.setMatrixAt(i,matrix.makeRotationY(turn).scale(scale.set(r,h,r)).setPosition(x,0,z));
      grove.setColorAt(i,paint.set(tint));
    });
    grove.name="Canal trees and windbreaks";
    grove.receiveShadow=true;
    root.add(grove);
  }
  function house(x:number,z:number,l:number,w:number,h:number,tin:string,wall:string){
    const peak=h+Math.min(5,w*.19);
    const a:V=[x-l/2,h,z-w/2],d:V=[x+l/2,h,z-w/2];
    const u:V=[x-l/2,h,z+w/2],v:V=[x+l/2,h,z+w/2];
    const g:V=[x-l/2,peak,z],k:V=[x+l/2,peak,z];
    c.fillStyle="#27301b85";c.fillRect(x-l/2+3,z-w/2-4,l,w);
    b.box(wall,[x,h/2-.05,z],l,h+.1,w);
    b.faces(tin,[a,g,d,g,k,d,u,v,g,g,v,k]);
    b.faces(wall,[a,u,g,d,k,v]);
    for(const sign of [-1,1]){
      const side=x+sign*(l/2+.05);
      b.box("#363935",[side,h*.32,z],.24,h*.64,w*.43);
      b.box("#cac9b9",[side,h*.67,z],.46,.58,w*.46);
      for(const i of [-1,0,1])b.box("#384444",[x+l*.28*i,h*.54,z+sign*w*.5],l*.137,h*.28,.2);
    }
    solids.add(x,z,l,w,peak);
  }
  function* build(){
    for(const {x,z,d,kind} of yards){
      const s=Math.sign(d);
      c.fillStyle="#a29477";c.fillRect(x-3,Math.min(z,z-d),6,Math.abs(d));
      c.fillStyle="#7e8551";c.fillRect(x-71,z-51,142,102);
      c.fillStyle="#b1a88c";c.fillRect(x-50,z-34,100,68);
      c.fillRect(x-4,Math.min(z,z-55*s),8,55);
      house(x-23,z-9*s,32,16,6,roof[Math.floor(rng()*roof.length)],"#d4cdaf");
      house(x-25,z+17*s,20,13,5,"#515659","#cdc8b5");
      const pad=kind==="dairy";
      if(pad){
        house(x+25,z+s*12,43,22,8,"#ac503b","#cbbaa2");
        for(const v of [17,31]){
          b.addOwned(new T.CylinderGeometry(5,5,15,12),"#b7baba",[x+v,7.42,z-s*16]);
          b.addOwned(new T.ConeGeometry(5.3,3,12),"#818887",[x+v,16.4,z-s*16]);
          solids.add(x+v,z-s*16,10,10,18);
        }
      }else if(kind==="grower"){
        // Translucent-looking hoops with a long skylight at the ridge.
        for(let i=0;i<4;i++){
          const x1=x+10+i*13;
          b.addOwned(new T.CylinderGeometry(5.6,5.6,61,8,1,false,-Math.PI/2,Math.PI)
            .rotateX(-Math.PI/2),"#c5d4c7",[x1,0,z]);
          b.box("#e3e4d9",[x1,5.54,z],2,.18,60);
          solids.add(x1,z,11.2,61,5.66);
        }
      }else{
        house(x+23,z+14*s,19,12,5,"#8e766a","#e9ddbd");
        for(let i=0;i<7;i++){
          const u=x+12+rng()*30,v=z-(8+15*rng())*s;
          b.addOwned(new T.CylinderGeometry(1.68,1.68,3.2,7).rotateZ(Math.PI/2),"#c49c53",[u,1.6,v]);
        }
      }
      // Service apron, parked flatbed and a sheltered yard entrance.
      b.box("#334240",[x-6,1,z],3,2,11);
      b.box("#dfdbbc",[x-6,2.46,z-s*3.4],3.1,1.6,3.8);
      b.box("#706259",[x-6,1.67,z+s*1.7],3.2,1.6,7);
      lamp(-z,x-4,4.2,"#ffc581",1.24);
      lamp(-z-s*23,x+24,pad ? 8:5,"#ffd995",1.09);
      for(let i=0;i<14;i++)tree(x-62+4*rng(),z-47+i*7,8+7*rng());
      for(let i=0;i<8;i++)tree(x+65+5*rng(),z-42+i*12,6+7*rng());
      if(kind==="house")for(let i=0;i<7;i++)tree(x-47+i*8,z+s*43,6+4*rng());
      yield;
    }
  }
  function bridge(x:number,z:number,angle:number){
    const deck=(length:number,h:number,w:number,y:number,side:number,tint:string,along=0)=>{
      const g=new T.BoxGeometry(length,h,w).translate(along,0,side).rotateY(-angle);
      b.addOwned(g,tint,[x,y,z]);
    };
    deck(62,.63,9,.2,0,"#636562");
    for(const sign of [-1,1]){
      deck(62,1.26,.6,.97,4.31*sign,"#c7c6b6");
      deck(5,.46,11,.13,0,"#858784",sign*27);
      lamp(-z-sign*4,x+sign*29,1.85,"#ffc480",.87);
    }
  }
  function pump(x:number,z:number){
    c.fillStyle="#8b836d";c.fillRect(x-55,z-12,39,62);
    house(x-36,z+9,21,16,6,"#706556","#c1b695");
    for(let j=-2;j<=2;j++)b.box("#666964",[x+j*7,1,z],1.5,3.8,15);
    b.box("#a5aaa9",[x,3,z],32,1.2,4);
    lamp(-z,x,5.3,"#ffd38c",1.3);
  }
  return {clear,tree,windbreaks,yards:build,bridge,pump};
}
