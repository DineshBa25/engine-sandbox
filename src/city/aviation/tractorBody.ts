import * as T from "three";
import {model} from "../harbor/model";
import type {Batch} from "./bayPavement";
import {headlamp,rearAxle} from "./tractorSite";
import {runningGear,tireDetails} from "./tractorWheels";

type V=[number,number,number];
const red="#bc3021",iron="#51483d",oxide="#812418",dark="#242524",cream="#d9d8c5",alloy="#aca898",nickel="#ded8b8";
const sides=[-1,1];
export const panel={x:.123,y:1.181,tilt:.394};
export const saddle={x:.936,y:.944};
const steering={x:.379,y:1.24,tilt:.474};

function rod(b:Batch,tint:string,a:V,d:V,r:number,n=8){
  const from=new T.Vector3(...a),to=new T.Vector3(...d);
  const axis=new T.Vector3().subVectors(to,from);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
  b.addOwned(new T.CylinderGeometry(r,r,from.distanceTo(to),n),tint,from.lerp(to,.5).toArray(),q);
}

// Rolled hood and radiator surround, with a recessed dark grille behind
// the bars. The long panels share the shoulder radius of the nose.
function press(b:Batch,x:number,end:number,bottom:number,top:number,w:number,r:number,color:string,rake=false){
  const s=new T.Shape();
  s.moveTo(-w,bottom);s.lineTo(-w,top-r);
  s.quadraticCurveTo(-w,top,-w+r,top);
  s.lineTo(w-r,top);s.quadraticCurveTo(w,top,w,top-r);
  s.lineTo(w,bottom);s.closePath();
  const part=new T.ExtrudeGeometry(s,{depth:end-x,bevelThickness:.009,bevelSize:.008,
    bevelSegments:2,curveSegments:5});
  part.rotateY(Math.PI/2);
  if(rake){
    const p=part.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i);
      if(u>end-x-.02)p.setX(i,u-.044-(p.getY(i)-panel.y)*Math.tan(panel.tilt));
    }
    part.computeVertexNormals();
  }
  b.addOwned(part,color,[x,0,0]);
}

function sheetMetal(b:Batch){
  // Cut the rear face to the instrument panel's rake. A square end
  // protrudes through the top of the gauges in the driver's view.
  press(b,-1.178,panel.x,.997,1.322,.241,.137,cream,true);
  press(b,-1.264,-1.088,.568,1.316,.243,.129,"#c8c7b4");
  press(b,-1.286,-1.27,.617,1.231,.206,.114,"#282722");
  b.box(oxide,[-.638,.967,0],1.237,.069,.484);
  b.box("#9f281d",[-1.236,.552,0],.218,.091,.496);
  b.box(alloy,[-1.391,.495,0],.057,.095,1.269);
  for(const s of sides){
    b.span("#726b56",[-1.388,.468,s*.279],[-.936,.514,s*.211],.057);
    b.box(red,[-1.389,.58,s*.444],.064,.269,.055);
    b.box("#aaa694",[-.534,1.028,s*.249],1.142,.017,.011);
    // Inboard splash aprons curve up beside the seat and then out
    // over the tyres. Leave the chevrons clear under the rolled edge.
    const path=new T.Shape();
    path.moveTo(-.441,0);path.lineTo(-.467,.442);
    path.quadraticCurveTo(-.421,.696,-.043,.713);
    path.quadraticCurveTo(.451,.718,.504,.312);path.lineTo(.506,.045);
    path.lineTo(.174,-.036);path.lineTo(-.223,-.036);path.closePath();
    b.addOwned(new T.ExtrudeGeometry(path,{depth:.019,bevelSize:.008,bevelThickness:.008,
      bevelSegments:1,curveSegments:8}),cream,[rearAxle,.619,s*.449-.0095]);
    for(let i=0;i<15;i++){
      const a=(i-7)*.082;
      const metal=new T.BoxGeometry(.061,.022,.085).rotateZ(-a);
      b.addOwned(metal,cream,[rearAxle+.701*Math.sin(a),.625+.701*Math.cos(a),s*.492]);
    }
    const {x,y,z}=headlamp;
    b.span(dark,[x+.066,y-.061,.229*s],[x+.098,y,.366*s],.032);
    b.addOwned(new T.SphereGeometry(.095,16,9).scale(.947,1,1),cream,[x+.094,y,z*s]);
    rod(b,alloy,[x-.001,y,z*s],[x+.054,y,z*s],.091,20);
    rod(b,dark,[x-.007,y,z*s],[x+.007,y,z*s],.081,20);
  }
}

function controls(b:Batch){
  const {x,y,tilt}=steering;
  const column=(d:number):V=>[x+d*Math.sin(tilt),y+d*Math.cos(tilt),0];
  rod(b,dark,column(-.576),column(.035),.027,14);
  rod(b,red,column(-.527),column(-.184),.069,12);
  b.addOwned(new T.TorusGeometry(.212,.016,8,40).rotateX(Math.PI/2).rotateZ(-tilt),dark,[x,y,0]);
  for(const a of [-1.68,0,1.68]){
    rod(b,"#413e35",column(-.017),[x+.211*Math.cos(tilt)*Math.cos(a),
      y-.211*Math.sin(tilt)*Math.cos(a),.211*Math.sin(a)],.008);
  }
  rod(b,alloy,column(.021),column(.044),.039,18);
  rod(b,oxide,column(.043),column(.05),.033,16);
  rod(b,nickel,column(.044),column(.057),.019,6);
  b.addOwned(new T.BoxGeometry(.071,.35,.483).rotateZ(panel.tilt),red,
    [panel.x-.041,panel.y-.017,0]);
  b.box(red,[.08,.963,0],.202,.137,.421);
  for(const side of sides){
    const z=.176*side;
    rod(b,alloy,[.146,1.053,z],[.195,1.074,z],.022,12);
    rod(b,iron,[.192,1.072,z],[.22,1.085,z],.01);
    rod(b,dark,[.212,1.081,z],[.238,1.092,z],.021,12);
    rod(b,nickel,[.066,1.301,z],[.079,1.306,z],.009,8);
  }
  // Pressed pan, dished rim, leaf spring and adjustment bolt.
  const pan=[[.001,0],[.126,.007],[.19,.042],[.211,.091],[.214,.117],[.204,.117],
    [.193,.091],[.176,.056],[.124,.026],[.001,.02]];
  b.addOwned(new T.LatheGeometry(pan.map(([r,y])=>new T.Vector2(r,y)),32)
    .scale(.94,1,1.14).rotateZ(.157),cream,[saddle.x,saddle.y,0]);
  b.span(oxide,[.711,.805,0],[1.062,.881,0],.065);
  b.span(oxide,[1.062,.881,0],[.931,.956,0],.068);
  rod(b,"#693729",[.457,.788,.075],[.589,1.009,.124],.015);
  b.addOwned(new T.SphereGeometry(.034,10,7),dark,[.589,1.009,.124]);
  for(const s of sides){
    b.box("#902119",[.317,.486,.337*s],.542,.063,.252);
    b.span(dark,[.535,.511,.353*s],[.304,.669,.391*s],.026);
    b.box("#464036",[.287,.675,.391*s],.094,.022,.098);
    b.span(red,[.89,.733,.357*s],[.751,.76,.45*s],.057);
  }
}

function powertrain(b:Batch){
  b.box(red,[-.597,.735,0],.876,.444,.365);
  b.box("#692719",[-.569,.496,0],.618,.108,.331);
  b.box("#932521",[-.574,.921,0],.846,.106,.412);
  rod(b,red,[-.181,.678,0],[.334,.678,0],.205,16);
  rod(b,oxide,[.172,.678,0],[.231,.678,0],.223,16);
  b.box(red,[.623,.646,0],.846,.336,.313);
  rod(b,dark,[1.26,1.041,.46],[1.42,1.041,.46],.057,16);
  rod(b,alloy,[1.399,1.041,.46],[1.424,1.041,.46],.055,16);
  b.box(oxide,[.82,.792,0],.442,.071,.392);
  b.addOwned(new T.SphereGeometry(.216,14,9),red,[rearAxle,.643,0]);
  // Exposed side-valve four. Distributor and oil filter are opposite
  // the combined intake and exhaust runners. Exhaust exits under the axle.
  rod(b,"#313234",[-.897,.888,.254],[-.341,.888,.254],.043);
  for(let i=0;i<4;i++){
    const u=-.886+.178*i;
    rod(b,"#544536",[u,.888,.244],[u,.838,.165],.038);
    rod(b,nickel,[u,.946,-.162],[u,.889,-.223],.017);
    b.span(dark,[u,.892,-.222],[u-.045,.81,-.236],.012);
    b.span(dark,[u-.045,.81,-.236],[-.903,.759,-.256],.011);
    b.box(oxide,[u,.638,0],.024,.183,.387);
  }
  rod(b,"#3b3026",[-.583,.889,.255],[-.562,.684,.255],.034);
  b.box("#955a25",[-.556,.673,.246],.122,.093,.077);
  rod(b,"#41433b",[-.376,.872,.258],[-.399,.469,.271],.042);
  rod(b,"#514339",[-.399,.469,.271],[.043,.391,.266],.04);
  rod(b,alloy,[.043,.391,.266],[.862,.391,.266],.066,12);
  rod(b,"#76665a",[.862,.391,.266],[1.369,.415,.313],.032);
  rod(b,dark,[-.428,.527,-.231],[-.428,.807,-.231],.086,12);
  rod(b,"#cd4631",[-.428,.785,-.231],[-.428,.813,-.231],.092,12);
  rod(b,"#3d4140",[-.876,.771,-.186],[-.876,.771,-.256],.066,12);
  rod(b,oxide,[-.132,.642,-.228],[.113,.642,-.228],.078,12);
  for(const s of sides){
    b.span(oxide,[.815,.536,.209*s],[1.503,.21,.339*s],.048);
    b.span(red,[1.047,.807,.174*s],[1.284,.808,.302*s],.056);
    b.span("#574c3e",[1.284,.808,.302*s],[1.274,.323,.301*s],.026);
    b.span(alloy,[1.072,.61,.12*s],[1.457,.331,.057*s],.028);
  }
  b.box("#654b31",[1.455,.304,0],.132,.051,.317);
}

function hardware(b:Batch){
  for(let i=-7;i<=7;i++){
    const z=i*.026,h=.569-.082*(i/7)**4;
    b.box("#ad271c",[-1.301,.641+.5*h,z],.023,h,.012);
    b.box("#e35036",[-1.314,.642+.5*h,z],.005,h-.011,.006);
  }
  b.box(cream,[-1.302,.622,0],.033,.027,.416);
  b.box("#cc4332",[-1.303,1.205,0],.021,.023,.231);
  for(const s of sides){
    b.span(red,[-1.303,1.205,s*.114],[-1.303,1.179,s*.168],.022);
    b.span(red,[-1.303,1.179,s*.168],[-1.303,1.128,s*.196],.022);
    b.box(red,[-1.303,.886,.196*s],.022,.493,.022);
    for(let i=0;i<3;i++){
      const r=.197+i*.1;
      rod(b,alloy,[-1.416,.497,s*r],[-1.431,.497,s*r],.019,6);
    }
  }
  b.box("#a32417",[-1.282,1.255,0],.029,.052,.111);
  b.box("#e1b55d",[-1.298,1.255,0],.009,.024,.072);
  b.box("#b5af98",[-.362,1.338,0],.481,.016,.209);
  b.box(cream,[-.36,1.346,0],.465,.009,.192);
  b.box(iron,[-.13,1.352,0],.033,.021,.078);
  rod(b,"#837967",[-1.078,1.31,0],[-1.078,1.363,0],.061,16);
  rod(b,nickel,[-1.078,1.354,0],[-1.078,1.371,0],.069,16);
  // Generator drive, water neck and the adjustable throttle rod.
  rod(b,dark,[-.963,.748,.247],[-.767,.748,.247],.088,12);
  for(const x of [-.949,-.789])rod(b,alloy,[x,.748,.247],[x+.018,.748,.247],.092,12);
  rod(b,iron,[-1.021,.748,.247],[-.965,.748,.247],.041,12);
  b.span(dark,[-1,.748,.28],[-1,.593,.13],.021);
  b.span(dark,[-1,.748,.21],[-1,.593,.08],.021);
  b.span(nickel,[.086,.956,.276],[-.126,.853,.302],.012);
  b.span(nickel,[-.126,.853,.302],[-.565,.669,.304],.012);
  for(const s of sides){
    for(let i=0;i<8;i++)b.box("#666352",[-.992+.033*i,1.127,s*.251],.014,.106,.009);
    for(let i=0;i<5;i++)b.box("#512b22",[.191+.058*i,.521,s*.346],.029,.011,.188);
    for(let k=0;k<3;k++){
      const z=s*(.198+.043*k);
      b.box(oxide,[.26,.702,z],.113,.089,.031);
    }
    for(const d of [-.18,.18])b.span("#beb9ab",[rearAxle+d,.976,s*.437],[rearAxle+d*.82,1.221,s*.437],.021);
    for(let j=0;j<5;j++){
      const x=-.903+j*.156;
      rod(b,"#cab08b",[x,.915,s*.199],[x,.915,s*.222],.013,6);
    }
  }
}

export function tractorBody(){
  const b=model();
  runningGear(b);sheetMetal(b);controls(b);powertrain(b);
  const coarse=b.drawCount;
  hardware(b);tireDetails(b);
  return {geometry:b.finish(),coarse};
}
