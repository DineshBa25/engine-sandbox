import * as T from "three";
import {seeded} from "../plan";
import {model} from "../harbor/model";
import {cameraPartition} from "../partition";
import type {cityView} from "../visibility";
import {sprays} from "./foliage";
import {canalStation,bankRise,crossings,waterline} from "./farmGround";
import {datum} from "./canalDeck";

const ballast=["#6e7267","#787568","#8d8776","#6c6859","#9b9685","#60625b"];

// Plant the sloping banks in the same sections as the terrain, including
// the bends. Keep the service track, the spillway and all bridge seats clear.
export function* canalBanks(area:T.Group,leaves:T.Material,queue:(()=>void)[],view?:ReturnType<typeof cityView>){
  const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
  const random=seeded(140734);
  const fringe=seeded(413);
  const expanded=new T.Box3();
  // Keep the two shores separate even through the tightest bend.
  // The foliage shader moves blade tips up to 56 mm in the wind.
  const cell=(v:T.Vector3)=>2*Math.floor(v.z/9)+Number(v.x>canalStation(v.z));
  const boulder=new T.IcosahedronGeometry(1);
  const forms=ballast.map((_,i)=>boulder.clone().scale(.77,.44+i*.031,1).rotateY(i*2.81));
  for(let start=-1384;start<638;start+=186){
    const green=sprays(),bank=model();
    for(const s of [-1,1]){
      for(let z=start;z<Math.min(638,start+186);z+=2.36+random()*3.4){
        const x=canalStation(z)+s*10;
        let gap=Infinity;
        for(const c of crossings)gap=Math.min(gap,Math.abs((z-c.z)*c.cs-(x-c.x)*c.sn));
        if(gap<8 || (gap>96 && random()<.56))continue;
        const front=waterline-.21+1.1*random(),damp=front<9;
        const length=1.2+random()*3.38;
        const height=.52+.72*random();
        if(damp && gap<70){
          for(let i=0;i<11;i++){
            const v=z+length*(fringe()-.5),d=waterline-.53+.75*fringe();
            const u=canalStation(v)+d*s,y=datum+bankRise(d)-.1;
            const h=.61+height*(.33+.76*fringe());
            green.tuft(4,u,y,v,.51*h,h,fringe()*3,i%2 ? "#bbcf88":"#d7db94",2);
          }
        }
        for(let j=0;j<9;j++){
          const v=z+length*(random()-.5),d=front+.88*random();
          const u=canalStation(v)+d*s,h=height*(.52+.68*random());
          const y=datum+bankRise(d)-.127;
          green.tuft(j%3 ? 4:5,u,y,v,.89*h+.32,h,random()*3,
            j%3 ? damp ? "#aaca8b":"#d0df8a":"#ffe7a4",2);
          if(j<3 && gap<69){
            const tip=y+1.32*h;
            bank.box("#687132",[u,(tip+y)/2,v],.014,tip-y,.014);
            bank.box("#85462a",[u,tip-.06,v],.039,.209,.039);
          }
        }
        for(let j=0;j<5;j++){
          const v=z+random()*4-2,d=9.78+random()*2.52;
          const u=canalStation(v)+d*s,h=.23+.6*random();
          green.tuft(j%2 ? 4:5,u,datum+bankRise(d)-.117,v,h*1.76,h,
            random()*4,j%2 ? "#d6dc8b":"#ffda96",2);
        }
        if(random()<.54){
          const h=.66+1.82*random(),d=11.47+1.34*random();
          const u=canalStation(z)+d*s;
          green.tuft(h>1.55 ? 2:3,u,datum-.16,z,1.98*h,h,random()*3,"#bdda96");
          green.tuft(2,u+s*.52,datum-.13,z+1.23,1.76*h,.71*h,random()*3,"#94b668");
        }
        if(gap<48 || random()<.26)for(let j=0;j<5;j++){
          const v=z+random()*3.3-1.65,d=waterline+random()*2.58;
          const u=canalStation(v)+d*s,r=.14+.49*random()**2;
          const n=Math.floor(random()*forms.length);
          const rock=forms[n].clone().scale(r,r,r);
          bank.addOwned(rock,ballast[n],[u,datum+bankRise(d)-.067*r,v]);
        }
      }
    }
    const reeds=new T.Mesh(green.finish(),leaves);
    const stones=new T.Mesh(bank.finish(),stone);
    reeds.name="Alder Canal / Reeds and willows";
    stones.name="Alder Canal / Riprap and bulrushes";
    area.add(reeds,stones);
    if(view){
      const bounds=reeds.geometry.boundingSphere!;
      const near=(eye:T.Vector3)=>eye.distanceToSquared(bounds.center)<(bounds.radius+187)**2;
      const foliage=cameraPartition(reeds,cell),bed=cameraPartition(stones,cell);
      const inWind=(box:T.Box3)=>view.boxMask(expanded.copy(box).expandByScalar(.08));
      queue.push(()=>{
        const inRange=view.fromCamera(near) && view.sees(bounds.center.x,bounds.center.y,bounds.center.z,bounds.radius+2);
        foliage(inRange ? inWind:undefined);
        bed(inRange ? view.boxMask:undefined);
      });
    }
    yield;
  }
}
