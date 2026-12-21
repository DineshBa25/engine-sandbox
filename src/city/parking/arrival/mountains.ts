import * as T from "three";
import {model} from "../../harbor/model";
import {seeded} from "../../plan";

type Builder=ReturnType<typeof model>;

// Backlit relief of the lake, in layered enamel and brass.
export function mountains(b:Builder,lit:Builder){
  const rand=seeded(518);
  const brass="#f6c377",teal="#25585d",ink="#0c262f";
  for(const s of [-1,1]){
    b.box(brass,[s*.792,1.81,1.191],.02,1.632,.023);
    b.box(brass,[0,1.81+s*.806,1.191],1.592,.02,.023);
  }
  const disc=(r:number,z:number,color:string,bright=false)=>
    (bright ? lit:b).add(new T.CircleGeometry(r,48).rotateY(Math.PI),color,[.153,2.121,z]);
  disc(.362,1.199,brass);
  disc(.355,1.197,teal);
  disc(.327,1.195,brass);
  disc(.319,1.193,ink);
  disc(.247,1.191,"#ffdda0",true);
  for(let j=0;j<34;j++){
    const x=rand()*1.47-.735,y=2.05+rand()*.51;
    if(Math.hypot(x-.153,y-2.121)>.378)lit.box("#ffdfae",[x,y,1.19],.008,.011,.01);
  }
  const layers=[[1.81,2.12,1.99,2.18,2.01,1.94,2.05,1.87,2.16,2.04,1.97],
    [2.06,1.86,1.9,1.77,1.98,1.81,1.749,1.892,1.95,1.917,1.817],
    [1.87,1.739,1.83,1.695,1.641,1.702,1.687,1.71,1.758,1.84,1.88]];
  for(const [j,heights] of layers.entries()){
    const z=1.181-j*.012;
    for(let i=1;i<heights.length;i++){
      const x=-.78+(i-1)*.156,u=x+.156,y=heights[i-1],v=heights[i];
      b.faces(["#cc8455","#508580",teal][j],[[x,y,z],[u,v,z],[u,1.58,z],[u,1.58,z],[x,1.58,z],[x,y,z]]);
      b.span(brass,[x,y,z-.003],[u,v,z-.003],.007);
    }
  }
  for(let j=0;j<48;j++){
    const x=rand()*1.264-.632,y=1.044+rand()*.522;
    b.box(Math.abs(x-.153)<.122 ? brass:teal,[x,y,1.149],.046+rand()*.181,.008,.008);
  }
  for(const s of [-1,1])for(let j=0;j<6;j++){
    const x=s*(.367+.068*j),y=1.44+j*.016,h=.24+rand()*.209;
    b.box(ink,[x,y+h/2,1.139],.012,h,.012);
    for(let i=0;i<5;i++){
      const top=y+h-i*h*.156,w=.025+i*.017,z=1.126-j*.004-i*.0005;
      b.faces(ink,[[x,top,z],[x+w,top-.155,z],[x-w,top-.155,z]]);
    }
  }
}
