import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {Address} from "./addresses";

// One small sign atlas per building. Use the directory for both the name
// over the doors and the street number, including the reverse approach.
export function lettering(a:Address,ink:string,reach:number,span:number){
  const hotel=a.levels[0].use==="hotel",market=a.levels[0].use==="produce";
  const gold=hotel ? "#ffda8e":"#f6c17e";
  const map=canvasMap(1024,256,c=>{
    c.fillStyle=ink;
    c.fillRect(0,0,1024,256);
    c.textAlign="center";
    c.textBaseline="middle";
    const title=(s:string,x:number,y:number,w:number,size:number,color="#fff6d8")=>{
      c.fillStyle=color;
      c.font=(hotel ? "bold "+size+"px Georgia,serif":"bold "+size+"px Arial,sans-serif");
      c.fillText(s,x,y,w);
    };
    c.fillStyle=gold;
    for(const x of [16,836]){
      for(let i=-1;i<=1;i++)c.fillRect(x+Math.abs(i)*26,53+i*10,172-Math.abs(i)*52,3);
    }
    title(a.name.toUpperCase(),512,58,616,80);
    title(market ? "MARKET":hotel ? "H O T E L":"LIBRARY",238,179,420,80,gold);
    title(a.number.split(" ")[0],929,173,152,61);
    title(market ? "CROWN AVE":"HARBOR DR",929,218,154,23,gold);
    title(market ? "FRESH DAILY":hotel ? "CONCIERGE":"PUBLIC LIBRARY",657,163,326,38);
    title(market ? (a.name==="Bay Produce" ? "CUT FLOWERS":"JUICE BAR"):hotel ? "GUEST LOUNGE":"READING ROOM",657,206,304,28,gold);
  });
  // Horizontal axis runs from the viewer's left to their right.
  const vertices:number[]=[],uv:number[]=[],indices:number[]=[];
  function panel(x:number,y:number,z:number,w:number,h:number,left:number,top:number,right:number,bottom:number,side=0){
    const i=vertices.length/3;
    for(const v of [-1,1])for(const u of [-1,1]){
      vertices.push(x-(side ? 0:u*w/2),y+v*h/2,z-side*u*w/2);
      uv.push((u>0 ? right:left)/1024,1-(v>0 ? top:bottom)/256);
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  // Crown Avenue retains its larger enamel signs above the market doors.
  if(!market)panel(0,3.17,-reach-.011,5.26,.526,4,4,1020,103);
  for(const s of [-1,1]){
    panel(s*(span/2+.013),3.17,-reach/2,reach-.12,.514,4,116,472,240,s);
  }
  panel(3.41,1.81,-.133,1.63,.607,483,119,828,245);
  panel(-3.41,1.81,-.133,1.08,.808,836,114,1023,255);
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  const signs=new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false}));
  signs.name=a.name+" street lettering";
  return signs;
}
