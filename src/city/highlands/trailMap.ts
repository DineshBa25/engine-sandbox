import {canvasMap} from "../../aircraft/geometry";
import {center,groundAt,summit,trailStart} from "./route";

const cream="#fff2cf",spruce="#113c38",orange="#bf4726",gold="#ffcb63";
export const creek=5280,camp=5730;

// The reader faces north. West (up the pass) runs to the left. Exaggerate
// the lateral bends, keeping the stations and distances tied to the survey.
export function trailMap(){
  const east=(z:number)=>918-814*(z-trailStart)/(summit-trailStart);
  const north=(z:number)=>278+(center(z)-center(trailStart))*.87;
  const length=new Map<number,number>();
  return canvasMap(1024,512,c=>{
    const disk=(x:number,y:number,r:number,color:string)=>{
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    };
    function text(label:string,x:number,y:number,size:number,ink:string,align:CanvasTextAlign="center"){
      c.textAlign=align;c.font="bold "+size+"px sans-serif";c.fillStyle=ink;c.fillText(label,x,y);
    }
    c.fillStyle="#e9e7c6";c.fillRect(0,0,1024,512);
    // Woodcut skyline, morning sun and forest silhouettes.
    disk(819,80,68,gold);
    for(let i=0;i<3;i++){
      c.fillStyle=["#88b09a","#497d69","#29554b"][i];
      c.beginPath();c.moveTo(0,35);
      for(let x=0;x<=1024;x+=8){
        const y=97+i*18+Math.sin(x*.022+i)*16+Math.cos(x*.045+i)*7
          -Math.max(0,80-Math.abs(x-723-i*69)*.81);
        c.lineTo(x,y);
      }
      c.lineTo(1024,158);c.lineTo(0,158);c.fill();
    }
    c.fillStyle=spruce;c.beginPath();c.moveTo(0,0);c.lineTo(552,0);
    c.lineTo(663,129);c.lineTo(1024,142);c.lineTo(1024,158);c.lineTo(0,158);c.fill();
    for(let i=0;i<55;i++){
      const x=594+i*8,h=20+Math.sin(i*41)*13+Math.cos(i*23)*9;
      for(let j=0;j<3;j++){
        const y=147-h*(1.6-.45*j),w=6+j*2;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y+h*.88);c.lineTo(x-w,y+h*.88);c.fill();
      }
    }
    text("FOREST ROAD  8     /     PORT ALDER",36,47,24,gold,"left");
    text("Cedar Pass",31,126,80,cream,"left");
    c.lineJoin=c.lineCap="round";
    for(let i=0;i<14;i++){
      c.beginPath();
      for(let x=0;x<1032;x+=8)c.lineTo(x,176+15*i+13*Math.sin(i*.31+x*.02)+4*Math.cos(x*.048));
      c.strokeStyle="#d4d8b5";c.lineWidth=2;c.stroke();
    }
    c.beginPath();
    for(let y=160;y<415;y+=4)c.lineTo(east(creek)+13*Math.sin((y-278)*.055),y);
    c.strokeStyle="#5babab";c.lineWidth=12;c.stroke();
    c.beginPath();
    let metres=0;
    for(let z=trailStart;z<=summit;z+=2){
      if(z>trailStart)metres+=Math.hypot(2,center(z)-center(z-2),groundAt(center(z),z)-groundAt(center(z-2),z-2));
      if(z===creek || z===camp || z===summit)length.set(z,metres);
      c.lineTo(east(z),north(z));
    }
    c.strokeStyle=cream;c.lineWidth=21;c.stroke();
    c.strokeStyle=orange;c.lineWidth=10;c.stroke();
    for(const [z,label] of [[summit,"Eagle Lookout"],[camp,"Pine Camp"],[creek,"Alder Creek"],[trailStart,"You are here"]] as const){
      const x=east(z),y=north(z),top=z===camp || z===trailStart;
      const ax=z===summit ? 132:z===trailStart ? 896:x;
      c.fillStyle=cream;c.beginPath();c.roundRect(ax-116,top ? 162:330,232,72,13);c.fill();
      text(label,ax,top ? 192:360,29,z===trailStart ? orange:spruce);
      const info=z===trailStart ? "189 m":(length.get(z)!/1000).toFixed(1)+" km";
      text(info,ax,top ? 222:390,24,spruce);
      disk(x,y,18,cream);disk(x,y,14,z===trailStart ? orange:spruce);disk(x,y,6,cream);
    }
    text("N",50,192,24,spruce);
    c.beginPath();c.moveTo(50,198);c.lineTo(66,242);c.lineTo(50,231);c.lineTo(34,242);c.fill();
    c.fillStyle=spruce;c.fillRect(0,410,1024,102);
    text("8 km/h",37,476,48,gold,"left");
    text("Crawl through the ruts. Cross the bridge",263,452,31,cream,"left");
    text("one vehicle at a time.",263,490,31,cream,"left");
  });
}
