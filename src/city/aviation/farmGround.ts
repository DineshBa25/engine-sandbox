import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {harbor,orchardGate,southInlet} from "../plan";
import {gravelStart,orchardApron,trailhead} from "../orchardEntry";

const {north,south,west}=southInlet;
export const bottomland:[number,number,number,number]=[north,south,harbor,west];
export {orchardGate};
const width=south-north,depth=west-harbor;
export const channelX=(z:number)=>2070+.284*(z-harbor)+95*Math.sin(z/238)+32*Math.cos(z/83);
const alignments=[
  (x:number)=>-1120+54*Math.sin(x/304)-17*Math.cos(x/102),
  (x:number)=>-356+(1-T.MathUtils.smoothstep(x,3250,3710))*(43*Math.cos(x/207)-42*Math.sin(x/505)),
  (x:number)=>434+46*Math.cos(x/260)+19*Math.cos(x/105)
];
export const crossings=alignments.map(road=>{
  let x=channelX(road(2200));
  for(let i=0;i<8;i++)x=channelX(road(x));
  const angle=Math.atan2(road(x+6)-road(x-6),12);
  return {x,z:road(x),angle,cs:Math.cos(angle),sn:Math.sin(angle)};
});

// Bring the road, the route map and both wheel paths onto the tangent
// before the approach slab. Ease back onto the field curve on departure.
export const roads=alignments.map((road,i)=>(x:number)=>{
  const d=crossings[i],along=(x-d.x)/d.cs;
  if(Math.abs(along)>=106)return road(x);
  return T.MathUtils.lerp(d.z+along*d.sn,road(x),T.MathUtils.smoothstep(Math.abs(along),53,106));
});

export const bridge={span:31,run:20,height:.515,rail:4,shoulder:4.6,wing:43};
export function bridgeRise(along:number){
  const distance=Math.abs(along);
  return bridge.height*(1-T.MathUtils.smoothstep(distance,bridge.span,bridge.span+bridge.run));
}
export const bridgeEdge=(along:number)=>bridge.rail+Math.max(0,Math.abs(along)-bridge.span)*.05;
export const fork=995,approachRun=60;
// Centre of the 9 m opening between the ends of the south fence runs.
export const flowerGate=931.5;
export const forkSlope=(roads[0](fork+.01)-roads[0](fork-.01))/.02;
// Road, station, driveway length and farm type. A negative driveway
// leads towards the sea. Keep the centre of the approach free of roofs.
const lots:[number,number,number,"dairy"|"grower"|"house"][]=[
  [0,1154,112,"house"],[0,1642,-121,"grower"],[0,1948,101,"dairy"],
  [0,2610,-92,"house"],[0,3090,133,"grower"],[0,3240,-137,"house"],
  [1,1238,-148,"dairy"],[1,1675,116,"house"],[1,1842,-84,"house"],
  [1,2690,-134,"grower"],[1,3004,103,"dairy"],[1,3245,92,"house"],
  [2,1107,-97,"grower"],[2,1390,113,"house"],[2,1890,-130,"dairy"],
  [2,2166,93,"house"],[2,2437,-126,"grower"],[2,3112,122,"dairy"]
];

// Broad moraine ridges on either side of the tidal valley. Keep the
// floodway level through the three crossings and around the settling pond.
const smooth=T.MathUtils.smoothstep,cols=168,rows=126;
const dx=width/cols,dz=depth/rows;
function folds(x:number,z:number){
  const spur=z+104*Math.sin(x/291)+37*Math.cos(x/154);
  const ground=17+10*Math.sin(x/194+spur/230)+8*Math.cos(spur/143)+
    3*Math.sin(x/129-spur/114)+1.6*Math.cos(x/64+z/104);
  const bank=Math.abs(x-channelX(z));
  const divide=1-smooth(Math.abs(z+87),35,430);
  const pond=smooth(Math.hypot((x-channelX(700)-65)*.62,z-700),69,232);
  const outer=Math.min(x-north,south-x,z-harbor,west-z);
  const blend=smooth(outer,24,230)*smooth(bank,74,355)*pond;
  // Hold the centre of final low and leave vertical room for shelterbelts.
  return blend*Math.min(Math.max(0,(x-1000)*.019),Math.max(1,ground)*(1-.77*divide));
}
export const yards=lots.map(([i,x,d,kind])=>{
  const z=roads[i](x)+d;
  return {x,z,d,kind,level:folds(x,z)*smooth(Math.abs(x-channelX(z)),180,265)};
});

export const orchardEntry={x:yards[0].x,z:yards[0].z-yards[0].d+14,half:4.31,bay:3.36,bulb:2.12};
const turn=orchardEntry.x-26;
export const visitorSign={x:turn,z:roads[0](turn)+7.97,post:1.77};
export const mailboxPost={x:orchardEntry.x+orchardEntry.half+1.07,z:orchardEntry.z-1.06};
export const windmill={x:yards[0].x+34,z:yards[0].z-29.5,span:1.35,hub:10.05,radius:1.83};
export const packingHouse={x:yards[0].x-23,z:yards[0].z-9,level:yards[0].level};
export const visitorTurn={x:yards[0].x-4.89,z:yards[0].z-15.55,level:yards[0].level-.09};
export const workshop={x:yards[0].x-25,z:yards[0].z+17,level:yards[0].level};
export const meadowGate={x:yards[0].x-3,z:yards[0].z+28.5,half:3.22};
// Cross-field rake passes and the S bend in the wheel marks, measured
// from the centre of the opening. Shared by the soil and the cut stems.
export const rake={pitch:3.88,bend:.68,frequency:.14};
export const tractor={halfTrack:.987,bend:.33,frequency:.19};
export const inHayMeadow=(x:number,z:number)=>Math.abs(x-meadowGate.x)<50 &&
  z>=meadowGate.z-1.2 && z<meadowGate.z+53;
export const inWorkshop=(x:number,z:number)=>Math.abs(x-workshop.x)<10 && Math.abs(z-workshop.z)<6.5;
// The soil and the grower use the same planting plan in yard metres.
export const applePitch=6.2;
export const driveRows={x:8.7,z:14-yards[0].d+6.1,step:5.85,rows:5,count:8};
// The road curves toward the west hedge. Both the canopies and the
// plants around their feet stop short of the sight line to the turn.
export const driveOrchard=[-1,1].map(side=>{
  const trees:{x:number;z:number;h:number}[]=[];
  for(let j=0;j<driveRows.rows;j++)for(let i=0;i<driveRows.count;i++){
    const x=side*(driveRows.x+j*applePitch),z=driveRows.z+i*driveRows.step;
    if(yards[0].z+z-orchardLane(yards[0].x+x)>19)
      trees.push({x,z,h:4.21+.37*Math.sin(i*3+j*8+side)});
  }
  return trees;
});
export const gateRows={x:43,z:-9,step:6.25,rows:3,count:6};
export const gateOrchard=Array.from({length:gateRows.rows*gateRows.count},(_,n)=>{
  const i=Math.floor(n/gateRows.count),j=n%gateRows.count;
  return {x:gateRows.x+i*applePitch,z:gateRows.z+j*gateRows.step,h:4.3+.46*Math.cos(i+2*j)};
});
export const pickingTrees=gateOrchard.filter(p=>p.x===gateOrchard[0].x);
export const pickingBoard={x:pickingTrees[0].x-1.29,z:(pickingTrees[0].z+pickingTrees[1].z)/2};
export const picnicTable={x:yards[0].x+37.9,z:yards[0].z-.35};
export const ridge={x:yards[0].x+78,z:yards[0].z-65,length:64,width:68};
export const overlook={x:ridge.x+ridge.length+3.08,z:ridge.z+29};
export function inPackingHouse(x:number,z:number){
  return Math.abs(x-packingHouse.x)<16 && Math.abs(z-packingHouse.z)<8;
}

// Beyond the apple rows the land rises to a low saddle, then falls
// back into the pasture. Leave the house pad, road and orchard track
// on their surveyed grades. The same grid drives tires, feet and plants.
function headland(x:number,z:number) {
  const u=x-yards[0].x,v=z-yards[0].z;
  if(u<=70 || u>=226 || v< -94 || v>64)return 0;
  const ridge=smooth(u,70,142)*(1-smooth(u,142,226));
  const shoulder=smooth(v,-94,-41)*(1-smooth(v,-12,64));
  return ridge*shoulder*(2.72+.56*Math.sin(u*.077+v*.051));
}

// The cut fields on the seaward side rise behind the first apple rows.
// Leave the two cells next to the lane, the farm pads and the airfield
// boundary on their original grade. The crest drains away on both sides.
function hayRidge(x:number,z:number){
  if(x<884 || x>1360 || z> -1130)return 0;
  const d=orchardLane(x)-z;
  const crest=86+12*Math.cos((x-972)/42);
  const rise=smooth(d,26,crest)*(1-smooth(d,crest,216));
  const ends=smooth(x,884,975)*(1-smooth(x,1208,1360));
  return rise*ends*(4.51+1.38*Math.sin((x-1084)/39));
}

// Keep the crest in the middle of the grass. The valley grid has
// 17.65 m sections, so leave a full section beside the road and wheat.
export const pasture={start:1234,end:1324,front:10.6,back:55.6,tank:1265.5,gate:1282};
function grassBank(x:number,z:number){
  if(x<pasture.start || x>pasture.end || z< -1190 || z> -1125)return 0;
  const d=z-orchardLane(x);
  const shoulder=smooth(x,1243,1281)*(1-smooth(x,1281,pasture.end));
  // Give the crown enough width to catch both rows of vertices.
  return 3.12*shoulder*smooth(d,19,30)*(1-smooth(d,45,pasture.back));
}

function height(x:number,z:number){
  let h=folds(x,z);
  for(const yard of yards){
    const edge=Math.max(Math.abs(x-yard.x)-91,Math.abs(z-yard.z)-72);
    if(edge<=0){h=yard.level;break;}
    if(edge<115)h+=(yard.level-h)*(1-smooth(edge,0,115));
  }
  const border=Math.min(x-north,south-x,z-harbor,west-z);
  return h*smooth(border,24,56)*smooth(Math.abs(x-channelX(z)),55,98)+headland(x,z)+hayRidge(x,z)+grassBank(x,z);
}
const grid=new Float32Array((cols+1)*(rows+1));
for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  grid[j*(cols+1)+i]=height(north+i*dx,harbor+j*dz);
}

// Keep the house, barn, hay and visitor parking on their level pads.
// The return track sheds water toward two grass channels in the loop.
// Use the existing roadbed stations with closer transverse samples here.
const yard=yards[0],pitch=dx/8;
// Roll the flower field up from the south approach. Share the gravel
// mesh's actual X stations. Retain the level boundary at every join
// and the original verge, entrance court and farm vehicle tracks.
const flowerWest=north,flowerEast=north+60*pitch;
const flowerFront=harbor+19.5*dz,flowerStep=dz/4,flowerBack=harbor+23*dz;
const banks=Array.from({length:61},(_,station)=>Float32Array.from({length:15},(_,j)=>{
  // A low wooded spur behind the hives. Feather it out before the trail
  // and the first lavender beds. The farm boundary stays at street level.
  const spur=smooth(station,0,9)*(1-smooth(station,9,17));
  const top=8+.48*Math.sin(station*.42);
  const rise=3.64*spur*smooth(j,4,top)*(1-smooth(j,top,14));
  const i=station-14;
  if(i<=0)return rise;
  const crest=.5-.092*Math.cos(i*.195);
  const a=i/46,b=j/14;
  const ridge=smooth(a,0,.39)*(1-smooth(a,.53,1));
  const cross=smooth(b,0,crest)*(1-smooth(b,crest,1));
  // The path traverses the slope between bands 2 and 4. Grade this
  // strip lengthwise and give the bench a level landing at the crest.
  // Spread the approach over 22 stations. The first and last station
  // gain half a step so the walk eases off at both ends.
  const ascent=i===0 ? 0:i<22 ? (i-.5)/21:1;
  const path=Math.min(j,2)*1.04*ascent*(1-smooth(a,.53,1));
  const slope=cross*(3.95+.46*Math.sin(i*.22+.27*j));
  return rise+T.MathUtils.lerp(path,ridge*slope,smooth(j,4,7));
}));
// Equal sections in roadbed.connect split on the low-left to high-right
// diagonal. Walkers and tyres must follow those faces, including the ruts.
function face(left:ArrayLike<number>,right:ArrayLike<number>,u:number,b:number){
  const j=Math.min(left.length-2,Math.floor(b)),v=b-j;
  return u>=v ? (1-u)*left[j]+(u-v)*right[j]+v*right[j+1]:
    (1-v)*left[j]+(v-u)*left[j+1]+u*right[j+1];
}
function flowerRise(x:number,z:number){
  const a=(x-flowerWest)/pitch,b=(z-flowerFront)/flowerStep;
  const i=Math.min(banks.length-2,Math.floor(a));
  return face(banks[i],banks[i+1],a-i,b);
}
const startRow=Math.floor((yard.x+5-north)/pitch),endRow=Math.ceil((yard.x+30-north)/pitch);
const bankStart=yard.z-27,bankPitch=.5;
const sections=Array.from({length:41},(_,i)=>bankStart+i*bankPitch);
export const swales=[-18.46,-9.21];
const levels=Array.from({length:endRow-startRow+1},(_,i)=>{
  const u=north+(i+startRow)*pitch-yard.x;
  const extent=smooth(u,5,12)*(1-smooth(u,24,30));
  const crown=.143+.022*Math.cos(u*.45);
  return sections.map(z=>{
    const v=z-yard.z;
    const road=crown*(1-smooth(Math.abs(v+23),.14,3.71));
    const hollow=(centre:number,width:number)=>1-smooth(Math.abs(v-centre),.075,width);
    return extent*(road-.172*hollow(swales[0],1.43)-.112*hollow(swales[1],1.18));
  });
});

function yardRelief(x:number,z:number){
  const a=(x-north)/pitch-startRow,b=(z-bankStart)/bankPitch;
  if(a<=0 || a>=levels.length-1 || b<=0 || b>=sections.length-1)return 0;
  const i=Math.floor(a);
  return face(levels[i],levels[i+1],a-i,b);
}

// Interpolate the actual PlaneGeometry faces under tyres, roots and feet.
function sample(data:Float32Array,w:number,h:number,a:number,b:number){
  const i=Math.min(w-1,Math.floor(a)),j=Math.min(h-1,Math.floor(b)),n=j*(w+1)+i;
  const u=a-i,v=b-j,R=data[n+1],B=data[n+w+1];
  return u+v<=1 ? data[n]*(1-u-v)+R*u+B*v:
    data[n+w+2]*(u+v-1)+R*(1-v)+B*(1-u);
}

// Replace just the parcels behind the workshop. A low knoll rises in
// front of the tree line, then falls to a saddle. Return to the parent
// grid along all four boundaries and leave the building pads level.
const left=17,right=24,front=24,back=30,steps=6;
const across=(right-left)*steps,along=(back-front)*steps;
const knoll=new Float32Array((across+1)*(along+1));
for(let j=0;j<=along;j++)for(let i=0;i<=across;i++){
  const a=left+i/steps,b=front+j/steps;
  const x=north+a*dx-yard.x,z=harbor+b*dz-yard.z;
  const extent=smooth(x,-50,-28)*(1-smooth(x,21,46))*smooth(z,24,39)*(1-smooth(z,70,109));
  const crest=1.55+.65*Math.cos((x+21)/9)+.42*Math.sin(z/8+x/16);
  const dip=1.23*smooth(z,39,52)*(1-smooth(z,52,64));
  knoll[j*(across+1)+i]=sample(grid,cols,rows,a,b)+extent*(crest-dip+1.59*smooth(z,53,74));
}

// The valley grid used to carry the full height of the next farm pad
// into the bend, giving the road a 27% ramp and 11% of side slope.
// Fit the climb between the end of the apron and the house entrance.
const hill={lo:89,hi:106,first:15,last:27,sx:4,sz:2};
const runs=(hill.hi-hill.lo)*hill.sx,bands=(hill.last-hill.first)*hill.sz;
const incline=new Float32Array((runs+1)*(bands+1));
const summit=yards[3],toe=crossings[0].x+54,crest=summit.x-10;
function climb(x:number){
  // Parabolic transitions to a tangent with the same slope at both joins.
  const curve=32,length=crest-toe;
  const d=T.MathUtils.clamp(x-toe,0,length),near=Math.min(d,length-d);
  const travel=near<curve ? near*near/(2*curve):near-curve/2;
  const rise=summit.level*travel/(length-curve);
  return d<length/2 ? rise:summit.level-rise;
}
for(let j=0;j<=bands;j++)for(let i=0;i<=runs;i++){
  const u=hill.lo+i/hill.sx,v=hill.first+j/hill.sz;
  const x=north+u*dx,z=harbor+v*dz,d=z-roads[0](x);
  const original=sample(grid,cols,rows,u,v);
  const ties=smooth(i,0,4)*(1-smooth(i,runs-10,runs));
  const bank=d<0 ? 83-37*smooth(x,2474,2548):72;
  const cut=ties*(1-smooth(Math.abs(d),13,bank));
  // Drain across the lane. Ease back to level at the driveway.
  const fall=.018*d*smooth(x,toe,toe+33)*(1-smooth(x,crest-32,crest));
  incline[j*(runs+1)+i]=T.MathUtils.lerp(original,climb(x)-fall,cut);
}

export function fieldRise(x:number,z:number){
  if(x<=north || x>=south || z<=harbor || z>=west)return 0;
  if(x>flowerWest && x<flowerEast && z>flowerFront && z<flowerBack)return flowerRise(x,z);
  const a=(x-north)/dx,b=(z-harbor)/dz;
  if(a>=hill.lo && a<=hill.hi && b>=hill.first && b<=hill.last)
    return sample(incline,runs,bands,(a-hill.lo)*hill.sx,(b-hill.first)*hill.sz);
  if(a>=left && a<=right && b>=front && b<=back)
    return sample(knoll,across,along,(a-left)*steps,(b-front)*steps);
  const rise=sample(grid,cols,rows,a,b);
  return x>yard.x+2 && x<yard.x+33 ? rise+yardRelief(x,z):rise;
}

// Replace a moving band of cells, following the meanders. Keep the outer
// grid vertices and split only the bank toes and the waterline. Rows
// share their transverse edges, even where the ditch changes column.
export const waterline=8.6,bankLip=11.4,drawdown=1.38;
export function canalStation(z:number){
  const at=(z-harbor)/dz,j=Math.floor(at),a=harbor+j*dz;
  return T.MathUtils.lerp(channelX(a),channelX(a+dz),at-j);
}
export function bankRise(gap:number){
  return -drawdown*T.MathUtils.clamp((bankLip-Math.abs(gap))/(bankLip-waterline),0,1);
}
function canalTrench(land:T.BufferGeometry,cells:number[]){
  const position=Array.from(land.attributes.position.array),uv=Array.from(land.attributes.uv.array);
  const origin=(j:number)=>j*(cols+1);
  const survey=Array.from({length:rows+1},(_,j)=>{
    if(j<2 || j>rows-5)return;
    const z=harbor+j*dz,x=channelX(z);
    const lo=Math.floor((x-north-bankLip-.5)/dx),hi=Math.ceil((x-north+bankLip+.5)/dx);
    function cut(gap:number,y:number){
      const n=position.length/3,u=(x+gap-north)/width,v=j/rows;
      position.push((u-.5)*width,y,(v-.5)*depth);
      uv.push(u,1-v);
      return n;
    }
    const level=j===2 || j===rows-5 ? 0:-drawdown;
    return {lo,hi,points:[origin(j)+lo,cut(-bankLip,0),cut(-waterline,level),
      cut(waterline,level),cut(bankLip,0),origin(j)+hi]};
  });
  land.setAttribute("position",new T.Float32BufferAttribute(position,3));
  land.setAttribute("normal",new T.Float32BufferAttribute(new Float32Array(position.length),3));
  land.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  return (j:number)=>{
    const a=survey[j],b=survey[j+1];
    if(!a && !b)return;
    const lo=a && b ? Math.min(a.lo,b.lo):(a??b)!.lo;
    const hi=a && b ? Math.max(a.hi,b.hi):(a??b)!.hi;
    const above=origin(j),below=origin(j+1);
    if(a && b){
      for(let k=1;k<a.points.length;k++)cells.push(a.points[k-1],b.points[k-1],a.points[k],
        a.points[k],b.points[k-1],b.points[k]);
      for(let i=lo;i<a.lo;i++)cells.push(above+i,below+lo,above+i+1);
      for(let i=lo;i<b.lo;i++)cells.push(above+lo,below+i,below+i+1);
      for(let i=a.hi;i<hi;i++)cells.push(above+i,below+hi,above+i+1);
      for(let i=b.hi;i<hi;i++)cells.push(above+hi,below+i,below+i+1);
    }else{
      // Two flat fans close into the existing tide gate and settling pond.
      const line=(a??b)!.points;
      for(let k=1;k<line.length;k++){
        if(a)cells.push(line[k-1],below+lo,line[k]);
        else cells.push(above+hi,line[k-1],line[k]);
      }
      for(let i=lo;i<hi;i++){
        if(a)cells.push(above+hi,below+i,below+i+1);
        else cells.push(above+i,below+lo,above+i+1);
      }
    }
    return {lo,hi};
  };
}

// Stitch the new stations into the same indexed surface. Along each
// boundary split the neighbouring triangle, keeping its original plane.
function hillside(land:T.BufferGeometry,cells:number[]){
  const position=Array.from(land.attributes.position.array),uv=Array.from(land.attributes.uv.array);
  const {lo,hi,first,last,sx,sz}=hill;
  const index:number[]=[];
  for(let j=0;j<=bands;j++)for(let i=0;i<=runs;i++){
    const u=lo+i/sx,v=first+j/sz,y=incline[index.length];
    if(i%sx===0 && j%sz===0){
      const n=v*(cols+1)+u;
      position[3*n+1]=y;
      index.push(n);
    }else{
      index.push(position.length/3);
      position.push(u*dx-width/2,y,v*dz-depth/2);
      uv.push(u/cols,1-v/rows);
    }
    if(i && j){
      const a=index.length-1,b=a-runs-1;
      cells.push(index[b-1],index[a-1],index[b],index[b],index[a-1],index[a]);
    }
  }
  land.setAttribute("position",new T.Float32BufferAttribute(position,3));
  land.setAttribute("normal",new T.Float32BufferAttribute(new Float32Array(position.length),3));
  land.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  function fan(p:number,at:number,step:number,count:number){
    for(let k=0;k<count;k++,at+=step)cells.push(p,index[at],index[at+step]);
  }
  return (i:number,j:number,a:number)=>{
    const b=a+1,c=a+cols+1,d=c+1;
    if(i>=lo && i<hi){
      if(j>=first && j<last)return true;
      if(j===first-1){
        cells.push(a,c,b);fan(b,(i-lo)*sx,1,sx);return true;
      }
      if(j===last){
        fan(c,bands*(runs+1)+(i+1-lo)*sx,-1,sx);cells.push(b,c,d);return true;
      }
    }
    if(j>=first && j<last){
      if(i===lo-1){
        cells.push(a,c,b);fan(c,(j+1-first)*sz*(runs+1),-runs-1,sz);return true;
      }
      if(i===hi){
        fan(b,(j-first)*sz*(runs+1)+runs,runs+1,sz);cells.push(b,c,d);return true;
      }
    }
    return false;
  };
}

export function valleyFloor(){
  const land=new T.PlaneGeometry(width,depth,cols,rows).rotateX(-Math.PI/2);
  const position=land.attributes.position;
  for(let i=0;i<position.count;i++)position.setY(i,grid[i]);
  // Cut a strip out of the same soil mesh. Subdivide only the approach,
  // preserving the original grid along its four edges and a single depth
  // sample from the windscreen all the way up to final approach.
  const first=14,last=23,end=25;
  const cells:number[]=[];
  const channel=canalTrench(land,cells);
  const slope=hillside(land,cells);
  for(let j=0;j<rows;j++){
    const cut=channel(j);
    for(let i=0;i<cols;i++){
      if(cut && i>=cut.lo && i<cut.hi)continue;
      if(i<end && j>=first && j<last)continue;
      if(i>=left && i<right && j>=front && j<back)continue;
      const n=j*(cols+1)+i;
      if(i>=hill.lo-1 && i<=hill.hi && slope(i,j,n))continue;
      cells.push(n,n+cols+1,n+1,n+1,n+cols+1,n+cols+2);
    }
  }
  land.setIndex(cells);
  land.computeVertexNormals();
  const lane=roadbed(north,north+end*dx,harbor+first*dz,harbor+last*dz,end*8);
  const field=new T.PlaneGeometry(1,1,across,along).rotateX(-Math.PI/2);
  for(let j=0;j<=along;j++)for(let i=0;i<=across;i++){
    const p=j*(across+1)+i,u=(left+i/steps)/cols,v=(front+j/steps)/rows;
    field.attributes.position.setXYZ(p,(u-.5)*width,knoll[p],(v-.5)*depth);
    field.attributes.uv.setXY(p,u,1-v);
  }
  field.computeVertexNormals();
  return mergeGeometries([land,lane,field,roadbed(...orchardGate,10)]);
}

// Measured from the finished field grade. The base grass is recessed
// 90 mm. A 4 percent crown drains both lanes into grass-lined swales.
// The through road keeps its crown. At each turn the shoulder opens
// into a level throat before the side road develops its own crossfall.
const throats=[fork,yards[0].x,flowerGate];
function bed(x:number,lateral:number){
  const d=Math.abs(lateral);
  const outer=1-smooth(x,1177,1204);
  const paved=1-smooth(x,gravelStart,gravelStart+8);
  const grade=.138-.04*d;
  const gravel=grade*(1-smooth(d,3.25,4.65))-.09*smooth(d,3.25,4.65);
  const apron=.09*(1-smooth(d,3.7,4.65));
  const lift=outer*(apron*paved+(gravel+.09)*(1-paved));
  if(lateral<=3.25 || lateral>=57)return lift;
  if(Math.abs(x-flowerGate)<10 && lateral<15){
    const gap=Math.abs(x-flowerGate),r=2.77+Math.max(0,8-lateral)**2/6.5;
    return T.MathUtils.lerp(lift,.09,smooth(lateral,3.25,4.65)*
      (1-smooth(gap,r,r+1.26))*(1-smooth(lateral,9,15)));
  }
  const offset=Math.min(Math.abs(x-fork),Math.abs(x-yards[0].x));
  if(offset>=10)return lift;
  const width=3.25+Math.max(0,10-lateral)**2/13.5;
  const throat=smooth(lateral,3.25,4.65)*(1-smooth(offset,width,width+1.37));
  const crown=Math.max(0,.13-.04*offset)*smooth(lateral,4.65,34);
  return T.MathUtils.lerp(lift,.09+crown,throat*(1-smooth(lateral,40,57)));
}

// The gravel used to disappear into the recessed field halfway to the
// packing house. Finish the drive on the terrain itself. Keep the parent
// grid at its edges and add stations under the two worn wheel paths.
const driveEdge=4.65;
const driveX=[yard.x];
for(const d of [.28,.59,.93,1.26,1.65,2.72,3.25,4.03,driveEdge])driveX.push(yard.x-d,yard.x+d);
for(let i=Math.ceil((yard.x-driveEdge-north)/pitch);north+i*pitch<yard.x+driveEdge;i++)
  driveX.push(north+i*pitch);
driveX.sort((a,b)=>a-b);
const driveZ=Array.from({length:1+Math.round(bankStart-orchardEntry.z)},(_,i)=>orchardEntry.z+i);
const driveGrade=driveX.map(x=>Float32Array.from(driveZ,z=>{
  const u=x-yard.x,v=z-yard.z,d=Math.abs(u);
  const rise=.454*smooth(v,-96,-78)*(1-smooth(v,-78,-57));
  const dip=.106*smooth(v,-57,-48)*(1-smooth(v,-48,-34));
  // Follow the wandering prints in farmSoil. Drain the road both ways
  // into a shallow channel beyond the 6.5 m travelled width.
  const drift=.147*Math.sin(v*.32)+.23*Math.sin(v*.134+1.1);
  const rut=.022*(1-smooth(Math.abs(Math.abs(u+drift)-.93),.068,.412));
  const crown=.13-.04*d-rut;
  const camber=(crown+rise-dip)*(1-smooth(v,-39,-27));
  const bank=1-smooth(d,3.25,driveEdge);
  const ditch=.075*(1-smooth(Math.abs(d-4.03),0,.62))*smooth(v,-95,-89)*(1-smooth(v,-36,-28));
  const finished=.09*bank+camber*(1-smooth(d,2.72,driveEdge))-ditch;
  const mouth=bed(x,z-orchardLane(x));
  return fieldRise(x,z)-.09+T.MathUtils.lerp(mouth,finished,smooth(v,-98,-91));
}));

// Actual surface in world metres, including the low grass at the lip.
export function driveSurface(x:number,z:number){
  if(x<yard.x-driveEdge || x>yard.x+driveEdge || z<orchardEntry.z || z>bankStart)
    return fieldRise(x,z)-.09;
  let i=0;
  while(i<driveX.length-2 && driveX[i+1]<x)i++;
  return face(driveGrade[i],driveGrade[i+1],(x-driveX[i])/(driveX[i+1]-driveX[i]),z-orchardEntry.z);
}

// Carry the finished grade through the bend to the chalk bay. Retain
// both drainage swales and feather to grass before the visitor map.
function courtLift(x:number,z:number){
  const u=x-yard.x,v=z-yard.z;
  const drive=1-smooth(Math.abs(u),3.25,driveEdge);
  // An 11 m radius turn into the bay. Finish the inside wheel's swept
  // path before the first drain plants, which start at 10.84 m.
  const radius=Math.hypot(u-11,v+16);
  const bend=smooth(u,0,3)*(1-smooth(u,7.5,9.55))*smooth(v,-16,-13)*smooth(radius,7,8.42);
  const parking=smooth(u,0,3)*(1-smooth(u,25,30))*smooth(v,-7.5,-7.22);
  return .09*Math.max(drive,bend,parking)*(1-smooth(v,-3.2,-1.9));
}

function roadbed(start:number,end:number,lo:number,hi:number,steps:number){
  const offsets=[-8,-6.5,-4.65,-3.25,-1.65,0,1.65,3.25,4.65,6.5,8];
  const vertices:number[]=[],uv:number[]=[],cells:number[]=[];
  let previous:number[]=[];
  let east=0,west=0;
  const gate=start===orchardGate[0];
  const begin=gate ? gravelStart:start;
  const edge=gate ? orchardApron.slice(1,-1):[];
  const stations=edge.concat(Array.from({length:steps+1},(_,i)=>({x:begin+(end-begin)*i/steps,r:0}))
    .filter(p=>gate || Math.abs(p.x-yard.x)>driveEdge));
  if(!gate){
    for(const x of driveX)stations.push({x,r:0});
    for(const x of throats)for(const d of offsets){
      if(stations.every(p=>Math.abs(p.x-x-d)>.12))stations.push({x:x+d,r:0});
    }
    stations.sort((a,b)=>a.x-b.x);
  }
  for(const [i,{x,r}] of stations.entries()){
    const center=orchardLane(x),lip=gate && x===gravelStart;
    // The two shoulders stop at the asphalt. At the transverse joint,
    // join both shoulders to the same section as the gravel centre.
    const section=r ? [-r-1,-r,r,r+1]:lip ? [...offsets,-3.7,3.7]:offsets;
    let zs=[lo,hi,...section.map(d=>center+d)];
    const inYard=!gate && x>=north+startRow*pitch-.001 && x<=north+endRow*pitch+.001;
    if(inYard)zs.push(...sections);
    const flowers=!gate && x>flowerWest-.001 && x<flowerEast+.001;
    if(flowers)for(let j=0;j<14;j++)zs.push(flowerFront+j*flowerStep);
    if(!gate && throats.some(t=>Math.abs(t-x)<12)){
      for(const d of [10,16,23,30,34,40,48,53,57])zs.push(center+d);
    }
    // Keep the field samples beyond both ditches, including every
    // original vertex at the far end of the cut.
    for(let z=lo+dz;z<hi-.01;z+=dz){
      if(flowers && z>=flowerFront)continue;
      if(inYard && z>=bankStart && z<=sections[sections.length-1])continue;
      if(i===stations.length-1 || Math.abs(z-center)>9 && zs.every(v=>Math.abs(z-v)>.05))zs.push(z);
    }
    const column=driveX.indexOf(x);
    if(column!==-1){
      zs=zs.filter(z=>z<orchardEntry.z || z>bankStart);
      zs.push(...driveZ);
    }
    if(column!==-1 || inYard)zs.push(yard.z-7.22,yard.z-3.2,yard.z-1.9);
    zs.sort((a,b)=>a-b);
    const current=zs.map(z=>{
      const lift=r ? (Math.abs(z-center)<r+.001 ? .09:0):bed(x,z-center);
      const drive=column!==-1 && z>=orchardEntry.z && z<=bankStart;
      const court=(column!==-1 || inYard) && z>bankStart ? courtLift(x,z):0;
      const y=drive ? driveGrade[column][z-orchardEntry.z]+.09:fieldRise(x,z)+lift+court;
      vertices.push(x-north-width/2,y,z-harbor-depth/2);
      uv.push((x-north)/width,1-(z-harbor)/depth);
      return vertices.length/3-1;
    });
    // Advance whichever edge has the next vertex towards the west.
    function connect(a:number,b:number,lastA:number,lastB:number){
      while(a<lastA || b<lastB){
        const left=previous[a],right=current[b];
        if(b===lastB || a<lastA && vertices[(left+1)*3+2]<zs[b+1]-harbor-depth/2)
          cells.push(left,previous[++a],right);
        else cells.push(left,current[++b],right);
      }
    }
    if(r || lip){
      // The outer survey grid need not have equal counts on both sides.
      const left=zs.indexOf(center-(r||3.7)),right=zs.indexOf(center+(r||3.7));
      if(i){
        connect(0,0,east,left);
        connect(west,right,previous.length-1,current.length-1);
      }
      east=left;west=right;
    }else if(i)connect(0,0,previous.length-1,current.length-1);
    previous=current;
  }
  const lane=new T.BufferGeometry();
  lane.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  lane.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  lane.setIndex(cells);
  lane.computeVertexNormals();
  return lane;
}

// Ease the last stretch of Orchard Walk into the tangent of the
// valley road. A short cross-fade produced a second bend at the fork.
export function orchardLane(x:number){
  return x<fork ? footway(x):roads[0](x);
}
// The same tractor lane crosses Orchard Walk between the 30 inch
// sunflower beds and the mown slope. Keep the turnout and seat in metres.
export const rowPitch=.762;
export const verge={x:yards[0].x+15,z:orchardEntry.z-2.58,setback:8.35,rows:26,skip:6};
export const headlandTrack=verge.x+(verge.rows+(verge.skip-1)/2)*rowPitch;
const turnRadius=9.15;
export const hayTurn={x:headlandTrack,z:orchardLane(headlandTrack),
  radius:turnRadius,split:36,shift:9.4,top:turnRadius*Math.sqrt(3)};
export const hayIsland={x:hayTurn.x+hayTurn.shift,z:hayTurn.z-hayTurn.split-hayTurn.top};
export const oakBench={x:hayIsland.x-.54,z:hayIsland.z+2.64};
export const nearHayTurn=(x:number,z:number)=>Math.abs(x-hayIsland.x)<22 &&
  z<hayTurn.z+4 && z>hayIsland.z-16;
// The berry rows follow the grade and plan of Orchard Walk. Plant
// every four feet along the bed and leave ten feet between the rows.
export const berryPlot=(()=>{
  const start=1228.5,spacing=1.2192,across=3.048,first=4.5*across,rows=18,plants=54;
  const end=start+spacing*(plants-1),last=first+across*(rows-1);
  return {start,end,first,last,rows,plants,spacing,across};
})();
// The pull-off flares into Orchard Walk at either end.
export const berryBay={x:berryPlot.start-2.5,flat:8,taper:18,extra:5.97};
export function berryBayEdge(x:number){
  const {x:center,flat,taper,extra}=berryBay;
  return 3+extra*(1-smooth(Math.abs(x-center),flat,taper));
}
export const visitorBay={name:"Orchard Farm",x:yards[0].x+20,z:yards[0].z-5,
  heading:Math.PI,height:yards[0].level};
// The box of flowers sits outside the chalk and the turning envelope.
export const visitorMap={x:visitorBay.x-3.56,z:visitorBay.z+3.05,level:visitorBay.height,post:1.18};
export function visitorLens(p:{x:number;z:number;heading:number},aspect:number,reading=0){
  const dx=p.x-visitorMap.x,dz=p.z-visitorMap.z;
  if(Math.abs(dx)>=4 || Math.abs(dz)>=1.7)return 72;
  const look=smooth(Math.cos(p.heading)*Math.sign(dx),.61,.96);
  const weight=look*(1-smooth(Math.abs(dz),.2,1.7))*(1-smooth(Math.abs(dx),2.6,4));
  const depth=Math.max(1.18,Math.abs(dx)-.1);
  const wide=2*Math.atan(1.43/(aspect*depth))*180/Math.PI;
  const passing=aspect>=1.2 ? 72:Math.max(72,wide);
  // Let the board fill at most 56% of the height when stopped. Keep
  // room for the walking controls and both edges on portrait screens.
  const close=2*Math.atan(Math.max(.97,1.34/aspect)/depth)*180/Math.PI;
  const fov=T.MathUtils.lerp(passing,Math.max(53,close),dx>0 ? reading:0);
  return 72+weight*T.MathUtils.clamp(fov-72,-19,51);
}
export const onFarmland=(x:number,z:number)=>x>gravelStart && x<south && z>harbor && z<west && (x>=north || Math.abs(z+1150)<10);

// Use paved tyre grip and rolling sound on the sealed through road and
// over the short paved approaches on the two gravel routes.
export function onGravel(x:number,z:number){
  if(!onFarmland(x,z))return false;
  if(x>=fork && Math.abs(z-roads[1](x))<5.5)return false;
  for(const d of crossings){
    const u=x-d.x,v=z-d.z;
    if(Math.abs(u*d.cs+v*d.sn)<56.5 && Math.abs(v*d.cs-u*d.sn)<bridge.shoulder)return false;
  }
  return true;
}

// A gravel path from the last Port Alder sidewalk joins the first lane.
export function footway(x:number){
  const t=Math.max(0,Math.min(1,1+(x-fork)/approachRun));
  return -1150+(roads[0](fork)+1150)*smooth(x,775,fork)+forkSlope*Math.min(x-fork,0)*t*t;
}
// Survey lines shared by the ground and the in-car map. Local +Z in
// the turning loop points away from the public road on either bank.
type XZ=[number,number];
export const farmLoop:XZ[]=[[0,-58],[0,-16],[0,-5],[10,-5],[22,-5],[26,-5],
  [31,-10],[31,-14],[31,-18],[26,-23],[22,-23],[10,-23],[0,-23],[0,-33],[0,-53]];
// The outbound track passes the parked flatbed on the lawn side.
// Its return passes between the wagon and the shorter fence wing.
export const serviceLoop:XZ[]=[[0,-59],[0,-29],[-.72,-12],[-.72,8.6],[-.72,12],[2.35,14],[6.95,14],[10,11.1],[10,6],[10,-12],[8,-18],[0,-29]];
// The opening, timber piers, lights and their spill share the house frame.
export const frontPier={offset:1.6,z:-12.1,glass:1.585,top:1.893};
// Local to the house, separate from the roadside box at the lane entrance.
export const gardenBox={x:-2.02,z:-12.666,hinge:1.066,depth:.31,radius:.19,rise:.207};
export const frontFence=(side:number)=>{
  const bays=side<0 ? 3:5;
  return {bays,length:bays*2.85,mid:side*(frontPier.offset+bays*1.425),tree:side<0 ? -9.43:11.5};
};
export const yardSpurs:XZ[][]=[[[-42,-9],[1,-9]],[[0,16],[-25,16]],[[4,-13],[25,-13],[41,-17]]];
export const canal=Array.from({length:161},(_,i):XZ=>{
  const z=harbor+(depth-70)*i/160;
  return [channelX(z),z];
});
export const crossLanes=[fork,3400].map((x):XZ[]=>[[x,roads[0](x)],[x,roads[2](x)]]);
export const fieldLanes=roads.map((road,i)=>{
  const end=i===1 ? south:3400;
  return Array.from({length:111},(_,j):XZ=>{
    const x=995+(end-995)*j/110;
    return [x,road(x)];
  });
});
export const homesteads=yards.filter(y=>y.kind==="house").map(y=>({
  x:y.x+23,z:y.z+14*Math.sign(y.d),side:Math.sign(y.d),level:y.level,
}));
export type Homestead=typeof homesteads[number];
export const waterButt={x:-3.2,z:10.44};
export const downstairs=.64,upstairs=3.48;
// Four equal rises from the path to the veranda. Measure the three
// exposed treads outwards from the leading edge of the deck.
export const porchSteps={edge:7.27,run:.33,rise:downstairs/4,half:1.21,count:3};
export const flight={x:1.42,width:1.42,start:-2.12,tread:.285,steps:17};
export const riser=(upstairs-downstairs)/flight.steps;
export const landing=flight.start+(flight.steps-1)*flight.tread;

export function inFarmhouse(x:number,z:number){
  if(x<780)return false;
  return homesteads.some(h=>{
    const u=x-h.x,v=(z-h.z)*h.side;
    return Math.abs(u)<7.25 && Math.abs(v)<4.8 ||
      u> -6.9 && u<.5 && v>=4.8 && v<9.8;
  });
}

// Car tyres and walking share bridges and the water boundary. Keep
// stairs and interior floors out of the suspension sampler.
export function farmRoad(x:number,z:number,clearance=.3){
  if(x<749 || x>south-6 || z<harbor+6 || z>west-6)return;
  if(x<north && (z<orchardGate[2] || z>orchardGate[3]))return;
  if(x<1204){
    if(z>=orchardEntry.z && z<=bankStart && Math.abs(x-yard.x)<driveEdge){
      const grass=smooth(Math.abs(x-yard.x),3.25,driveEdge);
      return driveSurface(x,z)+.09*grass;
    }
    return fieldRise(x,z)+Math.max(0,bed(x,z-orchardLane(x))-.09);
  }
  for(const d of crossings){
    const dx=x-d.x,dz=z-d.z;
    const along=Math.abs(dx*d.cs+dz*d.sn),across=Math.abs(dz*d.cs-dx*d.sn);
    if(along<bridge.span+bridge.run && across<7){
      const edge=bridgeEdge(along);
      if(along<=bridge.wing+clearance && across>edge-clearance && across<edge+.67+clearance)return;
      if(across<=bridge.shoulder)return bridgeRise(along);
      if(along>=bridge.span)return bridgeRise(along)*Math.max(0,1-(across-bridge.shoulder)/2);
    }
  }
  if(Math.abs(x-canalStation(z))<bankLip ||
    z>670 && x>channelX(700)-28 && x<channelX(700)+149 && z<745)return;
  return fieldRise(x,z);
}

// Deck and steps are measured in the same local frame as the porch model.
export function farmFloor(x:number,z:number,current=0){
  const road=farmRoad(x,z);
  if(road===undefined)return;
  for(const h of homesteads){
    const u=x-h.x,a=Math.abs(u),out=(h.z-z)*h.side;
    if(a<7.25 && Math.abs(out)<4.8){
      if(Math.abs(u-flight.x)<=flight.width/2 && -out>=flight.start && -out<landing){
        const step=1+Math.floor((-out-flight.start)/flight.tread);
        return h.level+downstairs+step*riser;
      }
      // A landing can be directly over a ground-floor passage.
      return h.level+(current-h.level>upstairs-.42 ? upstairs:downstairs);
    }
    if(u> -6.9 && u<.5 && out<=-4.8 && out> -9.8)return h.level+downstairs;
    if(a<=6.87 && out>=4.8 && out<=porchSteps.edge)return h.level+downstairs;
    if(a<=porchSteps.half && out>porchSteps.edge){
      const stair=Math.floor((out-porchSteps.edge)/porchSteps.run);
      if(stair<porchSteps.count)return h.level+downstairs-(stair+1)*porchSteps.rise;
    }
  }
  return road;
}

export const growers=yards.filter(lot=>lot.kind==="grower");
export const tunnelRows=[-4.56,-3,-1.44,1.44,3,4.56];
export const tunnelCentres=[10,23,36,49];
export function farmHint(x:number,z:number,height=0){
  if(x<749 || x>south || z<harbor || z>west)return;
  for(const [i,d] of crossings.entries()){
    const dx=x-d.x,dz=z-d.z;
    if(Math.abs(dx*d.cs+dz*d.sn)<bridge.wing && Math.abs(dz*d.cs-dx*d.sn)<4.7)
      return "Alder Canal · "+["Orchard","Valley","Meadow"][i]+" Bridge";
  }
  for(const g of growers){
    const u=x-g.x,v=(z-g.z)*Math.sign(g.d);
    if(u< -54 || u>66 || v< -Math.abs(g.d)-3 || v>49)continue;
    if(Math.abs(v)<=30.5){
      const i=tunnelCentres.findIndex(a=>Math.abs(a-u)<=5.6);
      if(i>=0)return "Vine tomatoes · House 0"+(i+1);
    }
    if(v>=-50 || Math.abs(u)<7)return "Alder Valley · Greenhouses";
  }
  if(inPackingHouse(x,z))return "Orchard Farm · Packing house";
  if(inWorkshop(x,z))return "Orchard Farm · Workshop";
  if(Math.abs(x-visitorMap.x)<3.1 && Math.abs(z-visitorMap.z)<1.7)
    return x<visitorMap.x ? "Orchard Farm · Parking":"Orchard Farm · Map";
  if(inHayMeadow(x,z))return "Orchard Farm · Hay meadow";
  if(x<trailhead.x && Math.abs(z-trailhead.z)<trailhead.opening)return "Meadow Trail";
  if(x>=trailhead.x && x<=814 && z>footway(x)+11 && z< -1092)
    return "Orchard Farm · Meadow Trail";
  if(x>814 && x<974 && z>footway(x)+6 && z< -1049)
    return Math.hypot(x-916,z+1092)<4 ? "Lavender Hill · Flower stand":"Orchard Farm · Lavender Hill";
  if(x>=pasture.start && x<=pasture.end){
    const d=z-orchardLane(x);
    if(d>=5 && d<pasture.back+1)return Math.abs(x-pasture.tank)<3 && d<14 ?
      "Dairy pasture · Water trough":"Orchard Farm · Dairy pasture";
  }
  if(x>berryBay.x-berryBay.taper && x<berryPlot.end+3){
    const distance=orchardLane(x)-z;
    if(distance>3.6 && distance<berryBayEdge(x)+.4)return "Blueberries · Parking";
    if(x>berryPlot.start-5 && distance>berryPlot.first-2 && distance<berryPlot.last+2)
      return "Orchard Farm · Blueberries";
  }
  if(nearHayTurn(x,z)){
    const distance=Math.round(Math.hypot(x-oakBench.x,z-oakBench.z));
    return distance<5 ? "Orchard Farm · Hay ridge":"Oak bench · "+distance+" m";
  }
  if(Math.hypot(x-workshop.x-10,z-workshop.z)<12)return "Workshop · Roll-up door";
  const well=Math.hypot(x-windmill.x+windmill.span,z-windmill.z-windmill.span);
  if(well<14)return well<2.14 ? "Orchard Farm · Wind pump":"Mill brake · "+Math.round(well)+" m";
  if(Math.abs(z-overlook.z)<6 && x>ridge.x && x<overlook.x+5){
    const metres=Math.round(Math.hypot(x-overlook.x,z-overlook.z));
    return metres<5 ? "Orchard Farm · Wheat ridge":"Ridge bench · "+metres+" m";
  }
  if(x<north && Math.abs(z+1150)>10)return;
  const nearest=homesteads.reduce((a,b)=>
    Math.hypot(a.x-x,a.z-z)<Math.hypot(b.x-x,b.z-z) ? a:b);
  const behind=(z-nearest.z)*nearest.side;
  if(behind>10 && Math.hypot(x-nearest.x-waterButt.x,behind-waterButt.z)<4.6)
    return "Kitchen garden · Rain barrel";
  if(inFarmhouse(x,z)){
    const u=x-nearest.x,v=(z-nearest.z)*nearest.side;
    if(v>4.8)return "Farmhouse · Kitchen";
    if(Math.abs(u-flight.x)<flight.width/2 && v>=flight.start && v<landing)return "Farmhouse · Stairs";
    if(height-nearest.level>=upstairs-.15)return "Farmhouse · Upstairs";
    return u< -1.32 ? "Farmhouse · Dining":u>2.2 ? "Farmhouse · Parlor":"Farmhouse · Hall";
  }
  const distance=Math.round(Math.hypot(nearest.x-x,nearest.z-z-nearest.side*7));
  if(distance<13)return "South Inlet · Farmhouse";
  return "Farmhouse · "+distance+" m";
}
