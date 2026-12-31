import * as T from "three";
import {buildCanvasMap} from "../../aircraft/geometry";
import {meadowGrass} from "../aviation/fieldPlants";
import {seeded} from "../plan";

type Brush=CanvasRenderingContext2D;
type Roll=()=>number;
export const crownRadius=.197;

// Two side profiles, the bark and a row of four 256 px tiles. The
// horizontal sprays give the same tree a full crown seen from above.
function spray(c:Brush,x:number,y:number,dx:number,dy:number,width:number,color:string){
  const h=Math.hypot(dx,dy),a=dy*width/h,b=-dx*width/h;
  c.fillStyle=color;
  c.beginPath();
  c.moveTo(x,y);
  c.lineTo(x+dx*.4+a,y+dy*.4+b);
  c.lineTo(x+dx,y+dy);
  c.lineTo(x+dx*.4-a,y+dy*.4-b);
  c.fill();
}

const greens=["#132e29","#1b4034","#26533c","#366344","#48764b","#628e51","#86a357","#a7b96e"];
function shoot(c:Brush,r:Roll,x:number,y:number,dx:number,dy:number,tone:number){
  const color=greens[tone];
  spray(c,x,y,dx,dy,3.8,color);
  for(let i=0;i<11;i++){
    const u=.09+i*.074,k=(i%2 ? 1:-1)*(.16+r()*.25)*(1-u*.74);
    spray(c,x+dx*u,y+dy*u,dx*.29-dy*k,dy*.29+dx*k,1.28+r()*1.6,
      greens[tone+(r()>.65 ? 1:0)]);
  }
}

function* crown(c:Brush,r:Roll){
  // Branches hang below the collar on the long lower tiers. Towards
  // the leader they turn upward. Leave breaks between successive tiers.
  for(let i=0;i<28;i++){
    if(i%6===0)yield;
    const t=i/28,y=669-t*639;
    for(const side of [-1,1]){
      const h=y+r()*27,length=(173-156*t)*(.63+.36*r());
      const drop=(61-94*t)*(.74+r()*.38);
      c.beginPath();c.moveTo(192,h);
      c.quadraticCurveTo(192+side*length*.6,h+drop*.8+14,192+side*length,h+drop);
      c.strokeStyle="#54412c";c.lineWidth=4.7-3*t;c.stroke();
      const shade=Math.floor(r()*1.6+t*1.5);
      for(let j=0;j<34;j++){
        const f=.92*r(),px=192+side*f*length,py=h+drop*f+f*(1-f)*(28+drop*.6);
        const v=(r()-.51)*2,k=(1-f*.66)*(1-t*.42);
        const reach=(13+r()*26)*k;
        shoot(c,r,px,py,side*reach,(v*51-6)*k-4,Math.max(0,Math.min(6,Math.floor(1.5+shade-v*1.6+f*1.3))));
      }
    }
  }
  for(let j=0;j<19;j++)shoot(c,r,192,65+r()*84,(r()-.5)*38,-19-r()*36,2+j%5);
}

function branch(c:Brush,r:Roll){
  c.fillStyle="#67543d";
  c.beginPath();c.moveTo(120,256);c.lineTo(128,16);c.lineTo(136,256);c.fill();
  for(let i=0;i<28;i++){
    const y=223-i*7.2,k=y/256;
    for(const s of [-1,1]){
      const x=s*(35+65*k)*(.7+.35*r()),dy=-16-r()*51;
      spray(c,128,y,x,dy,3.4,greens[0]);
      const shade=Math.floor(r()*2+1.5*(1-k));
      for(let j=0;j<16;j++){
        const f=r();
        shoot(c,r,128+x*f,y+f*dy,s*(7+r()*23),-8-r()*27,
          Math.min(6,Math.floor(shade+f*2.9+r()*2)));
      }
    }
  }
}

function bark(c:Brush,r:Roll){
  c.fillStyle="#795639";c.fillRect(0,0,256,768);
  for(let j=0;j<1300;j++){
    const x=r()*256,y=r()*860,w=1.3+r()*8,h=6+r()*117;
    spray(c,x,y,r()*12-6,-h,w,j%3 ? "#3e2f2878":"#d5bc9285");
    if(j%3===1)spray(c,x-w*.5,y-5,-3,-h*.81,1.6,"#231d1a92");
  }
}

function salal(c:Brush,r:Roll){
  for(let i=0;i<57;i++){
    const x=34+r()*188,y=23+149*r()+Math.abs(x-128)*.67;
    spray(c,99+r()*58,260,x-128, y-260,4.2,"#493a23");
    for(let j=0;j<43;j++){
      const a=r()*Math.PI*2,d=r()*31,dy=Math.sin(a)*d;
      const green=Math.min(6,Math.floor(1.7+3*r()+(130-y-dy*3)/101));
      c.fillStyle=["#162f1e","#243e1a","#345521","#466831","#68853a","#87a34d","#acc270"][Math.max(0,green)];
      c.beginPath();c.ellipse(x+Math.cos(a)*d,y+dy,5+r()*8,3+r()*4,a,0,Math.PI*2);c.fill();
    }
  }
}

export function* forestMaterial(){
  const map=yield* buildCanvasMap(1024,1024,function*(c){
    const r=seeded(4713);
    for(let i=0;i<7;i++){
      const w=i<2 ? 384:256,h=i<3 ? 768:256;
      c.save();c.translate(i<3 ? 384*i:(i-3)*256,i<3 ? 0:768);
      c.beginPath();c.rect(3,3,w-6,h-6);c.clip();
      if(i<2)yield* crown(c,r);
      else if(i===2)bark(c,r);
      else if(i===3)branch(c,r);
      else if(i===4)salal(c,r);
      else meadowGrass(c,i===6);
      c.restore();
      yield;
    }
  });
  map.anisotropy=1;
  const material=new T.MeshLambertMaterial({map,alphaTest:.32,vertexColors:true,side:T.DoubleSide});
  // Reserve headroom for sunlit tips in the packed vertex colors.
  material.color.setScalar(1.6);
  // A twig is lit from the sky even when seen from below the bough.
  // On edge-on cards the longer derivative can erase individual
  // needles. Keep detail in the near mip without extra texture taps.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <map_fragment>","diffuseColor*=texture2D(map,vMapUv,-.75);")
      .replace("#include <normal_fragment_begin>",
        "#include <normal_fragment_begin>\nnormal*=faceDirection;");
  };
  return material;
}

// Buffer coordinates stay in tree heights. Sampling the painted crown
// and the bark together preserves one instanced draw per forest cell.
export function forestBrush(){
  const points:number[]=[],tints:number[]=[],normals:number[]=[],uv:number[]=[],indices:number[]=[];
  function vertex(x:number,y:number,z:number,u:number,v:number,nx:number,ny:number,nz:number,shade:number){
    points.push(x,y,z);
    normals.push(nx,ny,nz);
    tints.push(shade,shade,shade);
    uv.push(u/1024,1-v/1024);
  }
  function quad(){
    const a=points.length/3-4;
    indices.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));
    g.setAttribute("normal",new T.Int8BufferAttribute(Int8Array.from(normals,n=>Math.round(n*127)),3,true));
    g.setAttribute("color",new T.Uint8BufferAttribute(Uint8Array.from(tints,n=>Math.round(n*255/1.6)),3,true));
    g.setAttribute("uv",new T.Uint16BufferAttribute(Uint16Array.from(uv,n=>Math.round(n*65535)),2,true));
    g.setIndex(indices);
    return g;
  }
  return {vertex,quad,finish};
}

export function douglasFir(distant=false){
  const {vertex,quad,finish}=forestBrush(),r=seeded(9971);
  const sides=distant ? 4:6;
  for(let i=0;i<sides;i++)for(let j=0;j<2;j++){
    if(distant && j===1)continue;
    for(const k of [j,distant ? 2:j+1])for(const side of [i,i+1]){
      const a=side*2*Math.PI/sides,x=Math.cos(a),z=Math.sin(a);
      const radius=k===0 ? .028:k===1 ? .016:.002;
      vertex(x*radius,[-.07,.092,.993][k],z*radius,776+side*240/sides,[762,634,6][k],
        x,.035,z,k===1 ? 1.16:.52);
    }
    quad();
  }
  for(let i=0;i<3;i++){
    const a=i*Math.PI/3,x=Math.cos(a),z=Math.sin(a);
    for(const top of [0,1])for(const side of [-1,1]){
      const d=side*(.166+i*.014);
      vertex(x*d,top ? 1:.301+i*.027,z*d,192+384*(i%2)+side*189,top ? 3:765,
        x*side*.57,.82,z*side*.57,top ? 1.39:.68);
    }
    quad();
  }
  // Fan out from the trunk. The entire spray, including its two
  // outside corners, stays inside the radius used to clear road signs.
  for(let i=0;i<23;i++){
    const a=i*2.4,x=Math.cos(a),z=Math.sin(a),t=i/23;
    const radius=crownRadius*(1-.78*t)*(.87+.13*r()),h=.402+t*.522;
    const drop=(.075-.123*t)*(.71+r()*.39),tilt=r()-.5;
    if(distant && i%4)continue;
    for(const tip of [0,1])for(const side of [-1,1]){
      const reach=tip ? radius*.9:0,width=radius*side*(tip ? .43:.254);
      vertex(x*reach+z*width,h+width*tilt-drop*tip,z*reach-x*width,128+side*125,tip ? 771:1021,
        x*.56,.83,z*.56,tip ? 1.1+t*.45:.42+t*.48);
    }
    quad();
  }
  return finish();
}
