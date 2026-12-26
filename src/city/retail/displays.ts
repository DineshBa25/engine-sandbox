import * as T from "three";
import { instances, model } from "../harbor/model";
import { seeded, type Point } from "../plan";
import type { City } from "../scenery";
import { shopGlass } from "../weather/shopGlass";

// One reusable mesh per display. Face the customer at +Z. Each bay is four
// metres wide before scaling to the actual spacing of its shop's mullions.
function windowModel(kind:number,variant:number) {
  const {box,add,span,finish}=model();
  const pick=seeded(48123+variant*357+kind*9);
  const ink="#20262b",ash="#ad7043",oak="#734132",gold="#edae4d",paper="#fff0ce";
  const colors=["#993f30","#d49d54","#55938e","#f1d9a2","#ba6039","#405376","#843542","#779945"];
  const color=()=>colors[Math.floor(pick()*colors.length)];
  const pot=(x:number,z:number,r:number,y:number)=>{
    add(new T.CylinderGeometry(r,r*.72,2*r,8),"#bf683e",[x,y+r,z]);
    for(let i=-2;i<=2;i++) {
      const b=new T.OctahedronGeometry(.22).scale(.6,1.4,.58).rotateZ(-.31*i);
      add(b,i%2 ? "#569057":"#92ac45",[x+i*.094,y+2*r+.17,z+.033*(i%3)]);
    }
  };
  for(const x of [-1.12,1.12]) {
    box(ink,[x,2.836,-.3],.019,.53,.019);
    add(new T.CylinderGeometry(.06,.224,.18,10),variant ? gold:ink,[x,2.58,-.3]);
    add(new T.CylinderGeometry(.19,.158,.054,10),"#fff4a5",[x,2.465,-.3]);
  }
  if(kind===5) {
    // Floor-mounted bicycle: a diamond frame, hubs, rims and cranks.
    const red=variant ? "#e94a39":gold;
    for(const x of [-.83,.83]) {
      add(new T.TorusGeometry(.475,.057,5,22),ink,[x,1,-.3]);
      add(new T.TorusGeometry(.415,.015,4,22),"#abb2b4",[x,1,-.3]);
      for(let j=0;j<6;j++) {
        const a=Math.PI*j/6,dx=.416*Math.cos(a),dy=.416*Math.sin(a);
        span("#909b9a",[x-dx,1+dy,-.3],[x+dx,1-dy,-.3],.009);
      }
    }
    const frame=[[-.83,1],[-.14,.93],[.561,1.58],[-.305,1.54],[-.83,1]];
    for(let j=1;j<frame.length;j++) span(red,[frame[j-1][0],frame[j-1][1],-.3],[frame[j][0],frame[j][1],-.3],.061);
    span(red,[-.14,.93,-.3],[-.363,1.786,-.3],.058);
    span(ink,[.83,1,-.3],[.467,1.87,-.3],.05);
    box(ink,[-.387,1.79,-.3],.34,.085,.137);
    box(ink,[.628,1.87,-.3],.35,.043,.41);
    add(new T.TorusGeometry(.137,.022,4,14),ink,[-.14,.93,-.233]);
    span(ink,[-.24,.83,-.208],[-.04,1.03,-.208],.032);
    box(oak,[0,.46,-.3],3.02,.092,.46);
  } else if(kind===3 || kind===4) {
    for(const x of [-.91,.91]) {
      box(ash,[x,1.89,-.862],1.08,.91,.052);
      box(paper,[x,1.89,-.813],1.02,.83,.049);
      box(color(),[x,1.89,-.78],.91,.72,.038);
      for(let j=0;j<4;j++) box(paper,[x,2.047-j*.092,-.752],.56-.066*j,.034,.017);
      if(kind===3) {
        box("#435761",[x,.762,-.337],1.403,.71,.42);
        box(ash,[x,1.129,-.337],1.422,.065,.471);
        box(ink,[x,1.324,-.333],.42,.269,.068);
        box("#8ab5cb",[x,1.324,-.288],.372,.219,.035);
      } else {
        const cloth=variant ? "#346866":"#ac4832";
        box(cloth,[x,1.021,-.59],.869,.773,.187);
        for(const s of [-1,1]) box(cloth,[x+s*.388,.81,-.227],.102,.474,.631);
        box("#c9975b",[x,.762,-.227],.673,.162,.604);
        box(oak,[x,.566,-.227],.755,.218,.476);
      }
    }
    if(kind===4) pot(0,-.35,.277,.44);
  } else if(kind===2) {
    for(let row=0;row<3;row++) for(let j=-1;j<=1;j++) {
      const x=j*1.21,y=.54+row*.54,z=-.19-row*.178;
      box(oak,[x,y,z],1.154,.156,.488);
      box(ash,[x,y+.078,z+.24],1.165,.107,.028);
      box(paper,[x,y+.126,z+.26],.324,.135,.013);
      for(let i=0;i<9;i++) {
        const hue=["#da5430","#e99036","#96bb45","#9b3147","#efb832"][(j+row+variant+1)%5];
        add(new T.DodecahedronGeometry(.12),hue,[x+(i%4-1.5)*.239+(i>7 ? .121:0),y+.218+(i>7 ? .169:0),z-.155+Math.floor(i/4)*.221]);
      }
    }
  } else {
    for(let j=0;j<4;j++) {
      const y=.537+j*.481;
      box(ash,[0,y,-.519],3.681,.068,.59);
      if(!kind) {
        for(let i=-6;i<=6;i++) {
          const x=i*.271,h=.193+pick()*.18;
          const c=variant ? color():i%2 ? "#35807a":oak;
          box(c,[x,y+.038+h*.5,-.51],.212,h,.166);
          box(paper,[x,y+.049+h*.53,-.421],.148,.071,.009);
          box(ink,[x,y+h+.051,-.51],.215,.026,.18);
        }
      } else {
        for(let x=-1.787;x<1.654;) {
          const w=.062+pick()*.114,h=.23+pick()*.189;
          box(color(),[x+w/2,y+.036+h/2,-.453],w,h,.336);
          if(pick()>.31) box(gold,[x+w/2,y+.68*h,-.28],w*.85,.026,.014);
          x+=w+.01;
        }
      }
    }
    if(variant) pot(-1.484,-.014,.139,.432);
  }
  return finish();
}

type Slot={x:number;z:number;matrix:T.Matrix4};
export function shopWindows(city:City) {
  const stock=new Map<number,Slot[]>();
  const windows:Slot[]=[];
  function place(x:number,z:number,side:number,width:number,kind:number,index:number,corner=false) {
    const key=kind*2+index%2;
    const m=new T.Matrix4().makeRotationY(corner ? side*Math.PI/2:side<0 ? Math.PI:0);
    const depth=corner ? .48:1;
    const slot={x,z,matrix:m.clone().scale(new T.Vector3(width/4,1,depth)).setPosition(x,0,z)};
    if(!stock.has(key)) stock.set(key,[]);
    stock.get(key)!.push(slot);
    const glass=side*.237*depth;
    windows.push({x,z,matrix:m.scale(new T.Vector3(width,2.61,1))
      .setPosition(x+(corner ? glass:0),1.714,z+(corner ? 0:glass))});
  }
  function* finish() {
    const fittings=new T.MeshStandardMaterial({vertexColors:true,roughness:.7});
    // Tint the emitted light with the stock's own vertex colours.
    fittings.emissive.set(0xffffff);
    fittings.onBeforeCompile=shader=>{
      shader.uniforms.lamps=city.lamps;
      shader.fragmentShader="uniform float lamps;\n"+shader.fragmentShader.replace(
        "#include <emissivemap_fragment>","totalEmissiveRadiance=diffuseColor.rgb*(.13+.59*lamps);");
    };
    const glass=shopGlass(new T.MeshPhysicalMaterial({
      transparent:true,depthWrite:false,roughness:.21,opacity:.168,color:"#9bd2e9",
    }),city.front);
    function batch(slots:Slot[],geometry:T.BufferGeometry,material:T.Material) {
      const mesh=instances(city.world,geometry,slots.length,material);
      const visible=city.view.batch(mesh);
      return (eye:Point & {height?:number},refresh:boolean)=>{
        if(refresh) {
          visible.candidates.length=0;
          for(const s of slots) {
            const d=(s.x-eye.x)**2+(s.z-eye.z)**2+(eye.height??0)**2;
            if(d<94**2) visible.candidates.push(s.matrix);
          }
        }
        visible.draw(refresh);
      };
    }
    const batches:ReturnType<typeof batch>[]=[];
    for(const [key,slots] of stock) {
      const geometry=windowModel(Math.floor(key/2),key%2);
      geometry.name="Window display";
      batches.push(batch(slots,geometry,fittings));
      yield;
    }
    batches.push(batch(windows,new T.PlaneGeometry(),glass));
    let last:Point & {height:number}|undefined;
    return (eye:Point & {height?:number})=>{
      const height=eye.height??0;
      const refresh=!last || Math.abs(last.x-eye.x)+Math.abs(last.z-eye.z)+Math.abs(last.height-height)>=5;
      if(refresh) last={x:eye.x,z:eye.z,height};
      for(const update of batches) update(eye,refresh);
    };
  }
  return {place,finish};
}
