import * as T from "three";
import { steeringWheel } from "./controls";
import { assemble } from "../../components/powertrain/integra/assembly";
import type { TrafficModel } from "./specs";

type Cabin="camry"|"mustang"|"sienna"|"bronco";
type Point=[number,number,number];

// Seat cushion centre, relative to the same ground plane as the hubs.
// Front wheel reach and human posture use this datum in both render paths.
export const driverAnchor:Record<TrafficModel,Point>={
  estate:[-.085,.457,.406],electric:[-.08,.536,.413],classic:[.128,.367,.385],
  express:[-2.06,1.106,.468],camper:[-1.356,.801,.402],
  camry:[-.104,.459,.389],mustang:[.177,.392,.377],sienna:[-.174,.623,.424],
  bronco:[-.158,.811,.394],prius:[.012,.463,.366],miata:[.315,.374,.368],
  pickup:[-.38,.938,.461],mini:[.032,.435,.373],
  carrera:[.112,.370,.375],runner:[-.048,.807,.413],
  integra:[.02,.552,.407],sierra:[-.498,.994,.422],
};
const settings={
  camry:{rows:[.716],width:.793,sill:.896,trim:0xa03536,insert:0x702029,stitch:0xd88078},
  mustang:{rows:[.864],width:.805,sill:.877,trim:0x262a32,insert:0x383d46,stitch:0xc54635},
  sienna:{rows:[.724,1.534],width:.886,sill:1.031,trim:0xb69b7e,insert:0x978268,stitch:0xe8cda9},
  bronco:{rows:[.741],width:.817,sill:1.16,trim:0x3e4349,insert:0x23272e,stitch:0xd88134},
};

export function glazing(mat:T.MeshStandardMaterial,density=.34) {
  mat.transparent=true;
  mat.opacity=density;
  mat.depthWrite=false;
  mat.side=T.DoubleSide;
  mat.name=density>.5 ? "privacy":"glazing";
}

export function interior(car:T.Group,kind:Cabin) {
  const root=new T.Group();
  root.name="Cabin";
  car.add(root);
  const spec=settings[kind], [x,y,z]=driverAnchor[kind];
  const width=spec.width;
  const suv=kind==="bronco", van=kind==="sienna", sport=kind==="mustang";
  function matte(name:string,color:number,roughness=.74) {
    const m=new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide});
    m.name=name;
    return m;
  }
  const leather=matte("Leather",spec.trim,.5),insert=matte("Inlay",spec.insert,.78);
  const seam=matte("Piping",spec.stitch,.62),rubber=matte("Charcoal",0x13181d);
  const alloy=matte("Aluminum",0xaeb8bc,.34),dash=matte("Dash",0x30353c);
  const ice=matte("Display",0x67e6f0,.18);
  ice.emissive.setHex(0x267ca4);
  const screen=matte("LCD",0x0b2338,.1);

  let target=root;
  function put(m:T.Material,g:T.BufferGeometry,x:number,y:number,z:number,roll=0) {
    const mesh=new T.Mesh(g,m);
    mesh.rotation.z=roll;
    mesh.position.set(x,y,z);
    target.add(mesh);
  }
  function box(m:T.Material,x:number,y:number,z:number,l:number,h:number,w:number,a=0) {
    put(m,new T.BoxGeometry(l,h,w),x,y,z,a);
  }
  function pipe(m:T.Material,a:Point,b:Point,r:number) {
    const u=new T.Vector3(...a),v=new T.Vector3(...b);
    const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().sub(u).normalize());
    put(m,new T.CylinderGeometry(r,r,u.distanceTo(v),6).applyQuaternion(rotation),...u.lerp(v,.5).toArray());
  }
  // Cross sections are [fore/aft, height, depth, width]. The chamfered
  // corners carry the shoulder bolsters into a narrower head restraint.
  function pad(m:T.Material,z:number,profiles:number[][]) {
    const positions:number[]=[],indices:number[]=[];
    for(const [x,y,d,w] of profiles) {
      for(const [a,b] of [[-1,-.75],[-1,.75],[-.6,1],[.65,1],[1,.78],[1,-.78],[.65,-1],[-.6,-1]])
        positions.push(x+a*d/2,y,z+b*w/2);
    }
    const end=positions.length/3-8;
    for(let i=0;i<end;i++) {
      const next=i%8===7 ? i-7:i+1;
      indices.push(i,next,i+8,next,next+8,i+8);
    }
    for(let i=1;i<7;i++) indices.push(0,i+1,i,end,end+i,end+i+1);
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    put(m,g,0,0,0);
  }
  function chair(a:number,b:number,c:number,rear=false) {
    const scale=rear ? (sport ? .74:van ? .97:.88):1;
    const w=rear ? .437:.498;
    pad(leather,c,[[a-.043,b-.142,.43,w*.91],[a-.046,b-.033,.497,w],[a-.06,b,.465,w*.924]]);
    box(insert,a-.094,b+.003,c,.308,.021,w*.61);
    const back=a+.115;
    pad(leather,c,[[back,b-.04,.145,w],[back+.034,b+scale*.258,.162,w*1.04],
      [back+.089,b+scale*.49,.144,w*.93],[back+.104,b+scale*.553,.101,w*.74]]);
    box(insert,back-.018,b+.282*scale,c,.049,.443*scale,w*.64,-.183);
    for(const s of [-1,1]) {
      const edge=c+s*w*.39;
      pad(leather,edge,[[back-.026,b,.165,.087],[back+.001,b+.268*scale,.196,.11],
        [back+.082,b+.484*scale,.153,.092]]);
      pipe(seam,[back-.089,b+.101*scale,edge],[back-.007,b+scale*.476,edge],.004);
      pipe(alloy,[back+.111,b+.54*scale,c+s*.061],[back+.122,b+.64*scale,c+s*.061],.011);
      if(van && !rear) box(leather,a+.015,b+.201,c+s*.264,.35,.061,.056);
    }
    pad(leather,c,[[back+.108,b+scale*.595,.105,.218],[back+.131,b+scale*.713,.155,.259],
      [back+.135,b+scale*.779,.128,.218]]);
    for(let j=-1;j<=1;j++) box(seam,back-.046+j*.012,b+scale*(.24+j*.067),c,.009,.006,.199);
  }

  const rear=spec.rows[spec.rows.length-1];
  // Narrow the rear footwell between the wheel tubs. Continue only the
  // upper door card over each tub, above the tire's swept radius.
  const axle=car.children.find(o=>o.name==="wheel" && o.position.x>0)!.position;
  const tub=axle.x-axle.y-.083;
  const front=x-.64;
  box(rubber,(front+tub)/2,y-.186,0,tub-front,.06,width*2);
  box(rubber,(rear+.44+tub)/2,y-.186,0,rear+.44-tub,.06,1.15);
  for(const s of [-1,1]) {
    chair(x,y,z*s);
    for(const [i,row] of spec.rows.entries()) {
      const captain=van && i===0;
      const level=y+(sport ? -.031:.022)-(i===1 ? .025:0);
      chair(row,level,s*(captain ? .417:.414),!captain);
      if(captain) box(leather,row+.022,level+.2,s*.163,.373,.065,.057);
      else if(s>0 && !sport) {
        box(leather,row+.154,level+.228,0,.17,.484,.426,-.19);
        box(leather,row-.072,level-.066,0,.46,.123,.418);
      }
    }
    const top=spec.sill-.012,bottom=2*axle.y+.064;
    box(rubber,(front+tub)/2,top-.199,s*width,tub-front,.398,.051);
    box(rubber,(tub+rear+.34)/2,(top+bottom)/2,s*width,rear+.34-tub,top-bottom,.051);
    box(leather,x-.12,spec.sill-.145,s*(width-.031),.776,.143,.017);
    box(alloy,x-.271,spec.sill-.115,s*(width-.049),.126,.034,.018);
  }
  const parcel=van ? 2.165:suv ? 1.955:sport ? 1.71:1.584;
  box(rubber,(rear+.22+parcel)/2,spec.sill-.053,0,parcel-rear-.22,.055,width*1.91);

  const panel=x-.548,h=spec.sill-.108;
  // Close the void under the raked windshield with a cowl that follows
  // its swept base. The outer edge tucks just underneath the glazing seal.
  const [lip,rise,bow,slope]=suv ? [-.925,1.176,0,0]:van ? [-1.336,1.11,.176,.057]:
    sport ? [-.831,.944,.16,.041]:[-1.185,.933,.134,.024];
  const lipVertices:number[]=[];
  const lipFaces:number[]=[];
  for(let j=0;j<=16;j++) {
    const u=(j-8)/8, side=width*u;
    const cx=lip+bow*u*u, cy=rise-slope*u*u;
    lipVertices.push(cx,cy-.094,side,cx,cy,side,panel-.133,h+.1,side);
    if(j===0) continue;
    for(let a=j*3;a<j*3+2;a++) lipFaces.push(a-3,a-2,a+1,a-3,a+1,a);
  }
  const cowl=new T.BufferGeometry();
  cowl.setAttribute("position",new T.Float32BufferAttribute(lipVertices,3));
  cowl.setIndex(lipFaces);
  cowl.computeVertexNormals();
  put(rubber,cowl,0,0,0);
  box(dash,panel-.159,h-.091,0,.367,.313,width*1.94);
  box(rubber,panel-.15,h+.062,0,.407,.086,width*1.968,.055);
  box(alloy,panel+.026,h-.012,0,.017,.023,width*1.89);
  const dial=h+(suv ? .113:.061);
  box(rubber,panel+.031,dial,z,.141,.176,.395);
  box(dash,panel+.053,dial+.093,z,.168,.02,.397);
  for(const d of [-1,1]) {
    const at=z+.089*d;
    put(screen,new T.CylinderGeometry(.07,.07,.018,24).rotateZ(Math.PI/2),panel+.105,dial,at);
    put(alloy,new T.TorusGeometry(.069,.0037,5,28).rotateY(Math.PI/2),panel+.117,dial,at);
    for(let tick=-6;tick<=6;tick++) {
      const t=tick*Math.PI/8;
      const inner=tick%2 ? .056:.05;
      pipe(tick>4 && d>0 ? seam:alloy,[panel+.116,dial+Math.cos(t)*inner,at+Math.sin(t)*inner],
        [panel+.116,dial+Math.cos(t)*.062,at+Math.sin(t)*.062],.0016);
    }
    pipe(ice,[panel+.119,dial,at],[panel+.119,dial-.032,at+.042],.0028);
    box(alloy,panel+.121,dial,at,.009,.012,.012);
    box(ice,panel+.117,dial-.029,at,.004,.011,.025);
    const vent=d*(width-.115);
    box(rubber,panel+.031,h+.023,vent,.033,.107,.129);
    for(let i=-1;i<=1;i++) box(alloy,panel+.05,h+.023+i*.021,vent,.007,.006,.115);
  }
  const tablet=van ? .159:suv ? .069:sport ? -.045:.123;
  box(rubber,panel+.041,h+tablet,0,.063,.184,.32,-.15);
  box(screen,panel+.074,h+tablet,0,.006,.153,.283,-.15);
  const tile=matte("Map",0x42687b);
  const amber=matte("Route",0xffad46);
  for(let i=0;i<4;i++) for(let j=0;j<3;j++)
    box(tile,panel+.08+.006*j-.006,h+tablet+.04*(j-1),-.11+i*.049,.004,.034,.042,-.15);
  const route:Point[]=[[.071,-.061,-.098],[.081,0,-.098],[.081,0,-.001],[.089,.051,-.001]];
  for(let i=1;i<route.length;i++) {
    const point=([u,v,w]:Point):Point=>[panel+u+.004,h+tablet+v,w];
    pipe(amber,point(route[i-1]),point(route[i]),.004);
  }
  for(let i=-1;i<=1;i++) {
    box(ice,panel+.08+.005*i,h+tablet+.035*i,.11,.005,.011,.023,-.15);
    box(alloy,panel+.069,h+tablet-.124,.049*i,.035,.022,.038);
  }
  for(const side of [-1,1]) {
    box(rubber,panel+.044,h+tablet-.124,side*.119,.075,.054,.054);
    put(alloy,new T.TorusGeometry(.022,.004,4,12).rotateY(Math.PI/2),panel+.086,h+tablet-.124,side*.119);
  }
  box(dash,x-.147,y+.018,0,.756,.234,.213);
  box(leather,x+.045,y+.151,0,.322,.079,.21);
  pipe(rubber,[x-.271,y+.129,0],[x-.231,y+.259,0],.021);
  box(alloy,x-.231,y+.254,0,.078,.063,.067);

  const wheel=x-.363,level=y+.35;
  pipe(rubber,[panel,h,z],[wheel,level,z],.049);
  for(const side of [-1,1]) pipe(rubber,[wheel-.067,level,z+side*.035],[wheel-.099,level+.06,z+side*.186],.012);
  steeringWheel(root,[wheel,level,z],.255,rim=>{
    target=rim;
    put(rubber,new T.TorusGeometry(.173,.016,6,24).rotateY(Math.PI/2),wheel,level,z,.25);
    for(const s of [-1,1]) pipe(dash,[wheel,level,z],[wheel,level,z+.174*s],.023);
    pipe(alloy,[wheel,level,z],[wheel+.043,level-.167,z],.017);
    box(rubber,wheel+.012,level,z,.071,.122,.132,.25);
    box(alloy,wheel+.052,level,z,.01,.026,.034,.25);
    for(const side of [-1,1]) {
      box(alloy,wheel+.013,level-.017,z+side*.109,.016,.008,.088);
      box(rubber,wheel+.018,level+.001,z+side*.1,.023,.041,.074);
      for(let i=-1;i<=1;i++) box(alloy,wheel+.031,level+.002,z+side*.1+i*.022,.003,.012,.011);
    }
    assemble(rim);
  });
  assemble(root);
}
