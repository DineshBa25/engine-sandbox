import {orchardLane,fieldRise,berryPlot} from "./farmGround";
import type {obstacles} from "../plan";
import {seeded} from "../plan";

// Face the approaching lane, with the number boards visible to the left.
const x=berryPlot.start+4,z=orchardLane(x)-10.86;
const xAxis=.58,zAxis=Math.sqrt(1-xAxis*xAxis);
const at=(u:number,d=0)=>({x:x+u*xAxis-d*zAxis,z:z+u*zAxis+d*xAxis});
export const berrySignPosts=[at(-.88),at(.88)];
const y=Math.max(...berrySignPosts.map(p=>fieldRise(p.x,p.z)))-.09;

export function paintBerrySign(c:CanvasRenderingContext2D){
  const rand=seeded(415677);
  c.save();
  c.translate(0,640);
  c.fillStyle="#a56634";c.fillRect(0,0,1024,256);
  for(let i=0;i<5900;i++){
    c.fillStyle=i%2 ? "#60241049":"#fbdb9161";
    c.fillRect(rand()*1024,256*rand(),9+54*rand(),.5+1.25*rand());
  }
  // The right edge of the wood strip carries the enamel and glass.
  c.fillStyle="#295459";c.fillRect(994,0,30,128);
  c.fillStyle="#fff6c9";c.fillRect(994,128,30,128);
  c.fillStyle="#183244";c.fillRect(0,0,512,256);
  c.lineWidth=4;c.strokeStyle="#eab967";c.strokeRect(10,10,492,236);
  c.textAlign="center";c.textBaseline="middle";
  c.font="bold 28px sans-serif";c.fillStyle="#edc17d";c.fillText("O R C H A R D   F A R M",256,48);
  c.font="bold 67px serif";c.fillStyle="#fffae0";c.fillText("Blueberries",307,119,352);
  c.fillStyle="#edd198";c.fillRect(16,171,480,67);
  c.fillStyle="#233444";c.font="bold 35px sans-serif";c.fillText("ROWS  01 – 18",295,207);
  c.fillRect(103,200,45,9);
  c.beginPath();c.moveTo(113,184);c.lineTo(87,205);c.lineTo(113,226);c.fill();
  c.beginPath();c.moveTo(68,94);c.quadraticCurveTo(32,93,34,55);c.quadraticCurveTo(67,58,68,94);
  c.moveTo(75,92);c.quadraticCurveTo(77,69,117,72);c.quadraticCurveTo(103,94,75,92);
  c.fillStyle="#a2c670";c.fill();
  for(const [u,v] of [[58,107],[96,113],[74,137]]){
    for(const [r,tone] of [[22,"#a6cde8"],[19,"#4c73ae"],[6,"#25365c"]] as const){
      c.beginPath();c.arc(u,v,r,0,Math.PI*2);c.fillStyle=tone;c.fill();
    }
  }
  for(let i=0;i<3400;i++){
    c.fillStyle=rand()<.5 ? "#311d0f11":"#f6e6c119";
    c.fillRect(512*rand(),256*rand(),12*rand(),.4+rand());
  }
  c.restore();
}

type Brush={positions:number[];normals:number[];uv:number[];colors:number[];indices:number[]};
export function berrySign(brush:Brush,solids:ReturnType<typeof obstacles>,sheetHeight:number){
  const {positions,normals,uv,colors,indices}=brush;
  function timber(u:number,h:number,d:number,width:number,height:number,depth:number,finish:"sign"|"wood"|"hood"|"glass"="wood"){
    for(let axis=0;axis<3;axis++)for(const side of [-1,1]){
      const p=positions.length/3,light=finish==="hood" || finish==="glass",paint=finish==="sign" && axis===2 && side===1;
      for(const b of [-1,1])for(const a of [-1,1]){
        const du=axis===0 ? side:a,dv=axis===1 ? side:b,dw=axis===2 ? side:axis===0 ? a:b;
        const pos=at(u+du*width/2,d+dw*depth/2);
        positions.push(pos.x,y+h+dv*height/2,pos.z);
        const dir=axis===0 ? [xAxis,0,zAxis]:axis===1 ? [0,1,0]:[-zAxis,0,xAxis];
        normals.push(...dir.map(t=>t*side));
        const tall=height>width;
        const s=light ? 1008+a*8:paint ? 256+a*254:766+(tall ? b:a)*221;
        const t=light ? (finish==="hood" ? 64:192)+b*33:paint ? 128-b*126:128+(tall ? a:b)*49;
        uv.push(s/1024,1-(640+t)/sheetHeight);
        const shade=paint ? 1.09:h<1 && b<0 ? .43:1;
        colors.push(shade,shade,shade);
      }
      indices.push(p,p+1,p+2,p+2,p+1,p+3);
    }
  }
  for(const side of [-1,1]){
    const p=at(side*.88);
    const base=fieldRise(p.x,p.z)-.22-y;
    timber(side*.88,(base+2.13)/2,0,.148,2.13-base,.148);
    solids.add(p.x,p.z,.21,.21,y+2.14,y+base);
  }
  timber(0,1.405,.11,2.44,1.22,.068,"sign");
  timber(0,2.066,.088,2.57,.092,.246);
  timber(0,.758,.11,2.5,.069,.124);
  for(const side of [-1,1]){
    const u=side*.61;
    timber(u,2.051,.274,.054,.032,.187,"hood");
    timber(u,2.027,.362,.369,.072,.164,"hood");
    timber(u,1.98,.362,.309,.025,.117,"glass");
  }
  for(let i=-5;i<=5;i++){
    const q=at(i*.222,.11);
    solids.add(q.x,q.z,.248,.25,y+2.12,y+.72);
  }
}

// The two short downlights sit just beyond the cap, one over each
// quarter of the painted face. Keep the spill on the front of the sign.
export const faceLight=(sheetHeight:number)=>`
  if(berryNight>.001 && vMapUv.y<${(256/sheetHeight).toFixed(6)}){
    vec3 warm=vec3(1.,.72,.43)*berryNight;
    float h=vMapUv.y*${(sheetHeight/256).toFixed(3)};
    if(vMapUv.x<.5){
      vec2 offset=vec2(2.44*abs(2.*vMapUv.x-.5)-.61,1.22*(1.-h));
      totalEmissiveRadiance+=warm*diffuseColor.rgb*(.14+.136/(.17+dot(offset,offset)));
    }else if(vMapUv.x>.97 && h<.5){
      totalEmissiveRadiance+=warm*2.46;
    }
  }
`;

export const grassLight=`
  if(fieldNight>.001 && abs(fieldMetres.x-${x.toFixed(2)})<4.){
    vec2 relative=fieldMetres-vec2(${x.toFixed(2)},${z.toFixed(3)});
    vec2 axis=vec2(${xAxis},${zAxis.toFixed(5)});
    float depth=dot(relative,vec2(-axis.y,axis.x));
    vec2 ray=vec2(abs(dot(relative,axis))-.61,depth-.76);
    float beam=smoothstep(-.48,.28,depth)*(1.-smoothstep(.02,3.9,dot(ray,ray)));
    totalEmissiveRadiance+=tungsten*fieldNight*diffuseColor.rgb*(.84*beam);
  }
`;
