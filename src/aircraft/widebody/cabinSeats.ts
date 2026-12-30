import * as T from "three";
import {model,instances} from "../../city/harbor/model";
import {canvasMap,loft} from "../geometry";
import {flush,mint,navy,silver,type V} from "../jet/shape";
import {readings} from "./instruments";
import {bay} from "../gannet";
import {strip} from "../flight";
import {circuitExtent,routePose,type Circuit} from "./circuit";
import {windowPitch,windowStation} from "./dimensions";

const dark="#172637",casework="#94a6b4",tray="#c6cfd7";
type Batch=ReturnType<typeof model>;

// Chamfered upholstery. Each horizontal contour has an independent
// waist, depth and fore/aft offset. One seat mesh serves the whole bay.
function cushion(b:Batch,color:string,rows:number[][]){
  const profile=[[-.85,-1],[.85,-1],[1,-.72],[1,.75],[.87,1],[-.87,1],[-1,.75],[-1,-.72],[-.85,-1]];
  b.addOwned(loft(rows.map(([y,w,d,z])=>profile.map(([u,v]):V=>[u*w,y,z+v*d]))),color,[0,0,0]);
}
function seat(upper:boolean){
  const b=model();
  const cloth=upper ? "#13535d":"#253d60",side=upper ? "#337a7d":"#3e587d";
  // Seat pan, reclined back, head restraint and washable head cover.
  cushion(b,cloth,[[.366,.19,.203,-.19],[.38,.222,.224,-.19],[.443,.224,.225,-.19],
    [.476,.209,.209,-.19],[.481,.001,.001,-.19]]);
  cushion(b,side,[[.39,.196,.038,-.039],[.52,.222,.052,-.036],[.79,.21,.066,.003],
    [1.14,.228,.062,.056],[1.24,.216,.048,.069],[1.25,.001,.001,.069]]);
  cushion(b,cloth,[[.482,.177,.032,-.086],[.62,.187,.045,-.092],[.91,.174,.038,-.052],
    [1.174,.169,.044,-.009],[1.19,.001,.001,-.009]]);
  cushion(b,upper ? "#163f4c":navy,[[1.02,.164,.051,.015],[1.07,.2,.086,.014],
    [1.268,.208,.076,.04],[1.31,.189,.055,.044],[1.321,.001,.001,.044]]);
  cushion(b,upper ? "#d3af74":"#44bcb8",[[1.192,.133,.009,-.05],[1.29,.135,.01,-.033],
    [1.312,.135,.071,.041],[1.331,.135,.058,.041],[1.333,.001,.001,.041]]);
  for(const sign of [-1,1]){
    b.span(dark,[sign*.151,.06,-.038],[sign*.151,.36,-.154],.036);
    b.box(dark,[sign*.151,.035,-.171],.045,.036,.385);
    b.box(casework,[sign*.233,.535,-.038],.026,.202,.033);
    b.box(dark,[sign*.234,.633,-.163],.041,.052,.371);
    b.box(side,[sign*.234,.666,-.164],.04,.015,.366);
    b.box(silver,[sign*.232,.529,.046],.031,.041,.045);
  }
  b.box(dark,[0,.358,-.192],.423,.047,.38);
  b.box(casework,[0,.782,.057],.409,.582,.044);
  b.box(dark,[0,1.043,.102],.374,.25,.051);
  b.addOwned(flush(new T.BoxGeometry(.367,.258,.016),"z"),"#354556",[0,.736,.087]);
  b.box(tray,[0,.736,.098],.354,.246,.016);
  b.box(silver,[0,.859,.112],.077,.022,.016);
  b.box(dark,[0,.55,.099],.329,.087,.027);
  b.box("#bdd3cf",[.043,.602,.09],.173,.063,.011);
  b.box(mint,[.127,.943,.13],.017,.006,.006);
  return b.finish();
}

// A scaled route with north up, fed by the same centreline as the pilot's
// map. Each screen samples a single texture, including the bulkhead display.
function passengerMap(m:T.MeshBasicMaterial){
  const map=m.map as T.CanvasTexture;
  const c=map.image.getContext("2d")!;
  const path=new Path2D();
  // Centre the runway so the aircraft symbol clears both ends of either circuit.
  const scale=.0145, start=200-bay.length*scale/2;
  for(let i=0;i<=200;i++){
    const p=routePose(circuitExtent[0]+i*(circuitExtent[1]-circuitExtent[0])/200);
    path.lineTo(start+p.u*scale,138+p.v*scale);
  }
  path.closePath();
  let last="",previous=-Infinity;
  return (s:Circuit,night:number)=>{
    m.color.setScalar(1-.63*night);
    if(s.elapsed>=previous && s.elapsed-previous<.25)return;
    previous=s.elapsed;
    const {knots,feet}=readings(s);
    const key=[s.runway,knots,feet,Math.round(s.u/60),Math.round(s.v/60),Math.round(s.yaw*20)].join("/");
    if(key===last)return;
    last=key;
    c.fillStyle="#0b2138";c.fillRect(0,0,400,224);
    c.fillStyle="#baffef";c.textAlign="left";c.font="bold 19px sans-serif";
    c.fillText("ALDER  /  AIR",18,29);
    c.textAlign="right";c.fillStyle="#d8eefb";c.fillText(s.alder ? "PORT ALDER":"GANNET BAY",379,29);
    c.lineWidth=4;c.strokeStyle="#428085";
    if(s.alder){
      const size=Math.min(.016,49/(Math.abs(s.v)+1),174/(Math.abs(s.u)+1));
      c.fillStyle="#5ed8cb";c.fillRect(197,101+strip.end*size,6,(strip.start-strip.end)*size);
      c.fillStyle="#d8eefb";c.fillText("36",183,102+strip.start*size);
      c.fillStyle="#428085";c.fillRect(199,102+strip.start*size,2,55);
      c.save();c.translate(200+s.u*size,101+s.v*size);
    }else{
      c.save();
      if(s.eastbound){
        c.translate(400,0);
        c.scale(-1,1);
      }
      c.stroke(path);c.restore();
      c.fillStyle="#5ed8cb";c.fillRect(start,150,bay.length*scale,4);
      c.save();c.translate(start+s.u*scale,138+s.v*scale);
    }
    c.rotate(-s.yaw);
    c.fillStyle="#fedd96";c.beginPath();c.moveTo(0,-15);c.lineTo(10,10);c.lineTo(0,6);c.lineTo(-10,10);
    c.closePath();c.fill();c.restore();
    c.fillStyle="#1e415d";c.fillRect(0,169,400,55);
    c.fillStyle="#e3fbff";c.textAlign="center";c.font="bold 28px monospace";
    c.fillText(knots+" KT",94,207);c.fillText(feet+" FT",295,207);
    map.needsUpdate=true;
  };
}

export function cabinSeats(root:T.Object3D,paint:T.Material,upper:boolean,front:number){
  const points:V[]=[];
  const rowCount=upper ? 10:13;
  const pitch=upper ? 1.01:windowPitch;
  const centers=upper ? [.269,.807,1.847,2.385]:[.257,.771,1.834,2.348,2.862];
  for(let row=0;row<rowCount;row++)for(const side of [-1,1])for(const x of centers)
    points.push([side*x,0,windowStation(18)+.148+(row-1)*pitch]);
  const seats=instances(root,seat(upper),points.length,paint);
  seats.name=upper ? "Upper · 2-4-2":"Main · 3-4-3";
  const m=new T.MeshBasicMaterial({map:canvasMap(400,224,()=>{}),toneMapped:false});
  const displays=instances(root,new T.PlaneGeometry(.33,.185).translate(0,1.056,.129),points.length,m);
  const bulk=new T.Mesh(new T.PlaneGeometry(1.44,.806),m);
  bulk.position.set(0,1.42,front+.152);
  root.add(bulk);
  // The seat and camera share a cabin reference frame. Test the boxes
  // only on a camera change, even while the aircraft pitches and banks.
  const frustum=new T.Frustum(),matrix=new T.Matrix4();
  seats.geometry.computeBoundingBox();
  // Include the full passenger travel without repeating the seat tests
  // for every millimetre of vertical or fore-aft movement.
  const bounds=seats.geometry.boundingBox!.clone().expandByScalar(.02);
  const boxes=points.map(p=>bounds.clone().translate(new T.Vector3(...p)));
  const refresh=passengerMap(m);
  let show=false;
  seats.frustumCulled=displays.frustumCulled=false;
  return {
    cull(eye:T.PerspectiveCamera){
      eye.updateMatrixWorld();
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
      let n=0;
      for(let i=0;i<points.length;i++)if(frustum.intersectsBox(boxes[i])){
        matrix.makeTranslation(...points[i]);
        seats.setMatrixAt(n,matrix);
        displays.setMatrixAt(n,matrix);
        n++;
      }
      seats.count=displays.count=n;
      seats.visible=displays.visible=n>0;
      seats.instanceMatrix.needsUpdate=displays.instanceMatrix.needsUpdate=true;
      show=n>0 || frustum.intersectsObject(bulk);
    },
    update(s:Circuit,night:number){if(show)refresh(s,night);}
  };
}
