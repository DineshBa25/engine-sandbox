import * as T from "three";
import {seeded} from "../plan";
import type {BorderPoint,BorderRun} from "./farmFlowers";

// The yard survey is eight texels per metre. Keep the survey for paths,
// tree shade and coarse colour. A separate, repeating 1.44 m square
// carries only the fibres (R) and the chips of bark in the beds (G).
export function* lawnGrain(){
  const n=512,mask=n-1,rng=seeded(36124);
  const data=new Uint8ClampedArray(n*n*2);
  for(let i=0;i<data.length;i++)data[i]=58+74*rng();
  const pixel=(x:number,z:number)=>2*((x&mask)+n*(z&mask));
  // Orient small fans of grass independently. Taper each leaf towards
  // the cut end, with a darker folded half and a narrow contact shadow.
  for(let i=0;i<4480;i++){
    if(i%640===0)yield;
    const x=n*rng(),z=n*rng(),phase=rng()*6.283;
    for(let j=0;j<5;j++){
      const a=phase+.92*j+.46*rng(),dx=Math.cos(a),dz=Math.sin(a);
      const length=8+18*rng(),bend=11*(rng()-.5),light=121+54*rng();
      for(let k=0;k<length;k++){
        const t=k/length,h=bend*t*t;
        const u=Math.round(x+k*dx-h*dz),v=Math.round(z+k*dz+h*dx);
        const shade=pixel(u+1,v+1);
        data[shade]*=.72;
        if(t<.82)data[pixel(Math.round(u-dz),Math.round(v+dx))]=.69*light+31*t;
        data[pixel(u,v)]=light*(.64+.71*t);
      }
    }
  }
  // Broken ends, a brighter split face and a dark socket under the lip.
  // Wrap strokes on every write to keep both mip chains seamless.
  for(let i=0;i<6300;i++){
    if(i%900===0)yield;
    const x=n*rng(),z=n*rng(),a=6.283*rng(),dx=Math.cos(a),dz=Math.sin(a);
    const length=3+15*rng(),width=1+2.6*rng(),skew=1.7*rng()-.85;
    const light=85+111*rng();
    for(let j=-1;j<=width+1;j++){
      const start=j*skew,end=length-Math.abs(j);
      for(let k=start;k<end;k++){
        const p=pixel(Math.round(x+k*dx-j*dz),Math.round(z+k*dz+j*dx))+1;
        if(j<0 || j>width || k>end-.86)data[p]*=.47;
        else data[p]=light*(.87+.32*k/length)+(j===0 ? 34:0)-12*j;
      }
    }
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),n,n,T.RGFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}

// Break up the straight edges nearest the viewer. Most of the lawn is
// short. Leave longer blades against the stone and below the pickets.
// Each strip shares the flower mesh's culling, lighting and two cameras.
export function grassFringe(group:BorderRun,point:BorderPoint,full:number[]){
  const rng=seeded(36129);
  const green=new T.Color("#86a547"),gold=new T.Color("#bda95b");
  const shamrock=new T.Color("#539344"),ivory=new T.Color("#fff3d5");
  for(const side of [-1,1])for(let cell=0;cell<8;cell++){
    const {middle,far}=group();
    const start=2.03+.742*cell;
    for(let j=0;j<43;j++){
      const u=start+.742*rng(),x=side*u;
      const bank=j<17 && u<6.97,fence=j>=17 && j<28;
      const z=bank ? -8.61-.23*rng()**2:fence ? -11.68+.39*rng():
        cell===0 ? -8.74-2.78*rng():-8.74-2.61*rng();
      const height=bank || fence ? .073+.052*rng():.041+.036*rng();
      const brightness=(bank ? .58:fence ? .74:.87)*(.75+.46*rng());
      const phase=rng()*6.283;
      for(let i=0;i<4;i++){
        const a=phase+1.91*i,c=Math.cos(a),s=Math.sin(a),w=.004+.003*rng();
        const run=.024+.059*rng(),leaf=rng()<.09 ? gold:green;
        const n=point(x-s*w,-.008,z+c*w,leaf,.26*brightness);
        point(x+s*w,-.008,z-c*w,leaf,.44*brightness);
        point(x+c*run,height*(.64+.36*rng()),z+s*run,leaf,1.23*brightness,.42*c,.42*s);
        full.push(n,n+1,n+2);
        if(i===0)middle.push(n,n+1,n+2);
      }
    }
    // White clover grows in little patches along the margin. Set the
    // three folded leaflets on a shared stalk below the flower head.
    const x=side*(start+.13+.46*rng()),z=cell%3===0 ? -11.26+.27*rng():
      cell===7 ? -9.3:-8.84-.31*rng();
    const height=.134+.029*rng();
    for(let i=0;i<6;i++){
      const a=i*2.4,u=x+.11*Math.cos(a),v=z+.11*Math.sin(a);
      const y=.048+.043*rng();
      const stem=point(x,-.008,z,shamrock,.46);
      point(x+.008,-.008,z+.008,shamrock,.53);
      point(u,y,v,shamrock,.68);
      full.push(stem,stem+1,stem+2);
      middle.push(stem,stem+1,stem+2);
      for(let k=0;k<3;k++){
        const b=a+2.094*k,c=Math.cos(b),s=Math.sin(b),r=.026+.013*rng();
        const l=point(u+c*r*.71-s*.015,y+.014,v+s*r*.71+c*.015,shamrock,.93,-s*.5,c*.5);
        const tip=point(u+c*r,y+.008,v+s*r,shamrock,1.4,c*.4,s*.4);
        const right=point(u+c*r*.71+s*.015,y+.018,v+s*r*.71-c*.015,shamrock,1.15,s*.5,-c*.5);
        full.push(stem+2,l,tip,stem+2,tip,right);
        middle.push(stem+2,l,right);
      }
    }
    // Keep the root and crown together, even on a distant approach.
    const stem=point(x-.003,-.008,z-.003,green,.57);
    point(x+.003,-.008,z+.003,green,.57);
    const throat=point(x,height-.034,z,green,.89);
    const bud=point(x,height,z,ivory,1.4);
    for(const out of [full,middle,far])out.push(stem,stem+1,throat);
    for(let k=0;k<8;k++){
      const a=.7854*k,c=Math.cos(a),s=Math.sin(a);
      const lip=point(x+.019*c,height-.016,z+.019*s,ivory,.89+.28*rng(),c,s);
      const next=k===7 ? bud+1:lip+1;
      full.push(bud,lip,next,throat,lip,next);
      middle.push(bud,lip,next,throat,lip,next);
      if(k%2===0){
        const end=k===6 ? bud+1:lip+2;
        far.push(bud,lip,end,throat,lip,end);
      }
    }
  }
}

// Work on the existing ground, including in the mirrors. The gradient
// comes from the continuous terrain before the garden branch. Colour
// and contrast taper off as each blade becomes smaller than a pixel.
export const lawnFinish=`
  float lawnWidth=max(footprint.x,footprint.y);
  float nearLawn=1.-smoothstep(.009,.06,lawnWidth);
  float verge=max(abs(bed.y+10.17)-1.61,max(1.05-along,along-8.27));
  float mown=(1.-smoothstep(-.17,.2,verge+.14*chips.a))*(1.-cover);
  if(nearLawn>.0 && cover+mown>.0){
    mat2 grassUV=mat2(.568,.4,-.4,.568);
    vec2 grainUV=grassUV*fieldMetres;
    vec2 turf=textureGrad(lawnGrain,grainUV,grassUV*dx,grassUV*dy).rg;
    if(mown>0.){
      float face=max(abs(along-4.48)-2.49,-bed.y-8.59);
      float seed=turf.r-.5;
      float fringe=1.-smoothstep(.02,.34,abs(bark)+.09*seed);
      float grass=mown*nearLawn;
      // Alternate the nap across the lawn. A strip along the stones
      // stays longer where the mower would not reach.
      float strip=sin(5.85*bed.y+.55*gravel.g+.15*chips.a);
      float trim=smoothstep(.015,.42,face+.12*chips.r);
      float lay=strip*.064*trim;
      float growth=.42+.67*chips.r+.47*gravel.b+.51*seed;
      vec3 blades=mix(vec3(.074,.139,.025),vec3(.202,.262,.057),clamp(growth,.0,1.));
      blades*=max(.19,1.+1.79*seed+.45*flecks.b+.34*chips.a+lay-.28*moisture);
      blades*=.75+.25*trim-.21*fringe;
      diffuseColor.rgb=mix(diffuseColor.rgb,blades,grass*.89);
      // A narrow joint against the actual front of the wall replaces
      // the wide brown band left by the original rectangular planter.
      float seam=1.-smoothstep(.0,.16,face+.027*seed);
      contact.r=mix(contact.r,max(seam,.46*contact.r),grass);
      contact.g*=1.-grass*.47*smoothstep(.08,.31,seed);
    }
    if(cover>0.){
      float splinter=turf.g-.43;
      vec3 fibre=mix(vec3(.108,.052,.022),vec3(.306,.157,.052),
        clamp(.44+1.3*splinter+.57*chips.r,.0,1.));
      fibre*=max(.29,1.+1.74*splinter+.51*flecks.a-.38*moisture);
      diffuseColor.rgb=mix(diffuseColor.rgb,fibre,cover*nearLawn*.78);
    }
  }
`;
