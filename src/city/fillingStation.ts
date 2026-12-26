import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { station, price, pumps } from "./fuel";
import { greenBlock } from "./neighborhood";
import type { Block } from "./plan";
import type { City } from "./scenery";

const ink="#132e39", green="#08695e", gold="#ffb62d", panel="#e8ebe6", steel="#768589", warm="#ffdf92";
const {x,z}=station;

// All signs, pump faces and canopy lettering share a single atlas and draw.
function lettering(city:City) {
  const labels=["ALDER   /   FUEL","REGULAR   $"+price.toFixed(2),"ALDER   MARKET","UNLEADED","1","2","3","4"];
  const map=canvasMap(512,512,c=>{
    c.textAlign="center";
    c.textBaseline="middle";
    labels.forEach((text,i)=>{
      c.fillStyle=i===1 || i===3 ? ink:i>=4 ? gold:green;
      c.fillRect(0,i*64,512,64);
      c.fillStyle=i>=4 ? ink:i===1 ? warm:"#fffdeb";
      c.font="900 "+(i>=4 ? 51:43)+"px sans-serif";
      c.fillText(text,256,i*64+34,462);
    });
  });
  const points:number[]=[],uv:number[]=[],index:number[]=[];
  function sign(row:number,u:number,y:number,v:number,dx:number,dz:number,w:number,h:number) {
    const first=points.length/3;
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      points.push(u+a*w*dz/2,y+b*h/2,v-a*w*dx/2);
      uv.push(.5+a*(row>=4 ? .062:.49),1-(row+.5-b*.47)/8);
    }
    index.push(first,first+1,first+2,first,first+2,first+3);
  }
  function finish() {
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);
    const labels=new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false}));
    labels.name="Alder Fuel signage";
    city.world.add(labels);
  }
  return {sign,finish};
}
type Sign=ReturnType<typeof lettering>["sign"];

function shelter(city:City,sign:Sign) {
  const {box,solids,part,shade}=city;
  box(panel,x,5.2,z,24,.24,22);
  box(green,x,5.73,z,24.16,.94,22.16);
  box(gold,x,5.3,z,24.2,.112,22.2);
  box(panel,x,6.23,z,24.23,.115,22.23);
  solids.add(x,z,24.23,22.23,6.3,5.08);
  shade.building(x,z,24,22,6.3);
  for(const side of [-1,1]) {
    sign(0,x+12.09*side,5.78,z,side,0,7.82,.8);
    sign(0,x,5.78,z+11.09*side,0,side,7.82,.8);
    const row=z+side*6;
    for(const dx of [-3,3]) {
      const u=x+dx;
      box(panel,u,2.54,row,.53,5.08,.53);
      box(steel,u,.64,row,.63,1.28,.63,true);
      box(green,u,4.06,row,.56,.42,.56,true);
    }
    for(const dx of [-8,-4,0,4,8]) {
      box(steel,x+dx,5.055,z,.08,.05,22,true);
      for(const dz of [2.4,8.66]) {
        part("light","#fffae8",x+dx,5.01,z+side*dz,.84,.06,.6,true);
      }
    }
    shade.pool(x,row,19,true,.9);
    box("#bdb9ae",x,.112,row,16,.192,1.42);
    solids.add(x,row,16,1.42,2.22);
    for(const s of [-1,1]) {
      box(gold,x,.14,row+s*.71,16,.117,.04,true);
      const post=x+s*7.62;
      for(const d of [-.42,.42]) {
        part("column",gold,post,.724,row+d,.173,1.1,.173,true);
        part("column",ink,post,1.054,row+d,.179,.16,.179,true);
      }
    }
  }
  for(const [i,p] of pumps.entries()) {
    const {x:u,z:v}=p;
    box(ink,u,.373,v,1.18,.36,.73,true);
    box(green,u,.85,v,1.112,.94,.68,true);
    box(panel,u,1.56,v,1.13,.684,.691,true);
    box(green,u,2.037,v,1.21,.284,.75,true);
    box(steel,u,2.482,v,.09,.72,.09,true);
    box(gold,u,2.94,v,.765,.735,.105,true);
    for(const s of [-1,1]) {
      sign(4+i,u,2.94,v+s*.056,0,s,.68,.68);
      sign(3,u,2.037,v+s*.38,0,s,1.15,.246);
      box(ink,u,1.588,v+s*.354,.84,.42,.045,true);
      part("light","#b5edcc",u-.074,1.634,v+s*.383,.506,.192,.02,true);
      for(let j=-1;j<=1;j++)box(gold,u+.083*j+.279,1.471,v+s*.391,.049,.047,.019,true);
      for(const dir of [-1,1]) {
        const a=u+dir*.596,b=v+s*.205;
        box(ink,a,1.327,b,.114,.426,.151,true);
        box(gold,a,1.345,b,.141,.244,.095,true);
        const path=[[.642,1.85],[.854,1.695],[.936,.563],[.809,.414],[.707,.538],[.65,1.261]];
        for(let j=1;j<path.length;j++) {
          const [ax,ay]=path[j-1],[bx,by]=path[j];
          city.beam("#171e23",[u+dir*ax,ay,b],[u+dir*bx,by,b],.042);
        }
      }
    }
  }
}

function market(city:City,sign:Sign) {
  const {box,part,solids,shade}=city;
  const face=z+16.1,mid=face+3.75;
  const wall=(u:number,v:number,l:number,w:number)=>{
    box("#a76a4e",u,1.97,v,l,3.9,w);
    solids.add(u,v,l,w,3.9).overhang=0;
  };
  wall(x,face+7.5,25,.26);
  for(const s of [-1,1]) {
    wall(x+s*12.37,mid,.26,7.5);
    wall(x+s*11,face,3,.27);
    // The display windows and the open double doorway share a transom.
    box(steel,x+s*5.31,.359,face,8.62,.676,.21);
    solids.add(x+s*5.31,face,8.62,.24,3.5);
    for(let i=0;i<5;i++)box(ink,x+s*(1+i*2.12),1.66,face,.112,3.28,.178,true);
    box(ink,x+s*5.28,2.741,face,8.58,.09,.21,true);
    for(let j=0;j<5;j++) {
      const u=x+s*(1.5+j*2.16);
      box(ink,u,1.28,face+6.92,2.055,2.535,.797,true);
      solids.add(u,face+6.92,2.055,.82,2.56);
      for(let k=0;k<4;k++) {
        box(steel,u,.38+k*.48,face+6.53,1.98,.057,.48,true);
        for(let n=0;n<4;n++) {
          const color=["#d4933f","#bd4e41","#517d83","#a0b444","#e5d5a5"][(n+k+j)%5];
          box(color,u-.703+n*.468,.567+k*.48,face+6.471,.395,.296,.241,true);
        }
      }
      part("light",warm,u,2.38,face+6.451,1.92,.18,.08,true);
    }
    box(ink,x+s*6.63,.598,face+3.46,6.64,1.14,1.294,true);
    box(panel,x+s*6.63,1.19,face+3.46,6.73,.127,1.32,true);
    solids.add(x+s*6.63,face+3.46,6.73,1.32,1.26);
    box(ink,x+s*4.75,1.487,face+3.398,.653,.478,.16,true);
    part("light","#8cccb2",x+s*4.75,1.493,face+3.315,.587,.336,.014,true);
    for(const i of [2.8,6.4,10]) {
      part("light","#fff5dc",x+s*i,3.731,mid,1.27,.053,.37,true);
      part("column",gold,x+s*i,.56,face-1.61,.158,1.08,.158,true);
      solids.add(x+s*i,face-1.61,.163,.163,1.1);
    }
    box(steel,x+s*6.87,4.691,mid,2.54,.998,2.49,true);
    for(let i=0;i<6;i++)box(ink,x+s*6.87,4.38+.11*i,mid-1.26,2.28,.048,.032,true);
  }
  box("#d1bda0",x,.036,mid,24.67,.038,7.5,true);
  city.pavingTops.add(x,mid,24.67,7.5,.055);
  box(panel,x,3.986,face+3.161,25.78,.417,9.13);
  solids.add(x,face+3.161,25.78,9.13,4.23,3.779);
  box(green,x,3.69,face-.197,25.73,1.02,.62);
  box(gold,x,3.222,face-.22,25.74,.1,.64);
  sign(2,x,3.739,face-.51,0,-1,7.9,.889);
  shade.building(x,mid,25,7.5,4.21);
  shade.pool(x,face,13,false,.8);
}

export function fillingStation(city:City,b:Block) {
  const {box,part,solids}=city;
  const {sign,finish}=lettering(city);
  const half=b.width/2,outer=b.z-half,edge=b.length/2;
  // Keep the public garden and both footpaths on the other half of the lot.
  greenBlock(city,{...b,z:b.z+half/2,width:half},true);
  const pave=(u:number,v:number,l:number,w:number)=>{
    box("#666b70",u,-.088,v,l,.212,w);
    city.pavingTops.add(u,v,l,w,.018);
  };
  pave(x,b.z-half/2+1.25,b.length-5,half-2.5);
  for(const s of [-1,1]) {
    const side=x+s*(edge-1.25);
    for(const [begin,end] of [[outer,z-7],[z+7,b.z]])
      part("sidewalk","#bbb8ab",side,-.06,(begin+end)/2,2.5,.24,end-begin);
    pave(side,z,2.5,14);
    for(const v of [-7,7])box(panel,x+s*29,.026,z+v,31,.014,.11,true);
    for(const v of [-3,3]) {
      box(panel,x+s*26,.027,z+v,3.89,.016,.161,true);
      for(const a of [-1,1])
        city.beam(panel,[x+s*26+Math.sign(v)*1.94,.03,z+v],[x+s*26+Math.sign(v)*.68,.03,z+v+a*.64],.104);
    }
    const u=x+s*37,v=outer+6;
    box(ink,u,2.25,v,.53,4.5,.68);
    box(ink,u,5,v,.58,2.38,4.6);
    box(gold,u,5.154,v,.62,.106,4.6,true);
    for(const dir of [-1,1]) {
      sign(0,u+dir*.3,5.682,v,dir,0,4.52,.95);
      sign(1,u+dir*.3,4.484,v,dir,0,4.47,.988);
    }
    solids.add(u,v,.67,.78,4);
    solids.add(u,v,.62,4.6,6.19,3.81);
    for(let n=0;n<4;n++) {
      const a=x+s*(18+n*4);
      box(panel,a,.026,outer+6.86,.107,.014,6.12,true);
      if(n<3)box(steel,a+s*2,.101,outer+4.07,1.86,.167,.16,true);
    }
    for(const a of [18,36]) {
      const y=x+s*a;
      box("#99806d",y,.263,b.z-2.7,7.92,.486,3.76,true);
      solids.add(y,b.z-2.7,7.92,3.76,.51);
      for(let i=-3;i<=3;i++)part("leaf",i%2 ? "#6e8734":"#3f683f",y+i,.74,b.z-2.7,1.51,1.13,2.77,true);
    }
  }
  part("sidewalk","#bbb8ab",x,-.06,outer+1.25,b.length-5,.24,2.5);
  shelter(city,sign);
  market(city,sign);
  finish();
}
