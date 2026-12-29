import * as T from "three";
import {bladePair} from "../wiperBlades";
import {rainFilm,waterLayer} from "../rainFilm";
import {finish,type V} from "../jet/shape";
import type {Windshield} from "./windshield";

// The cutout in the nose and the pilot's shell use different axes.
// Work in metres across and up each forward pane, from the centre post.
const width=1.414,height=1.032,arc=1.302;
const x=.112,y=.034;
type Surface=(u:number,v:number,h:number)=>V;
export const spindle=(point:Surface)=>point(x/width,y/height,.031);

export function wiperPair(root:T.Object3D,plane:Surface,interior=false){
  const sample=(a:number,r:number,w:number,h:number)=>{
    const c=Math.cos(a),s=Math.sin(a);
    return plane((x+r*c-w*s)/width,(y+r*s+w*c)/height,h);
  };
  const centre=interior ? new T.Vector3(0,0,-1.21):new T.Vector3(2.82,7.16,0);
  const pair=bladePair(sample,arc,interior ? 0:2,new T.Sphere(centre,1.64),false);
  // The parked aircraft bakes all its fittings into one lit metal batch.
  if(!interior)pair.g.computeVertexNormals();
  const mesh=finish(root,pair.g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),"Windshield wipers");
  mesh.castShadow=mesh.receiveShadow=false;
  return pair.set;
}

export type Pane=[V,V,V,V];
export function cockpitPane([a,b,c,d]:Pane):Surface{
  return (u,v,h)=>{
    const p:V=[0,0,0];
    for(let i=0;i<3;i++)p[i]=((1-u)*a[i]+u*b[i])*(1-v)+((1-u)*d[i]+u*c[i])*v;
    p[0]-=h*.42;p[1]+=h*.43;p[2]-=h*.8;
    return p;
  };
}

const sweepPoint=`
    vec2 arm=pane.xy-spindle.xy;
    float a=atan(arm.y,arm.x)/${arc};
    float r=length(arm);`;
const coordinates="vec2 p=vec2(pane.x,-pane.y);";
const paneWidth=(i:number)=>i===0 ? width:.995;

// Use the existing glass triangles, including their exact boundary at
// the seals. The opaque outside view needs no second layer of geometry.
export function exteriorGlass(sheet:T.BufferGeometry,material:T.MeshStandardMaterial,divisions:number){
  const chart:number[]=[];
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const add=(u:number,v:number)=>chart.push(u*paneWidth(i),v*height,side*(i+1));
    function edge(j:number){
      const t=j/divisions;
      if(t<=1)add(t,1);
      else if(t<=2)add(1,2-t);
      else if(t<=3)add(3-t,0);
      else add(0,t-3);
    }
    for(let j=0;j<4*divisions;j++){add(.5,.5);edge(j);edge(j+1);}
  }
  sheet.setAttribute("chart",new T.Float32BufferAttribute(chart,3));
  const layer=waterLayer([x,y,0],sweepPoint,coordinates);
  material.addEventListener("dispose",layer.dispose);
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,layer.uniforms);
    shader.vertexShader="attribute vec3 chart; varying vec3 pane; varying vec3 point;\n"+
      shader.vertexShader.replace("#include <begin_vertex>",`
        #include <begin_vertex>
        pane=chart;
        point=position;`);
    shader.fragmentShader=layer.fragment+"\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
      if(wet>0.){
        vec4 drops=droplets();
        outgoingLight=mix(outgoingLight,drops.rgb,drops.a);
      }
      #include <opaque_fragment>`);
  };
  return layer.update;
}

function wetPanes(root:T.Scene,panes:Pane[]){
  const xyz:number[]=[],chart:number[]=[],indices:number[]=[];
  for(const [i,pane] of panes.entries()){
    const size=paneWidth(i);
    const surface=cockpitPane(pane);
    // Subdivide the front glass so the cleared arc follows the rubber
    // even where the two windshield posts have different slopes.
    const n=i===0 ? 8:1;
    for(const side of [1,-1])for(let j=0;j<=n;j++)for(let k=0;k<=n;k++){
      // The first four centimetres at the sill belong to the seal.
      const u=k/n,v=.042+.958*j/n;
      const [a,b,c]=surface(u,v,0);
      const q=xyz.length/3;
      xyz.push(a*side,b,c);
      chart.push(u*size,v*height,side*(i+1));
      if(j && k)indices.push(q-n-2,q-n-1,q,q,q-1,q-n-2);
    }
  }
  const g=new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(xyz,3))
    .setAttribute("chart",new T.Float32BufferAttribute(chart,3)).setIndex(indices);
  return rainFilm(root,g,[x,y,0],sweepPoint,coordinates);
}

export function cockpitWipers(scene:T.Scene,panes:Pane[]){
  const move=wiperPair(scene,cockpitPane(panes[0]),true);
  let film:ReturnType<typeof wetPanes>|undefined;
  return (glass:Windshield,seconds:number,night:number)=>{
    const s=glass.state;
    move(s.left,s.right);
    if(s.water>0)film??=wetPanes(scene,panes);
    film?.(s.water>0,s,seconds,night);
  };
}
