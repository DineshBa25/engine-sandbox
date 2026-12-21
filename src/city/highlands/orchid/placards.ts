import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import type {House} from "../houseKit";
import {cream,bronze,iron} from "./plan";

const hybrids=["Ivory Blush","Rose Veil","Snow Light","Violet Star","Honey Moon","White Swan"];

export function placards(h:House) {
  const pts:number[]=[],uv:number[]=[],idx:number[]=[];
  return {
    add(x:number,z:number,side:number,n:number){
      const k=pts.length/3;
      for(const v of [-1,1])for(const u of [-1,1]){
        pts.push(x,.501+v*.087,z+side*u*.307);
        uv.push(.5+.497*u,1-(n+.5-.487*v)/hybrids.length);
      }
      idx.push(k,k+1,k+3,k,k+3,k+2);
    },
    finish(){
      const map=canvasMap(352,600,c=>{
        c.fillStyle=iron;
        c.fillRect(0,0,352,600);
        c.textAlign="center";
        for(const [i,name] of hybrids.entries()){
          c.fillStyle=bronze;
          c.font="bold 20px sans-serif";
          c.fillText("P H A L A E N O P S I S",176,100*i+31);
          c.fillStyle=cream;
          c.font="italic 43px Georgia,serif";
          c.fillText(name,176,100*i+78,323);
        }
      });
      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.Float32BufferAttribute(pts,3));
      geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
      geo.setIndex(idx);
      const signs=new T.Mesh(geo,new T.MeshBasicMaterial({map}));
      signs.name="Orchid house / botanical labels";
      h.room.add(signs);
    },
  };
}
