import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { cornerExtent, placeCorner, walkWidth } from "./curbRamps";
import { drivewayHalf, station, price, pumps, pumpRoof, canopyLights, marketFront, marketRoof, coolerFace, coolerOffsets } from "./fuel";
import { drivewayLight, paintYield, yieldTile } from "./architecture/drivewayLights";
import { curbHeight } from "./paving";
import { greenBlock } from "./neighborhood";
import { marketEnd, marketWalls } from "./architecture/marketWalls";
import { marketGlazing } from "./architecture/marketGlazing";
import { forecourtSurface } from "./architecture/forecourt";
import { marketStock, shelfRows } from "./architecture/marketStock";
import { addMeters, meterRows, paintMeters } from "./architecture/pumpMeters";
import { cans, cost, flavours, slots } from "./architecture/marketGoods";
import { ledge, marketDisplays } from "./architecture/marketDisplays";
import type { Block } from "./plan";
import type { City } from "./scenery";

const ink="#132e39", green="#08695e", gold="#ffb62d", panel="#e8ebe6", steel="#768589", warm="#ffdf92";
const {x,z}=station;

// All signs, pump faces and canopy lettering share a single atlas and draw.
function lettering(city:City) {
  const regular="REGULAR   $"+price.toFixed(2)+" / GAL";
  const labels=["ALDER   /   FUEL",regular,"ALDER   MARKET",regular,
    "1","2","3","4","COLD  DRINKS",
    ...flavours.map(k=>cans[k].name.toUpperCase()+"   "+cost(k))];
  const rows=labels.length+shelfRows+meterRows;
  const map=canvasMap(512,64*rows,c=>{
    c.textAlign="center";
    c.textBaseline="middle";
    labels.forEach((text,i)=>{
      c.fillStyle=i>=9 ? cans[flavours[i-9]].sleeve:i===1 || i===3 ? ink:i>=4 ? gold:green;
      c.fillRect(0,i*64,512,64);
      c.fillStyle=i>=9 ? "#fffdeb":i>=4 ? ink:i===1 ? warm:"#fffdeb";
      c.font="900 "+(i>=4 ? 51:43)+"px sans-serif";
      c.fillText(text,256,i*64+34,462);
    });
    paintYield(c);
    marketStock(c,labels.length*64);
    paintMeters(c,(rows-meterRows)*64);
  });
  const points:number[]=[],uv:number[]=[],index:number[]=[];
  function sign(row:number|"yield",u:number,y:number,v:number,dx:number,dz:number,w:number,h:number) {
    const first=points.length/3;
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      points.push(u+a*w*dz/2,y+b*h/2,v-a*w*dx/2);
      if(row==="yield")uv.push((yieldTile.x+a*yieldTile.half)/512,1-(yieldTile.y-b*yieldTile.half)/(64*rows));
      else uv.push(.5+a*(row>=4 && row<8 ? .062:.49),1-(row+.5-b*.47)/rows);
    }
    index.push(first,first+1,first+2,first,first+2,first+3);
  }
  function finish() {
    const meters=addMeters(points,uv,index,64*rows);
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));
    const coords=new T.Float32BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage);
    g.setAttribute("uv",coords);
    city.market.meter=meters(coords);
    g.setIndex(index);
    const labels=new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false}));
    labels.name="Alder Fuel signage";
    city.world.add(labels);
  }
  const stock=(row:number,x:number,y:number,z:number)=>sign(labels.length+row,x,y,z,0,-1,1.91,.3);
  return {sign,stock,finish};
}
type Sign=ReturnType<typeof lettering>["sign"];

function shelter(city:City,sign:Sign) {
  const {box,solids,part,shade}=city;
  box(panel,x,5.2,z,24,.24,22);
  box(green,x,5.73,z,24.16,.94,22.16);
  box(gold,x,5.3,z,24.2,.112,22.2);
  box(panel,x,pumpRoof.top-.115/2,z,pumpRoof.length,.115,pumpRoof.width);
  solids.add(x,z,pumpRoof.length,pumpRoof.width,6.3,5.08);
  shade.building(x,z,24,22,6.3);
  // Each rail spans both rows of pumps.
  for(let i=-2;i<=2;i++)box(steel,x+i*canopyLights.spacing,5.055,z,.08,.05,22,true);
  for(const side of [-1,1]) {
    sign(0,x+12.09*side,5.78,z,side,0,7.82,.8);
    sign(0,x,5.78,z+11.09*side,0,side,7.82,.8);
    const row=z+side*6;
    for(const dx of [-3,3]) {
      const u=x+dx;
      box(panel,u,2.54,row,.53,5.08,.53);
      box(steel,u,.64,row,.63,1.28,.63,true);
      solids.add(u,row,.63,.63,5.08);
      box(green,u,4.06,row,.56,.42,.56,true);
    }
    for(let i=-2;i<=2;i++) {
      const dx=i*canopyLights.spacing;
      for(const dz of canopyLights.rows) {
        part("light","#fffae8",x+dx,canopyLights.y,z+side*dz,canopyLights.length,.06,canopyLights.width,true);
      }
    }
    shade.pool(x,row,19,true,.9);
    box("#bdb9ae",x,.112,row,16,.192,1.42);
    // Light passes over the concrete base and through the gaps between
    // the cabinets. Keep the whole island impassable at ground level.
    solids.add(x,row,16,1.42,.208);
    for(const s of [-1,1]) {
      box(gold,x,.14,row+s*.71,16,.117,.04,true);
      const post=x+s*7.62;
      for(const d of [-.42,.42]) {
        part("column",gold,post,.724,row+d,.173,1.1,.173,true);
        part("column",ink,post,1.054,row+d,.179,.16,.179,true);
        solids.add(post,row+d,.173,.173,1.274);
      }
    }
  }
  for(const [i,p] of pumps.entries()) {
    const {x:u,z:v}=p;
    box(ink,u,.373,v,1.18,.36,.73,true);
    box(green,u,.85,v,1.112,.94,.68,true);
    box(panel,u,1.56,v,1.13,.684,.691,true);
    box(green,u,2.037,v,1.21,.284,.75,true);
    solids.add(u,v,1.18,.73,2.179);
    box(steel,u,2.482,v,.09,.72,.09,true);
    box(gold,u,2.94,v,.765,.735,.105,true);
    box(ink,u,2.432,v,.785,.25,.126,true);
    for(const s of [-1,1]) {
      sign(4+i,u,2.94,v+s*.056,0,s,.68,.68);
      sign(3,u,2.037,v+s*.38,0,s,1.15,.246);
      box(ink,u,1.57,v+s*.368,.991,.511,.068,true);
      box(ink,u-s*.36,1.14,v+s*.357,.213,.215,.039,true);
      // Recessed card slot and three physical keys below the meter.
      box(steel,u-s*.051,1.14,v+s*.356,.31,.16,.05,true);
      box(ink,u-s*.051,1.147,v+s*.387,.246,.024,.012,true);
      for(let j=-1;j<=1;j++)box(gold,u+s*(.104*j+.31),1.141,v+s*.357,.076,.063,.048,true);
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

function market(city:City,sign:Sign,stock:ReturnType<typeof lettering>["stock"]) {
  const {box,part,solids,shade}=city;
  const face=marketFront,mid=face+3.75;
  marketWalls(city,x,face);
  for(const s of [-1,1]) {
    marketEnd(city,x,face,s);
    sign(2,x+s*12.604,2.73,mid,s,0,4.19,.536);
    box("#6b6961",x+s*11,.16,face-.129,3,.28,.081,true);
    box("#c6c8be",x+s*11,.305,face-.145,3,.052,.094,true);
    // The display windows and the double doorway share a transom.
    box(steel,x+s*5.31,.359,face,8.62,.676,.21);
    solids.add(x+s*5.31,face,8.62,.24,3.5);
    for(let i=0;i<5;i++)box(ink,x+s*(1+i*2.12),1.66,face,.112,3.28,.178,true);
    box(ink,x+s*5.28,2.741,face,8.58,.09,.21,true);
    for(const [j,offset] of coolerOffsets.entries()) {
      const u=x+s*offset;
      box(ink,u,1.28,face+6.92,2.055,2.535,.797,true);
      solids.add(u,face+6.75,2.055,1.14,2.56);
      box(ink,u,1.306,face+6.5,2.07,2.29,.076,true);
      if(j===0) {
        // Two open-front refrigerated bays flank the aisle. Align each
        // price rail with the corresponding column of loose cans.
        for(let row=0;row<8;row++) {
          const y=ledge(row);
          box(steel,u,y,coolerFace+.24,1.971,.024,.412,true);
          box(ink,u,y-.018,coolerFace+.027,1.984,.066,.023,true);
          if(row%2===1)for(const slot of slots)if(Math.abs(slot.x-u)<1)
            sign(9+flavours.indexOf(slot.drink),slot.x,y-.018,coolerFace+.012,0,-1,.573,.064);
        }
        for(const a of [-1,1]) {
          box(ink,u+a*.974,1.323,coolerFace+.2,.071,2.004,.428,true);
          part("light","#def6eb",u+a*.931,1.323,coolerFace+.101,.014,1.925,.018,true);
        }
      } else {
        glassCase(u,j,s);
      }
      box(ink,u,.192,face+6.388,2.016,.329,.25,true);
      box(ink,u,2.39,face+6.388,2.016,.26,.25,true);
      part("light","#cee9e6",u,2.38,face+6.256,1.92,.129,.026,true);
    }
    function glassCase(u:number,j:number,s:number) {
      for(let k=0;k<shelfRows;k++) {
        const y=.38+k*.48;
        box(steel,u,y,face+6.53,1.98,.057,.48,true);
        box("#32515a",u,y+.187,face+6.471,1.92,.296,.241,true);
        stock((k+j+(s<0 ? 1:0))%shelfRows,u,y+.187,face+6.344);
        for(const a of [-1,1])box(panel,u+a*.482,y,face+6.285,.22,.045,.02,true);
      }
      for(const a of [-1,0,1])box(ink,u+a*.977,1.334,coolerFace,.056,1.936,.081,true);
      for(const a of [-1,1]) {
        const grip=u+a*.077;
        box(steel,grip,1.245,face+6.202,.036,.6,.039,true);
        for(const y of [.96,1.53])box(steel,grip,y,face+6.241,.035,.035,.092,true);
      }
    }
    box(ink,x+s*6.63,.598,face+3.46,6.64,1.14,1.294,true);
    box(panel,x+s*6.63,1.19,face+3.46,6.73,.127,1.32,true);
    solids.add(x+s*6.63,face+3.46,6.73,1.32,1.26);
    box(ink,x+s*4.75,1.487,face+3.398,.653,.478,.16,true);
    part("light","#8cccb2",x+s*4.75,1.493,face+3.315,.587,.336,.014,true);
    // Recessed scanner, belt, drawer and a narrow rail under the counter.
    box("#272e32",x+s*7.22,1.259,face+3.37,3.6,.02,.804,true);
    box(steel,x+s*4.75,1.261,face+3.042,.56,.019,.339,true);
    box(ink,x+s*4.75,1.272,face+3.042,.407,.01,.241,true);
    part("light","#f14e38",x+s*4.75,1.28,face+3.042,.32,.008,.014,true);
    box(steel,x+s*4.75,.94,face+3.965,.729,.175,.301,true);
    box(ink,x+s*4.75,.94,face+4.125,.24,.032,.025,true);
    box(green,x+s*6.63,.69,face+2.801,6.56,.721,.037,true);
    box(gold,x+s*6.63,1.074,face+2.78,6.56,.041,.048,true);
    box(steel,x+s*6.63,.22,face+2.795,6.56,.078,.036,true);
    for(const i of [2.8,6.4,10]) {
      box(steel,x+s*i,3.753,mid,1.36,.062,.45,true);
      part("light","#fff5dc",x+s*i,3.715,mid,1.27,.053,.37,true);
      part("column",gold,x+s*i,.56,face-1.61,.158,1.08,.158,true);
      solids.add(x+s*i,face-1.61,.163,.163,1.1);
    }
    box(steel,x+s*6.87,4.691,mid,2.54,.998,2.49,true);
    for(let i=0;i<6;i++)box(ink,x+s*6.87,4.38+.11*i,mid-1.26,2.28,.048,.032,true);
  }
  for(const s of [-1,1])box(steel,x+s*1.23,3.455,face+6.25,.036,.659,.033,true);
  box(ink,x,2.943,face+6.25,3.126,.48,.111,true);
  sign(8,x,2.943,face+6.186,0,-1,3.02,.396);
  box("#d1bda0",x,.036,mid,24.67,.038,7.5,true);
  for(let i=-19;i<=19;i++)box("#ae9980",x+i*.61,.056,mid,.013,.004,7.5,true);
  for(let i=0;i<12;i++)box("#ae9980",x,.057,face+.3+i*.61,24.45,.004,.013,true);
  box(steel,x,.049,face,1.919,.023,.336,true);
  marketGlazing(city);
  marketDisplays(city);
  box(ink,x,.063,face+1.11,2.311,.015,1.654,true);
  for(let i=0;i<12;i++)box("#3b474b",x,.073,face+.405+i*.13,2.148,.008,.045,true);
  box(ink,x,2.985,face,2.086,.492,.168,true);
  part("light","#fff5dc",x,2.741,face-.072,1.881,.051,.178,true);
  city.pavingTops.add(x,mid,24.67,7.5,.055);
  box(panel,x,marketRoof.top-.417/2,marketRoof.z,marketRoof.length,.417,marketRoof.width);
  solids.add(x,marketRoof.z,marketRoof.length,marketRoof.width,4.23,3.779);
  // Mount the shop name on the outer fascia. The projecting roof hid
  // the top of the letters when the board was flush with the windows.
  box(green,x,3.69,face-1.274,25.8,1.02,.352);
  box(gold,x,3.222,face-1.294,25.81,.1,.378);
  sign(2,x,3.733,face-1.456,0,-1,7.9,.851);
  for(const s of [-1,1]) {
    box(green,x+s*12.689,3.496,face-.562,.397,.634,1.427);
    box(gold,x+s*12.697,3.222,face-.558,.409,.1,1.462);
  }
  shade.building(x,mid,25,7.5,4.21);
  shade.pool(x,face,13,false,.8);
}

// Carry the public footpath across both entrances. Vehicle ramps meet
// its level strip on the street side and the forecourt side.
function driveway(city:City,side:number,edge:number,sign:Sign) {
  const {box,part}=city;
  const at=(distance:number)=>x+side*(edge-distance);
  const concrete="#c9c4b6";
  const ramp=(a:number,b:number,start:number,end:number)=>{
    const width=b-a,grade=side*(start-end)/width;
    const angle=Math.atan(grade);
    const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle);
    const mid=at((a+b)/2),top=(start+end)/2;
    // Put the top face on the sampled grade, allowing for the rotated slab.
    part("box",concrete,mid+.04*Math.sin(angle),top-.04*Math.cos(angle),z,
      Math.hypot(width,start-end),.08,2*drivewayHalf,true,turn);
    city.pavingTops.add(mid,z,width,2*drivewayHalf,top,grade);
  };
  ramp(0,.6,0,curbHeight);
  part("approach",concrete,at(1.55),curbHeight-.12,z,1.9,.24,2*drivewayHalf);
  ramp(2.5,3,curbHeight,.018);

  // Yield teeth point at exiting traffic. Leave the other lane open to
  // cars turning in, and keep the narrow edge strips out of the footpath.
  const teeth:number[]=[],yieldStart=4.45,yieldEnd=5.06;
  for(let j=0;j<7;j++) {
    const v=z+side*(1.1+j*.65);
    teeth.push(at(yieldStart),.031,v-side*.204,at(yieldEnd),.031,v,at(yieldStart),.031,v+side*.204);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(teeth,3));
  g.computeVertexNormals();
  const paint=new T.MeshStandardMaterial({color:panel,roughness:.82});
  city.shade.receive(paint,1,true);
  const marks=new T.Mesh(g,paint);
  marks.receiveShadow=true;
  city.world.add(marks);

  for(const s of [-1,1]){
    for(let i=0;i<5;i++)box(panel,at(7.03+i*3.06),.029,z+s*.103,2.24,.018,.085,true);
    box("#3c4145",at(3.48),.024,z+s*3.54,.222,.009,6.85,true);
    for(let i=0;i<15;i++)box(steel,at(3.48),.031,z+s*(.4+i*.45),.198,.008,.09,true);
  }
  const u=at((yieldStart+yieldEnd)/2),v=drivewayLight(city,u,z,side);
  sign("yield",u-side*.133,2.615,v,-side,0,.914,.914);
}

export function fillingStation(city:City,b:Block) {
  const {box,part,solids}=city;
  const {sign,stock,finish}=lettering(city);
  const half=b.width/2,outer=b.z-half,edge=b.length/2;
  // Keep the public garden and both footpaths on the other half of the lot.
  greenBlock(city,{...b,z:b.z+half/2,width:half},true);
  forecourtSurface(city);
  for(const s of [-1,1]) {
    const side=x+s*(edge-walkWidth/2);
    placeCorner(city,x+s*edge,outer,-s,1);
    for(const [begin,end] of [[outer+cornerExtent,z-drivewayHalf],[z+drivewayHalf,b.z]])
      part("approach","#bbb8ab",side,curbHeight-.12,(begin+end)/2,walkWidth,.24,end-begin);
    driveway(city,s,edge,sign);
    for(const v of [-drivewayHalf,drivewayHalf])box(panel,x+s*28.64,.026,z+v,30.28,.014,.11,true);
    for(const v of [-3,3]) {
      box(panel,x+s*26,.027,z+v,3.89,.016,.161,true);
      for(const a of [-1,1])
        city.beam(panel,[x+s*26+Math.sign(v)*1.94,.03,z+v],[x+s*26+Math.sign(v)*.68,.03,z+v+a*.64],.104);
    }
    // Face both directions of street traffic. The canopy identifies
    // the station from inside the lot.
    const u=x+s*39.5,v=outer+6;
    box(ink,u,2.25,v,.68,4.5,.53);
    box(steel,u,.292,v,1.34,.552,1.16,true);
    box(ink,u,5,v,4.6,2.38,.58);
    box(gold,u,5.154,v,4.6,.106,.62,true);
    for(const dir of [-1,1]) {
      sign(0,u,5.682,v+dir*.3,0,dir,4.52,.95);
      sign(1,u,4.484,v+dir*.3,0,dir,4.47,.988);
      part("light",warm,u,3.8,v+.235*dir,4.19,.069,.086,true);
    }
    city.shade.pool(u,v,10,true,.7);
    solids.add(u,v,.78,.67,4);
    solids.add(u,v,1.34,1.16,.57);
    solids.add(u,v,4.6,.62,6.19,3.81);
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
  part("approach","#bbb8ab",x,curbHeight-.12,outer+walkWidth/2,b.length-2*cornerExtent,.24,walkWidth);
  shelter(city,sign);
  market(city,sign,stock);
  finish();
}
