import * as T from "three";
import {buildCanvasMap} from "../../aircraft/geometry";
import {seeded} from "../plan";
import type {Lighting} from "../lighting";
import {tunnelRows} from "./farmGround";

type Brush=CanvasRenderingContext2D;
const spacing=.75,plants=72;
export const station=(i:number)=>(i-(plants-1)*.5)*spacing;
export const trussHeight=(i:number)=>1.22+.24*Math.sin(2.545*i);
export const trussReach=.31;

// Four plant silhouettes grown from compound leaves. A dark underside,
// saw-toothed edge and narrow midrib keep the canopy legible up close.
function* foliage(c:Brush){
  const random=seeded(74279);
  c.save();c.scale(1.5,1.5);
  const leaf=(x:number,y:number,length:number,angle:number)=>{
    c.save();
    c.translate(x,y);c.rotate(angle);c.scale(length,length);
    const n=random();
    c.fillStyle=n<.2 ? "#143b24":n<.6 ? "#2c5322":"#426325";
    c.beginPath();c.moveTo(0,0);
    for(const s of [1,-1]){
      for(let j=1;j<=12;j++){
        const t=s===1 ? j/12:1-j/12;
        c.lineTo(t,Math.sin(t*3.14)*s*(j%2 ? .134:.207)+.093*t*t);
      }
    }
    c.closePath();c.fill();
    c.fillStyle=n<.2 ? "#3c6b36":n<.6 ? "#5e8139":"#94a339";
    c.beginPath();c.moveTo(.03,0);
    for(let j=1;j<=12;j++){
      const t=j/12;
      c.lineTo(t,-Math.sin(t*3.14)*(j%2 ? .14:.21)+.093*t*t);
    }
    c.quadraticCurveTo(.48,.015,0,0);c.fill();
    c.lineWidth=.01;c.strokeStyle="#c4cc7e";c.beginPath();
    c.moveTo(0,0);c.quadraticCurveTo(.49,0,.87,.074);c.stroke();
    c.restore();
  };
  for(let n=0;n<4;n++){
    c.save();c.translate(128+n*256,632);c.scale(1,-1);
    c.beginPath();c.rect(-126,0,252,632);c.clip();
    c.fillStyle="#e3d8ac";c.fillRect(-1.47,0,2.94,632);
    let x=0;
    for(let k=0;k<21;k++){
      const y=34+k*26;
      const dir=(k%2 ? 1:-1)*(n%2 ? -1:1);
      const dx=(.5-random())*27,span=57+random()*31,up=18+random()*40;
      c.beginPath();c.moveTo(x,y-35);c.lineTo(dx,y);c.strokeStyle="#649039";c.lineWidth=5;c.stroke();
      x=dx;
      c.save();c.translate(x,y);c.scale(dir,1);
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(span*.52,up,span,up*.55);
      c.lineWidth=3;c.strokeStyle="#90ac4f";c.stroke();
      for(let j=2;j<=9;j++){
        const t=j/9;
        leaf(t*span,up*(2*t-1.45*t*t),29+random()*21,
          (j===9 ? -.24:(j%2 ? .89:-1.01))+.48*random()-.37*t);
      }
      c.restore();
      if(k===4+n%3 || k===10+n%2 || k===17-n%3){
        const ripe=k<7;
        c.save();c.translate(x,y+14);c.scale(dir,1);
        c.beginPath();c.moveTo(0,0);c.lineTo(52,-17);c.lineTo(65,-59);
        c.strokeStyle="#749432";c.lineWidth=3;c.stroke();
        for(let f=0;f<4;f++){
          const a=44+f*9+(f%2)*14,b=-23-f*11;
          const r=10+4*random();
          const bloom=c.createRadialGradient(a-4,b+4,.8,a,b,r);
          bloom.addColorStop(0,ripe ? "#ffb96e":"#c5cd78");
          bloom.addColorStop(.38,ripe ? (f===2 ? "#fc831e":"#ec4822"):"#90aa44");
          bloom.addColorStop(.87,ripe ? "#ad2215":"#4d722f");
          bloom.addColorStop(1,ripe ? "#72180b":"#305326");
          c.fillStyle=bloom;
          c.beginPath();c.ellipse(a,b,r,r*.91,0,0,6.284);c.fill();
          c.fillStyle=ripe ? "#ffd898":"#e6ee8b";
          c.beginPath();c.ellipse(a-5,b+5,2,1.1,.47,0,6.284);c.fill();
          c.fillStyle="#426728";c.beginPath();
          for(let j=0;j<10;j++){
            const reach=j%2 ? 3:9;
            c.lineTo(a+Math.cos(j*.6283)*reach,b+r-2+Math.sin(j*.6283)*reach*.47);
          }
          c.fill();
        }
        c.restore();
      }
      if(k>15 && k%2){
        for(let j=0;j<5;j++){
          c.fillStyle="#ffcf35";c.beginPath();
          c.ellipse(x+dir*46+Math.cos(j*1.257)*5,y+Math.sin(j*1.257)*5,5,2.66,j*1.257,0,6.284);
          c.fill();
        }
      }
    }
    c.restore();
    yield;
  }
  c.restore();
}

export function* vines(light:Lighting){
  const map=yield* buildCanvasMap(1536,960,foliage);
  const random=seeded(9053),positions:number[]=[],normals:number[]=[],uv:number[]=[],indices:number[]=[],color:number[]=[];
  for(const x of tunnelRows){
    for(let i=0;i<plants;i++){
      const z=station(i),yaw=(random()-.5)*.91,value=.53+.51*random();
      for(let j=0;j<2;j++){
        const tile=Math.floor(random()*4),angle=yaw+j*Math.PI/2;
        const w=.437+random()*.057,a=w*Math.cos(angle),b=w*Math.sin(angle);
        const p=positions.length/3;
        for(const k of [0,1,2,3]){
          const side=k===0 || k===3 ? -1:1,up=k<2 ? 0:1;
          positions.push(x+side*a,2.48*up,z+side*b);
          normals.push(-Math.sin(angle)*.64,.768,Math.cos(angle)*.64);
          uv.push((tile+(side<0 ? .004:.996))*.25,up);
          const f=value*(up ? 1.04:.49);
          color.push(f,f,.91*f);
        }
        indices.push(p,p+1,p+2,p,p+2,p+3);
      }
    }
  }
  const geometry=new T.BufferGeometry().setIndex(indices)
    .setAttribute("position",new T.Float32BufferAttribute(positions,3))
    .setAttribute("normal",new T.Float32BufferAttribute(normals,3))
    .setAttribute("uv",new T.Float32BufferAttribute(uv,2))
    .setAttribute("color",new T.Float32BufferAttribute(color,3));
  const material=new T.MeshLambertMaterial({vertexColors:true,alphaTest:.38,map,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.dusk=light.lamps;
    shader.vertexShader="varying vec2 row;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      row=position.xz;`);
    shader.fragmentShader="varying vec2 row; uniform float dusk;\n"+shader.fragmentShader
      .replace("#include <alphatest_fragment>",`
        #include <alphatest_fragment>
        float sun=.55+.45*cos(.8240243*row.y);
        float lux=(.36+.73*sun)*(1.-smoothstep(1.,5.7,abs(row.x)));
        totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.21),vec3(1.,.713,.411)*lux,dusk);`);
  };
  return {geometry,material};
}
