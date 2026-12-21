import * as T from "three";
import {seeded} from "../../plan";
import {model} from "../../harbor/model";
import {underwater,type Sea} from "./light";
import {length} from "./plan";

type P=[number,number,number];

export function garden(root:T.Group,sea:Sea){
  const rand=seeded(80551);
  const b=model();
  // Set the near wall behind the portal liner but clear of the deck wall.
  const tank=new T.BoxGeometry(21,11.12,20).translate(10.746,2.989,0);
  const shell=new T.Mesh(tank,underwater(sea,"water"));
  root.add(shell);
  const stone=(x:number,y:number,z:number,w:number,h:number,c:string)=>{
    b.add(new T.DodecahedronGeometry(1).scale(w,h,w*.78).rotateY(rand()*6),c,[x,y,z]);
  };
  function branch(base:P,a:number,h:number,c:string,depth:number){
    const [x,y,z]=base;
    const angle=a+(rand()-.5)*.822;
    const tip:P=[x+Math.cos(angle)*h*.663,y+h*(.43+rand()*.54),z+Math.sin(angle)*h*.57];
    b.span(c,base,tip,.025+h*.134);
    if(depth){
      branch(tip,angle+1.08,h*.722,c,depth-1);
      branch(tip,angle-1.08,h*.683,c,depth-1);
    } else b.add(new T.IcosahedronGeometry(.035),c,[tip[0],tip[1]+.013,tip[2]]);
  }
  function ribbon(x:number,y:number,z:number,h:number){
    const a=rand()*6.28,c=rand()<.5 ? "#3c9270":"#a8b952";
    const at=(j:number,d:number):P=>{
      const t=j/10,w=.166*Math.sin(t*3.14);
      return [x+Math.cos(a)*w*d+.28*Math.sin(t*7+a),y+t*h,z+Math.sin(a)*w*d+.213*Math.cos(t*9+a)];
    };
    for(let i=0;i<10;i++){
      b.faces(c,[at(i,-1),at(i,1),at(i+1,1),at(i,-1),at(i+1,1),at(i+1,-1)]);
    }
  }
  function sponge(x:number,y:number,z:number,color:string) {
    for(let j=0;j<4;j++){
      const w=.076+rand()*.107,h=.31+rand()*.538,a=x+(rand()-.5)*.47,d=z+(rand()-.5)*.47;
      b.add(new T.CylinderGeometry(w,w*.5,h,8),color,[a,y+h*.36,d]);
      b.add(new T.CylinderGeometry(w*.68,w*.68,.026,8),"#602640",[a,y+h*.86,d]);
    }
  }
  const corals=["#fd654b","#ffc164","#e4448d","#af60ed","#ff9245","#f88184"];
  for(const s of [-1,1]){
    for(let j=0;j<17;j++){
      const x=1.6+j*1.1,z=s*(7.86+rand()),h=rand()*4.38+.86;
      stone(x,-1,z,rand()*1.68+1.1,h,"#275363");
      for(let i=0;i<3;i++)ribbon(x+rand(),-.48,z-1.655*s,h+1.571*rand());
    }
  }
  for(let j=0;j<72;j++){
    const end=j>=54;
    const x=end ? length+2.867+rand()*3.76:.992+rand()*(length-.3);
    const z=end ? (rand()-.5)*14:(j%2 ? 1:-1)*(5.117+rand()*1.938);
    const c=corals[j%corals.length];
    const y=-.14+rand()*(end ? 1.52:Math.abs(z)*.277);
    stone(x,-1.25,z,.926+rand()*.65,y+1.46,j%2 ? "#396469":"#345d64");
    if(j%5===1) {
      for(let d=0;d<5;d++)ribbon(x+rand()-.5,y-.35,z+rand()-.5,.9+rand()*2.27);
    } else if(j%5===2)sponge(x,y,z,c);
    else if(j%5===3) {
      for(let i=0;i<5;i++){
        const w=.55+rand()*.3;
        b.add(new T.CylinderGeometry(w,w*.717,.17,12).rotateZ(rand()*.43),c,
          [x+.26*Math.sin(i*3),y+.144*i,z+.31*Math.cos(i*3)]);
      }
    } else for(let i=0;i<4;i++)branch([x,y-.17,z],i*1.57,.367+rand()*.421,c,3);
  }
  for(const s of [-1,1])for(let i=0;i<13;i++){
    const x=1.126+.904*i,z=s*(2.87+rand()*.478),y=.06+rand()*.465;
    stone(x,-.626,z,.688,y+.731,"#386269");
    if(i%2)sponge(x,y,z,corals[i%6]);
    else branch([x,y-.082,z],s*1.61,.427,corals[(i+1)%6],3);
  }
  b.box("#cbbda2",[10,-2.019,0],21,.331,20);
  root.add(new T.Mesh(b.finish(),underwater(sea,"reef")));
}
