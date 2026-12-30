import * as T from "three";
import {seeded} from "../plan";
import {fieldRise,homesteads,orchardLane} from "./farmGround";
import {sprays} from "./foliage";

function beds(){
  const rng=seeded(183618),brush=sprays();
  const flowers=(x:number,y:number,z:number,w:number,h:number,rose:boolean)=>{
    brush.tuft(rose ? 3:5,x,y,z,w,h,rng()*3,"#fff0e8",3);
  };
  for(const sign of [-1,1]){
    for(let i=0;i<19;i++){
      const x=sign*(1.96+i*.258);
      const h=.75+rng()*.6;
      brush.tuft(i%3===0 ? 3:2,x,-.12,-7.97+rng()*.4,.85+rng()*.43,h,rng()*3,"#dcebad");
      flowers(x,.09,-8.39-rng()*.44,.71,.57+rng()*.2,i%5===1);
    }
    // Geraniums flank the stairs and trail out of the hanging baskets.
    flowers(sign*1.83,.51,-8.14,.99,.81,true);
    for(const box of [2.72,5.3]){
      for(let i=-2;i<3;i++){
        flowers(sign*box+i*.267,3.74,-5.2,.47,.39+i*i*.027,i%2===0);
      }
      flowers(sign*box,2.03,-7.26,.89,.59,true);
    }
    for(let i=0;i<109;i++){
      const x=(1.72+rng()*14.14)*sign,z=-12.13+(rng()-.5)*1.38;
      const h=rng()**2*.4+.24;
      brush.tuft(i%5===0 ? 5:4,x,-.102,z,h*1.85,h,rng()*3,"#fdffdd",2);
    }
    for(let i=0;i<35;i++){
      const a=i*2.4,r=.65+rng()*.84;
      brush.tuft(i%6 ? 2:5,sign*11.5+Math.sin(a)*r,-.12,-8.5+Math.cos(a)*r,1.2,.51+rng()*.58,a);
    }
    for(let i=0;i<32;i++)flowers(sign*(1.34+rng()*.29),-.08,-8.6-rng()*3.24,.46,.34+rng()*.28,i%8===2);
  }
  // Kitchen garden. Separate cabbage heads, two rows of corn and a herb border.
  for(let j=0;j<5;j++){
    for(let i=0;i<15;i++){
      const y=j<2 ? .71:j===2 ? 1.18:.53;
      brush.tuft(j===2 ? 6:j<2 ? 2:4,10+j*1.46+rng()*.1,.16,-2+i*.719,.86,y+rng()*.17,i*2.43,j<2 ? "#bde8bb":"#e0ee93");
    }
  }
  // Orchard understory and a standing crop across the foreground from the porch.
  for(const sign of [-1,1])for(let j=0;j<14;j++){
    for(let i=0;i<27;i++){
      const x=-23+sign*(4.65+i*1.467+.19*rng());
      const z=-55.52+j*1.018+.22*rng();
      brush.tuft(6,x,-.12,z,2.64,1.25+rng()*.24,rng()*.68,j%2 ? "#f3e0af":"#e6cf92",2);
    }
  }
  for(const sign of [-1,1]){
    for(let i=0;i<45;i++){
      const x=-23+sign*(3.55+rng()*1.2);
      brush.tuft(i%7===1 ? 5:4,x,-.086,-44-i*.786,1.51,.43+rng()*.41,rng()*3,"#e5edae",2);
    }
  }
  for(let i=0;i<320;i++){
    const x=rng()*55-31;
    const z=-38.08-rng()*3.4;
    if(Math.abs(x+23)<8 || x>9 && x<20 && z> -36)continue;
    brush.tuft(i%7===0 ? 5:4,x,-.11,z,1.06,rng()*.36+.48,i*1.64,"#fff1c2",2);
  }
  return brush.finish();
}

// All eight homes use the same geometry. Cull the low plants beyond the
// surrounding fields and split the long approach at the bend.
export function gardens(area:T.Group,leaves:T.Material){
  const geometry=beds();
  const patches:{mesh:T.Mesh;x:number;z:number;range:number}[]=[];
  function plot(land:T.BufferGeometry,x:number,y:number,z:number,side:number,range:number){
    const mesh=new T.Mesh(land,leaves);
    mesh.name="South Inlet / garden";
    mesh.position.set(x,y,z);
    mesh.scale.z=side;
    mesh.receiveShadow=true;
    area.add(mesh);
    patches.push({mesh,x,z,range});
  }
  for(const h of homesteads)plot(geometry,h.x,h.level,h.z,h.side,260);
  const rng=seeded(412459);
  for(let row=0;row<4;row++){
    const brush=sprays(),mid=805+row*100,start=mid-50;
    for(let k=0;k<370;k++){
      const x=start+rng()*100,s=k%2===0 ? 1:-1;
      const road=orchardLane(x);
      const z=road+s*(4.12+rng()*3.45);
      if(x<766 || Math.abs(x-995)<9 || Math.abs(x-1154)<10)continue;
      const h=.47+rng()*.58,plant=k%9===2 ? 5:4;
      brush.tuft(plant,x-mid,fieldRise(x,z)-.225,z+1150,1.41,h*.85,rng()*3.14,"#f1ebc5",2);
    }
    // An irregular strip of dog rose, grasses and young trees in the
    // lee of the fence. Keep the sight triangles and tractor gaps open.
    const hedge=seeded(2467+row*33);
    for(let i=0;i<118;i++){
      const x=start+hedge()*100,side=i%2===0 ? 1:-1;
      if(x<758 || x>982 || Math.abs(x-840)<8 || Math.abs(x-931)<6)continue;
      const z=orchardLane(x)+side*(6.32+hedge()*1.38);
      const height=(.51+.37*Math.cos(.18*x)+hedge()*.71)*(side>0 ? .83:1);
      const tint=i%6===0 ? "#d8e69a":"#b3c47c";
      brush.tuft(i%12===3 ? 3:2,x-mid,-.25,z+1150,1.75+.56*hedge(),height,hedge()*3.14,tint,2);
    }
    plot(brush.finish(),mid,0,-1150,1,178);
  }
  return (x:number,z:number)=>{
    for(const p of patches)p.mesh.visible=(x-p.x)**2+(z-p.z)**2<p.range**2;
  };
}
