import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { canvasMap } from "../../aircraft/geometry";
import { seeded } from "../plan";
import type { City } from "../scenery";

// Running bond. Eight 16-inch units across, sixteen 8-inch courses high.
// The joints belong to the module, so the course height stays the same
// around corners, on short returns and inside the store.
const repeat=16*.2032;
function masonry() {
  const random=seeded(15819);
  const map=canvasMap(512,512,c=>{
    c.fillStyle="#c6b39e";
    c.fillRect(0,0,512,512);
    for(let j=0;j<16;j++)for(let i=0;i<8;i++) {
      const x=i*64+(j%2)*32,y=j*32;
      const t=Math.floor(random()*17)-8;
      c.fillStyle=`rgb(${187+t},${116+t},${86+t})`;
      for(let u=x;u>=-32;u-=512) {
        c.fillRect(u+1,y+1,62.5,30.5);
        c.save();
        c.fillStyle="#fff3cc50";
        c.fillRect(u+1,y+1,62,1);
        c.fillStyle="#34170f57";
        c.fillRect(u+1,y+30,62,1.5);
        c.fillRect(u+62,y+2,1.5,28);
        c.restore();
      }
    }
    for(const tint of ["#522a1d33","#ffe2bf38"]) {
      c.fillStyle=tint;
      for(let i=0;i<4100;i++)c.fillRect(random()*512,random()*512,1+random()*3,1+random());
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}

export function marketWalls(city:City,x:number,face:number) {
  const walls:T.BoxGeometry[]=[];
  function wall(u:number,v:number,l:number,w:number) {
    const g=new T.BoxGeometry(l,3.9,w).translate(u,1.97,v);
    const {position:p,normal:n,uv}=g.attributes;
    for(let i=0;i<p.count;i++) {
      const a=p.getX(i)-x,b=p.getZ(i)-face;
      uv.setXY(i,(n.getX(i) ? b:a)/repeat,(n.getY(i) ? b:p.getY(i))/repeat);
    }
    walls.push(g);
    city.solids.add(u,v,l,w,3.9).overhang=0;
  }
  wall(x,face+7.5,25,.26);
  for(const s of [-1,1]) {
    wall(x+s*12.37,face+3.75,.26,7.5);
    wall(x+s*11,face,3,.27);
  }
  const mat=new T.MeshStandardMaterial({map:masonry(),roughness:.92});
  city.shade.receive(mat);
  const shell=new T.Mesh(mergeGeometries(walls),mat);
  shell.name="Alder Market masonry";
  city.world.add(shell);
}

const dark="#1b3237",steel="#758589",cap="#c6c8be";
const axis=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);

export function marketEnd(city:City,x:number,face:number,s:number) {
  const edge=x+s*12.5;
  const at=(d:number)=>edge+s*d;
  // Coordinates along the wall start at the entrance and run to the garden.
  const panel=(color:string,z:number,y:number,w:number,h:number,d:number,t:number)=>
    city.box(color,at(d),y,face+z,t,h,w,true);
  panel("#6b6961",3.75,.16,7.76,.28,.012,.06);
  panel(cap,3.75,.305,7.78,.052,.03,.094);
  for(const z of [.05,7.45])panel("#cfb699",z,1.96,.29,3.27,.018,.082);
  panel(dark,3.75,3.64,7.76,.34,.06,.136);
  panel("#ffb62d",3.75,3.476,7.76,.074,.078,.14);
  panel(steel,3.16,4.19,9.16,.077,.39,.064);

  // Rainwater head, strapped downpipe and a cast shoe over a small grate.
  panel(steel,7.03,3.56,.29,.43,.151,.191);
  panel(cap,7.03,3.684,.317,.059,.16,.208);
  panel(steel,7.03,1.778,.124,3.25,.118,.118);
  for(const y of [.53,1.99,3.23])panel(dark,7.03,y,.2,.054,.102,.178);
  panel(dark,7.03,.126,.16,.158,.18,.242);
  panel(steel,7.03,.031,.55,.019,.319,.406);
  for(let i=-3;i<=3;i++)panel(dark,7.03+i*.068,.042,.041,.006,.32,.35);

  // A hood keeps light off the coping. Keep the twin headlight footprints
  // clear below the fascia and the service boxes shallow beside the walk.
  panel(dark,3.75,2.73,4.356,.634,.046,.104);
  for(const z of [2.27,5.23]) {
    panel(steel,z,3.154,.55,.136,.137,.284);
    city.part("light","#ffefc0",at(.152),3.065,face+z,.194,.052,.454,true);
  }
  city.shade.pool(at(.52),face+3.75,4,false,.38);
  if(s===1) {
    // Meter, cut-off and two vertical feeds on the east side.
    for(const z of [.89,1.3]) {
      city.part("column",steel,at(.096),1.758,face+z,.052,3.364,.052,true);
      for(const y of [.71,2.47])panel(dark,z,y,.14,.036,.079,.116);
    }
    panel(dark,1.1,1.478,.848,1.164,.063,.141);
    panel("#abb4b2",1.1,1.478,.805,1.104,.128,.081);
    panel(steel,1.1,1.256,.749,.489,.168,.028);
    panel(dark,1.38,1.27,.053,.24,.194,.045);
    panel("#ffb62d",1.043,1.287,.391,.138,.187,.017);
    for(const [d,r,t,color] of [[.19,.323,.064,dark],[.225,.25,.024,cap]] as const)
      city.part("column",color,at(d),1.787,face+1.1,r,t,r,true,axis);
    panel(dark,1.1,1.787,.145,.063,.241,.015);
  } else {
    // On the opposite end the louvres sit under a projecting rain hood.
    panel(steel,1.13,1.79,1.272,1.35,.051,.108);
    panel(dark,1.13,1.79,1.161,1.244,.105,.025);
    for(let i=0;i<10;i++)panel("#94a7a9",1.13,1.255+.118*i,1.145,.053,.139,.072);
    panel(cap,1.13,2.475,1.407,.071,.12,.246);
  }
}
