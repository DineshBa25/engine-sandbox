import * as T from "three";
import {canvasMap} from "../geometry";
import {finish,type V} from "./shape";
import {vRef,vRotate} from "./flight";

export const cardX=(y:number)=>.048-.16*y;
// Both hands use the same sheet of paper. The margin of the atlas
// carries the engraved labels and a continuous 9, 0 ... 9, 0 drum.
export function wheelTexture(){
  const map=canvasMap(512,768,c=>{
    const dark="#162635",blue="#11506a";
    c.fillStyle="#eee9d9";
    c.fillRect(0,0,384,768);
    c.textAlign="center";
    c.textBaseline="middle";
    function print(text:string,x:number,y:number,size:number,color=dark){
      c.fillStyle=color;
      c.font="bold "+size+"px Arial,sans-serif";
      c.fillText(text,x,y);
    }
    print("ALDER AIR    /    738",192,91,27,blue);
    for(const [i,[phase,...lines]] of [
      ["BEFORE TAXI","ENGINES     STABLE","FLAPS                  5","BRAKE       RELEASE"],
      ["DEPARTURE","ROTATE       "+vRotate+" KT","CLIMB       GEAR UP","FLAPS      RETRACT"],
      ["LANDING","GEAR          DOWN","SPEED BRK    ARM","FLAPS                30","FINAL       "+vRef+" KT"],
      ["PARKING","BRAKE         SET","ENGINES     OFF"]
    ].entries()){
      const y=[130,278,428,608][i];
      c.fillStyle=blue;
      c.fillRect(43+12*i,y-16,298-24*i,32);
      print(phase,192,y,23,"#fffdf5");
      lines.forEach((line,j)=>print(line,192,y+37+31*j,23));
    }
    print("N738PA   •   SIM",192,729,18,blue);
    c.fillStyle="#131920";
    c.fillRect(384,0,128,768);
    for(let i=0;i<12;i++)print(String((i+9)%10),416,32+64*i,52,"#f8f3dc");
    for(const [i,word] of ["D","N","▲","▼","U","P"].entries())print(word,480,38+i*61,50,"#fffce6");
    print("A/P",480,429,35,"#fffce6");
  });
  return new T.MeshBasicMaterial({map,toneMapped:false});
}

export function wheelPrint(wheel:T.Group,side:number,material:T.Material){
  const points:number[]=[],coords:number[]=[],indices:number[]=[];
  function quad(a:V,b:V,c:V,d:V,left:number,top:number,right:number,bottom:number){
    const k=points.length/3;
    points.push(...a,...b,...c,...d);
    for(const [u,v] of [[left,top],[left,bottom],[right,bottom],[right,top]])coords.push(u/512,1-v/768);
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  // Split the trapezoid into strips so the printed lines stay level.
  for(let i=0;i<12;i++){
    const edge=(j:number,d:number):V=>{
      const y=.058-.0155*j;
      return [cardX(y),y,d*(.0445-.0012*j)];
    };
    quad(edge(i,1),edge(i+1,1),edge(i+1,-1),edge(i,-1),1,1+i*63.8,382,1+(i+1)*63.8);
  }
  const z=.118*side;
  quad([.0303,.063,z+.004],[.0303,.027,z+.004],[.0303,.027,z-.004],[.0303,.063,z-.004],449,1,511,367);
  const ap=.091*side;
  quad([.014,.033,ap+.008],[.014,.025,ap+.008],[.014,.025,ap-.008],[.014,.033,ap-.008],449,396,511,462);

  const start=coords.length/2;
  const slices=10;
  for(let i=0;i<3;i++){
    const center=-side*.142+(1-i)*.015;
    const edge=(j:number,d:number):V=>{
      const angle=1.04*(1-2*j/slices);
      return [.019+.0154*Math.cos(angle),.042+.0154*Math.sin(angle),center+d*.0054];
    };
    for(let j=0;j<slices;j++)quad(edge(j,1),edge(j+1,1),edge(j+1,-1),edge(j,-1),386,0,446,0);
  }
  const geo=new T.BufferGeometry().setIndex(indices);
  const uv=new T.Float32BufferAttribute(coords,2);
  geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geo.setAttribute("uv",uv);
  const face=finish(wheel,geo,material,"Checklist and memory wheels");
  const previous=[-1,-1,-1];
  function update(digits:number[]){
    for(let i=0;i<3;i++){
      if(previous[i]===digits[i])continue;
      previous[i]=digits[i];
      for(let j=0;j<slices;j++){
        const k=start+4*(slices*i+j);
        const v=1-(digits[i]+.5+2*j/slices)/12;
        uv.setY(k,v);uv.setY(k+1,v-1/(6*slices));
        uv.setY(k+2,v-1/(6*slices));uv.setY(k+3,v);
      }
      uv.needsUpdate=true;
    }
  }
  return {face,update};
}
