import {bladeUV,stemUV} from "./vineLeaves";
import * as T from "three";
import type {Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {cityView} from "../visibility";
import {instances,model} from "../harbor/model";
import {grapes} from "../retail/grapes";
import {fruitingWire,lastVine,plot,rowStations,hillsidePoint} from "./vineyardLayout";

// Attach the canes to the fruiting wire and train them up the trellis.
// The underside of each folded blade stays visible from the next row.
const rootX=.17,rootY=.056;
function shoot(){
  type V=[number,number,number];
  const m=model(),uv:number[]=[];
  function stems(){
    while(uv.length<m.vertices*2)uv.push(...stemUV);
  }
  const wire:V=[-rootX,rootY,0],fork:V=[-.06,.103,.01];
  m.span("#674326",wire,fork,.016);
  m.span("#837435",fork,[-.038,.087,0],.007);
  const rim=[[0,0],[.5,0],[1,0],[1,.5],[1,1],[.5,1],[0,1],[0,.5]];
  for(let j=0;j<4;j++){
    const along=(j-1.5)*.41;
    let node:V=[-.147,.085+.021*Math.sin(j*5),along];
    m.span("#6f4429",wire,node,.012);
    for(let k=0;k<4;k++){
      const i=j*4+k;
      const v=along+.036*Math.sin(5.42*i),h=.214+.21*k+.083*Math.sin(i*2.28);
      const elbow:V=[-.056+.10*h,h-.071,v];
      m.span(k===0 ? "#714824":"#87923f",node,elbow,k===0 ? .009:.006);
      node=elbow;
      const u=.099+.061*Math.sin(2.6*i),w=.216+.044*Math.sin(i*1.526);
      const rotate=1.16*Math.sin(i*2.32),c=Math.cos(rotate),s=Math.sin(rotate);
      const lean=.26*Math.cos(i*1.892);
      function blade(x:number,y:number):V{
        const a=x-.5,b=y-31/128;
        const fold=.49*Math.abs(a)+lean*a+.39*b-.15*b*b;
        return [u+w*fold,h+w*(s*a-c*b),v+w*(c*a+s*b)];
      }
      m.span("#9c983e",elbow,blade(.5,31/128),.0045);
      stems();
      const tile=2+(i*5+j)%6;
      const colour=i%3===0 ? "#eff4cf":"#ffffed";
      for(let t=0;t<rim.length;t++){
        const [a,b]=rim[t],[x,y]=rim[(t+1)%rim.length];
        m.faces(colour,[blade(.5,.5),blade(a,b),blade(x,y)]);
        uv.push(...bladeUV(tile,.5,.5),...bladeUV(tile,a,b),...bladeUV(tile,x,y));
      }
    }
  }
  return m.finish().setAttribute("uv",new T.Float32BufferAttribute(uv,2));
}

export function grapeHarvest(area:T.Group,queue:(()=>void)[],view?:ReturnType<typeof cityView>,canopy?:T.Texture){
  const colours=new Map<T.Matrix4,T.Color>();
  const hues=["#ddcdff","#ffe1d3","#ffd2e9","#dde8ff","#fff5ef"];
  const rows=rowStations.map((x,r)=>{
    const crop=[];
    for(let i=0;i<plot.sections*8;i++){
      const side=i%2 ? -1:1;
      // Sample the taut line between the same half-span posts as
      // trellis(), including at changes of grade. The root stays on
      // that line as the two sides alternate and the plant size varies.
      const half=plot.span/2,d=(i+1)*plot.span/8+(side<0 ? -.35:0);
      const section=plot.front+half*Math.floor(d/half);
      const lo=hillsidePoint(x,section),hi=hillsidePoint(x,section+half);
      const f=(plot.front+d-section)/half,z=lo.z+f*half;
      const wire=lo.y+f*(hi.y-lo.y)+fruitingWire;
      const size=.93+.12*Math.cos(i*5+r);
      const tint=hues[(i+r)%hues.length];
      const a=x+side*rootX*size,y=wire-rootY*size;
      const m=new T.Matrix4().makeScale(size*side,size,size*side).setPosition(a,y,z);
      colours.set(m,new T.Color(tint));
      crop.push({x:a,z,y,side,size,tint,m,picked:false});
    }
    return {x,r,crop};
  });
  const finish=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const fruit=instances(area,grapes(),colours.size,finish);
  fruit.name="Alder Ridge / ripe bunches";
  const blades=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:canopy??null,alphaTest:.4});
  const leaves=instances(area,shoot(),colours.size,blades);
  leaves.name="Alder Ridge / fruiting shoots";
  if(view){
    const bunch=view.batch(fruit,colours),foliage=view.batch(leaves);
    const p=new T.Vector3(),inRow=(eye:T.Vector3)=>Math.abs(p.x-eye.x)<10;
    const nearby=(eye:T.Vector3)=>p.distanceToSquared(eye)<7**2;
    queue.push(()=>{
      bunch.candidates.length=foliage.candidates.length=0;
      for(const row of rows){
        p.x=row.x;
        if(!view.fromCamera(inRow))continue;
        for(const f of row.crop){
          p.copy(f);
          if(!view.fromCamera(nearby))continue;
          foliage.candidates.push(f.m);
          if(!f.picked)bunch.candidates.push(f.m);
        }
      }
      bunch.draw(true);
      foliage.draw(true);
    });
  }
  function refresh(){
    if(view)return;
    fruit.count=leaves.count=0;
    for(const row of rows)for(const f of row.crop){
      leaves.setMatrixAt(leaves.count++,f.m);
      if(f.picked)continue;
      fruit.setColorAt(fruit.count,colours.get(f.m)!);
      fruit.setMatrixAt(fruit.count++,f.m);
    }
    fruit.instanceColor!.needsUpdate=fruit.instanceMatrix.needsUpdate=leaves.instanceMatrix.needsUpdate=true;
  }
  refresh();
  return (walker?:Pose):Encounter|undefined=>{
    if(!walker || walker.x<plot.start-2 || walker.x>lastVine+2)return;
    const {x,z,height,heading}=walker,fx=-Math.cos(heading),fz=-Math.sin(heading);
    let best=Infinity,match:typeof rows[number]["crop"][number]|undefined,number=0;
    for(const row of rows){
      if(Math.abs(x-row.x)>2)continue;
      for(const f of row.crop){
        if(f.picked || (x-row.x)*f.side<=0 || Math.abs(f.y-height-.72)>.55)continue;
        const dx=f.x-x,dz=f.z-z,d=dx*dx+dz*dz;
        if(d>1.72**2 || fx*dx+fz*dz<.47*Math.sqrt(d))continue;
        const score=(dx*fz-dz*fx)**2+.13*d;
        if(score<best){best=score;match=f;number=row.r+1;}
      }
    }
    if(!match)return;
    const f=match,name="Alder Ridge";
    return {x:f.x,z:f.z,name,line:"Row "+number+" · Table grapes",
      action:"Pick grapes",reply:"Grapes in your basket.",
      fruit:{item:["Table grapes","#412452","#744783","grapes",0],market:name,picked:{size:f.size,tint:f.tint}},
      pick(){
        if(f.picked)return false;
        f.picked=true;
        refresh();
        return true;
      }};
  };
}
