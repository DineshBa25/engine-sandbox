import * as T from "three";
import {cameraGroups} from "../partition";
import {seeded} from "../plan";
import {lawnHeight} from "../paving";
import {trailBeds,trailGuide} from "../orchardEntry";
import type {City} from "../scenery";
import {marinaPlants} from "./marinaPlants";
import {board,promenade,shelters} from "./marinaWalk";

// One indexed draw for all the borders. The projected leaf spray, the
// low stone lip and the folded flower heads use the same lit material.
export function* gardenBeds(city:City){
  const {first,axis,half}=promenade;
  const map=yield* marinaPlants();
  const position:number[]=[],normal:number[]=[],uv:number[]=[],rgb:number[]=[];
  const indices:number[]=[],middleLayer:number[]=[],flowers:number[]=[],all:number[]=[];
  const spans:{start:number;middle:number;end:number;full:number}[]=[];
  // Each span covers about two metres. Keep at least one spray on
  // every plant. Draw the crossed foliage and stones at medium range,
  // then the low tufts and folded petals on the closest approach.
  function finishSpan(){
    const start=all.length;
    all.push(...indices);
    const middle=all.length;
    all.push(...middleLayer);
    const end=all.length;
    all.push(...flowers);
    spans.push({start,middle,end,full:all.length});
    indices.length=middleLayer.length=flowers.length=0;
  }
  const r=seeded(13217),tau=Math.PI*2;
  function vertex(x:number,y:number,z:number,tile:number,u:number,v:number,
    tone:number,colour?:T.Color,nx=0,nz=0){
    const n=position.length/3;
    position.push(x,y,z);
    normal.push(nx,1,nz);
    uv.push((tile%4+.025+.95*u)*.25,1-(Math.floor(tile/4)+.025+.95*v)*.5);
    if(colour)rgb.push(colour.r*tone,colour.g*tone,colour.b*tone);
    else rgb.push(tone,tone,tone);
    return n;
  }
  function spray(tile:number,x:number,y:number,z:number,w:number,h:number,angle:number,brightness:number,layer=indices){
    const a=Math.cos(angle),b=Math.sin(angle),n=position.length/3;
    for(const v of [0,1])for(const side of [-1,1]){
      const d=side*w*(v===0 ? .55:.46),tilt=(.5-v)*w*.235;
      vertex(x+a*d-b*tilt,y+h*(1-v),z+b*d+a*tilt,tile,(side+1)/2,v,
        brightness*(v===1 ? .51:1.17),undefined,a*side*.39,b*side*.39);
    }
    layer.push(n,n+2,n+1,n+1,n+2,n+3);
  }
  const stones=["#807367","#b39980","#908472","#736d63","#b6aa94","#9d9b8a"].map(c=>new T.Color(c));
  function stone(x:number,z:number,width:number){
    const h=.046+r()*.084,angle=r()*tau,paint=stones[Math.floor(stones.length*r())];
    const peak=vertex(x,lawnHeight+h,z,7,.5,.5,1.13,paint);
    for(let k=0;k<6;k++){
      const a=angle+k*tau/6,u=Math.cos(a),v=Math.sin(a);
      const d=width*(.78+r()*.31);
      for(const top of [true,false]){
        const size=top ? d*.83:d;
        vertex(x+size*u,lawnHeight+(top ? h*(.55+.36*r()):-.012),z+size*v*.87,
          7,.5+.154*u,.5+.15*v,top ? 1:.44,paint,u,v);
      }
      const i=peak+1+k*2,j=peak+1+((k+1)%6)*2;
      middleLayer.push(peak,i,j,i,i+1,j,j,i+1,j+1);
    }
  }
  // Three-dimensional blooms catch the sun when looking down the path.
  const petals=["#7269f0","#a796ff","#ffbc15","#fffdf2"].map(c=>new T.Color(c));
  const stem=new T.Color("#669040"),heart=new T.Color("#e68b16");
  function bloom(x:number,z:number,tile:number,h:number,soil=lawnHeight){
    const y=soil+h,lean=r()*.104-.052;
    const p=(u:number,v:number,d:number,col:T.Color,light=1)=>
      vertex(x+u,y+v,z+d,7,.5,.5,light,col);
    const i=p(lean,-h,0,stem,.56);
    p(lean+.008,-h,.006,stem,.56);p(0,0,0,stem);p(.005,0,.003,stem);
    p(.005,0,-.004,stem);p(lean+.004,-h,-.005,stem,.56);
    flowers.push(i,i+1,i+2,i+2,i+1,i+3,i,i+5,i+2,i+2,i+5,i+4);
    const count=tile<2 ? 6:tile===2 ? 12:5;
    const centre=p(0,.011,0,heart,1.37);
    const phi=r()*tau,length=.025+r()*.021;
    for(let j=0;j<count;j++){
      const a=phi+j*tau/count,u=Math.cos(a),v=Math.sin(a),d=length*1.76/count;
      const paint=petals[tile],h=.017+r()*.016;
      const base=p(.009*u,.002,.009*v,heart);
      const left=p(u*.022-v*d,h*.63,v*.022+u*d,paint,1.22);
      const tip=p(u*length,h,v*length,paint,1.45);
      const right=p(u*.022+v*d,h*.49,v*.022-u*d,paint,1.03);
      flowers.push(base,left,tip,tip,right,base,base,centre,centre+1+4*((j+1)%count));
    }
  }

  // Lay ribbons of bark in the lawn. The two undulating edges, root
  // positions and occasional boulders all follow the same cross-section.
  function bed(start:number,end:number,edge:number,depth:number,side:number,along=false){
    const n=Math.ceil((end-start)/.43),phase=r()*tau,front=edge<2 && !along;
    function point(d:number,t:number){
      const cap=Math.sqrt(Math.min(1,d*3.2,(1-d)*3.2));
      const wave=Math.cos(phase+d*11.4);
      const a=start+(end-start)*d;
      const width=depth*(.84+.123*wave+.076*Math.sin(d*17));
      const b=edge+side*(.081+.079*wave+width*(.47+(t-.47)*cap));
      return along ? {x:b,z:first+a}:{x:a,z:first+b};
    }
    let previous=-1;
    for(let j=0;j<=n;j++){
      const d=j/n;
      const row=position.length/3;
      for(const t of [0,.29,.65,1]){
        const {x,z}=point(d,t);
        vertex(x,lawnHeight+(t===0||t===1 ? .014:.034),z,7,(j%2)*.98,t*.274,
          .51+Math.abs(t-.5)*.54+r()*.27);
      }
      if(previous>=0)for(let k=0;k<3;k++){
        const a=previous+k,b=row+k;
        indices.push(a,a+1,b,b,a+1,b+1);
      }
      previous=row;
      if(!j || j===n)continue;
      if((front || along && start<14) && r()<.76){
        const p=point(d,.035);
        stone(p.x,p.z,.092+.149*r());
        if(r()<.47)stone(p.x+.14,p.z+.047,.06+.05*r());
      }
      const rows=Math.ceil(depth/.47);
      for(let k=0;k<rows;k++){
        const t=(k+.19+r()*.71)/rows;
        const {x,z}=point((j+r()*.83-.41)/n,t);
        if(k===0 || k===rows-1)city.turfContact(x,z,.32,.32,.45,.48);
        const wave=Math.sin(phase+d*22+3*t)+.16*r();
        let tile=t<.27 ? (wave<-.36 ? 4:3):t>.78 ? (wave<0 ? 6:5):wave<-.54 ? 2:wave<.36 ? 1:0;
        const nearSign=Math.abs(x-board.x)<1.73 && z<board.z+.18;
        if(nearSign)tile=t<.3 ? 3:2;
        const h=[.89,.78,.605,.34,.55,1.14,1.16][tile]*(.84+r()*.28);
        const w=tile<2 ? h*.69:tile<5 ? .47+r()*.29:h*.89;
        const theta=r()*Math.PI,brightness=.81+r()*.32;
        spray(tile,x,lawnHeight-.012,z,w,h,theta,brightness);
        spray(tile,x,lawnHeight-.012,z,w,h,theta+1.571,brightness,middleLayer);
        if(k===0 || tile<3){
          spray(4,x+.077,lawnHeight-.025,z-.061,.6,.25+r()*.15,theta+.81,.96,flowers);
        }
        if(tile<4 && (front || along && start<14) && r()<.41)
          bloom(x+.11,z-.041,tile,h*(.84+r()*.17));
      }
      if(j%4===0 && n-j>1)finishSpan();
    }
    finishSpan();
  }
  bed(714.66,723.52,.23,3.92,1);
  bed(701.77,711.27,.21,3.35,1);
  bed(680.95,699.36,1.04,3.29,1);
  bed(662.57,678.33,.61,2.81,1);
  yield;
  for(const {side,z} of shelters){
    const edge=axis+(half+.13)*side;
    for(const [a,b] of [[3.97,z-first-2.16],[z-first+2.16,36.23],[39.17,51.22]]){
      if(b>a+2)bed(a,b,edge,2.36,side,true);
    }
    bed(z-first-3.61,z-first+3.71,edge+3.48*side,2.07,side,true);
    // Trailing foliage on the projecting ends and up two posts. Leave
    // the middle bays clear for the view of the flowers from the bench.
    const x=axis+side*(half+1.7);
    for(const s of [-1,1]){
      for(let i=0;i<14;i++){
        const u=x+s*(1.37+r()*.26),v=z+(i-6.5)*.279;
        for(const a of [1.41,.23])spray(i%3 ? 5:6,u,2.56+r()*.31,v,.96,.71,a,.91);
      }
      for(let i=0;i<9;i++){
        const a=i*2.4,u=x+side*1.25+.15*Math.sin(a),v=z+s*1.58+.15*Math.cos(a);
        spray(i%3 ? 5:6,u,lawnHeight+i*.319,v,.62,.68,a,.92);
      }
      finishSpan();
    }
    yield;
  }
  // Continue the garden across the road in the low planters beside
  // the map. Keep the taller camas at the back, clear of the lanterns.
  for(const {x,z,side,soil} of trailBeds){
    for(let i=0;i<9;i++){
      const u=x+side*(i*.087-.412),v=z+.058*(i%2 ? 1:-1);
      const a=r()*Math.PI,h=.27+r()*.152;
      const tile=i%3;
      spray(4,u,soil,v-.045,.396,h*.7,a,.88);
      spray(tile,u,soil,v,.29,h+.13,a+1.41,1);
      spray(3,u,soil,v-.138,.353,h*.61,a+.51,1.03,middleLayer);
      bloom(u,v,tile,h+.15,soil);
      bloom(u+.048,v-.146,i%2 ? 2:3,h*.67,soil);
    }
    finishSpan();
  }
  // Shorter wildflowers under the map, rooted beyond the raised pad.
  for(let i=0;i<36;i++){
    const x=trailGuide.x+(i-17.5)*.141,z=trailGuide.z+.72+r()*.62;
    const a=r()*Math.PI,h=.43+r()*.27;
    spray(i%4 ? 4:2,x,-.104,z,.72,h,a,.91);
    spray(i%5 ? 3:1,x,-.104,z-.17,.63,h*.83,a+1.57,.94,middleLayer);
    if(i%3===0)bloom(x,z-.11,i%4,h,-.093);
    if(i%12===11)finishSpan();
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(position,3));
  geometry.setAttribute("normal",new T.Int8BufferAttribute(normal.map(v=>Math.round(v*127)),3,true));
  geometry.setAttribute("uv",new T.Uint16BufferAttribute(uv.map(v=>Math.round(v*65535)),2,true));
  geometry.setAttribute("color",new T.Uint8BufferAttribute(rgb.map(v=>Math.round(v*160)),3,true));
  geometry.setIndex(all);
  geometry.computeBoundingBox();
  const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.38,vertexColors:true});
  material.color.setScalar(255/160);
  material.customProgramCacheKey=()=>"marina-perennials";
  material.onBeforeCompile=shader=>{
    // The light map has two-metre texels, wider than a whole plant.
    // Interpolate it across the leaf instead of sampling every fragment
    // of every overlapping cutout, including the transparent parts.
    shader.uniforms.cityShade={value:city.shade.texture};
    shader.uniforms.lamps=city.lamps;
    const varying="varying vec3 gardenSpill;\n";
    shader.vertexShader=varying+"uniform sampler2D cityShade; uniform float lamps;\n"+
      shader.vertexShader.replace("#include <color_vertex>",`#include <color_vertex>
        vec3 shade=texture2D(cityShade,(position.xz+vec2(2900.,1600.))/vec2(4096.,3072.)).rgb;
        float mask=shade.r*(1.-smoothstep(.2,2.,position.y))*(1.-lamps);
        vColor.rgb*=mix(vec3(1.),vec3(.58,.643,.72),mask);
        vec3 spill=shade.g*vec3(2.24,1.38,.57)+shade.b*vec3(1.08,1.55,2.18);
        gardenSpill=.77*lamps*spill*(1.-smoothstep(.22,4.2,position.y));`);
    shader.fragmentShader=varying+shader.fragmentShader.replace("#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nnormal*=faceDirection;").replace("#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gardenSpill*diffuseColor.rgb;");
  };
  const mesh=new T.Mesh(geometry,material);
  mesh.name="Marina Gardens • camas, Oregon sunshine and coastal strawberry";
  city.world.add(mesh);
  const data=geometry.index!.array as Uint16Array|Uint32Array;
  const p=new T.Vector3();
  const groups=spans.map(({start,middle,end,full})=>{
    const box=new T.Box3();
    for(let i=start;i<full;i++)box.expandByPoint(p.fromBufferAttribute(geometry.attributes.position,data[i]));
    const near=data.subarray(start,full);
    return {box,mask:1,indices:near,near,normal:data.subarray(start,end),far:data.subarray(start,middle)};
  });
  const trim=cameraGroups(mesh,groups),view=city.view;
  function select(i:number,mask:number){
    const g=groups[i],d=view.detailDistance(g.box,mask);
    // Leave room for head bob around both transitions.
    if(d<(g.indices===g.near ? 9:8))return g.near;
    return d>(g.indices===g.far ? 20:22) ? g.far:g.normal;
  }
  return ()=>{
    const box=geometry.boundingBox!,mask=view.streetMask(box);
    if(!mask || view.detailDistance(box,mask)>245)trim();
    else trim(view.boxMask,select);
  };
}
