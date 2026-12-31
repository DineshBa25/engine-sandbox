import * as T from "three";
import {instances} from "../harbor/model";
import type {cityView} from "../visibility";
import {fieldRise} from "./farmGround";
import {herd,dairyGlow} from "./pastureLayout";
import type {Lighting} from "../lighting";

type Ring=[number,number,number,number,number];
const black="#28282c",hoof="#433833",pink="#c58073",white="#f4eddb",coat="";

// Local +X points toward the muzzle. Dimensions in metres, nominal
// 1.52 m rump, 64 cm across the hips and 2.6 m from tail to muzzle.
function holstein(close:boolean){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[],uv:number[]=[],bones:number[]=[];
  const tint=new T.Color();
  const legs=close ? 9:5;
  // The rings advance along +X for the torso and -Y for the limbs.
  // Use the same stations at both distances to preserve the silhouette.
  function loft(rows:Ring[],color:string,n:number,bone=0,vertical=false){
    const base=positions.length/3;
    tint.set(color||white);
    for(let j=0;j<rows.length;j++){
      const [a,b,z,r,w]=rows[j];
      for(let i=0;i<n;i++){
        const angle=2*Math.PI*i/n;
        const x=vertical ? a+r*Math.cos(angle):a;
        const y=vertical ? b:b+r*Math.cos(angle);
        const side=z+w*Math.sin(angle);
        positions.push(x,y,side);
        const light=.76+.24*T.MathUtils.smoothstep(y,.4,1.28);
        colors.push(tint.r*light,tint.g*light,tint.b*light);
        if(color===coat)uv.push(.42*x+.48,.49*y+.51*side+.18);
        else uv.push(0,-1);
        bones.push(bone);
        if(j===0)continue;
        const p=base+(j-1)*n+i,q=base+(j-1)*n+(i+1)%n;
        indices.push(p,q,p+n,q,q+n,p+n);
      }
    }
    for(let j=1;j<n-1;j++){
      const end=base+(rows.length-1)*n;
      indices.push(base,base+j+1,base+j,end,end+j,end+j+1);
    }
  }
  function oval(x:number,y:number,z:number,l:number,h:number,w:number,color:string,bone=0,n=close ? 8:5){
    const rings:Ring[]=[];
    for(const t of close ? [-1,-.78,-.4,0,.4,.78,1]:[-1,0,1]){
      const k=Math.sqrt(1-t*t);
      rings.push([x+t*l,y,z,h*k,w*k]);
    }
    loft(rings,color,n,bone);
  }
  loft([[-.954,1.157,0,.114,.138],[-.884,1.115,0,.318,.281],[-.694,1.106,0,.411,.331],
    [-.488,1.103,0,.398,.309],[-.28,1.05,0,.433,.347],[-.012,1.012,0,.461,.391],
    [.238,1.038,0,.442,.383],[.433,1.079,0,.42,.348],[.615,1.07,0,.392,.318],
    [.751,1.048,0,.298,.236],[.806,1.045,0,.184,.143]],coat,close ? 18:9);
  oval(-.475,.641,0,.244,.221,.232,"#e0b7a0");
  for(const s of [-1,1]){
    const z=s*.21,a=s*.043;
    // Haunch, forward stifle, hock and tapering cannon.
    loft([[-.649,1.367,z,.125,.086],[-.683,1.091,z,.237,.144],
      [-.654,.846,z,.229,.135],[-.602,.691,z,.148,.102],
      [-.73+a,.412,z,.085,.068]],coat,legs,0,true);
    loft([[-.723+a,.472,z,.084,.063],[-.743+a,.392,z,.079,.068],
      [-.694+a,.151,z,.048,.047],[-.697+a,.087,z,.062,.054],[-.663+a,.041,z,.054,.056]],white,legs,0,true);
    loft([[.528,1.308,z,.139,.092],[.531,1.016,z,.205,.134],
      [.477,.773,z,.147,.122],[.477,.632,z,.09,.083],[.54-a,.421,z,.064,.062]],coat,legs,0,true);
    loft([[.537-a,.461,z,.062,.061],[.551-a,.373,z,.073,.065],
      [.524-a,.132,z,.047,.046],[.551-a,.043,z,.052,.053]],white,legs,0,true);
    for(const foot of [-.661+a,.554-a]){
      for(const dz of close ? [-.03,.03]:[0]){
        const width=close ? .03:.062;
        loft([[foot,.071,z+dz,.063,width],[foot+.026,.016,z+dz,.088,width],
          [foot+.028,-.012,z+dz,.088,width]],hoof,close ? 7:4,0,true);
      }
    }
    if(close)for(const t of [-1,1])
      oval(-.475+t*.076,.418,s*.071,.023,.058,.023,pink,0,6);
  }
  // Neck, jowl and forehead overlap at the poll. Separate pivots let
  // the muzzle stay level with the grass as the shoulder rolls forward.
  loft([[.419,1.15,0,.274,.217],[.625,1.19,0,.311,.26],[.749,1.224,0,.268,.231],
    [.97,1.334,0,.205,.161],[1.17,1.406,0,.164,.146],[1.247,1.423,0,.102,.122]],coat,close ? 14:7,1);
  loft([[1.066,1.388,0,.139,.113],[1.129,1.352,0,.204,.158],[1.24,1.341,0,.218,.177],
    [1.337,1.304,0,.19,.159],[1.398,1.238,0,.154,.132],
    [1.486,1.118,0,.124,.108],[1.575,1.039,0,.092,.115],[1.604,1.022,0,.069,.098]],black,close ? 14:8,2);
  loft([[1.176,1.529,0,.023,.058],[1.269,1.518,0,.046,.074],[1.341,1.45,0,.047,.055],
    [1.398,1.369,0,.038,.034],[1.486,1.221,0,.03,.035],[1.588,1.09,0,.036,.058]],white,8,2);
  oval(1.595,1.026,0,.1,.098,.131,pink,2);
  for(const side of [-1,1]){
    const ear=side>0 ? 3:4;
    oval(1.183,1.445,.231*side,.084,.055,.155,black,ear);
    if(!close)continue;
    oval(1.235,1.442,.249*side,.038,.035,.102,"#9d7368",ear);
    loft([[1.24,1.433,.294*side,.01,.018],[1.239,1.401,.294*side,.014,.044],
      [1.239,1.339,.294*side,.014,.044]],"#f3b620",6,ear,true);
    oval(1.257,1.395,.294*side,.007,.008,.008,hoof,ear,6);
    oval(1.317,1.366,.153*side,.043,.04,.026,"#613d2c",2);
    oval(1.33,1.367,.165*side,.031,.027,.021,"#151111",2);
    oval(1.345,1.375,.181*side,.008,.008,.006,white,2,6);
    oval(1.671,1.046,.068*side,.022,.026,.032,"#492b29",2);
  }
  if(close)oval(1.614,.967,0,.068,.012,.095,"#5e3532",2);
  loft([[-.828,1.439,0,.054,.043],[-.956,1.315,0,.042,.041],
    [-.971,.876,0,.026,.021],[-.986,.514,0,.018,.017]],white,legs,5,true);
  loft([[-.982,.595,0,.023,.026],[-.99,.418,0,.053,.063],[-.981,.266,0,.026,.031]],black,legs,5,true);
  const g=new T.BufferGeometry().setIndex(indices);
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setAttribute("joint",new T.Float32BufferAttribute(bones,1));
  g.computeVertexNormals();
  g.boundingSphere=new T.Sphere(new T.Vector3(.27,.75,0),1.81);
  return g;
}

// A periodic coat mask, shared by the herd. Offset it per animal in
// local coordinates so markings stay put as the neck and legs turn.
function markings(){
  const width=512,height=256,data=new Uint8Array(width*height);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=i*2*Math.PI/width,y=j*2*Math.PI/height;
    const a=x+.105*Math.sin(3*y+2*x)+.046*Math.cos(x*9-y*5)+.012*Math.sin(31*x+18*y);
    const b=y+.17*Math.sin(4*x)+.061*Math.cos(11*x+2*y)+.035*Math.sin(24*x+13*y);
    const v=Math.sin(a*3+b)+.58*Math.cos(b*2-a)+.4*Math.sin(5*a-3*b)
      +.19*Math.sin(11*a+b*6)+.08*Math.cos(17*a-11*b)+.042*Math.sin(41*a+21*b);
    data[j*width+i]=Math.round(255*T.MathUtils.smoothstep(v,-.01,.106));
  }
  const mask=new T.DataTexture(data,width,height,T.RedFormat);
  mask.wrapS=mask.wrapT=T.RepeatWrapping;
  mask.generateMipmaps=true;
  mask.minFilter=T.LinearMipmapLinearFilter;
  mask.magFilter=T.LinearFilter;
  mask.needsUpdate=true;
  return mask;
}

function hide(clock:T.Uniform<number>,light:Lighting){
  const mat=new T.MeshStandardMaterial({map:markings(),vertexColors:true,roughness:.96});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.grazeTime=clock;
    shader.uniforms.fieldNight=light.lamps;
    shader.vertexShader=`
      attribute float joint;
      varying vec3 vAnimal;
      uniform float grazeTime;
      mat2 spin(float a){
        float c=cos(a),s=sin(a);
        return mat2(c,s,-s,c);
      }
    `+shader.vertexShader.replace("#include <beginnormal_vertex>",`
      #include <beginnormal_vertex>
      float seed=fract(instanceMatrix[3].x*.673+instanceMatrix[3].z*.239);
      float t=grazeTime*(.94+.23*seed)+seed*27.;
      float graze=smoothstep(-.81,.04,sin(.43*t));
      float ear=joint>2.5 && joint<4.5 ? (joint<3.5 ? 1.:-1.):0.;
      mat2 twitch=spin(ear*.32*sin(15.*t)*smoothstep(.77,.98,cos(t*1.63+ear)));
      mat2 nod=spin(.42*graze+.033*sin(t*5.4));
      mat2 lower=spin(-1.05*graze+.022*sin(t*2.16));
      mat2 turn=spin(.195*sin(.92*t)+.127*cos(1.63*t));
      mat2 flick=spin(.55*sin(4.2*t)*smoothstep(.08,.83,sin(1.32*t)));
      if(joint>4.5){
        objectNormal.yz=flick*objectNormal.yz;
      }else if(joint>.5){
        if(ear!=0.)objectNormal.yz=twitch*objectNormal.yz;
        if(joint>1.5)objectNormal.xy=nod*objectNormal.xy;
        objectNormal.xy=lower*objectNormal.xy;
        objectNormal.xz=turn*objectNormal.xz;
      }`).replace("#include <begin_vertex>",`
      #include <begin_vertex>
      if(uv.y>=0.)vMapUv+=vec2(seed,fract(seed*3.5));
      if(joint>4.5){
        vec2 root=vec2(1.435,0.);
        transformed.yz=root+flick*(transformed.yz-root);
      }else if(joint>.5){
        if(ear!=0.){
          vec2 pin=vec2(1.445,ear*.141);
          transformed.yz=pin+twitch*(transformed.yz-pin);
        }
        if(joint>1.5){
          vec2 poll=vec2(1.2,1.41);
          transformed.xy=poll+nod*(transformed.xy-poll);
        }
        vec3 hinge=vec3(.515,1.16,0.);
        transformed-=hinge;
        transformed.xy=lower*transformed.xy;
        transformed.xz=turn*transformed.xz;
        transformed+=hinge;
      }
      vAnimal=(instanceMatrix*vec4(transformed,1.)).xyz;`);
    shader.fragmentShader="uniform float fieldNight; varying vec3 vAnimal;\n"+shader.fragmentShader.replace("#include <map_fragment>",`
      float lightPatch=texture2D(map,vMapUv).r;
      if(vMapUv.y>=0.)diffuseColor.rgb*=mix(vec3(.017,.017,.021),vec3(1.),lightPatch);
    `).replace("#include <emissivemap_fragment>",dairyGlow("vAnimal","fieldNight"));
  };
  return mat;
}

function stance({x,y,z,yaw,size}:typeof herd[number]){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  // A local tangent frame keeps all four hooves planted on the bank.
  const axis=(u:number,v:number)=>{
    const grade=(fieldRise(x+.65*u,z+.65*v)-fieldRise(x-.65*u,z-.65*v))/1.3;
    return new T.Vector3(u,grade,v).normalize();
  };
  const forward=axis(c,s),up=axis(-s,c).cross(forward).normalize();
  const side=forward.clone().cross(up);
  return new T.Matrix4().makeBasis(forward,up,side).scale(new T.Vector3(size,size,size)).setPosition(x,y,z);
}

export function cattle(area:T.Group,light:Lighting,queue:(()=>void)[],view?:ReturnType<typeof cityView>){
  const clock=new T.Uniform(0),mat=hide(clock,light);
  const poses=herd.map(stance);
  const near=instances(area,holstein(true),herd.length,mat);
  near.name="Dairy pasture / Holsteins";
  near.receiveShadow=true;
  if(view){
    const distant=instances(area,holstein(false),herd.length,mat);
    distant.name="Dairy pasture / hillside herd";
    const full=view.batch(near),far=view.batch(distant);
    const centre=new T.Vector3(1280,5,-1152),p=new T.Vector3();
    const inRange=(eye:T.Vector3)=>eye.distanceToSquared(centre)<222**2;
    const close=(eye:T.Vector3)=>eye.distanceToSquared(p)<19**2;
    const within=(eye:T.Vector3)=>eye.distanceToSquared(p)<164**2;
    queue.push(()=>{
      full.candidates.length=far.candidates.length=0;
      if(view.fromCamera(inRange))for(const m of poses){
        p.setFromMatrixPosition(m);
        if(view.fromCamera(within))(view.fromCamera(close) ? full:far).candidates.push(m);
      }
      full.draw(true);far.draw(true);
    });
  }else poses.forEach((m,i)=>near.setMatrixAt(i,m));
  return clock;
}
