import * as T from "three";
import { birchFront, birchLane, centralAvenue, centralBlocks, viewingPoint, vistaRoad } from "../central";
import { pierJunctions, pineAvenue } from "../junctions";
import { halfRoad, streets } from "../plan";
import { parking, drive, bed, garden, parkingSpaces, pierVisitors, pineBlock, type Interval } from "./pineLayout";
export { garden } from "./pineLayout";

// Positive and negative curb faces have different entrances even when the
// lots face one another. Store a longitudinal section at 32 samples/metre.
// Pack Pine along X and Central along Z in one texture. Each face uses
// whole rows so one lookup never lands on the opposite curb.
const density=32,columns=2048;
const start=streets[0],length=streets[streets.length-1]-start;
const rows=Math.ceil(length*density/columns);
const centralRows=Math.ceil((pineAvenue-birchLane)*density/columns);
const birchRow=2*(rows+centralRows);
const birchRows=Math.ceil((birchFront.south-birchFront.north)*density/columns);
const pierRow=birchRow+birchRows;
const [union,library]=pierJunctions;
const pierRows=Math.ceil((library.x-union.x)*density/columns);
const totalRows=pierRow+2*pierRows;
export function pineCurb() {
  const band=new Uint8Array(totalRows*columns);
  const texture=new T.DataTexture(band,columns,totalRows,T.RedFormat);
  texture.name="Pine Hills curb use";
  function block(left:number,right:number,side:number,drives:number[],near:boolean,far:boolean){
    const result=pineBlock(left,right,side,drives,near,far);
    paint(left,right,side>0 ? rows:0,start,result);
    return result;
  }
  function face(first:number,last:number,side:number){
    const mid=(first+last)/2,reach=(garden.end-garden.start)/2;
    const gardens=[-47.5,-16.5,16.5,47.5].map(d=>mid+d);
    const beds=gardens.map(z=>({left:z-reach,right:z+reach,type:bed}));
    const row=2*rows+(side>0 ? centralRows:0);
    const spaces=layout(first+halfRoad,last-halfRoad,row,birchLane,beds);
    return {gardens,spaces,side,mid};
  }
  function layout(left:number,right:number,row:number,origin:number,reserved:Interval[]){
    const spaces=parkingSpaces(left,right,reserved);
    paint(left,right,row,origin,{spaces,reserved});
    return spaces;
  }
  function paint(left:number,right:number,row:number,origin:number,plan:{spaces:Interval[];reserved:Interval[]}){
    const index=(x:number)=>row*columns+Math.round((x-origin)*density);
    for(const r of plan.reserved){
      band.fill(r.type,index(Math.max(left,r.left)),index(Math.min(right,r.right)));
    }
    for(const r of plan.spaces){
      const lo=index(r.left),hi=index(r.right);
      for(let k=lo;k<hi;k++)band[k]=parking+Math.min(k-lo,hi-1-k);
    }
    texture.needsUpdate=true;
  }
  const central=centralBlocks.flatMap(({start,end})=>[-1,1].map(side=>face(start,end,side)));
  // Seven full-length stalls with a low planted buffer at either end.
  // Keep the middle stall opposite the open path between the benches.
  const reach=(garden.end-garden.start)/2;
  const gardens=[-1,1].map(s=>viewingPoint.x+s*(3.5*8.2+reach));
  const beds=gardens.map(x=>({left:x-reach,right:x+reach,type:bed}));
  const spaces=layout(birchFront.north+halfRoad,birchFront.south-halfRoad,birchRow,birchFront.north,beds);
  for(const {side,stalls} of pierVisitors){
    paint(union.x,library.x,pierRow+(side>0 ? pierRows:0),union.x,{spaces:stalls,reserved:[]});
  }
  return {texture,block,central,birch:{gardens,spaces}};
}

export function pineFinish(material:T.MeshStandardMaterial,texture:T.DataTexture) {
  const lit=material.onBeforeCompile;
  material.addEventListener("dispose",()=>texture.dispose());
  material.onBeforeCompile=(shader,renderer)=>{
    lit.call(material,shader,renderer);
    shader.uniforms.pineCurb={value:texture};
    shader.fragmentShader="uniform highp sampler2D pineCurb;\n"+shader.fragmentShader.replace(
      "#include <color_fragment>",`#include <color_fragment>
      float pinePaint=0.;
      // Positive curbRun.y is +Z on Pine, but -X on Central.
      bool central=pavement.y>${birchLane+halfRoad}. && pavement.y<${pineAvenue-halfRoad}.
        && abs(pavement.y-${vistaRoad}.)>${halfRoad}.;
      bool birch=pavement.x>${birchFront.north+halfRoad}. && pavement.x<${birchFront.south-halfRoad}.
        && pavement.y<${birchLane}.;
      bool pier=pavement.x>${union.x+halfRoad}. && pavement.x<${library.x-halfRoad}.
        && abs(pavement.y-(${union.z}.))<${halfRoad}.;
      float verge=central ? pavement.x-(${centralAvenue}.) : pavement.y-(pier ? ${union.z}. : birch ? ${birchLane}. : ${pineAvenue}.);
      float lateralPine=abs(verge);
      if(curbRun.z>0. && lateralPine<8. && lateralPine>3.78 && abs(curbRun.y-(central ? -verge:verge))<.01) {
        float x=central ? pavement.y:pavement.x;
        float origin=pier ? ${union.x}. : birch ? ${birchFront.north}. : central ? ${birchLane}. : ${start.toFixed(1)};
        int n=int((x-origin)*${density}.);
        int row=pier ? ${pierRow}+(verge>0. ? ${pierRows}:0) :
          birch ? ${birchRow} : central ? ${rows*2}+(verge>0. ? ${centralRows}:0) : (verge>0. ? ${rows}:0);
        ivec2 uv=ivec2(n%${columns},n/${columns}+row);
        float code=floor(texelFetch(pineCurb,uv,0).r*255.+.5);
        // The patched strip replaces the generic repeating parking marks.
        // Tire paths and inlets stay in the original street coordinates.
        float grit=seed(floor(pavement*109.))-.5;
        float stone=patches(pavement*1.7)-.5;
        float wear=1.-smoothstep(.02,.18,max(stepSize.x,stepSize.y));
        float seam=1.-smoothstep(.01,.08+stepSize.y,abs(lateralPine-5.26-.025*stone));
        float shade=.94+.27*stone+.38*grit*wear-.23*seam;
        float bay=smoothstep(5.18,5.36,lateralPine);
        vec3 pineSurface=mix(vec3(.065,.074,.083),vec3(.093,.098,.103),bay)*shade;
        if(code==${drive}.)pineSurface*=1.-.16*(.5+stone);
        if(code==${bed}.)pineSurface*=.66;
        vec2 aa=clamp(stepSize*.58,vec2(.008),vec2(.55));
        float fade=1.-smoothstep(.32,1.2,stepSize.x);
        if(code>=${parking}.) {
          float end=(code-${parking}.+.5)/${density}.;
          float line=1.-smoothstep(.061-aa.y,.061+aa.y,abs(lateralPine-5.31));
          float cap=(1.-smoothstep(.073-aa.x,.073+aa.x,end))*
            (1.-smoothstep(.33-aa.y,.33+aa.y,abs(lateralPine-5.59)));
          pinePaint=max(line*min(1.,.075/aa.y),cap*min(1.,.086/aa.x)*fade);
        }else if(code==${bed}.) {
          float diag=abs(mod(sign(curbRun.y)*x+lateralPine,2.6)-1.3);
          float stripe=1.-smoothstep(.21-aa.x,.21+aa.x,diag);
          float band=1.-smoothstep(.72-aa.y,.72+aa.y,abs(lateralPine-4.57));
          pinePaint=band*stripe*fade;
        }
        float feather=smoothstep(3.78,4.02,lateralPine)*(1.-smoothstep(6.91,7.36,lateralPine));
        pineSurface=mix(pineSurface,vec3(.76,.755,.67),pinePaint*(.92+.12*stone));
        diffuseColor.rgb=mix(diffuseColor.rgb,pineSurface,feather);
      }`);
  };
}
