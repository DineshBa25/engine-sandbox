import * as T from "three";
import {garden} from "../architecture/marketGarden";
import {residentialWalk,walkWidth} from "../curbRamps";
import {marketGreen as park,pavilion} from "../fuel";
import {dayShadow} from "../lighting";
import {curbHeight,lawnHeight as floor} from "../paving";
import type {City} from "../scenery";
import {wetPavement} from "../weather/pavement";
import {shelterGLSL} from "../weather/shelter";

const {x,z}=park,half=park.length/2-walkWidth,depth=park.width/2-walkWidth;
// Binary fractions give the shared edges identical float32 coordinates
// in the instanced turf and the world-space paving vertices.
const aisle=1.8125,court=6.1875,run=2.25,grade=(floor-curbHeight)/run;
const branch=garden.offset,pad=branch+5.125,bay=7;

// Two level pullouts face the garden walks. The post stands well clear
// of passing walkers even when someone is drinking from either basin.
export const greenTaps=[-1,1].map(side=>({
  x:x+side*(pad-1.125),z:z-side*bay,side,floor,name:"Market Green",
}));

// Leave the two long views and all four entrances to the rotunda clear.
// Alternate quadrants before filling the second row of trees.
const groves=[[12,9],[38,6.3],[20,16.2],[35,15.5],[19.5,5.7],[8,15.9]];
export function greenTree(i:number) {
  const [u,v]=groves[Math.floor(i/4)];
  return {x:x+(i%2 ? -u:u)+.68*Math.sin(i*1.7),z:z+(i%4<2 ? -v:v)+.8*Math.cos(i*2.3)};
}

// Staggered limestone, brick borders and a compass set into the same
// surface. All dimensions are in metres. Filter fine lines and individual
// stones as they become smaller than one pixel.
const paint=`
  vec2 pos=pavement-vec2(${x},${z}),d=abs(pos);
  vec2 px=max(fwidth(pos),vec2(.001));
  float width=max(px.x,px.y);
  vec2 tile=pos/vec2(.48,.24);
  tile.x+=.5*mod(floor(tile.y),2.);
  vec2 cut=abs(fract(tile)-.5)*vec2(.48,.24);
  vec2 joint=vec2(.24,.12)-cut;
  vec2 line=min(vec2(1.),.012/px)*clamp((vec2(.006)-joint)/px+.5,0.,1.);
  float bond=max(line.x,line.y);
  float walk=${aisle}-min(min(d.x,d.y),abs(d.x-${branch.toFixed(1)}));
  vec2 pullout=abs(vec2(d.x,pos.y*sign(pos.x))-vec2(${(branch+pad)/2},-${bay.toFixed(1)}));
  float pad=min(${(pad-branch)/2}-pullout.x,${aisle}-pullout.y);
  float margin=max(max(pad,walk),${court}-max(d.x,d.y));
  float band=1.-smoothstep(.22-width,.22+width,margin);
  vec3 stone=mix(vec3(.55,.435,.315),vec3(.246,.098,.057),band);
  float ring=length(pos);
  if(ring<2.34){
    vec3 ink=vec3(.043,.155,.153),gold=vec3(.68,.375,.104);
    float disc=1.-smoothstep(2.06-width,2.06+width,ring);
    vec3 compass=mix(ink,vec3(.75,.62,.43),smoothstep(.035,.035+width,abs(ring-1.82)));
    float along=max(d.x,d.y),across=min(d.x,d.y);
    float spike=min(along+4.5*across,(along+across+4.5*(along-across))*.91);
    float spoke=1.-smoothstep(1.71-width,1.71+width,spike);
    compass=mix(compass,mix(ink,gold,step(d.x,d.y)),spoke);
    if(ring<.23)compass=ring<.16 ? gold:ink;
    stone=mix(stone,ring>1.91 ? gold:compass,disc);
    bond*=1.-.86*disc;
  }
  float variance=(seed(floor(tile))-.5)*(1.-smoothstep(.04,.29,width));
  float grain=(seed(floor(pos*81.))-.5)*(1.-smoothstep(.009,.052,width));
  float shadow=smoothstep(-.1,.15,pavilionDepth(pavement-${pavilion.eave}*vec2(${dayShadow.x},${dayShadow.y})));
  diffuseColor.rgb=stone*(1.+.22*variance+.18*grain+.19*(patches(pos*3.)-.5)-.49*bond)
    *(1.-.52*shadow*(1.-lamps));
`;

export function greenWalks(city:City){
  residentialWalk(city,park);
  const verts:number[]=[],indices:number[]=[];
  // The ends of the eight approaches share edges with the sidewalks.
  // Cut out turf under each slope so no grass or hidden collision slab
  // comes up through it. Leave the turf and centre paths flush.
  function patch(u:number,v:number,l:number,w:number,grass=false,gx=0,gz=0){
    const a=x+u,b=z+v,y=gx||gz ? (curbHeight+floor)/2:floor;
    city.pavingTops.add(a,b,l,w,y,gx,gz);
    if(grass)return city.part("turf","#809e51",a,y-.125,b,l,.25,w);
    const i=verts.length/3;
    for(const [dx,dz] of [[-l/2,-w/2],[-l/2,w/2],[l/2,w/2],[l/2,-w/2]])
      verts.push(a+dx,y+gx*dx+gz*dz,b+dz);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  patch(0,0,2*(half-run),2*aisle);
  for(const s of [-1,1]){
    patch(s*(half-run/2),0,run,2*aisle,false,-s*grade);
    patch(0,s*(court+aisle)/2,2*court,court-aisle);
    for(const u of [-branch,0,branch]){
      const start=u===0 ? court:aisle;
      patch(u,s*(depth-run+start)/2,2*aisle,depth-run-start);
      patch(u,s*(depth-run/2),2*aisle,run,false,0,-s*grade);
    }
    for(const t of [-1,1]){
      function plot(left:number,right:number,near:number,far:number,path=false){
        patch(t*(left+right)/2,s*(near+far)/2,right-left,far-near,!path);
      }
      plot(aisle,court,court,depth);
      plot(court,branch-aisle,aisle,depth);
      if(t===s)plot(branch+aisle,half,aisle,depth);
      else {
        plot(branch+aisle,pad,aisle,bay-aisle);
        plot(branch+aisle,pad,bay-aisle,bay+aisle,true);
        plot(branch+aisle,pad,bay+aisle,depth);
        plot(pad,half,aisle,depth);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(verts,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({roughness:.88});
  city.shade.receive(mat,.68,true);
  wetPavement(mat,city.front,{key:"market-green",declarations:shelterGLSL,paint});
  const mesh=new T.Mesh(geometry,mat);
  mesh.name="Market Green / limestone walks";
  mesh.receiveShadow=true;
  city.world.add(mesh);
}
