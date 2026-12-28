import * as T from "three";
import {canvasMap} from "../geometry";
import {model} from "../../city/harbor/model";
import {finish,place} from "./shape";
import {lightPosition} from "./aftPanel";
import type {DeckPrinting} from "./deckLighting";
import {dialsAt,dialAt,knobAngle,plates,plateSize,stations,type Dimmer,type Levels,type Station} from "./dimmers";

const legend:Record<Dimmer,string>={
  main:"MAIN PANEL",rightMain:"MAIN PANEL",background:"BACKGROUND",afds:"AFDS FLOOD",
  inboard:"INBD DU",outboard:"OUTBD DU",rightIn:"INBD DU",rightOut:"OUTBD DU",
  upper:"UPPER DU",lower:"LOWER DU",flood:"FLOOD",pedestal:"PANEL"
};
const rim="#161d26",cap="#bcbdb6";

function plateMap(station:Station){
  const {rows}=plates[station];
  const w=rows[0].length*256,h=rows.length*212;
  return canvasMap(w,h,c=>{
    const bg=c.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,"#515e6d");bg.addColorStop(1,"#394653");
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=512){
      c.lineWidth=5;c.strokeStyle=rim;c.strokeRect(x+2,2,508,h-4);
      c.lineWidth=2;c.strokeStyle="#76808a";c.strokeRect(x+6,6,500,h-12);
      for(const a of [x+22,x+490])for(const b of [22,h-22]){
        c.fillStyle=rim;c.beginPath();c.arc(a,b,12,0,Math.PI*2);c.fill();
        c.fillStyle="#81909d";c.fillRect(a-8,b-2,16,4);
      }
    }
    c.textAlign="center";
    for(const {key,x,y} of dialsAt(station)){
      const label=legend[key],display=label.endsWith("DU");
      c.save();c.translate(x*w,y*h+17);
      c.font="bold 27px sans-serif";c.fillStyle="#fff7e3";
      c.fillText(label,0,-79,176);
      if(display){
        c.font="bold 19px sans-serif";c.fillText("BRT",0,-56);
      }else{
        c.font="bold 18px sans-serif";c.fillText("BRIGHT",0,-54);
        c.fillText("OFF",-79,62);
        c.strokeStyle=c.fillStyle;c.lineWidth=3;
        c.beginPath();c.arc(0,0,70,Math.PI,Math.PI+1.12);c.stroke();
        c.beginPath();c.arc(0,0,70,-1.12,0);c.stroke();
        c.beginPath();c.moveTo(63,-10);c.lineTo(70,6);c.lineTo(77,-10);c.fill();
        c.fillRect(-57,55,24,3);
      }
      const shade=c.createRadialGradient(5,8,28,5,8,65);
      shade.addColorStop(0,"#04070be6");shade.addColorStop(1,"#04070b00");
      c.fillStyle=shade;c.fillRect(-65,-65,140,140);
      c.restore();
    }
  });
}

// Fluted display controls and broad panel grips share a recessed
// ferrule. Each shape carries its own raised index.
function makeKnob(selector:boolean){
  const b=model();
  const disk=(radius:number,thickness:number,z:number,color:string)=>
    b.addOwned(new T.CylinderGeometry(radius,radius+.001,thickness,24).rotateX(Math.PI/2),color,[0,0,z]);
  disk(.021,.004,.002,rim);
  disk(.019,.005,.006,"#878b88");
  if(selector){
    disk(.016,.005,.01,"#969894");
    const outline=new T.Shape();
    outline.moveTo(-.010,-.006);outline.lineTo(-.010,.012);outline.lineTo(-.004,.02);
    outline.lineTo(.004,.02);outline.lineTo(.010,.012);outline.lineTo(.010,-.006);
    outline.lineTo(.007,-.017);outline.lineTo(-.007,-.017);outline.closePath();
    b.addOwned(new T.ExtrudeGeometry(outline,{depth:.009,bevelSegments:2,bevelSize:.001,bevelThickness:.002}),cap,[0,0,.013]);
  }else{
    disk(.014,.012,.014,"#acaea7");
    disk(.012,.003,.021,cap);
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7;
      b.addOwned(new T.BoxGeometry(.003,.003,.012).rotateZ(a),"#dee0d9",
        [-.014*Math.sin(a),.014*Math.cos(a),.014]);
    }
  }
  const y=selector ? .011:.006,z=selector ? .024:.0225;
  b.box(rim,[0,y,z],.004,.017,.0008);
  b.box("#fffbe5",[0,y,z+.0006],.002,.015,.0006);
  // Bake edge shading into the diffuse colour for the isolated close-up.
  const g=b.finish(),col=g.getAttribute("color"),n=g.getAttribute("normal"),p=g.getAttribute("position");
  for(let i=0;i<n.count;i++){
    const py=p.getY(i);
    const light=.28+(.68+8*py)*Math.max(0,n.getZ(i))+.23*n.getY(i);
    col.setXYZ(i,col.getX(i)*light,col.getY(i)*light,col.getZ(i)*light);
  }
  return g;
}

export function dimmerPanels(root:T.Group,board:T.Group,printed:DeckPrinting){
  const metal=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const dial=makeKnob(false),handle=makeKnob(true);
  const matrix=new T.Matrix4();
  const units=stations.map(station=>{
    const {width,height}=plates[station];
    const stand=station==="Pedestal",right=station==="First officer";
    const panel=place(stand ? root:board,stand ? lightPosition:[.009,-.234,right ? -.683:.573],station+" lighting");
    panel.rotation.set(stand ? -Math.PI/2:0,Math.PI/2,0,"YXZ");
    const map=plateMap(station);
    const plate=printed(new T.MeshBasicMaterial({map,toneMapped:false}),stand ? "pedestal":right ? "rightPlate":"plate");
    finish(panel,new T.PlaneGeometry(width,height),plate);
    const dials=dialsAt(station);
    const drives=[false,true].map(selector=>{
      const knobs=dials.filter(d=>legend[d.key].endsWith("DU")!==selector);
      if(!knobs.length)return;
      const mesh=new T.InstancedMesh(selector ? handle:dial,metal,knobs.length);
      mesh.boundingSphere=new T.Sphere(new T.Vector3(),Math.hypot(width,height)/2+.026);
      panel.add(mesh);
      const last:number[]=[];
      return (levels:Levels)=>{
        knobs.forEach(({key,x,y},i)=>{
          if(last[i]===levels[key])return;
          last[i]=levels[key];
          matrix.makeRotationZ(knobAngle(levels[key])).setPosition((x-.5)*width,(.5-y)*height-.007,0);
          mesh.setMatrixAt(i,matrix);
          mesh.instanceMatrix.needsUpdate=true;
        });
      };
    });
    return {panel,station,update:(levels:Levels)=>{for(const drive of drives)drive?.(levels);}};
  });
  return {
    update(levels:Levels,night:number){
      metal.color.setRGB(1-.45*night,1-.53*night,1-.64*night);
      for(const unit of units)unit.update(levels);
    },
    pick(ray:T.Ray){
      for(const {panel,station} of units){
        const local=ray.clone().applyMatrix4(panel.matrixWorld.clone().invert());
        if(local.direction.z>=0 || local.origin.z<=.018)continue;
        const {x,y}=local.at((.018-local.origin.z)/local.direction.z,new T.Vector3());
        const {width,height}=plates[station];
        const key=dialAt(station,.5+x/width,.5-y/height);
        if(key)return key;
      }
    },
    frame(station:Station,camera:T.OrthographicCamera,w:number,h:number,levels:Levels){
      const unit=units.find(u=>u.station===station)!;
      unit.update(levels);
      const {panel}=unit;
      metal.color.setRGB(1,1,1);
      const scale=plates[station].width/plateSize(station,w,h).x;
      panel.getWorldPosition(camera.position);
      panel.getWorldQuaternion(camera.quaternion);
      camera.translateZ(.62);
      camera.right=w*scale/2;camera.top=h*scale/2;
      camera.left=-camera.right;camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
      return panel;
    }
  };
}
