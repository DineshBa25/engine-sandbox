import * as T from "three";
import {seeded} from "../plan";

// One 2.56 m patch of crushed rock. RG stores the tilt of the cut
// faces, B the tone relative to the fines and A the amount of grey
// stone. Wrap the stamp, including its socket, across all four edges.
export function* roadStone(){
  const n=512,rng=seeded(475897);
  const data=new Uint8ClampedArray(n*n*4),mask=n-1;
  for(let i=0;i<data.length;i+=4){
    data[i]=data[i+1]=128;
    data[i+2]=117+22*rng();
  }
  for(let i=0;i<12400;i++){
    if(!(i%1550))yield;
    const x=Math.floor(n*rng()),z=Math.floor(n*rng());
    const a=1.18+4.37*rng()**3,b=a*(.52+.49*rng());
    const t=6.283*rng(),cs=Math.cos(t),sn=Math.sin(t);
    const edge=.83+.34*rng(),cut=.76+.46*rng();
    const tone=49+167*rng(),slant=rng()-.5,grade=rng()-.5;
    const limit=Math.ceil(a*1.39);
    for(let j=-limit;j<=limit;j++)for(let k=-limit;k<=limit;k++){
      const u=(k*cs+j*sn)/a,v=(j*cs-k*sn)/b;
      // Saw off two corners. The broad face stays nearly planar, with
      // steeper chipped facets round the perimeter and a dark contact.
      const d=Math.max(Math.abs(u),Math.abs(v),Math.abs(u+.55*v)/edge,Math.abs(v-.55*u)/cut);
      if(d>=1.29)continue;
      const p=4*(((x+k)&mask)+n*((z+j)&mask));
      if(d>1){
        data[p+2]*=.61;
        continue;
      }
      const rim=Math.max(0,d-.56);
      const sx=.68*slant+1.63*rim*u,sz=.68*grade+1.63*rim*v;
      data[p]=128+121*(cs*sx-sn*sz);
      data[p+1]=128+121*(sn*sx+cs*sz);
      data[p+2]=tone+22*(u*slant+v*grade)-88*rim;
      data[p+3]=219-146*rim;
    }
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;
  map.anisotropy=8;
  map.needsUpdate=true;
  return map;
}

// The footpath uses finer screenings from the same quarry. Fade detail
// to the tile's measured channel averages at grazing angles. Fading
// back to the original sand would put a tan band ahead of the camera.
export const stoneFinish=`
  vec3 stoneFinish(vec3 tone,float grit,float cover,vec2 metres,vec2 dx,vec2 dy,
      float size,float pixel,inout vec2 tilt){
    float detail=1.-smoothstep(.021,.097,pixel*size);
    const vec4 mean=vec4(128./255.,128./255.,.421,.383);
    vec4 face=mean;
    if(detail>0. && cover>0.){
      mat2 quarry=mat2(.3125,.234375,-.234375,.3125)*size;
      face=mix(mean,textureGrad(aggregateMap,quarry*metres,quarry*dx,quarry*dy),detail);
      // Rotate the sampled slope back into the road's world coordinates.
      tilt+=((face.rg-mean.rg)*quarry)*(4.1/size)*grit*cover;
    }
    tone=mix(tone,vec3(.338,.343,.346),.81*face.a*grit);
    return tone*max(.27,1.+2.22*grit*(face.b-.449));
  }
`;

// Both driving lanes follow the surveyed crown. At a bend the wheel
// paths drift slightly within each lane and scatter rock out to the
// lip. The four tracks share the packing mask with the rain film.
export const crushedStone=`
  float lip=1.-smoothstep(.12,.56,abs(edge+.14)+.38*gravel.r);
  float spill=smoothstep(.12,.56,rut+.21*chips.g+.17*gravel.r);
  float grit=clamp(.34+.55*spill+.34*lip+.2*coarse.g,.15,1.)*(1.-.76*apron);
  tone=stoneFinish(tone,grit,lane,fieldMetres,dx,dy,1.,width,stoneTilt);
  tone*=1.-.36*lip+.09*spill+.32*grit*chips.g;
`;
