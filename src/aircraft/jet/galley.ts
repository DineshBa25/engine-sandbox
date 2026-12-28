import * as T from "three";
import {canvasMap} from "../geometry";
import {model} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {fitLiner} from "./body";
import {cart,cartMotion,pedalAngle,serviceFloor as floor} from "./galleyCart";
import {aftDoor,alloy,finish,navy,paint,place,shadow,silver,steel,teal,tire,type V} from "./shape";

type Builder=ReturnType<typeof model>;
const lining="#d7d5cd",door="#b5bfc5",rubber="#303948",red="#d53e30",green="#168362";
const pitch=.344;
const stations=[-2,-1,0,1,2];
const face=cart.front;
const top=floor+cart.height;
const slot=top+.063;

// A continuous non-slip floor through the aft exits. Two service
// partitions occupy the space once taken by the last two seat rows.
function passage(b:Builder,lights:Builder){
  b.addOwned(new T.BoxGeometry(3.25,.041,3.65,8,1,1),"#445265",[13.52,floor-.0205,0]);
  for(let i=-5;i<=5;i++)b.box("#394556",[13.53,floor+.0005,i*.228],3.19,.001,.005);
  b.box(steel,[11.914,floor+.002,0],.036,.007,3.56);
  b.box(lining,[14.63,5.128,0],1.04,.11,1.38);
  b.addOwned(new T.BoxGeometry(.102,2.23,3.59,1,32,1),navy,[15.128,4.062,0]);
  for(const side of [-1,1]){
    const wall=side*.456;
    b.addOwned(new T.BoxGeometry(1.524,2.075,1.402,3,24,1),lining,[12.634,4.08,side*1.161]);
    soft(b,navy,[11.868,4.086,side*.941],.054,1.984,.96,.026);
    b.box(teal,[11.836,4.378,side*.927],.017,.037,.879);
    b.box(rubber,[12.63,4.01,wall],.869,1.911,.021);
    for(const d of [-1,1]){
      b.box(lining,[12.63+d*.207,4.018,side*.437],.408,1.865,.019);
      b.box(door,[12.63+d*.209,4.027,side*.423],.363,1.78,.012);
    }
    b.box(rubber,[12.65,4.016,side*.416],.055,.224,.012);
    b.box(silver,[12.65,4.018,side*.4],.036,.192,.029);
    b.box(green,[12.711,4.094,side*.413],.048,.028,.015);
    // Recessed placard and ventilation grille on each folding door.
    b.box(navy,[12.848,4.536,side*.411],.153,.155,.016);
    b.box(paint,[12.848,4.543,side*.399],.098,.015,.013);
    b.box(teal,[12.848,4.507,side*.399],.067,.012,.013);
    for(let j=0;j<8;j++)b.box(shadow,[12.844,3.211+.018*j,side*.41],.285,.008,.014);
    b.box(shadow,[12.633,3.082,side*.44],1.51,.054,.034);
    for(const x of [12.081,13.18]){
      b.box(steel,[x,4.035,side*.412],.031,.538,.032);
      for(const y of [3.78,4.29])b.box(steel,[x,y,side*.436],.032,.037,.057);
    }
    lights.box("#fff3cf",[13.822,5.061,side*.454],1.33,.031,.076);
    // Moulded slide pack, girt bar and pull handle below the observation pane.
    const x=aftDoor;
    soft(b,door,[x,3.429,side*1.54],.693,.657,.188,.068);
    b.box(shadow,[x,3.217,side*1.438],.59,.032,.027);
    b.box(red,[x,3.624,side*1.437],.262,.039,.022);
    b.box(shadow,[x,4.002,side*1.612],.358,.142,.067);
    b.box(silver,[x-.015,4.019,side*1.566],.279,.068,.055);
    b.box(red,[x-.112,4.019,side*1.535],.107,.065,.011);
    for(const d of [-1,1]){
      b.box(steel,[x+d*.29,4.15,side*1.575],.035,.486,.03);
      for(const y of [3.926,4.38])b.box(steel,[x+d*.29,y,side*1.615],.031,.039,.103);
    }
    b.box(silver,[x,3.096,side*1.351],.702,.048,.038);
    lights.box("#ffc77c",[x,3.061,side*.998],.588,.011,.044);
  }
}

function trolley(b:Builder,z:number){
  const x=face+cart.depth/2;
  const low=floor+.118,mid=(top+low)/2;
  soft(b,steel,[x,mid,z],cart.depth,top-low,cart.width,.011);
  b.box(navy,[face-.003,mid,z],.012,top-low-.048,cart.width-.037);
  // Carrier mark and colour tabs distinguish food, drink and returns.
  b.box(teal,[face-.012,mid-.18,z],.008,.037,.258);
  for(let i=-1;i<=1;i++){
    const u=z+i*.045;
    const a:V=[face-.014,mid-.025,u-.03],b1:V=[face-.014,mid+.043,u-.005];
    const c:V=[face-.014,mid+.043,u+.023],d:V=[face-.014,mid-.025,u-.002];
    b.faces([teal,paint,"#f97d51"][i+1],[a,b1,c,c,d,a]);
  }
  b.box(silver,[face-.014,mid-.268,z],.007,.056,.132);
  b.box(z===0 ? teal:z<0 ? "#327093":"#b75b3f",[face-.019,mid-.268,z-.043],.005,.043,.033);
  for(let j=0;j<6;j++)b.box(navy,[face-.019,mid-.268,z-.014+j*.012],.005,.027,j%2 ? .004:.009);

  for(const y of [low+.034,top-.033])b.box(rubber,[x,y,z],cart.depth+.01,.024,cart.width+.004);
  for(const k of [-1,1]){
    const w=z+k*.128;
    b.box(silver,[x,mid,w],cart.depth+.003,.813,.016);
    b.box(door,[x,mid,z+k*.15],.332,.789,.003);
    for(const d of [-1,1]){
      const hub=x+.147*d;
      b.box(steel,[hub,floor+.076,z+k*.103],.039,.082,.024);
      b.box(rubber,[hub,floor+.106,z+k*.103],.078,.02,.07);
    }
    b.box(steel,[face-.039,top-.091,z+.095*k],.065,.018,.021);
  }
  b.box(silver,[face-.067,top-.091,z],.023,.021,.219);
  b.box(shadow,[face-.017,top-.206,z],.024,.119,.09);
  b.box(silver,[face-.034,top-.206,z],.015,.094,.062);
  b.box(rubber,[face-.044,top-.198,z],.017,.066,.046);
  b.box(silver,[face-.053,top-.186,z],.013,.033,.035);
  for(const y of [low+.089,mid,top-.154]){
    b.box(steel,[face-.011,y,z-.129],.017,.068,.038);
    b.box(silver,[face-.024,y,z-.13],.011,.066,.012);
  }
}

function wheelPair(b:Builder,x:number,y:number,z:number){
  for(const d of [-1,1]){
    const at:V=[x,y,z+d*.019];
    b.addOwned(new T.CylinderGeometry(cart.radius,cart.radius,.019,16).rotateX(Math.PI/2),tire,at);
    b.addOwned(new T.CylinderGeometry(.019,.019,.021,12).rotateX(Math.PI/2),steel,at);
    b.box(rubber,at,.01,.023,.022);
  }
}
function pedals(b:Builder,x:number,y:number,z:number,angle=0){
  const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle);
  b.addOwned(new T.BoxGeometry(.031,.018,.14),shadow,[x,y,z],tilt);
  for(const k of [-1,1]){
    const offset=k*.069;
    b.addOwned(new T.BoxGeometry(.062,.018,.064),k<0 ? red:green,
      [x-.013,y-offset*Math.sin(angle),z+offset*Math.cos(angle)],tilt);
  }
}

function cabinets(b:Builder,lit:Builder){
  b.box(shadow,[15.031,4.019,0],.076,1.98,1.93);
  for(const side of [-1,1]){
    b.box(lining,[14.756,4.016,side*.938],.546,1.927,.109);
    b.box(steel,[14.47,4.019,side*.938],.033,1.928,.104);
    b.box(rubber,[14.439,4.023,side*.947],.029,.277,.041);
    for(const y of [3.218,3.711,4.36,4.929])
      b.box(silver,[14.447,y,side*.936],.02,.018,.019);
  }
  for(let i=-2.5;i<=2.5;i++){
    b.box(door,[14.769,3.656,i*pitch],.465,.95,.018);
    b.box(steel,[14.516,3.635,i*pitch],.044,.96,.029);
  }
  b.box(steel,[14.763,slot+.007,0],.558,.082,1.81);
  soft(b,silver,[14.731,slot+.056,0],.61,.03,1.84,.01);
  b.box("#42505a",[14.478,slot+.015,0],.035,.063,1.83);
  b.box(shadow,[14.527,5.025,0],.112,.097,.514);
  b.box(shadow,[14.876,4.369,0],.238,.304,1.78);
  for(let i=-7;i<=7;i++)b.box(steel,[14.75,4.349,i*.118],.012,.243,.113);
  b.box(silver,[14.709,4.245,0],.062,.027,1.776);
  b.box(door,[14.783,4.745,0],.434,.505,1.79);
  lit.box("#ffe9b9",[14.589,4.484,0],.056,.017,1.709);
  for(const i of stations){
    const z=i*pitch;
    soft(b,rubber,[14.559,4.747,z],.084,.474,.342,.02);
    if(Math.abs(i)===1){
      // The two convection ovens have separate cavity doors,
      // side catches, control rails and lower ventilation slots.
      soft(b,steel,[14.505,4.749,z],.04,.454,.327,.016);
      b.box(shadow,[14.479,4.742,z],.025,.288,.291);
      b.box("#253646",[14.459,4.742,z],.017,.227,.212);
      b.box("#101923",[14.45,4.742,z],.005,.2,.189);
      for(let n=0;n<4;n++)b.box(steel,[14.446,4.672+n*.046,z],.008,.005,.176);
      for(const k of [-1,1])b.box(silver,[14.435,4.745+.101*k,z+.127],.071,.023,.026);
      b.box(silver,[14.403,4.745,z+.127],.036,.235,.023);
      b.box(shadow,[14.476,4.932,z],.03,.069,.3);
      for(const k of [-1,1]){
        b.addOwned(new T.CylinderGeometry(.019,.019,.028,16).rotateZ(Math.PI/2),steel,[14.448,4.932,z+k*.115]);
        b.box(shadow,[14.43,4.94,z+k*.115],.008,.014,.004);
      }
      for(let j=0;j<9;j++)b.box(shadow,[14.48,4.561,z+(j-4)*.031],.017,.035,.013);
    }else{
      soft(b,door,[14.502,4.749,z],.044,.456,.321,.019);
      b.box(lining,[14.477,4.74,z],.018,.384,.261);
      b.box(shadow,[14.462,4.761,z+.071],.017,.143,.063);
      b.box(steel,[14.445,4.758,z+.071],.019,.11,.029);
      for(const y of [4.612,4.877])b.box(silver,[14.464,y,z-.135],.025,.057,.035);
      b.box(red,[14.449,4.539,z],.078,.027,.091);
    }
  }
  // Beverage makers sit on the work surface, outboard of the prep space.
  for(const k of [-1,1]){
    const z=.691*k;
    b.box(shadow,[14.619,4.359,z],.29,.282,.281);
    b.box(steel,[14.461,4.448,z],.067,.095,.283);
    b.box(navy,[14.42,4.451,z],.021,.071,.256);
    for(let j=0;j<4;j++)lit.box(j===1 ? "#45c78a":"#8995a9",[14.406,4.45,z+(j-1.5)*.048],.012,.021,.021);
    b.box(steel,[14.437,4.242,z],.127,.027,.273);
    for(const d of [-1,1]){
      b.addOwned(new T.CylinderGeometry(.04,.046,.111,16),silver,[14.467,4.311,z+d*.061]);
      b.box(rubber,[14.424,4.309,z+d*.061],.029,.076,.024);
      b.box(steel,[14.461,4.382,z+d*.061],.021,.03,.021);
    }
  }
}

function decals(root:T.Group){
  // All fixed lettering shares one texture and one submission.
  const labels:[string,string,string,V,number][]=[
    ["‹  EXIT  ›","#cf281d","#fffbea",[14.466,5.027,0],.457],
    ["GALLEY  4",paint,navy,[14.463,4.879,0],.224],
    ["OVEN  1","#7ef8cd","#13282c",[14.456,4.932,-pitch],.157],
    ["OVEN  2","#7ef8cd","#13282c",[14.456,4.932,pitch],.157],
  ];
  for(const i of stations)labels.push(["4  |  0"+(i+3),navy,paint,[14.457,slot+.014,i*pitch+.096],.13]);
  for(const k of [-1,1])labels.push(["LAVATORY",navy,paint,[11.832,4.487,k*.803],.387]);
  const map=canvasMap(512,labels.length*86,c=>{
    c.textAlign="center";c.textBaseline="middle";c.font="bold 63px Arial";
    labels.forEach(([copy,ink,paper],i)=>{
      c.fillStyle=paper;c.fillRect(0,i*86,512,86);
      c.fillStyle=ink;c.fillText(copy,256,i*86+45,486);
    });
  });
  const pos:number[]=[],uv:number[]=[];
  labels.forEach(([, , , [x,y,z],w],i)=>{
    const h=w*86/512;
    for(const [a,b] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
      pos.push(x,y+(b-.5)*h,z+(a-.5)*w);
      uv.push(a,1-(i+.98-b*.96)/labels.length);
    }
  });
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  finish(root,g,new T.MeshBasicMaterial({map}),"Galley placards");
}

function restraint(b:Builder,x:number,y:number,z:number){
  b.addOwned(new T.CylinderGeometry(.024,.024,.034,12).rotateZ(Math.PI/2),rubber,[x,y,z]);
  soft(b,red,[x-.016,y-.063,z],.023,.161,.028,.009);
  b.box(paint,[x-.03,y-.102,z],.006,.012,.023);
}

export function aftGalley(parent:T.Group){
  const root=place(parent,[0,0,0],"Aft galley");
  const b=model(),lit=model(),body=model(),handle=model(),brake=model();
  const metal=alloy(.49,.25);
  metal.emissive.set("#242329");
  // The work lights illuminate the cabinet paint at night. Bake the
  // diffuse contribution into this shared material, keeping the normal
  // metal highlights and avoiding another light on the city renderer.
  const lamps={value:0};
  metal.onBeforeCompile=shader=>{
    shader.uniforms.galleyLamps=lamps;
    shader.fragmentShader="uniform float galleyLamps;\n"+shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight+=galleyLamps*diffuseColor.rgb*vec3(.46,.38,.29);\n#include <opaque_fragment>");
  };
  passage(b,lit);
  cabinets(b,lit);
  const moving=place(root,[0,0,0],"Trolley 403");
  pedals(brake,0,0,0);
  const rocker=brake.finish();
  const wheels:T.Mesh[]=[];
  // Soft foot shadows remain local to the cart and floor. No extra
  // shadow map or dynamic light is needed for cabin service.
  const patch=canvasMap(128,128,c=>{
    const shade=c.createRadialGradient(64,64,12,64,64,64);
    shade.addColorStop(0,"#040914ad");
    shade.addColorStop(1,"#04091400");
    c.fillStyle=shade;c.fillRect(0,0,128,128);
  });
  const shade=new T.MeshBasicMaterial({map:patch,transparent:true,depthWrite:false});
  const footprint=new T.PlaneGeometry(.766,.55).rotateX(-Math.PI/2);
  finish(moving,footprint,shade).position.set(face+cart.depth/2,floor+.002,0);
  for(const k of [-1,1]){
    const shadow=finish(root,footprint,shade);
    shadow.scale.z=2.18;
    shadow.position.set(face+cart.depth/2,floor+.002,k*pitch*1.5);
  }
  const lockX=face-.101,lockY=slot+.017;
  for(const i of stations){
    const z=i*pitch;
    trolley(i===0 ? body:b,z);
    for(const k of [-1,1])for(const d of [-1,1]){
      const x=face+cart.depth/2+k*.147,y=floor+cart.radius,w=z+d*.103;
      if(i!==0)wheelPair(b,x,y,w);
      else{
        const wheel=model();
        wheelPair(wheel,0,0,0);
        const axle=finish(moving,wheel.finish(),metal);
        axle.position.set(x,y,w);
        wheels.push(axle);
      }
    }
    if(i!==0){
      restraint(b,lockX,lockY,z);
      pedals(b,face+.03,floor+.063,z,pedalAngle(0));
    }
  }
  restraint(handle,0,0,0);
  const lock=finish(root,handle.finish(),metal,"Cart restraint");
  lock.position.set(lockX,lockY,0);
  const pedal=finish(moving,rocker,metal,"Wheel brake");
  pedal.position.set(face+.03,floor+.063,0);
  const panel=finish(moving,body.finish(),metal,"Service cart");
  finish(root,fitLiner(b.finish()),metal,"Cabinets and service passage");
  finish(root,fitLiner(lit.finish()),new T.MeshBasicMaterial({vertexColors:true}));
  decals(root);
  root.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});
  const bounds=new T.Box3(new T.Vector3(11.817,3.016,-1.86),new T.Vector3(15.19,5.19,1.86));
  return {
    update(frustum:T.Frustum,progress:number,night:number){
      root.visible=frustum.intersectsBox(bounds);
      if(!root.visible)return;
      lamps.value=night;
      const {turn,travel,roll,pedal:released}=cartMotion(progress);
      moving.position.x=-travel;
      lock.rotation.x=-turn;
      pedal.rotation.x=pedalAngle(released);
      for(const wheel of wheels)wheel.rotation.z=roll;
    },
    hit:(ray:T.Raycaster)=>root.visible && ray.intersectObjects([panel,lock,pedal],false).length>0,
  };
}
