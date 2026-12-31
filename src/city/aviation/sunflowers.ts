import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {seeded} from "../plan";
import {cityView} from "../visibility";
import {fieldRise} from "./farmGround";
import {sprays} from "./foliage";
import type {FarmDetail} from "./farmDetail";
import {aisle,gate,plot,ridge,rowZ,seedPitch,verge,vergeRows,headlandTrack} from "./sunflowerPlot";

// The head and foliage share one sheet. The disk spirals are laid out
// in phyllotactic order so the seed pattern survives close inspection.
function flowerSheet(){
  const random=seeded(7361);
  const map=canvasMap(1024,512,c=>{
    c.save();c.translate(256,256);
    for(let layer=0;layer<2;layer++)for(let i=0;i<31;i++){
      c.save();c.rotate((i+.43*layer+random()*.22)*2*Math.PI/31);
      const r=245-21*layer-23*random();
      c.fillStyle=layer ? i%3 ? "#ffdd35":"#ffe24d":i%4 ? "#f9a519":"#ffbf1e";
      c.beginPath();c.moveTo(77,-10);c.bezierCurveTo(117,-13,r-57,-40,r,1);
      c.bezierCurveTo(r-52,21,r-57,28,77,13);c.fill();
      c.strokeStyle="#e6851580";c.lineWidth=3;c.beginPath();
      c.moveTo(103,-2);c.quadraticCurveTo(166,7,r-7,0);c.stroke();c.restore();
    }
    c.globalCompositeOperation="source-atop";
    for(let i=0;i<6;i++){
      c.fillStyle="#a3400023";c.beginPath();c.arc(0,0,113+i*10,0,Math.PI*2);c.fill();
    }
    c.globalCompositeOperation="source-over";
    c.fillStyle="#98411a";c.beginPath();c.arc(0,0,116,0,Math.PI*2);c.fill();
    for(let i=0;i<822;i++){
      const r=4*Math.sqrt(i),a=i*2.399963;
      c.fillStyle=r>105 ? i%2 ? "#ffa521":"#ee791c":r>73 ? i%3 ? "#5f2c0d":"#894116":i%5 ? "#3e220e":"#693c0f";
      c.beginPath();c.ellipse(r*Math.cos(a),r*Math.sin(a),4.6,4.1,a,0,Math.PI*2);c.fill();
    }
    c.restore();c.translate(768,0);
    // The stalk sheet is narrow in world space. Draw the leaf silhouettes
    // and their veins at the same aspect as the planted geometry.
    c.scale(2.25,1);
    c.fillStyle="#466734";c.beginPath();c.moveTo(-6,512);c.lineTo(5,512);
    c.lineTo(3,4);c.lineTo(-3,4);c.fill();
    c.fillStyle="#a2ac44";c.fillRect(-3,5,2.7,507);
    for(let j=0;j<12;j++){
      c.save();c.translate(0,447-j*36);
      const size=.99-Math.abs(j-4)*.053;
      c.scale(j%2 ? size:-size,size);
      c.rotate(.18*random()-.08);
      c.strokeStyle="#7d9936";c.lineWidth=3.6;c.beginPath();
      c.moveTo(0,0);c.quadraticCurveTo(17,-24,44,-20);c.stroke();
      c.fillStyle=["#65812b","#447131","#92a939","#658b37"][j%4];
      c.beginPath();c.moveTo(35,-19);c.bezierCurveTo(18,-56,86,-61,100,17);
      c.bezierCurveTo(79,-5,23,9,35,-19);c.fill();
      c.strokeStyle="#c2d456ad";c.lineWidth=1.9;
      c.beginPath();c.moveTo(32,-19);c.quadraticCurveTo(68,-27,98,15);c.stroke();
      for(let k=0;k<4;k++){
        const x=40+k*11,y=-20+k*k;
        c.beginPath();c.moveTo(x+6,y-20+k*2);c.lineTo(x,y);c.lineTo(x+4,y+14);c.stroke();
      }
      c.restore();
    }
  });
  map.anisotropy=2;
  return map;
}

function sunflower(near:boolean){
  const position:number[]=[],uv:number[]=[],normal:number[]=[],color:number[]=[],indices:number[]=[];
  for(let j=0;j<(near ? 2:1);j++){
    const k=position.length/3;
    for(const h of [0,1])for(const i of [-1,1]){
      const r=i*(j ? .315:.365);
      position.push(j ? r:0,h*1.711,j ? 0:r);
      normal.push(j ? i*.38:0,.925,j ? 0:i*.38);
      color.push(.45+h*.56,.47+h*.56,.38+h*.42);
      uv.push(.75+.243*i,h);
    }
    indices.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  // A shallow curved disk on the end of the stalk. Vary its normals
  // across the face so the petals pick up side light as the sun moves.
  const hub=position.length/3,sides=near ? 12:4;
  if(near){
    position.push(-.012,1.7,0);uv.push(.25,.5);normal.push(-.57,.82,0);color.push(1,1,1);
  }
  for(let i=0;i<sides;i++){
    const angle=(i+(near ? 0:.5))*Math.PI*2/sides;
    const u=Math.cos(angle)*(near ? 1:Math.SQRT2),v=Math.sin(angle)*(near ? 1:Math.SQRT2);
    position.push(-.042+v*.032,1.7+.192*v,.192*u);
    normal.push(-.56,.82+.22*v,.33*u);color.push(.99,.97,1);
    uv.push(.25+.249*u,.5+.498*v);
    if(near)indices.push(hub,hub+1+i,hub+1+(i+1)%sides);
  }
  // At range keep the same rim, atlas and lighting normals. A diagonal
  // replaces the centre vertex of the shallow cup beyond the close rows.
  if(!near)indices.push(hub,hub+1,hub+2,hub+2,hub+3,hub);
  const g=new T.BufferGeometry().setIndex(indices);
  for(const [name,a,n] of [["position",position,3],["normal",normal,3],["color",color,3],["uv",uv,2]] as const)
    g.setAttribute(name,new T.Float32BufferAttribute(a,n));
  g.computeBoundingSphere();
  g.boundingSphere!.radius+=.085;
  return g;
}

export function* sunflowerWalk(parent:T.Group,leaves:T.Material,view=cityView(parent),detail?:FarmDetail){
  const random=seeded(36508),time={value:0};
  const mat=new T.MeshLambertMaterial({map:flowerSheet(),side:T.DoubleSide,alphaTest:.34,vertexColors:true});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.fieldTime=time;
    shader.vertexShader="uniform float fieldTime;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vec2 patchXZ=instanceMatrix[3].xz;
      float wind=sin(fieldTime*1.65+dot(patchXZ,vec2(.65,.38)));
      transformed.z+=position.y*position.y*(.012*wind+.005*sin(fieldTime*2.7+patchXZ.y*1.4));
    `);
    // The back carries a green receptacle and pointed sepals. Use
    // the existing alpha silhouette so the rays line up exactly both ways.
    shader.fragmentShader=shader.fragmentShader.replace("#include <alphatest_fragment>",`
      #include <alphatest_fragment>
      if(!gl_FrontFacing && vMapUv.x<.5){
        vec2 disk=vMapUv*vec2(2.,1.)-.5;
        float r=length(disk);
        float ribs=cos(19.*atan(disk.y,disk.x));
        float back=1.-smoothstep(.249,.26,r-.058*ribs);
        vec3 calyx=mix(vec3(.036,.069,.013),vec3(.21,.287,.037),r*2.2+.12*ribs);
        diffuseColor.rgb=mix(diffuseColor.rgb*.78,calyx,back);
      }
    `).replace("#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nnormal*=faceDirection;");
  };
  mat.customProgramCacheKey=()=>"orchard-sunflowers";
  // The row ends are close to the footpath. Retain every head and
  // the same texture coordinates at range, with a simpler cup and
  // a single leaf spray. Share each camera selection with the mirrors.
  const plant=new T.Object3D(),tints=new Map<T.Matrix4,T.Color>();
  function flower(x:number,z:number,yaw:number,rng:()=>number){
    const scale=.81+.29*rng(),h=.83+.21*rng()+.074*Math.sin(x*.78+z*.23);
    plant.position.set(x,fieldRise(x,z)-.104,z);
    plant.rotation.set(rng()*.15-.075,yaw+rng()*1.21-.605,.16*rng()-.035);
    plant.scale.set(scale,h,scale);plant.updateMatrix();
    tints.set(plant.matrix.clone(),new T.Color().setRGB(.91+.27*rng(),.73+.36*rng(),.75+.29*rng()));
  }
  for(let row=0;row<plot.rows;row++){
    if(aisle(row))continue;
    for(let i=0;i<plot.plants;i++){
      if(random()<.034)continue;
      const x=plot.x+i*seedPitch+.09*(random()-.5),z=rowZ(row)+.14*(random()-.5);
      flower(x,z,0,random);
    }
  }
  // The field facing the road gets its own seed so the garden, verge
  // and wheat never change each other's plant positions or colour.
  const roadside=seeded(76214);
  for(const [j,{x,count}] of vergeRows.entries()){
    for(let i=0;i<count;i++){
      if(roadside()<.028)continue;
      const z=verge.z-i*seedPitch;
      flower(x+.13*(roadside()-.5),z+.09*(roadside()-.5),-1.21,roadside);
    }
    if(j%12===0)yield;
  }
  const plants=new T.InstancedMesh(sunflower(true),mat,tints.size);
  const field=new T.InstancedMesh(sunflower(false),mat,tints.size);
  plants.name="Orchard Farm / sunflower rows";
  field.name="Orchard Farm / distant sunflowers";
  parent.add(plants,field);
  const close=view.batch(plants,tints),far=view.batch(field,tints);
  let lastX=Infinity,lastZ=Infinity;
  function select(x:number,z:number){
    const change=(x-lastX)**2+(z-lastZ)**2>.75**2;
    if(change){
      lastX=x;lastZ=z;
      close.candidates.length=far.candidates.length=0;
      for(const pose of tints.keys()){
        const e=pose.elements,d=(e[12]-x)**2+(e[14]-z)**2;
        if(d<195**2)(d<9**2 ? close:far).candidates.push(pose);
      }
    }
    close.draw(change);far.draw(change);
  }
  yield;
  const stems=sprays();
  for(const side of [-1,1]){
    for(let j=0;j<(side<0 ? 221:30);j++){
      const z=gate.z+side*(gate.span/2+j*.217+.18),x=gate.x-.37+random()*.46;
      stems.tuft(4,x,fieldRise(x,z)-.134,z,.68,.32+random()*.31,j,"#fffafa",2);
      if(random()<.44)stems.tuft(5,x-.26,fieldRise(x,z)-.14,z,.59,.4+random()*.32,j*.25,"#fffafa",2);
      if(j%13===7)stems.tuft(2,x-.22,fieldRise(x,z)-.21,z,1.85,.92+random()*.27,j);
    }
  }
  const hedge=new T.Mesh(stems.finish(),leaves);
  hedge.name="Orchard Farm / field margin";
  parent.add(hedge);
  // Keep enough overlap to close the rows at the largest planting offset.
  // With 48 groups on a 64 m row their centres stay within 1.48 m.
  const straw=sprays(),groups=48,pitch=ridge.length/groups;
  for(let j=0;j<ridge.width;j++){
    if(j%12===4 || j%12===5)continue;
    // Keep the heads near the same scale as the grain beside the house.
    // Leave the paired wheel tracks open all the way up the slope.
    for(let i=0;i<groups;i++){
      const x=ridge.x+(i+.5)*pitch+(random()-.5)*.14,z=ridge.z+j+.38+random()*.22;
      straw.tuft(6,x,fieldRise(x,z)-.18,z,1.54,1.10+random()*.22,.24*(random()-.5),
        j%4 ? "#fff4d6":"#ebdea8",i===0 || j%2 ? 2:1);
    }
    if(j%16===0)yield;
  }
  const wheat=new T.Mesh(straw.finish(),leaves);
  wheat.name="Orchard Farm / ridge wheat";
  parent.add(wheat);
  // A long corner of this field can just graze the road camera. Keep
  // 12 cm around every packet for the full sway of the leaf shader.
  detail?.(wheat,wheat,.12,8);
  return (x:number,z:number,seconds:number)=>{
    time.value=seconds;
    hedge.visible=(x-plot.x)**2+(z-rowZ(25))**2<195**2;
    plants.visible=field.visible=hedge.visible || (x-headlandTrack)**2+(z-verge.z+8)**2<195**2;
    if(plants.visible)select(x,z);
    wheat.visible=(x-ridge.x-ridge.length/2)**2+(z-ridge.z-ridge.width/2)**2<252**2;
  };
}
