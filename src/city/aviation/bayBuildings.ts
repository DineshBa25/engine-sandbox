import * as T from "three";
import {bay} from "../../aircraft/gannet";
import {canvasMap} from "../../aircraft/geometry";
import type {Lighting} from "../lighting";
import {type obstacles,seeded} from "../plan";

type XY=[number,number];
export type Skyline=ReturnType<typeof bayBuildings>;
export type Solids=ReturnType<typeof obstacles>;

// One mipmapped sheet for all blocks. The three channels hold frame
// highlights, glazing and occupancy, so distant windows filter together.
function windows(light:Lighting){
  const random=seeded(771);
  const sheet=canvasMap(512,512,c=>{
    c.fillStyle="#000";c.fillRect(0,0,512,512);
    for(let i=0;i<32;i++)for(let j=0;j<32;j++){
      const x=i*16,y=j*16;
      const tint=130+Math.floor(random()*106);
      const room=random()<.27 ? 80+Math.floor(random()*175):0;
      c.fillStyle="rgb(0,"+tint+","+room+")";
      c.fillRect(x+1,y+2,14,11);
      c.fillStyle="#001e04";
      c.fillRect(x+1,y+1,14,2);
      c.fillRect(x+7,y+3,1,10);
      c.fillStyle="#810000";
      c.fillRect(x,y+13,16,1);
    }
  });
  sheet.wrapS=sheet.wrapT=T.RepeatWrapping;
  sheet.colorSpace=T.NoColorSpace;
  const mat=new T.MeshStandardMaterial({map:sheet,vertexColors:true,roughness:.76});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.night=light.lamps;
    shader.fragmentShader="uniform float night;\n"+shader.fragmentShader
      .replace("#include <map_fragment>",`
        vec3 room=texture2D(map,vMapUv).rgb*step(.01,vMapUv.x);
        vec3 sky=vec3(.105,.245,.308)*(.62+.38*room.g);
        diffuseColor.rgb=mix(diffuseColor.rgb,sky*diffuseColor.rgb+.024,room.g)+room.r*.19;
      `).replace("#include <emissivemap_fragment>",`
        totalEmissiveRadiance+=vec3(1.,.665,.315)*room.b*night*1.36;
      `);
  };
  return mat;
}

// Build only the four visible sides, corner facets and roof. Each storey
// occupies one row of the sheet, with a different start for each wall.
export function bayBuildings(solids:Solids){
  const positions:number[]=[],colors:number[]=[],uv:number[]=[],indices:number[]=[];
  const tint=new T.Color(),rand=seeded(6813);
  function vertex(x:number,y:number,z:number,s:number,t:number){
    positions.push(x,y,z);uv.push(s,t);
    colors.push(tint.r,tint.g,tint.b);
  }
  function building(d:number,u:number,y:number,w:number,l:number,h:number,paint:string,cut=0){
    const x=-d,z=-u,top=y+h,a=x-w/2,b=x+w/2,c=z-l/2,e=z+l/2;
    const ring:XY[]=cut ? [[a+cut,c],[b-cut,c],[b,c+cut],[b,e-cut],[b-cut,e],[a+cut,e],[a,e-cut],[a,c+cut]]:
      [[a,c],[b,c],[b,e],[a,e]];
    tint.set(paint);
    for(let i=0;i<ring.length;i++){
      const [x0,z0]=ring[i],[x1,z1]=ring[(i+1)%ring.length];
      const p=positions.length/3,offset=1+Math.floor(32*rand())/32;
      const spans=Math.max(1,Math.round(Math.hypot(x0-x1,z0-z1)/3.1));
      const floors=Math.max(1,Math.round(h/3.55));
      const right=offset+spans/32,t=Math.floor(32*rand())/32;
      vertex(x0,y,z0,offset,t);vertex(x0,top,z0,offset,t+floors/32);
      vertex(x1,top,z1,right,t+floors/32);vertex(x1,y,z1,right,t);
      indices.push(p,p+1,p+2,p,p+2,p+3);
    }
    const p=positions.length/3;
    tint.set(rand()<.5 ? "#919790":"#a8ada8");
    for(const [x,z] of ring)vertex(x,top,z,0,0);
    for(let i=2;i<ring.length;i++)indices.push(p,p+i,p+i-1);
    solids.add(bay.x+x,bay.z+z,w,l,top,y,cut ?
      (px,pz,r)=>Math.abs(px-bay.x-x)+Math.abs(pz-bay.z-z)<(w+l)/2-cut+Math.SQRT2*r:undefined);
    return top;
  }
  function finish(root:T.Group,light:Lighting){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const towers=new T.Mesh(geo,windows(light));
    towers.name="Gannet Bay • waterfront buildings";
    root.add(towers);
  }
  return {building,finish};
}
