import * as T from "three";
import { harbor, pier, river, soundPier,wharves,hasWarehouse,warehouseBay } from "./plan";
import {approach,level} from "./inside/addresses";
import { concert } from "./festival/stage";
import { setAt } from "./festival/show";
import type { City } from "./scenery";
import { observationWheel } from "./harbor/wheel";
import { boardwalk } from "./harbor/boardwalk";
import { promenade } from "./harbor/promenade";
import { bay } from "./harbor/bay";
import { riverTraffic } from "./harbor/river";
import { clubhouse } from "./harbor/club";

export function waterfront(city: City) {
  const { world, part, box, tree, beam } = city;
  const tide={value:0};
  const sea = new T.MeshStandardMaterial({ color:"#257b95", roughness:.31, metalness:.17 });
  sea.onBeforeCompile = shader => {
    shader.vertexShader = "varying vec2 waterCoord;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\nwaterCoord=position.xy;");
    shader.uniforms.tide=tide;
    shader.fragmentShader = "varying vec2 waterCoord;\nuniform float tide;\n" + shader.fragmentShader.replace(
      "#include <color_fragment>",`#include <color_fragment>
      vec2 p=waterCoord+vec2(.55*tide,.27*tide);
      p+=vec2(sin(p.y*.35)+cos(p.x*.48+tide*.5),sin(p.x*.29-p.y*.23));
      float ripple=sin(p.x*.7+sin(p.y*.93-tide))*.47+cos(p.x*.21+p.y*2.13)*.32+sin(p.y*3.5+tide)*.21;
      float shimmer=1.-smoothstep(.35,1.6,length(fwidth(p)));
      diffuseColor.rgb += shimmer*smoothstep(.65,1.,ripple)*vec3(.16,.28,.31);
      float offshore=max(smoothstep(3200.,7800.,waterCoord.y),smoothstep(1750.,4100.,waterCoord.x));
      float swell=sin(p.y*.002+sin(p.x*.004)+tide*.033)+.62*cos(p.x*.006+p.y*.003);
      diffuseColor.rgb *= mix(vec3(.93+sin(p.y*.09+sin(p.x*.17))*.13),
        vec3(.48,.62,.75)*(.9+.072*swell),offshore);
      diffuseColor.rgb += .12*pow(1.-abs(normalize(vViewPosition).y),4.);`);
  };
  // Long triangles spanning the entire ocean lose depth precision when
  // clipped near the camera. Keep a fine grid through the boating lanes.
  const x=[-100000,-16000,-8192,...Array.from({length:129},(_,i)=>-5120+i*64),6144,16000,100000];
  const y=[...Array.from({length:33},(_,i)=>-harbor+i*64),5000,8192];
  const water=new T.PlaneGeometry(1,1,x.length-1,y.length-1);
  const p=water.attributes.position;
  for(let i=0;i<p.count;i++) p.setXY(i,x[i%x.length],y[y.length-1-Math.floor(i/x.length)]);
  // Bound the offshore triangles as well. Very long clipped triangles can
  // cut through the runway and shoreline from the pilot's near plane.
  const end=110000-harbor;
  const lanes=[-100000,-24000,...Array.from({length:26},(_,i)=>-16000+i*1024),24000,100000];
  const ocean=new T.PlaneGeometry(1,end-8192,lanes.length-1,128).translate(0,(end+8192)/2,0);
  for(let i=0;i<ocean.attributes.position.count;i++)ocean.attributes.position.setX(i,lanes[i%lanes.length]);
  const offshore=new T.Mesh(ocean,sea);
  offshore.name="Alder Sound";
  offshore.rotation.x=-Math.PI/2;
  offshore.position.y=-2;
  world.add(offshore);
  for(const geometry of [water,new T.PlaneGeometry(river.south-river.north,river.end-harbor,2,20)
    .translate((river.south+river.north)/2,-(river.end+harbor)/2,0)]) {
    const mesh=new T.Mesh(geometry,sea);
    mesh.name="Port Alder water";
    mesh.rotation.x=-Math.PI/2;
    mesh.position.y=-2;
    world.add(mesh);
  }
  for(const [a,b] of [[-50000,river.north],[river.south,50000]]) {
    box("#667687",(a+b)/2,-1.3,harbor+1,b-a,2.4,2);
    box("#b4aa97",(a+b)/2,-.08,harbor+3,b-a,.32,6);
  }
  for (const x of [river.north,river.south]) box("#7f8382",x,-1.2,-841,1.5,2.4,1226);
  box("#7f8382",-705,-1.2,river.end,126,2.4,1.5);
  promenade(city);
  for(let x=-2700;x<710;x+=18) {
    if((x>river.north-10 && x<river.south+10) || Math.abs(x-pier.x)<pier.width/2) continue;
    if(Math.abs(x-soundPier.x)>8) tree(x,harbor+3,7.6);
  }
  for(const x of wharves) {
    box("#856f61",x,-.32,harbor-49,65,1.6,100);
    for(const dx of [-28,28]) box("#bfa885",x+dx,.5,harbor-48,1,1.2,94);
    if (!hasWarehouse(x)) {
      for (const dx of [-18,18]) {
        for (const dz of [-30,-70]) beam("#c46525",[x+dx,0,harbor+dz],[x+dx,54,harbor-48],3.1);
        box("#d67523",x+dx,39,harbor-82,3,3,144);
        beam("#91532e",[x+dx,53,harbor-48],[x+dx,39,harbor-145],1.1);
      }
    } else {
      const {z,width,depth}=warehouseBay;
      part("wall","#aa5844",x,5,z,width,10,depth);
      part("roof","#555e62",x,12,z,width+1,5,depth+1);
      city.solids.add(x,z,width,depth,14.5);
      const name=x===-1380 ? "Sailmakers Hall":x===-80 ? "Customs House":"The Net Loft";
      const face=z+depth/2;
      box("#184549",x,2.26,face+.11,4,3.6,.24);
      box("#e7d6b1",x,4.21,face+.61,5,.22,1.33);
      for(const s of [-1,1])box("#cba970",x+s*.19,2.05,face+.263,.081,1.11,.082,true);
      city.addresses.add({name,x,z,yaw:0,entry:approach(x,face+1.64,0),accent:"#914631",
        levels:[level("warehouse",.54,3.02,width,depth),level("studio",3.78,2.96,width,depth,"Workrooms"),
          level(x===-80 ? "gallery":"restaurant",6.96,2.92,width,depth,"Harbor loft")]});
    }
  }
  boardwalk(city);
  const play=concert(city);
  clubhouse(city);
  const rotate=observationWheel(city);
  const sail=bay(world);
  const paddle=riverTraffic(world);
  return (seconds:number,broadcast=setAt(seconds))=>{
    play(broadcast);
    tide.value=seconds;
    rotate(seconds);
    paddle(seconds);
    return sail(seconds);
  };
}
