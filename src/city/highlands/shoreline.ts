import * as T from "three";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import {groundAt,lodge} from "./route";
import {treesClear} from "./tram/line";

// One texel per metre of shoreline. The same survey drives the reflection,
// shallows, and field of granite boulders at the waterline.
function bank(z:number,side:number){
  let shore=-788;
  if(groundAt(shore,z)>=9)return shore;
  let high=side>0 ? -474:-929;
  for(let i=0;i<13;i++){
    const mid=(high+shore)*.5;
    if(groundAt(mid,z)>9)high=mid;else shore=mid;
  }
  return shore;
}
export function shoreline(world:T.Group,nearCabin:(x:number,z:number)=>boolean){
  const random=seeded(4981);
  const data=new Uint8Array(4*546);
  const rocks=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshLambertMaterial({flatShading:true}),1300);
  const pose=new T.Object3D(),c=new T.Color();
  let count=0;
  const shades=["#8d876d","#4b5854","#6d7167","#535a58","#686448"];
  for(let i=0;i<546;i++){
    const z=1467+i;
    for(const sign of [-1,1]){
      const x=bank(z,sign);
      const k=i*4+(sign>0 ? 2:0);
      const d=Math.round((x+950)*100);
      data[k]=d>>8;
      data[k+1]=d&255;
      if(x===-788 || sign<0 && Math.abs(z-lodge.z)<79 || nearCabin(x,z))continue;
      const size=1.44+.65*Math.sin(z*.057)+.48*Math.sin(z*.229);
      for(let n=0;n<2;n++){
        if(random()<.27 || count===rocks.instanceMatrix.count)continue;
        const r=(.21+random()*.976)*size;
        const px=x+sign*(random()*3-.693),v=z+random();
        pose.position.set(px,groundAt(px,v)-r*.092,v);
        pose.scale.set(r*.836,r*.752,r*1.429);
        pose.rotation.set(.21*random(),random()*Math.PI,.74*random());
        pose.updateMatrix();
        rocks.setMatrixAt(count,pose.matrix);
        rocks.setColorAt(count++,c.set(shades[Math.floor(random()*shades.length)]));
      }
    }
  }
  rocks.count=count;
  world.add(rocks);
  const texture=new T.DataTexture(data,546,1);
  texture.needsUpdate=true;
  return {rocks,texture};
}

// The city is scaled by the simulator. Choose the canopy here in metres,
// not from each render camera (including the car's mirrors).
export function woodland(world:T.Group,nearCabin:(x:number,z:number)=>boolean){
  const tree=model();
  tree.add(new T.CylinderGeometry(.01,.025,.684,5),"#945c43",[0,.275,0]);
  for(let j=0;j<4;j++){
    const tier=new T.ConeGeometry(.216-.034*j,.357,7).rotateY(2.47*j);
    tree.add(tier,["#436b51","#477a59","#5e895b","#759961"][j],[0,.363+.165*j,0]);
  }
  const close=tree.finish();
  tree.add(new T.CylinderGeometry(.014,.025,.315,3,1,true),"#865a40",[0,.133,0]);
  tree.add(new T.ConeGeometry(.214,.706,6,1,true),"#436b51",[0,.536,0]);
  tree.add(new T.ConeGeometry(.155,.521,6,1,true),"#629361",[0,.77,0]);
  const far=tree.finish();
  const foliage=new T.MeshLambertMaterial({vertexColors:true});
  type Pine={matrix:T.Matrix4;color:T.Color};
  const patches=new Map<number,Pine[]>();
  const random=seeded(9627),pose=new T.Object3D(),c=new T.Color();
  let count=0;
  for(let i=0;i<7200 && count<3880;i++){
    const x=-880+random()*764,z=1400+random()*712;
    if(x< -857 && Math.abs(z-lodge.z)<78)continue;
    const y=groundAt(x,z);
    if(y<10.84 || nearCabin(x,z) || !treesClear(x,z))continue;
    const h=4.3+random()**.8*(x< -857 ? 7:16.9);
    pose.position.set(x,y-h*.083,z);
    pose.rotation.y=random()*6.28;
    pose.scale.set(h*(.77+random()*.46),h,h);
    pose.updateMatrix();
    const autumn=Math.cos(x*.06+Math.sin(z*.082))+.87*Math.sin(z*.146)>1.56;
    c.set(autumn ? "#ffb23e":i%4 ? "#85c2ac":"#b6ddad").multiplyScalar(.61+random()*.74);
    const id=Math.floor((x+880)/160)+5*Math.floor((z-1400)/160);
    if(!patches.has(id))patches.set(id,[]);
    patches.get(id)!.push({matrix:pose.matrix.clone(),color:c.clone()});
    count++;
  }
  const woods=new T.Group();
  woods.name="Lake Alder / mountain firs";
  world.add(woods);
  const cells=Array.from(patches,([id,pines])=>{
    const mesh=new T.InstancedMesh(far,foliage,pines.length);
    pines.forEach(({matrix,color},i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,color);
    });
    mesh.computeBoundingSphere();
    mesh.boundingSphere!.radius+=6;
    woods.add(mesh);
    return {mesh,x:-800+160*(id%5),z:1480+160*Math.floor(id/5)};
  });
  return (p:{x:number;z:number},enabled:boolean)=>{
    woods.visible=enabled;
    if(!enabled)return;
    for(const {mesh,x,z} of cells)mesh.geometry=Math.hypot(p.x-x,p.z-z)<266 ? close:far;
  };
}

export const bankShader=`
  // The survey is packed into two bytes per bank. Interpolate across
  // texels after unpacking so thin lines don't jump at quantization seams.
  uniform sampler2D shore;
  vec2 banks(float t){
    vec4 pair=texture2D(shore,vec2((t+.5)/546.,.5));
    return vec2(dot(pair.rg,vec2(256.,1.)),dot(pair.ba,vec2(256.,1.)))*2.55-230.;
  }
  vec2 distances(vec2 p) {
    float t=p.y+273.;
    vec2 bank=mix(banks(floor(t)),banks(floor(t)+1.),fract(t));
    return vec2(p.x-bank.x,bank.y-p.x);
  }
  vec3 reflected(vec3 base,vec2 p,vec3 eye,float chop,float crest,float night){
    vec2 shoreDist=distances(p);
    float nearest=min(shoreDist.x,shoreDist.y);
    float ripples=chop+.61*crest;
    float beach=1.-smoothstep(.3,13.,nearest+.94*ripples);
    base=mix(base,vec3(.021,.358,.295),.71*beach);
    base*=.6+.4*smoothstep(.1,2.,nearest+.27*ripples);
    vec3 ray=reflect(normalize(-eye),normalize(vec3(.018*chop,1.,.016*crest)));
    float reach=(ray.x<0. ? shoreDist.x:shoreDist.y)/max(.24,abs(ray.x));
    vec2 edge=p+ray.xz*reach;
    float tree=edge.y+.34*chop+.12*crest;
    float pine=abs(fract(.188*tree)-.5);
    float crown=8.+4.*sin(tree*.072)+3.*sin(tree*.317)+14.*pine;
    float sky=smoothstep(.016,.084,ray.y-(crown+5.*chop)/max(reach,1.));
    float slope=.17+.096*cos(ray.z*13.)+.039*cos(ray.z*32.);
    float peak=smoothstep(slope-.012,slope+.021,ray.y);
    vec3 ridge=mix(vec3(.094,.178,.179),vec3(.65,.854,1.),peak);
    vec3 colour=mix(vec3(.016,.082,.067)*(.87+.48*pine),ridge,sky);
    float weight=.79-.64*smoothstep(.024,.582,ray.y);
    float warm=smoothstep(.67,.89,cos(tree*.407))*step(0.,ray.x)*(1.-smoothstep(82.,150.,abs(tree+42.)));
    colour+=vec3(1.,.445,.103)*warm*night*(.6+.38*crest)*(1.-sky);
    return mix(base,colour,weight);
  }
`;
