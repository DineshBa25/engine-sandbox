import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { vehicles } from "../../components/powertrain/vehicles";
import { bar, depth, entrance, inventory, placard } from "./lot";

const ink="#102530",sun="#ff6939",white="#fff4de";

// One texture and draw call for the signs, including individual spec cards.
export function signage(world:T.Group) {
  const positions:number[]=[],uv:number[]=[];
  const atlasHeight=512+Math.ceil(inventory.length/2)*256;
  const atlas=canvasMap(2048,atlasHeight,ctx=>{
    function panel(px:number,py:number,w:number,h:number,x:number,y:number,z:number,
      length:number,height:number,yaw=0) {
      const c=Math.cos(yaw),s=Math.sin(yaw);
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
        positions.push(x+(u-.5)*length*c,y+(v-.5)*height,z-(u-.5)*length*s);
        uv.push((px+1+u*(w-2))/2048,1-(py+1+(1-v)*(h-2))/atlasHeight);
      }
    }
    ctx.fillStyle=ink;
    ctx.fillRect(0,0,2048,atlasHeight);
    ctx.fillStyle=sun;
    for(let i=0;i<3;i++) {
      const u=73+78*i;
      ctx.beginPath();
      ctx.moveTo(u,194);ctx.lineTo(u+66,54);ctx.lineTo(u+117,54);ctx.lineTo(u+51,194);
      ctx.fill();
    }
    ctx.font="italic 900 188px sans-serif";
    ctx.fillStyle=white;
    ctx.fillText("ALDER",381,190,644);
    ctx.fillStyle=sun;
    ctx.fillText("MOTORS",1097,190,882);
    const {x,z}=entrance;
    panel(0,0,2048,256,x,5.06,z+1.44,13.6,1.7);
    panel(0,0,2048,256,x,3.82,z-depth-.12,11.2,1.4);
    ctx.font="bold 87px monospace";
    ctx.fillStyle=white;
    ctx.fillText("ESPRESSO",64,437,646);
    ctx.fillStyle=sun;
    ctx.fillText("TEST DRIVES   /   01 - "+inventory.length,871,437,1096);
    panel(0,256,768,256,bar.x,2.76,z-depth-.1,3.35,1);
    panel(768,256,1280,256,x,2.74,z-depth-.09,5.6,1.05);
    for(const [i,car] of inventory.entries()) {
      const spec=vehicles[car.display];
      const px=1024*(i%2),py=512+Math.floor(i/2)*256;
      ctx.fillStyle=sun;
      ctx.fillRect(px+12,py+12,175,232);
      ctx.fillStyle=ink;
      ctx.font="900 102px monospace";
      ctx.fillText(car.number,px+36,py+164,133);
      ctx.fillStyle=white;
      ctx.font="800 76px sans-serif";
      ctx.fillText(spec.name,px+224,py+110,757);
      ctx.font="500 44px monospace";
      ctx.fillText(spec.edition,px+224,py+192,757);
      if(car.z>z) {
        const p=placard(car);
        panel(px,py,1024,256,p.x,1.158,p.z+.1,1.56,.39);
        continue;
      }
      panel(px,py,1024,256,x+car.side*3.64,1.04,car.z+2.79,1.24,.31);
      panel(px,py,1024,256,x+car.side*11.86,3.62,car.z,4.22,1.055,-car.side*Math.PI/2);
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const signs=new T.Mesh(geo,new T.MeshBasicMaterial({map:atlas,toneMapped:false}));
  signs.name="Alder Motors signage";
  world.add(signs);
}
