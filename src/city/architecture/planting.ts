import * as T from "three";
import { model } from "../harbor/model";
import { seeded } from "../plan";
import type { groundShade } from "../shade";

// Dimensions are fractions of tree height. Lower whorls droop past the
// branch collar, upper ones turn up. Each tooth has a shaded underside.
export function firCrown(){
  const tree=model(),rand=seeded(72808);
  type Point=[number,number,number];
  const at=(r:number,y:number,a:number):Point=>[r*Math.sin(a),y,r*Math.cos(a)];
  const needles=["#48775a","#568460","#649360","#709a64"];
  const shadow=["#263f36","#335641"];
  for(let tier=0;tier<7;tier++){
    const t=tier/6,n=12-tier,phase=tier*2.4;
    const r=.218-.176*t,y=.274+.105*tier;
    const leader:Point=[0,Math.min(1.03,y+.213-t*.043),0];
    const base:Point=[0,y+.08-.085*t,0];
    const forks:Point[]=[];
    for(let j=0;j<n;j++)forks.push(at(r*(.45+.21*rand()),y+.054-.05*t+.032*rand(),phase+2*Math.PI*j/n));
    for(let j=0;j<n;j++){
      const angle=phase+2*Math.PI*(j+.33+.34*rand())/n;
      const tip=at(r*(.81+rand()*.19),y+.032*t+.047*(rand()-.5),angle);
      const a=forks[j],b=forks[(j+1)%n];
      const color=Math.min(3,Math.floor(t*2.7+1.3*rand()));
      tree.faces(needles[color],[a,tip,leader]);
      tree.faces(needles[Math.max(0,color-1)],[tip,b,leader]);
      tree.faces(shadow[tier<4 ? 0:1],[tip,a,base,b,tip,base]);
    }
  }
  return tree.finish();
}

// One repeating R8 grain, sampled at two scales in city metres. The
// lawns are cut into lots and driveways, so avoid restarting UVs per slab.
export function turfMaterial(shade:ReturnType<typeof groundShade>){
  const rand=seeded(3261),size=128;
  const noise=new T.DataTexture(Uint8Array.from({length:size*size},()=>rand()*256),size,size,T.RedFormat);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.magFilter=T.LinearFilter;
  noise.minFilter=T.LinearMipmapLinearFilter;
  noise.generateMipmaps=noise.needsUpdate=true;
  const mat=new T.MeshStandardMaterial({map:noise,roughness:1});
  shade.receive(mat);
  const paint=mat.onBeforeCompile;
  mat.onBeforeCompile=(s,renderer)=>{
    paint.call(mat,s,renderer);
    s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>",`
      float turf=texture2D(map,site.xz*.255).r-.5;
      float clumps=texture2D(map,site.xz*.0068).r-.5;
      float cut=sin(site.z*2.34+.24*sin(site.x*.47));
      cut*=1.-smoothstep(.2,.96,fwidth(site.z));
      diffuseColor.rgb*=vec3(.78,.90,.88)+vec3(.98,1.,.67)*turf
        +vec3(.44,.22,.13)*clumps+vec3(.052)*cut;
    `);
  };
  return mat;
}

// A clipped hedge at sidewalk height. The outer shoulders roll up into
// the crown, with a darker skirt and small variations along the cut.
export function hedgeGeometry(){
  const m=model(),roll=seeded(3471);
  type Point=[number,number,number];
  const shades=["#344a31","#426137","#537341","#68844b","#5c7c43","#47683b","#344e30"];
  const section=[[-.40,.11],[-.59,.27],[-.60,.64],[-.44,.86],[.43,.86],[.59,.64],[.59,.27],[.35,.11]];
  let last:Point[]=[];
  for(let i=0;i<=18;i++){
    const end=i===0 || i===18;
    const x=end ? (i ? 3.3:-3.3):(i-9)*.378;
    const cap=end ? .72:1,crest=roll()*.065;
    const row:Point[]=section.map(([z,h])=>[x,h+crest*h-(end ? .14*h:0),z*cap+(roll()-.5)*.09]);
    for(let j=1;j<row.length;j++){
      if(last.length)m.faces(shades[j-1],[last[j-1],row[j],row[j-1],last[j-1],last[j],row[j]]);
    }
    if(end){
      const middle:Point=[x,.36,0];
      for(let j=0;j<row.length;j++){
        const a=row[j],b=row[(j+1)%row.length];
        m.faces("#47633c",i ? [a,b,middle]:[b,a,middle]);
      }
    }
    last=row;
  }
  return m.finish();
}

export function hedgeMaterial(shade:ReturnType<typeof groundShade>,noise:T.Texture){
  const material=new T.MeshLambertMaterial({map:noise,vertexColors:true});
  shade.receive(material);
  const lit=material.onBeforeCompile;
  material.customProgramCacheKey=()=>"street-hedge";
  material.onBeforeCompile=(s,renderer)=>{
    lit.call(material,s,renderer);
    s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>",`
      // The lawn grain also breaks up the highlights on the leaf clusters.
      vec2 p=site.xz+vec2(.61,1.17)*site.y;
      vec2 section=vec2(p.x+.48*p.y,p.y-.39*p.x);
      float branches=texture2D(map,section*.029).r;
      float clump=texture2D(map,p*.094+branches*.007).r;
      float leaf=texture2D(map,section*.421).r;
      float light=.39+.41*branches+.44*clump+.38*leaf;
      diffuseColor.rgb*=vec3(light*.94,light,light*.90);
    `);
  };
  return material;
}

// One high-branching street tree, in metres. Separate forks carry the
// irregular lobes of the crown, leaving the lower approach open to sight.
export function streetTree(){
  const m=model(),rand=seeded(9817),up=new T.Vector3(0,1,0);
  type Point=[number,number,number];
  function branch(start:Point,end:Point,r0:number,r1:number){
    const d=new T.Vector3(...end).sub(new T.Vector3(...start));
    const g=new T.CylinderGeometry(r1,r0,d.length(),7,1,true);
    const q=new T.Quaternion().setFromUnitVectors(up,d.normalize());
    m.addOwned(g,r0>.12 ? "#60432e":"#735238",
      [(start[0]+end[0])/2,(start[1]+end[1])/2,(start[2]+end[2])/2],q);
  }
  const greens=["#3e6232","#618337","#7d993c","#92a841"];
  function clump([x,y,z]:Point,r:number,shade:number) {
    const g=new T.IcosahedronGeometry(1,1);
    const v=g.attributes.position;
    // A position-based perturbation keeps duplicated facet edges closed.
    for(let i=0;i<v.count;i++){
      const a=v.getX(i),b=v.getY(i),c=v.getZ(i);
      const k=r*(1+.13*Math.sin(a*8+b*4+c*13+x*3));
      v.setXYZ(i,a*k,b*k*1.11,c*k);
    }
    g.computeVertexNormals();
    m.addOwned(g,greens[shade],[x,y,z]);
  }
  const fork:Point=[.07,3.18,-.09];
  branch([0,.103,0],fork,.194,.141);
  branch(fork,[-.22,7.92,.1],.153,.046);
  for(let i=0;i<8;i++){
    const lower=i<5;
    const a=2.4*i,dx=Math.cos(a),dz=Math.sin(a);
    const reach=(lower ? 1.88:1.24)+.55*rand();
    const y=(lower ? 5.96:7.51)+.49*rand();
    const elbow:Point=[dx*1.09,y-1.74,dz*1.09],tip:Point=[dx*reach,y,dz*reach];
    branch(lower ? fork:[-.04,4.51,-.03],elbow,.095,.066);
    branch(elbow,tip,.073,.033);
    branch(elbow,[tip[0]+.71*dz,y-.12,tip[2]-.71*dx],.048,.021);
    clump(tip,1.18+.45*rand(),(lower ? 0:1)+i%2);
    clump([dx*(reach+.35)+dz*.88,y+.53,dz*(reach+.35)-dx*.88],.89+.23*rand(),1+i%3);
  }
  clump([-.33,8.17,.23],1.73,2);
  clump([.58,6.27,-.21],1.95,1);
  return m.finish();
}
