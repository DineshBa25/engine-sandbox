import * as T from "three";
import {seeded} from "../plan";
import {driveOrchard,driveRows,gateOrchard,gateRows,fieldRise,pickingTrees,yards} from "./farmGround";
import type {FlowerGroup} from "./farmFlowers";
import {picnicVerge} from "./picnicVerge";
import {sprays} from "./foliage";

// Keep the detail on the shared leaf sheet. Within a few metres of a
// tree, resolve the root forks, curled leaf litter and low clover by
// the cut. Each view submits only the strips visible from that lens.
export function orchardEdges(){
  const yard=yards[0],cover=sprays(new T.Color("#ad8966"));
  const random=seeded(289425);
  const floor=(u:number,v:number)=>fieldRise(yard.x+u,yard.z+v)-yard.level-.09;
  const litter=["#daa449","#d37c28","#c9b43c","#96522c","#ab9a47","#9aa042"].map(c=>new T.Color(c));
  const leaf=["#91b644","#649440","#95b350","#689455"].map(c=>new T.Color(c));
  const runs:{first:number;far:number;middle:number}[]=[];
  for(const block of [...driveOrchard,gateOrchard]){
    const step=block===gateOrchard ? gateRows.step:driveRows.step;
    for(const [i,tree] of block.entries()){
      const {x,z,h}=tree;
      const from=block[i-1]?.x===x ? -.5*step:-.96;
      const to=block[i+1]?.x===x ? .5*step:.96;
      const run={first:cover.indexCount,middle:0,far:0};
      runs.push(run);
      // Group the taller seed heads, with breaks where the mower
      // grazes the edge. Run the bands only up to the last tree.
      const phase=random()*6.28;
      for(const side of [-1,1]){
        for(let j=0;j<11;j++){
          const v=z+from+(to-from)*(j+random())/11;
          const growth=.5+.5*Math.cos(v*2.21+phase+side);
          if(growth+random()<.65)continue;
          const u=x+side*(.825+random()*.22);
          const top=.134+.101*growth+.128*random();
          cover.tuft(j%5 ? 4:5,u,floor(u,v)-.029,v,.41+.34*random(),top,random()*3.14,
            j%3 ? "#b5dbab":"#ffebb2",2);
        }
      }
      run.far=cover.indexCount;
      // The front six trees already have roots on their picking model.
      if(!pickingTrees.includes(tree)){
        for(let j=0;j<5;j++){
          const a=phase+1.257*j+.37*random(),dx=Math.cos(a),dz=Math.sin(a);
          const p=(r:number,b:number,rise:number)=>{
            const u=x+r*dx-b*dz,v=z+r*dz+b*dx;
            return new T.Vector3(u,floor(u,v)+rise,v);
          };
          const bend=.13*random()-.065;
          const foot=p(.242,bend,.047);
          cover.bough(p(.084,0,h*(.067+.037*random())),foot,.087+.025*random(),.071);
          cover.bough(foot,p(.47+.181*random(),bend*2,-.043),.073,.019,5);
        }
      }
      const count=Math.ceil((to-from)*2.9);
      for(let j=0;j<count;j++){
        const v=z+from+random()*(to-from),u=x+(random()-.5)*2;
        if(Math.hypot(u-x,v-z)<.265)continue;
        const at=new T.Vector3(u,floor(u,v)-.002,v);
        cover.leaf(at,random()*6.28,.04+random()*.119,.086+.085*random(),litter[j%litter.length]);
      }
      run.middle=cover.indexCount;
      for(const side of [-1,1]){
        for(let j=0;j<4;j++){
          const v=z+from+(to-from)*random(),u=x+side*(.98+.27*random());
          for(let k=0;k<3;k++){
            const a=6.28*random(),r=.125*random();
            const b=u+r*Math.cos(a),c=v+r*Math.sin(a);
            const point=new T.Vector3(b,floor(b,c)-.006,c);
            for(let l=0;l<3;l++)
              cover.leaf(point,a+2.094*l,.31+.52*random(),.072+.082*random(),leaf[(j+k+l)%4]);
          }
        }
        // Carry a short, uneven fringe into the cut grass. Leave the
        // tyre paths and the paths from the ladders entirely clear.
        for(let j=0;j<22;j++){
          const u=x+side*(1.04+.76*random()**2),v=z+from+random()*(to-from);
          const top=.067+.087*random();
          cover.card(4,u,floor(u,v)-.025,v,.14+.121*random(),top,random()*3.14,"#d7e19e",.027,1.78);
        }
      }
    }
  }
  picnicVerge(cover,runs,floor);
  const geometry=cover.finish(),source=geometry.index!.array as Uint16Array|Uint32Array;
  const point=new T.Vector3();
  const groups:FlowerGroup[]=runs.map(({first,middle,far},i)=>{
    const full=source.subarray(first,runs[i+1]?.first ?? source.length);
    const box=new T.Box3();
    for(const index of full)box.expandByPoint(point.fromBufferAttribute(geometry.attributes.position,index));
    return {box,full,middle:source.subarray(first,middle),far:source.subarray(first,far)};
  });
  return {geometry,groups};
}
