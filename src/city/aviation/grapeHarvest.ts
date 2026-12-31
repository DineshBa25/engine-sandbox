import * as T from "three";
import type {Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {cityView} from "../visibility";
import {instances,model} from "../harbor/model";
import {grapes} from "../retail/grapes";
import {lastVine,plot,rowStations,hillsidePoint} from "./vineyardLayout";

// Give the fruiting spur a crown of folded, lobed leaves that projects
// into the aisle. It stays on the cane when the bunch is taken.
function shoot(){
  const m=model();
  type V=[number,number,number];
  const outline=[[0,0],[-.76,-.28],[-.5,-.44],[-.8,-1],[-.25,-.84],[0,-1.38],
    [.27,-.82],[.78,-.98],[.52,-.45],[.74,-.33]];
  m.span("#694626",[-.052,.126,-.025],[-.06,.046,.02],.014);
  m.span("#756032",[-.06,.05,.02],[-.025,.096,0],.009);
  for(let i=0;i<16;i++){
    const h=i*.046+.165,u=.043+.068*Math.sin(2.6*i),v=.71*Math.cos(3.8*i);
    const r=.119+.034*Math.sin(3.9*i),tilt=.7*Math.cos(i*1.4);
    const stem:V=[u,h,v];
    m.span("#8e9540",[-.067+.14*h,h-.086,v*.85],stem,.005);
    const centre:V=[u+.056,h-r*.52,v+.36*tilt*r];
    const leaf:V[]=outline.map(([z,y])=>[u+r*(.45*Math.abs(z)-.46*y),
      h+r*(y+tilt*z),v+r*(z-y*tilt)]);
    for(let k=0;k<leaf.length;k++){
      m.faces((k<5)===(i%2===1) ? "#95b43d":"#608337",[centre,leaf[k],leaf[(k+1)%leaf.length]]);
    }
    m.span("#a8b955",stem,centre,.0026);
    m.span("#b5bf62",centre,leaf[5],.0021);
  }
  return m.finish();
}

export function grapeHarvest(area:T.Group,queue:(()=>void)[],view?:ReturnType<typeof cityView>){
  const colours=new Map<T.Matrix4,T.Color>();
  const hues=["#ddcdff","#ffe1d3","#ffd2e9","#dde8ff","#fff5ef"];
  const rows=rowStations.map((x,r)=>{
    const crop=[];
    for(let i=0;i<plot.sections*8;i++){
      const side=i%2 ? -1:1;
      const p=hillsidePoint(x,plot.front+(i+1)*plot.span/8+(side<0 ? -.35:0));
      const size=.93+.12*Math.cos(i*5+r);
      const tint=hues[(i+r)%hues.length];
      const a=x+side*.173,y=p.y+.748+.045*Math.sin(i*1.8+r);
      const m=new T.Matrix4().makeScale(size*side,size,size*side).setPosition(a,y,p.z);
      colours.set(m,new T.Color(tint));
      crop.push({x:a,z:p.z,y,side,size,tint,m,picked:false});
    }
    return {x,r,crop};
  });
  const finish=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const fruit=instances(area,grapes(),colours.size,finish);
  fruit.name="Alder Ridge / ripe bunches";
  const leaves=instances(area,shoot(),colours.size,finish);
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
