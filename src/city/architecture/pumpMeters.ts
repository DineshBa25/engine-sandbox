import type { BufferAttribute } from "three";
import { fuelCharge, gallon, pumps, type MeterReading } from "../fuel";

// The final three strips of the forecourt sign sheet hold the LCD legends,
// twelve reusable characters, three states for the island sign and the grade.
export const meterRows=3;
const glyphs="0123456789. ";
const lcd="#c9efdd",ink="#102728";
export function paintMeters(c:CanvasRenderingContext2D,top:number){
  c.save();
  c.translate(0,top);
  c.textAlign="center";
  c.textBaseline="middle";
  c.fillStyle=lcd;
  c.fillRect(0,0,512,192);
  c.fillStyle=ink;
  c.font="bold 36px sans-serif";
  ["SALE  $","LITRES","US GAL"].forEach((label,i)=>c.fillText(label,100,34+i*64,170));
  c.font="bold 49px monospace";
  for(let i=0;i<glyphs.length;i++)c.fillText(glyphs[i],226+52*(i%6),34+64*Math.floor(i/6));
  for(const [i,text] of ["READY","FUELING","TOTAL"].entries()){
    c.fillStyle=["#133435","#70ffac","#ffcb54"][i];
    c.fillRect(200+84*i,128,84,64);
    c.fillStyle=i ? ink:"#edfff5";
    c.font="900 44px sans-serif";
    c.fillText(text,242+84*i,162,73);
  }
  c.fillStyle="#ffd438";
  c.fillRect(452,128,60,64);
  c.fillStyle=ink;
  c.font="900 42px sans-serif";
  c.fillText("87",482,162,51);
  c.restore();
}

function reading(litres:number) {
  return [fuelCharge(litres),litres.toFixed(2),(litres/gallon).toFixed(3)]
    .map(s=>s.padStart(6)).join("");
}

// Quads sit on the same plane, with their edges meeting exactly. Only
// texture coordinates change during a sale. No canvas uploads per tick.
export function addMeters(points:number[],uv:number[],index:number[],height:number) {
  const top=height-64*meterRows;
  const faces:{first:number;text:string;state:number}[]=[];
  const glyph=(symbol:string)=>{
    const n=glyphs.indexOf(symbol);
    return [200+n%6*52,Math.floor(n/6)*64,52] as const;
  };
  function tile(i:number,x:number,y:number,w:number,attribute?:BufferAttribute) {
    for(let k=0;k<4;k++){
      const u=(x+(k===1 || k===2 ? w-2:2))/512;
      const v=1-(top+y+(k<2 ? 62:2))/height;
      if(attribute)attribute.setXY(i+k,u,v);
      else uv.push(u,v);
    }
  }
  for(const pump of pumps)for(const side of [-1,1]){
    function panel(x:number,y:number,z:number,w:number,h:number,tx:number,ty:number,tw:number){
      const first=points.length/3;
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])
        points.push(pump.x+side*(x+a*w/2),y+b*h/2,pump.z+side*z);
      index.push(first,first+1,first+2,first,first+2,first+3);
      tile(first,tx,ty,tw);
    }
    panel(-.36,1.14,.381,.183,.183,452,128,60);
    for(let row=0;row<3;row++)panel(-.285,1.72-.15*row,.407,.36,.15,0,row*64,200);
    const text=reading(0);
    faces.push({first:points.length/3,text,state:0});
    for(let j=0;j<text.length;j++)
      panel(-.0575+.095*(j%6),1.72-.15*Math.floor(j/6),.407,.095,.15,...glyph(text[j]));
    panel(0,2.432,.072,.75,.212,200,128,84);
  }
  return (coords:BufferAttribute):MeterReading=>(pump,side,litres,flow)=>{
    const face=faces[2*pump+Number(side>0)];
    const text=reading(litres),state=flow ? 1:2;
    if(text===face.text && state===face.state)return;
    for(let j=0;j<text.length;j++)if(text[j]!==face.text[j])
      tile(face.first+4*j,...glyph(text[j]),coords);
    if(state!==face.state)tile(face.first+4*text.length,200+84*state,128,84,coords);
    face.text=text;
    face.state=state;
    coords.needsUpdate=true;
  };
}
