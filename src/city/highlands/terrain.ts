import { buildNow } from "../entry";
import * as T from "three";
import { buildCanvasMap } from "../../aircraft/geometry";
import {bands,edge,ledge,ridgeEnd,rowAt,stride,tracks,trailHalfWidth,trailStart} from "./route";
import type {City} from "../scenery";
import {villa,lane,run} from "../parking/sites";
import {normalScale,passBay} from "./highway";
import {shadeForest,type ForestFloor} from "./forestFloor";
import {highwayPaint} from "./highwayPaint";
import {partition} from "../partition";

function* material(city:City,floor?:ForestFloor) {
  // One repeating atlas: asphalt, rutted earth, gravel and forest floor.
  const map=yield* buildCanvasMap(1024,1024,function*(c){
    let seed=844;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    for(const [i,color] of ["#505760","#a88663","#958970","#919673"].entries()) {
      const x=i*256;
      c.fillStyle=color;
      c.fillRect(x,0,256,1024);
      if(i===1) for(const t of [91,150]) {
        for(let j=0;j<1024;j++) {
          if(j%512===0)yield;
          const rut=x+t+6*Math.sin(j*Math.PI/256);
          c.fillStyle="#62452873";
          c.fillRect(rut,j,13,1);
          c.fillStyle="#e6cf9a77";
          c.fillRect(rut+1,j,2,1);
          if(j%8<3) {
            c.fillStyle="#53341844";
            c.fillRect(rut+2,j,10,1);
          }
        }
      }
      for(let j=0;j<17800;j++) {
        if(j%1536===0)yield;
        c.fillStyle=i ? (j%3 ? "#24170519":"#fff1ce33"):(j%3 ? "#14191e38":"#f2ede422");
        c.fillRect(x+rand()*252,rand()*1024,rand()*(i ? 4:1.5),rand()*5);
      }
    }
    // Faint longitudinal paving joints. Lane paint follows the survey.
    c.fillStyle="#171d231d";
    for(const x of [58,103,153,198])c.fillRect(x,0,1,1024);
  });
  map.wrapT=T.RepeatWrapping;
  map.anisotropy=1;
  // All survey strips face up. Cull their undersides to keep distant
  // back faces from showing through the ridge at grazing angles.
  const mat=new T.MeshLambertMaterial({map,vertexColors:true});
  if(floor)mat.addEventListener("dispose",()=>floor.map.dispose());
  mat.onBeforeCompile=shader=>{
    // Preserve the survey triangles, but map a repeating grass texture
    // across the huge slopes instead of stretching one strip over 400 m.
    shader.vertexShader="varying vec2 surface;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nsurface=position.xz+vec2(position.y*.31,0.);");
    shader.fragmentShader="varying vec2 surface;\n"+shader.fragmentShader.replace("#include <map_fragment>",`
      vec2 texel=vMapUv;
      #include <highway_paint>
      if(texel.x>.75){
        vec2 field=surface/vec2(12.,37.);
        texel=vec2(.757+.235*fract(field.x),field.y);
        vec3 soil=textureGrad(map,texel,dFdx(field)*vec2(.235,1.),dFdy(field)*vec2(.235,1.)).rgb;
        float patches=sin(field.x*.66+1.43*sin(field.y*1.77))+.74*sin(field.y*4.64+sin(field.x*1.4));
        vec3 grass=mix(soil*1.74,vec3(.32,.46,.22),.39+.136*patches);
        vec2 blades=surface*vec2(.34,.092);
        float speck=textureGrad(map,vec2(.757+.235*fract(blades.x),blades.y),
          dFdx(blades)*vec2(.235,1.),dFdy(blades)*vec2(.235,1.)).r;
        grass*=.88+.78*(speck-.21)+.105*patches;
        // The U coordinate above .75 carries the blend into the outer
        // slopes. Leave the painted road, gravel and grass verge alone.
        float uphill=clamp((vMapUv.x-.77)*5.,0.,1.);
        float heather=.91+.085*patches+.11*sin(field.y*1.4+sin(field.x*.7)+field.x*.4);
        diffuseColor.rgb*=mix(grass,vec3(heather),uphill);
        // Scuffed stone path from the gravel shoulder to the guide.
        if(abs(surface.y-${passBay.z}.)<8.) {
          vec2 path=surface-vec2(${(rowAt(trailStart).x+rowAt(trailStart).y*.31-11).toFixed(2)},${passBay.z-.3});
          vec2 edge=abs(path)-vec2(1.46,5.12);
          float lip=length(max(edge,vec2(0.)))+.13*sin(path.y*4.)+.42*(speck-.21);
          vec3 gravel=vec3(.264,.214,.148)*(.69+.95*soil.r+.79*(speck-.21));
          diffuseColor.rgb=mix(gravel,diffuseColor.rgb,smoothstep(.72,1.38,lip));
        }
      }else{
        #include <map_fragment>
      }`);
    highwayPaint(shader,city);
    if(floor)shadeForest(shader,floor,city.lamps);
  };
  return mat;
}
const terrainColors=["#789362","#728e63","#74915e","#92986b","#9a975e"];
// Negative indices refer to the road edges, nonnegative ones to
// the banks sampled by groundAt.
const left=-1,right=-2,trackLeft=-3,trackRight=-4;
export const terrain=buildNow(buildTerrain);

export function* buildTerrain(city:City,floor?:ForestFloor) {
  const mat=yield* material(city,floor);
  let station=0;
  const roadTiles:T.Mesh[]=[];
  const slopes:{mesh:T.Mesh;trim:ReturnType<typeof partition>}[]=[];
  // Resolve the small palette once per build, including color management.
  const palette=new Map<string,T.Color>();
  const forest=new T.Color("#445e49"),rock=new T.Color("#72776f"),top=new T.Color("#cbd4d2");
  const shade=new T.Color();
  const verge=new T.Color("#b4aa74"),pasture=new T.Color("#809860");
  for(let z0=edge;z0<ridgeEnd;z0+=300) {
    const z1=Math.min(z0+300,ridgeEnd);
    for(const far of [false,true]) {
      const lateral:number[]=[],points:number[]=[],rgb:number[]=[],uv:number[]=[],faces:number[]=[];
      // Both detail levels share colour, UVs and normals along the
      // hillsides. The survey is quantized to half metres along the road.
      const links=new Int32Array((2*(z1-z0)+1)*bands.length).fill(-1);
      const corners=new Int32Array(4);
      let rows=0;
      for(let z=z0;z<z1;) {
        const next=Math.min(z1,z+(far ? 20:stride(z)));
        const a=rowAt(z),b=rowAt(next);
        function strip(i:number,j:number,tile:number,tint:string,side:number) {
          let corner=0;
          const cut=!far && z>=villa.z-lane && z<villa.z+lane && side===1 && i>=0;
          if(cut && a.x+a.w+bands[i]>=villa.x && a.x+a.w+bands[j]<=villa.x+run)return;
          let color=palette.get(tint);
          if(!color) {
            color=new T.Color(tint);
            palette.set(tint,color);
          }
          const asphalt=tile===0;
          for(const row of [a,b]) {
            const {x,y,w,z:along,heights}=row;
            const scale=asphalt ? normalScale(along):1;
            if(asphalt && !far && row===b)station+=Math.hypot(b.z-a.z,b.x-a.x,b.y-a.y);
            for(const idx of [i,j]) {
              const road=idx<0;
              const d=road ? 0:bands[idx];
              const shared=tile===3 && !road && Math.abs(d)>=86;
              const address=2*(along-z0)*bands.length+idx;
              if(shared && links[address]>=0){
                corners[corner++]=links[address];
                continue;
              }
              const vertex=points.length/3;
              corners[corner++]=vertex;
              if(shared)links[address]=vertex;
              const width=idx===trackLeft || idx===trackRight ? trailHalfWidth:w;
              let offset=road ? (idx===left || idx===trackLeft ? -width:width):side*w+d;
              if(cut && idx===i && x+offset>=villa.x && x+offset<villa.x+run)offset=villa.x+run-x;
              const h=road ? y:heights[idx];
              const blend=tile===3 ? T.MathUtils.smoothstep(Math.abs(d),80,290):0;
              const u=tile===3 ? .77+.2*blend:(tile*256+(idx===i ? 6:250))/1024;
              points.push(x+offset,h,along);
              if(floor)lateral.push(Math.round(offset*16));
              if(blend){
                const level=h+39*Math.sin(offset/97+along/218);
                shade.copy(forest).lerp(rock,T.MathUtils.smoothstep(level,205,446))
                  .lerp(top,T.MathUtils.smoothstep(level,495,710)).lerp(color,1-blend);
                rgb.push(shade.r,shade.g,shade.b);
              }else if(tile===3 && Math.abs(d)<86){
                const border=Math.abs(d)+Math.sin(along*.28)+Math.sin(along*.41+.73)*.59;
                shade.copy(verge).lerp(pasture,T.MathUtils.smoothstep(border,1.5,7));
                rgb.push(shade.r,shade.g,shade.b);
              }else rgb.push(color.r,color.g,color.b);
              if(asphalt)uv.push(.125+offset*scale/128,(far ? along:station)/40);
              else uv.push(u,along/(tile===1 ? 24:40));
            }
          }
          faces.push(corners[0],corners[2],corners[3],corners[0],corners[3],corners[1]);
        }
        const dirt=z>=trailStart;
        // Road deck spans the creek independently from the banks below.
        if(z>=6234) strip(left,right,3,"#819a62",1);
        else if(dirt && !far) {
          // The ruts have a fixed vehicle track even when the road widens
          // into a turnout. Fill the extra ground with unmarked gravel.
          if(a.track && b.track) {
            const count=tracks.length,k=points.length/3;
            for(const row of [a,b]) for(let i=0;i<count;i++) {
              const u=tracks[i],height=row.track![i];
              const stone=ledge(u,row.z);
              const shade=T.MathUtils.clamp(.933+(height-row.y)*1.84,.416,1.18);
              points.push(row.x+u,height,row.z);
              if(floor)lateral.push(Math.round(u*16));
              rgb.push(shade*(1-stone*.54),shade*(1-stone*.314),shade*(1+stone*.41));
              uv.push((384+122*u/trailHalfWidth)/1024,row.z/24);
            }
            for(let j=k;j<k+count-1;j++) faces.push(j,j+count,j+count+1,j,j+count+1,j+1);
          } else strip(trackLeft,trackRight,1,"#ffffff",1);
          if(a.w>trailHalfWidth || b.w>trailHalfWidth) {
            strip(left,trackLeft,2,"#ffeece",1);
            strip(trackRight,right,2,"#ffeece",1);
          }
        } else strip(left,right,dirt ? 1:0,"#ffffff",1);
        for(const sign of [-1,1]) {
          const mid=(bands.length-1)/2;
          for(let i=0;i<mid;) {
            // Keep the outer survey bands. Jumping straight from the
            // lower valley to 680 m and 1820 m made a triangular skyline.
            const j=far && i<9 ? i+3:i+1;
            const d=bands[mid+j],idx=mid+sign*i;
            const color=d>400 ? "#7d877b":d>80 ? terrainColors[(i+(sign+1)+Math.floor(z/140))%5]:
              d<4 ? "#e2d8c7":d<10 ? "#aaac77":"#819a62";
            const other=mid+sign*j;
            strip(Math.min(idx,other),Math.max(idx,other),i===0 ? 2:3,color,sign);
            i=j;
          }
        }
        z=next;
        // The rutted road has up to 600 cross sections in a tile.
        // Preserve the mesh and draw order, yielding between complete rows.
        if(!far && ++rows%32===0)yield;
      }
      if(!far)yield;
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(points,3));
      g.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
      g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
      if(floor)g.setAttribute("roadOffset",new T.Int16BufferAttribute(lateral,1));
      g.setIndex(faces);
      if(!far)yield;
      g.computeVertexNormals();
      // The unshared verges carry different tints across the estate.
      // Join their grass normals without smoothing the asphalt edge.
      if(!far && z0<2450){
        const normals=g.getAttribute("normal"),normal=new T.Vector3();
        const totals=new Map<string,T.Vector3>();
        const ids=new Map<number,string>();
        for(let i=0;i<uv.length/2;i++){
          if(uv[i*2]<.75)continue;
          const id=points[i*3]+":"+points[i*3+2];
          ids.set(i,id);
          const sum=totals.get(id)??new T.Vector3();
          totals.set(id,sum.add(normal.fromBufferAttribute(normals,i)));
        }
        for(const [i,id] of ids){
          normal.copy(totals.get(id)!).normalize();
          normals.setXYZ(i,normal.x,normal.y,normal.z);
        }
      }
      const tile=new T.Mesh(g,mat);
      tile.name=far ? "Ridge skyline":"Ridge Highway / Cedar Pass";
      tile.receiveShadow=!far;
      tile.userData.middle=(z0+z1)/2;
      tile.userData.far=far;
      roadTiles.push(tile);
      // The first tiles span 3.6 km across the valley. Splitting them
      // into bounded index runs keeps the mountain behind the driver
      // out of the draw while retaining the exact surveyed triangles.
      if(z0<trailStart && !far)
        slopes.push({mesh:tile,trim:partition(tile,v=>Math.floor(v.x/96)+64*Math.floor(v.z/48))});
      city.world.add(tile);
      yield;
    }
  }
  function frameSlopes(){
    for(const {mesh,trim} of slopes)if(mesh.visible)trim(city.view.intersects);
  }
  return (z:number)=>{
    for(const tile of roadTiles) {
      const gap=Math.abs(z-tile.userData.middle);
      tile.visible=gap<4200 && tile.userData.far===(gap>630);
    }
    if(!city.view.waitForCamera(frameSlopes))frameSlopes();
  };
}
