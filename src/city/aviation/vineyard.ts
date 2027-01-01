import {cropCanopy} from "./cropCanopy";
import {lightField} from "./fieldLighting";
import * as T from "three";
import {type obstacles,seeded} from "../plan";
import {model} from "../harbor/model";
import {cameraPartition} from "../partition";
import type {cityView} from "../visibility";
import type {Lighting} from "../lighting";
import {surface,type Batch} from "./bayPavement";
import {fieldRise} from "./farmGround";
import {sprays,type Tree} from "./foliage";
import {endPost,fruitingWire,hillsidePoint,plot,rowStations,signPoint,splitRails,railGap,gate} from "./vineyardLayout";
import type {Lamp} from "./bayLights";
import {numberStrip,vineyardPaint} from "./vineyardPaint";

type Point=ReturnType<typeof hillsidePoint>;
type V=[number,number,number];
type Solids=ReturnType<typeof obstacles>;
type Sheet=ReturnType<typeof panels>;

function panels(){
  const canopy:number[]=[];
  const positions:number[]=[],uv:number[]=[],indices:number[]=[],colors:number[]=[],normals:number[]=[];
  // Each pair of points locates the feet of the panel. Let the two
  // uprights lean independently to keep the canopy open in the aisles.
  function strip(a:Point,b:Point,h:number,tile:number,tint:number,lean=0,inside=0,rows=0){
    const start=positions.length/3;
    const left=tile<2 ? 0:tile===3 ? 768:512;
    const width=tile<2 || tile===4 ? 512:256;
    const base=tile===1 || tile===4 ? 256:0;
    // The vine texture ends above the timber. Trim empty fragments off
    // both curtains without shifting their colour, outline or inclination.
    const bottom=tile<2 ? 182:250;
    for(const high of [false,true])for(const p of [a,b]){
      const t=high ? 1:(250-bottom)/244;
      positions.push(p.x+lean*t,p.y+h*t,p.z);
      const u=left+(p===a ? 6:width-6),v=base+(high ? 6:bottom);
      uv.push(u/1024,1-v/512);
      const tone=tint*(tile>2 ? 1:.63+.37*t);
      colors.push(tone,tone,tone);
      normals.push(.12,.992,0);
      if(high && tile<2 && lean)canopy.push(lean,-1,0,0);
      else if(high || !lean)canopy.push(0,0,0,0);
      else canopy.push(lean*(1-t),h*(1-t),inside,rows);
    }
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  function finish(){
    const g=new T.BufferGeometry().setIndex(indices);
    for(const [name,data,n] of [["position",positions,3],["normal",normals,3],
      ["uv",uv,2],["color",colors,3],["canopy",canopy,4]] as const)g.setAttribute(name,new T.Float32BufferAttribute(data,n));
    g.computeBoundingSphere();
    return g;
  }
  function number(p:Point,side:number,row:number){
    const {x,y,w,h}=numberStrip;
    const cells=[0,1+Math.floor(row/10),1+row%10,11];
    for(const [i,cell] of cells.entries()){
      const start=positions.length/3;
      for(const high of [0,1])for(const right of [0,1]){
        positions.push(p.x+side*(2-i-right)*.084,p.y+1.52+high*.145,p.z-side*.091);
        normals.push(0,.87,-side*.493);
        colors.push(1,1,1);
        uv.push((x+w*(cell+right))/1024,1-(y+h*(1-high))/512);
        canopy.push(0,0,0,0);
      }
      indices.push(start,start+1,start+2,start+2,start+1,start+3);
    }
  }
  return {strip,number,finish};
}

// The stock narrows at the bend and knots just below the two arms.
  // Six facets per ring plus a small cut end at the top.
function stock(wood:Batch,base:V,knee:V,fork:V){
  const phase=base[2]*63;
  function ring([x,y,z]:V,r:number,twist:number){
    return Array.from({length:6},(_,j):V=>{
      const a=phase+j*Math.PI/3+twist;
      return [x+r*Math.cos(a),y,z+r*Math.sin(a)];
    });
  }
  const root=ring(base,.061,0),joint=ring(knee,.032,.35),head=ring(fork,.042,.61);
  const bark=["#69452d","#573826","#896241","#705035","#65432b","#7c5133"];
  for(const [a,b] of [[root,joint],[joint,head]])for(let j=0;j<6;j++){
    const k=(j+1)%6;
    wood.faces(bark[j],[a[j],b[j],b[k],a[j],b[k],a[k]]);
  }
  for(let j=1;j<5;j++)wood.faces("#997151",[head[0],head[j+1],head[j]]);
}

// Keep cut grass within the strip under each wire. Let the upper
// leaves catch the breeze while the bases remain down in the mulch.
function underVines(grass:ReturnType<typeof sprays>,x:number,rng:()=>number){
  const front=hillsidePoint(x,plot.front).z;
  for(let i=0;i<plot.sections*4;i++){
    const root=front+(i+.5)*plot.span/4;
    for(const s of [-1,1]){
      const u=x+s*(.31+.19*rng()),v=root+(rng()-.5)*1.15;
      const h=.17+.19*rng(),y=fieldRise(u,v)-.15;
      grass.tuft(rng()<.18 ? 5:4,u,y,v,h*2.02,h,rng()*Math.PI,i%3 ? "#b1b881":"#c9ae78",2);
      if(rng()<.61){
        const a=x+s*(.072+.079*rng()),b=root+.19*rng()-.09;
        grass.tuft(4,a,fieldRise(a,b)-.148,b,.38,.207,rng()*Math.PI,"#acb47a",2);
      }
    }
  }
}

function trellis(index:number,frame:Batch,wood:Batch,ties:Batch,leaves:Sheet,labels:Sheet,solids:Solids,rng:()=>number){
  const x=rowStations[index];
  const west=index<plot.skip ? index:index-plot.skip;
  const east=(index<plot.skip ? plot.skip:rowStations.length)-index-1;
  let a=hillsidePoint(x,plot.front);
  const tip=hillsidePoint(x,endPost);
  solids.add(x,(a.z+tip.z)*.5,.62,tip.z-a.z+.2,Math.max(a.y,tip.y)+4,Math.min(a.y,tip.y)-4);
  for(let i=0;i<=plot.sections*2;i++){
    const p=hillsidePoint(x,plot.front+i*plot.span/2);
    if(i%2===0){
      const end=i===0 || i===plot.sections*2;
      const w=end ? .134:.073;
      frame.box(end ? "#98633e":"#8c724e",[x,p.y+.93,p.z],w,2.19,w);
      if(end){
        const s=i===0 ? 1:-1;
        const foot=hillsidePoint(x,plot.front+i*plot.span/2+s*1.28);
        frame.span("#96734a",[x,p.y+1.37,p.z],[x,foot.y-.11,foot.z],.062);
        frame.box("#e3c183",[x,p.y+2.03,p.z],.14,.034,.14);
        ties.box("#314a41",[x,p.y+1.592,p.z-s*.078],.348,.157,.022);
        labels.number(p,s,index+1);
        for(const h of [fruitingWire,1.34,1.86]){
          ties.box("#6a7064",[x,p.y+h,p.z],.146,.038,.146);
          ties.box("#a2a297",[x,p.y+h,p.z-s*.08],.028,.022,.025);
        }
        // Cross the row end so the canopy has depth when viewed along it.
        leaves.strip({x:x-.24,y:p.y+.74,z:p.z+s*.21},
          {x:x+.24,y:p.y+.74,z:p.z+s*.21},1.02,0,.72);
      }
    }
    if(i){
      // One trunk between the two outward-leaning curtains of leaves.
      // Tie its arms to the bottom wire and let them follow the slope.
      for(const t of [.25,.75]){
        const z=a.z+t*(p.z-a.z),y=a.y+t*(p.y-a.y);
        const knee:[number,number,number]=[x+.045*Math.cos(z*8),y+.42,z+.084*Math.sin(z*3)];
        const fork:[number,number,number]=[x,y+.78,z];
        stock(wood,[x,y-.14,z],knee,fork);
        for(const s of [-1,1]){
          const h=y+.81+s*(p.y-a.y)*.247+.043*Math.cos(z*9+s);
          ties.span("#633821",fork,[x+s*.04,h,z+s*.885],.033);
        }
      }
      ties.span("#48402d",[x,a.y+fruitingWire,a.z],[x,p.y+fruitingWire,p.z],.009);
      const h=1.77+.23*rng();
      const t=rng()<.5 ? 0:1;
      const inside=Math.min(i-1,plot.sections*2-i)*plot.span/2;
      leaves.strip(a,p,h,t,1.02,-.29,inside,west);
      leaves.strip(p,a,h+.06,1-t,.91,.31,inside,east);
    }
    a=p;
  }
}

function hillsideFence(b:Batch,solids:Solids){
  for(const [i,a] of splitRails.entries()){
    if(i===railGap)continue;
    const {x}=a;
    b.box(i%3 ? "#835f3c":"#94704e",[a.x,a.y+.52,a.z],.16,1.36,.165);
    b.box("#bd9b6d",[a.x,a.y+1.208,a.z],.166,.026,.171);
    const e=splitRails[i+1];
    if(!e || i+1===railGap)continue;
    const length=e.x-x;
    for(const h of [.38,.91])
      b.span(i%2 ? "#b48c5c":"#a47b52",[x,a.y+h,a.z+.09],[e.x,e.y+h,e.z+.09],.11);
    if(i%12===0)b.span("#856341",[a.x,a.y+.34,a.z],[e.x,e.y+1.1,e.z],.076);
    const dz=e.z-a.z;
    solids.add(x+length/2,a.z+dz/2,length+.2,Math.abs(dz)+.32,e.y+1.33,a.y-.22,
      (u,v,r)=>{
        const t=T.MathUtils.clamp(((u-x)*length+(v-a.z)*dz)/(length*length+dz*dz),0,1);
        return (u-x-t*length)**2+(v-a.z-t*dz)**2<(r+.14)**2;
      });
  }
}

function signs(b:Batch,faces:Sheet,solids:Solids,lamp:Lamp){
  const p=signPoint;
  const point=(d:number,h:number)=>({x:p.x-d*.51,z:p.z+d*.86,y:p.y+h});
  for(const s of [-1,1]){
    const {x,z}=point(1.04*s,0);
    b.box("#694531",[x,p.y+1.09,z],.176,2.52,.176);
    b.box("#ad8252",[x,p.y+2.35,z],.206,.057,.206);
    solids.add(x,z,.2,.2,p.y+2.4,p.y-.21);
  }
  for(const h of [.82,2.2]){
    const a=point(-1.5,h),e=point(1.5,h);
    b.span("#956039",[a.x,a.y,a.z],[e.x,e.y,e.z],.139);
  }
  const bulb=point(-.6,2.43);
  b.span("#282c26",[bulb.x,bulb.y-.25,bulb.z],[bulb.x,bulb.y,bulb.z],.064);
  b.box("#304135",[bulb.x-.14,bulb.y,bulb.z],.43,.07,.24);
  b.box("#ffd688",[bulb.x-.27,bulb.y-.06,bulb.z],.12,.063,.17);
  lamp(-bulb.z,bulb.x-.27,bulb.y-.09,"#ffd89c",1.18);
  for(const s of [1,-1]){
    const board=(d:number)=>{
      const a=point(s*d,.8);
      return {...a,x:a.x-.146*.86*s,z:a.z-.146*.51*s};
    };
    faces.strip(board(-1.43),board(1.43),1.43,4,1);
  }
  const q=hillsidePoint(2638,-4.99);
  b.box("#808483",[q.x,q.y+1.18,q.z],.081,2.62,.081);
  solids.add(q.x,q.z,.1,.1,q.y+2.51,q.y-.21);
  faces.strip({x:q.x+.047,z:q.z+.64,y:q.y+1.27},
    {x:q.x+.047,z:q.z-.64,y:q.y+1.27},1.28,3,1);
}

// Return the rails to the two existing driveway posts. The limestone
// caps stay in place underneath the lanterns.
function houseGate(b:Batch,solids:Solids,grass:ReturnType<typeof sprays>,lamp:Lamp){
  const {x,z,half}=gate;
  for(const s of [-1,1]){
    const u=x+s*half,y=fieldRise(u,z);
    b.box("#374348",[u,y+1.72,z],.29,.068,.29);
    b.box("#ffd688",[u,y+1.87,z],.182,.235,.182);
    b.box("#374348",[u,y+2.004,z],.29,.045,.29);
    b.addOwned(new T.ConeGeometry(.19,.11,4).rotateY(.785),"#394338",[u,y+2.077,z]);
    lamp(-z,u,y+1.87,"#ffd398",1.06);
    for(let i=1;i<=8;i++){
      const a=u+s*(i-1)*3.12,v=u+s*i*3.12;
      const base=fieldRise(a,z),h=fieldRise(v,z);
      b.box("#e3ddbf",[v,h+.46,z],.15,1.23,.15);
      b.box("#fbf1d6",[v,h+1.09,z],.187,.057,.187);
      for(const d of [.27,.58,.91])b.span("#e8ddc1",[a,base+d,z+.08],[v,h+d,z+.08],.092);
      solids.add((a+v)/2,z,3.21,.25,Math.max(base,h)+1.12,Math.min(base,h)-.2);
      for(const d of [.37,1.9,2.61]){
        const w=a+d*s,p=z+.68+.21*Math.sin(w*15);
        grass.tuft(i%4 ? 3:2,w,fieldRise(w,p)-.21,p,1.63,.71+.19*Math.sin(w),w,"#e2e6c8");
      }
    }
  }
  const a=x-5.2,d=z+1.89,y=fieldRise(a,d);
  b.box("#956037",[a,y+.48,d],.14,1.21,.14);
  b.box("#424d50",[a,y+1.13,d],.33,.26,.62);
  b.addOwned(new T.CylinderGeometry(.165,.165,.62,10,1,false,0,Math.PI)
    .rotateY(-Math.PI*.5).rotateX(Math.PI*.5),"#536062",[a,y+1.26,d]);
  b.box("#202d31",[a,y+1.117,d+.318],.306,.221,.017);
  b.box("#da4a32",[a-.174,y+1.31,d+.15],.033,.33,.037);
  b.box("#da4a32",[a-.174,y+1.46,d+.084],.036,.107,.164);
  solids.add(a,d,.34,.64,y+1.49,y-.16);
}

function verge(brush:ReturnType<typeof sprays>,trees:Tree[],solids:Solids,rng:()=>number){
  for(const [x,d,h] of [[2384,-8.3,8],[2399,-10,13],[2404,-8.2,9.7],[2436,-8.5,8.9],
    [2497,-8.6,12],[2508,-8.1,7.5],[2549,-9.5,13],[2557,-12,9.5],[2579,-12,8.9],
    [2399,10,10.5],[2428,7.2,7.1],[2473,7.3,11],[2529,7.8,10.4],[2566,7.5,12],
    [2609,13,9],[2618,9,12.9],[2627,11,8.5],[2651,10.8,10]]){
    const p=hillsidePoint(x,d);
    trees.push({...p,r:h*.41,h,turn:x*1.42,tint:"#bfd89a",alder:true});
    solids.add(p.x,p.z,.55,.55,p.y+h*.53,p.y-.24);
  }
  for(const side of [-1,1])for(let i=0;i<540;i++){
    const x=2376+i*.456;
    const d=side*(4.56+rng()*2.58);
    if(side<0 ? Math.abs(x-2470)<3.55 || Math.abs(x-2610)<12:x>2570 && x<2618)continue;
    const p=hillsidePoint(x,d);
    const wide=side<0 && i%11===0 && d< -6.1;
    const h=wide ? .49+.42*rng():.18+.29*rng();
    brush.tuft(wide ? 2:i%5===1 ? 5:4,x,p.y-.055,p.z,h*(wide ? 2.26:2.83),h,
      rng()*Math.PI,i%3 ? "#e4e097":"#cedb9e",2);
  }
}

export function* vineyard(area:T.Group,trees:Tree[],leaf:T.MeshLambertMaterial,light:Lighting,solids:Solids,lamp:Lamp,
    queue:(()=>void)[],view?:ReturnType<typeof cityView>){
  const rng=seeded(67302),frame=model(),wood=model(),ties=model();
  const vines=panels(),flowers=panels(),labels=panels(),brush=sprays();
  const grass=sprays(),seed=seeded(62354);
  const map=yield* vineyardPaint();
  map.anisotropy=4;
  const finish=new T.MeshLambertMaterial({vertexColors:true,map,alphaTest:.39,side:T.DoubleSide});
  finish.onBeforeCompile=shader=>{
    shader.fragmentShader=lightField(shader.fragmentShader);
    shader.vertexShader=cropCanopy(shader.vertexShader);
    shader.uniforms.ridgeNight=light.lamps;
    shader.fragmentShader="uniform float ridgeNight;\n"+shader.fragmentShader
      .replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal*=faceDirection;")
      .replace("#include <color_fragment>",`#include <color_fragment>
        if(vMapUv.x>.5 && (vMapUv.y<.5 || vMapUv.x>.75))
          totalEmissiveRadiance+=ridgeNight*diffuseColor.rgb*vec3(.92,.74,.48);`);
  };
  for(const i of rowStations.keys()){
    trellis(i,frame,wood,ties,vines,labels,solids,rng);
    underVines(grass,rowStations[i],seed);
    if(i%12===11)yield;
  }
  signs(frame,vines,solids,lamp);
  houseGate(frame,solids,brush,lamp);
  hillsideFence(frame,solids);
  verge(brush,trees,solids,rng);
  yield;
  for(let i=0;i<72;i++){
    const x=2406+i*1.86;
    for(let j=0;j<36;j++){
      const p=hillsidePoint(x+rng()*.52,-10.4-j*1.72-rng()*.86);
      const angle=(j%2 ? .24:1.84)+.54*rng();
      const offset=(s:number)=>{
        const x=p.x+s*1.23*Math.cos(angle),z=p.z+s*1.23*Math.sin(angle);
        return {x,z,y:fieldRise(x,z)-.148};
      };
      const a=offset(-1),b=offset(1),h=.87+.32*rng();
      const margin=1+Math.min(i,71-i,j,35-j);
      flowers.strip(a,b,h,2,.82+.21*rng(),.14,-margin);
      if(j<5){
        const middle={...p,y:p.y-.076};
        flowers.strip({...middle,z:p.z-.77}, {...middle,z:p.z+.77},h*.86,2,.85,-.13,-margin);
        brush.tuft(4,p.x,p.y-.068,p.z,2.13,.78,angle,"#dbce74",2);
      }
    }
    if(i%24===23)yield;
  }
  function draw(mesh:T.Mesh,name:string,depth:number){
    mesh.name="Alder Ridge / "+name;
    if(mesh.parent!==area)area.add(mesh);
    if(!view)return;
    const frame=cameraPartition(mesh,p=>Math.floor(p.x/(2*plot.spacing))+512*Math.floor(p.z/plot.span));
    const bounds=new T.Box3();
    const visible=(box:T.Box3)=>view.boxMask(mesh.material===leaf ? bounds.copy(box).expandByScalar(.08):box,
      Math.min(light.hazeDepth,depth));
    queue.push(()=>frame(view.sees(2500,10,-1080,190) ? visible:undefined));
  }
  const timber=surface(area,frame),trunks=surface(area,wood),wire=surface(area,ties);
  // Weathered grain comes from the bark in the lower right of the tree
  // sheet. Mirror at the tile edges. Filter it out on distant timbers.
  const boards=timber.material;
  boards.side=T.FrontSide;
  boards.onBeforeCompile=shader=>{
    shader.uniforms.ridgeNight=light.lamps;
    shader.uniforms.bark={value:leaf.map};
    shader.vertexShader="varying vec2 grainUV;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      `#include <begin_vertex>
        grainUV=vec2(position.x+position.z,position.y)*vec2(1.7,.47);`);
    shader.fragmentShader="uniform float ridgeNight;uniform sampler2D bark;varying vec2 grainUV;\n"+lightField(shader.fragmentShader)
      .replace("#include <color_fragment>",`#include <color_fragment>
        vec2 dx=dFdx(grainUV)*.237,dy=dFdy(grainUV)*.237;
        float detail=1.-smoothstep(.012,.045,max(length(dx),length(dy)));
        if(detail>0. && vColor.r>vColor.g*1.55 && vColor.r<.99){
          vec2 fibre=abs(fract(grainUV*.5)*2.-1.);
          vec2 sampleUV=vec2(.757,.007)+.236*fibre;
          float marks=textureGrad(bark,sampleUV,dx,dy).g;
          diffuseColor.rgb*=1.+.92*detail*(marks-.65);
        }
        if(vColor.r>.999 && abs(vColor.g-.6724)<.004)
          totalEmissiveRadiance+=diffuseColor.rgb*ridgeNight*3.;`);
  };
  for(const part of [trunks,wire]){
    part.material.dispose();
    part.material=boards;
  }
  draw(timber,"Trellis posts and rails",186);
  // The wires are 9 mm wide, the arms 33 mm. The trunks are twice as
  // thick and remain visible from the opposite side of the road.
  draw(trunks,"Vine trunks",45);
  draw(wire,"Wires and cordons",21);
  draw(new T.Mesh(labels.finish(),finish),"Row numbers",21);
  draw(new T.Mesh(grass.finish(),leaf),"Vine ground cover",12);
  draw(new T.Mesh(vines.finish(),finish),"Table grapes",186);
  draw(new T.Mesh(flowers.finish(),finish),"Mustard flowers",78);
  draw(new T.Mesh(brush.finish(),leaf),"Gravel verge",69);
  return map;
}
