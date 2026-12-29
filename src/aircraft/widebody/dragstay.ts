import * as T from "three";
import {model} from "../../city/harbor/model";
import {axis,finish,shadow,silver,steel} from "../jet/shape";
import {bodyGear,bodyJournal,mainTrunnion,trucks} from "./dimensions";

// AC A380 §2-9-0, BLG general arrangement. Estimate the pin stations
// relative to the trunnion. The two halves line up at full extension.
const wallX=1.02,wallY=.13,footX=.12,footY=-.65;
const length=.5*Math.hypot(wallX-footX,wallY-footY);

export function bodyStay(fold:number){
  const angle=fold*Math.PI/2,c=Math.cos(angle),s=Math.sin(angle);
  const x=footX*c-footY*s,y=footX*s+footY*c;
  const dx=wallX-x,dy=wallY-y,d2=dx*dx+dy*dy;
  // Intersect two circles. Use the lower intersection on both travel
  // directions, including a reversal just short of the straight stop.
  const h=fold ? Math.sqrt(Math.max(0,length*length/d2-.25)):0;
  const kneeX=x+.5*dx+h*dy,kneeY=y+.5*dy-h*dx;
  return {x,y,kneeX,kneeY,wallX,wallY};
}

// One batch for both wells. Two parallel cheeks straddle the folded
// cylinder. Only the knee pins and the two rigid links need to move.
export function dragstays(root:T.Group,metal:T.Material){
  const b=model(),height=mainTrunnion+bodyJournal;
  function pin(x:number,y:number,z:number,r:number,w:number,color:string){
    b.addOwned(axis([[-w,0],[-w,r],[w,r],[w,0]],10).rotateY(-Math.PI/2),color,[x,y,z]);
  }
  const wells=trucks.filter(t=>t.x===bodyGear).map(({z})=>{
    pin(bodyGear,height,z,.133,1.153,steel);
    for(const side of [-1,1]){
      const end=z+side*1.081;
      b.box("#617280",[bodyGear,height+.124,end],.428,.49,.193);
      pin(bodyGear,height,z+side*.885,.17,.11,shadow);
      pin(bodyGear,height,z+side*.246,.179,.053,"#597283");
      // Fixed bearing ahead of the front axle when stowed.
      const x=bodyGear+wallX,y=height+wallY;
      b.span(steel,[x,y,z+side*.329],[x,height+.299,z+side*.329],.102);
      b.span("#718499",[x,y,z+side*.329],[x,height+.295,z+side*.67],.075);
      pin(x,y,z+side*.359,.054,.092,shadow);
    }
    function link(upper:boolean){
      const start=b.vertices;
      for(const side of [-1,1]){
        const w=z+side*(upper ? .398:.321);
        b.box(upper ? "#7a8fa1":steel,[length/2,0,w],length,.109,.063);
        for(const sign of [-1,1])b.box(silver,[length/2,sign*.055,w],length-.088,.018,.073);
        for(const x of [0,length])pin(x,0,w,.089,.036,steel);
        if(!upper){
          pin(0,0,z+side*.26,.061,.112,shadow);
          pin(length,0,z+side*.36,.047,.094,"#ba924d");
          // Sleeve and keeper just forward of the locking knuckle.
          b.box("#425363",[length-.153,0,w],.083,.147,.076);
          b.box("#d3a760",[length-.156,0,w],.028,.151,.082);
        }
      }
      return {start,end:b.vertices};
    }
    return {lower:link(false),upper:link(true)};
  });
  const g=b.finish(),mesh=finish(root,g,metal,"Body gear dragstays");
  const {position:p,normal:n}=g.attributes,rest=p.clone(),norm=n.clone();
  g.boundingSphere=new T.Sphere(new T.Vector3(bodyGear+1,height-.45,0),4.5);
  function pose(part:{start:number;end:number},x:number,y:number,u:number,v:number){
    const c=(u-x)/length,s=(v-y)/length;
    for(let i=part.start;i<part.end;i++){
      const dx=rest.getX(i),dy=rest.getY(i),nx=norm.getX(i),ny=norm.getY(i);
      p.setXY(i,bodyGear+x+dx*c-dy*s,height+y+dx*s+dy*c);
      n.setXY(i,nx*c-ny*s,nx*s+ny*c);
    }
  }
  let last=-1;
  return (fold:number,down:number)=>{
    mesh.visible=down>0;
    if(last===fold)return;
    last=fold;
    const {x,y,kneeX,kneeY}=bodyStay(fold);
    for(const {upper,lower} of wells){
      pose(lower,x,y,kneeX,kneeY);
      pose(upper,kneeX,kneeY,wallX,wallY);
    }
    p.needsUpdate=n.needsUpdate=true;
  };
}
