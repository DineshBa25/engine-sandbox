import * as T from "three";
import {seeded} from "../plan";
import {forestBrush} from "./douglasFir";
import {center,edge,groundAt,roadWidth,trailStart} from "./route";

// The understory replaces the single solid shrub batch in each cell.
// Generate it independently of the random stream used for collisions.
export function understory(start:number){
  const r=seeded(389*start+41),brush=forestBrush();
  let count=0;
  function tuft(x:number,z:number,w:number,h:number,kind:number,panes:number,tint:number){
    const a=r()*Math.PI;
    for(let j=0;j<panes;j++){
      const yaw=a+j*Math.PI/panes,dx=Math.cos(yaw),dz=Math.sin(yaw);
      const lean=(r()-.5)*w*.36;
      for(const top of [0,1])for(const side of [-1,1]){
        const u=x+side*dx*w*.5,v=z+side*dz*w*.5;
        const y=groundAt(u,v)-.082;
        brush.vertex(u+top*dz*lean,y+h*top,v-top*dx*lean,384+kind*256+side*125,
          top ? 771:1020,side*dx*.36,.93,side*dz*.36,tint*(top ? 1.24:.43));
      }
      brush.quad();
      count++;
    }
  }
  function shrub(x:number,z:number,h:number,tint:number){
    tuft(x,z,h*1.41,h*.86,0,3,tint);
    tuft(x,z,h*.99,h,0,2,tint*.94);
  }
  function roots(x:number,z:number,h:number){
    const a=r()*6.28;
    for(let i=0;i<6;i++){
      const d=.47+r()*h*.097;
      const u=x+Math.cos(a+i)*d,v=z+Math.sin(a+i)*d;
      const size=.38+r()*.75;
      tuft(u,v,size*1.58,size,i%3===0 ? 0:1,2,.59+r()*.34);
    }
  }
  function finish(group:T.Group,material:T.Material){
    for(const side of [-1,1]){
      for(let z=start;z<Math.min(start+200,trailStart-55);z+=.77+r()*.48){
        if(z<edge+8 || z>1575 && z<2110)continue;
        // Short grass reaches the gravel. Taller sprays and flowers
        // grow in drifts outside the line of delineator posts.
        const drift=Math.sin(z*.141+side)+.68*Math.cos(z*.329+side);
        const d=roadWidth(z)+1.63+r()*.79;
        const x=center(z)+side*d;
        const h=.25+r()*.36+.043*drift;
        tuft(x,z,1.25+r()*.97,h,1,2,.79+r()*.33);
        if(drift>-.52){
          const u=x+side*(.94+r()*2.4);
          tuft(u,z,1.26+r()*1.13,.48+r()*.43,drift>.73 ? 2:1,2,.85+r()*.37);
        }
      }
    }
    if(!count)return;
    const plants=new T.Mesh(brush.finish(),material);
    plants.name="Ridge Highway / salal and wildflowers";
    group.add(plants);
  }
  return {roots,shrub,finish};
}
