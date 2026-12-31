import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {avenues,halfRoad,harbor,meadowRoad,pierWalk,seeded} from "../plan";

// The return through Union Square, including the houses just past Library.
export const meadowGarden=(x:number,z:number)=>x>=-1330 && x< -890 && Math.abs(z-meadowRoad)<36;
export const pineHillsGarden=(x:number,z:number)=>meadowGarden(x,z) ||
  x>=-1470 && x< -1000 && z>=96 && z<550;

// Both sides of Crown Avenue, including the walk from Union Square
// to Library Street, Alder Fuel and the park behind the market.
export const crownGardens=(x:number,z:number)=>x>-1220 && x< -780 && z>-708 && z< -216;

// The two narrow rows on Harbor Drive. Keep planting out of the
// warehouse yards, ferry terminal and the side streets behind the shops.
export const streetGardens=(x:number,z:number)=>crownGardens(x,z) ||
  x>=pierWalk.start && x<pierWalk.end && (z===harbor+3 ||
    z>=avenues[0]+halfRoad && z<avenues[0]+halfRoad+5);

// Three cutouts plus a strip of bark. The same sheet and material serve
// the front gardens, the small parks and the side streets off Central.
export function gardenLeaves(){
  const rng=seeded(372062);
  const map=canvasMap(768,256,c=>{
    function leaf(x:number,y:number,w:number,h:number,angle:number,color:string){
      c.fillStyle=color;
      c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill();
    }
    c.save();c.beginPath();c.rect(1,1,235,254);c.clip();
    const greens=["#374934","#526438","#657f39","#869f49","#a7b957","#cbd476"];
    // A maple spray has a dense middle and an uneven, open rim.
    for(let i=0;i<104;i++){
      const t=i*2.4,d=Math.sqrt(rng());
      const x=118+88*d*Math.cos(t),y=128+96*d*Math.sin(t);
      const shade=1.4+rng()*1.45-(y-128)/97;
      leaf(x,y,11+5*rng(),12+5*rng(),t,greens[1]);
      for(let j=0;j<33;j++){
        const a=rng()*6.28,r=28*rng(),dy=r*Math.sin(a);
        const k=Math.floor(shade+rng()*1.65-dy*.066);
        leaf(x+r*Math.cos(a),y+dy,1.9+3.2*rng(),1.45+2.75*rng(),a,greens[Math.max(0,Math.min(5,k))]);
      }
    }
    c.restore();
    c.save();c.beginPath();c.rect(241,1,218,254);c.clip();
    const tips=["#193e38","#275543","#3b6b50","#588155","#73955f","#97ab6a"];
    // A fir branch seen from above. Twigs point out from a woody midrib.
    for(let j=0;j<67;j++){
      const f=j/67,side=j%2 ? 1:-1;
      const x=350+8*Math.sin(6*f),y=249-229*f;
      const reach=(.68+rng()*.34)*(1-f*.82);
      const dx=side*101*reach,dy=-56*reach-12;
      for(let i=0;i<=16;i++){
        const t=i/16;
        const u=x+dx*t,v=y+dy*t-9*Math.sin(t*3);
        const tone=Math.min(4,Math.floor(rng()*1.35+2*t+f));
        leaf(u,v,7,15-6*t,side*.93,tips[tone]);
        for(const s of [-1,1]){
          const angle=side*(.85+s*.69);
          leaf(u+4*Math.sin(angle),v-4*Math.cos(angle),2+3*rng(),10+5*rng(),angle,tips[tone+1]);
        }
      }
    }
    c.restore();
    c.fillStyle="#ede1ca";c.fillRect(464,0,48,256);
    for(let i=0;i<158;i++)leaf(465+rng()*45,rng()*256,1+rng()*2,5+rng()*29,.05-rng()*.1,
      i%2 ? "#76553772":"#fff8dc6a");
    // The last cell is a neutral flower head. Per-lot colours come from
    // the same planting plan as the porch boxes and greenway beds.
    for(let j=0;j<67;j++){
      const a=j*2.4,r=Math.sqrt(rng())*94,x=640+r*Math.cos(a),y=128+r*Math.sin(a);
      leaf(x,y,17,18,a,"#897b72");
      for(let k=0;k<5;k++){
        const t=a+k*Math.PI*2/5;
        leaf(x+10*Math.cos(t),y+10*Math.sin(t),10,8,t,k%2 ? "#fff8f1":"#eed6bf");
      }
      leaf(x,y,4.3,4.3,0,"#c48c48");
    }
  });
  map.anisotropy=2;
  const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.36,vertexColors:true});
  m.onBeforeCompile=s=>{
    // A spray seen edge-on can stretch one row of leaves into a dark
    // stripe. Use the actual sheet angle, separate from the rounded
    // lighting normals. The other two sprays still cover the branch.
    s.fragmentShader=s.fragmentShader.replace("#include <alphatest_fragment>",`
      vec3 plane=cross(dFdx(vViewPosition),dFdy(vViewPosition));
      float angle=abs(dot(normalize(plane),normalize(vViewPosition)));
      if(vMapUv.x<.31){
        float leaves=.12*clamp(diffuseColor.g,0.,1.);
        diffuseColor.a*=smoothstep(.175,.61,angle+leaves);
      }
      #include <alphatest_fragment>
    `).replace("#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nnormal*=faceDirection;");
  };
  m.customProgramCacheKey=()=>"garden-leaves";
  return m;
}

type P=[number,number,number];
const at=(r:number,a:number,y:number):P=>[r*Math.cos(a),y,r*Math.sin(a)];
export function gardenBrush(fir=false){
  const pos:number[]=[],normals:number[]=[],uv:number[]=[],colors:number[]=[],index:number[]=[];
  function limb(a:P,b:P,r:number,end:number,n=5){
    const first=pos.length/3;
    for(let i=0;i<=n;i++){
      const angle=i*2*Math.PI/n,dx=Math.cos(angle),dz=Math.sin(angle);
      const slope=(r-end-dx*(b[0]-a[0])-dz*(b[2]-a[2]))/(b[1]-a[1]);
      const grain=(i%n)%2 ? 1:.76;
      for(const top of [false,true]){
        const base=top ? b:a,w=top ? end:r,f=top ? grain:grain*.68;
        pos.push(base[0]+dx*w,base[1],base[2]+dz*w);
        normals.push(dx,slope,dz);
        uv.push((468+37*i/n)/768,top ? .93:.07);
        colors.push(.35*f,.202*f,.12*f);
      }
      const k=first+2*i;
      if(i<n)index.push(k,k+1,k+2,k+2,k+1,k+3);
    }
  }
  function spray(base:P,tip:P,a:number,width:number,value:number,flower=false){
    const first=pos.length/3,dx=-Math.sin(a),dz=Math.cos(a);
    for(const top of [false,true]){
      const p=top ? tip:base,shade=value*(top ? 1.28:.58);
      for(const sign of [-1,1]){
        const r=width*sign*.5;
        pos.push(p[0]+r*dx,p[1],p[2]+r*dz);
        normals.push(sign*dx*.56+.36*Math.cos(a),.75,sign*dz*.56+.36*Math.sin(a));
        uv.push((fir ? 350+sign*107:flower ? 640+sign*124:118+sign*115)/768,top ? .991:.009);
        colors.push(shade,shade,shade);
      }
    }
    index.push(first,first+1,first+2,first+2,first+1,first+3);
  }
  function cluster(center:P,a:number,w:number,light:number,flower=false){
    for(let i=0;i<3;i++){
      const yaw=a+i*2.094,lean=i===2 ? .58:.19;
      const point=(s:number):P=>[center[0]+s*w*lean*Math.cos(yaw),center[1]+s*w*(i===2 ? .54:1),
        center[2]+s*w*lean*Math.sin(yaw)];
      spray(point(-.5),point(.5),yaw,w,light,flower);
    }
  }
  function finish(){
    const g=new T.BufferGeometry().setIndex(index);
    for(const [name,values,n] of [["position",pos,3],["normal",normals,3],["color",colors,3],["uv",uv,2]] as const)
      g.setAttribute(name,new T.Float32BufferAttribute(values,n));
    g.computeBoundingSphere();
    return g;
  }
  return {limb,spray,cluster,finish};
}

export function shrub(flower:boolean){
  const brush=gardenBrush();
  if(flower)brush.cluster([0,0,0],.61,1.04,1.12,true);
  else{
    for(let i=0;i<3;i++)brush.cluster(at(.177,i*2.094,-.085),i*2.094,.78,.88+.1*i);
    brush.cluster([0,.15,0],.65,.803,1.12);
  }
  return brush.finish();
}

// Scale one height-normalized tree at each surveyed trunk.
export function gardenTree(fir:boolean){
  const {limb,spray,cluster,finish}=gardenBrush(fir);
  const rng=seeded(fir ? 35113:1818);
  limb([0,0,0],[0,.069,0],.029,.023,8);
  if(fir){
    limb([0,.069,0],[0,.97,0],.023,.003,8);
    // Tufts hanging from the stem also fill the centre at eye level.
    for(let tier=0;tier<6;tier++)for(let i=0;i<6;i++){
      const a=i*1.047+tier*1.54,y=.479+.103*tier,r=.174-tier*.026;
      spray([0,y,0],at(r,a,y-.193+tier*.016),a,r*1.23,.85+.056*tier);
    }
    for(let i=0;i<3;i++)spray([0,.865,0],[0,1.044,0],i*1.047,.105,1.25);
    for(let j=0;j<10;j++){
      const t=j/10,n=9-Math.floor(t*5),r=.217*(1-.94*t);
      for(let i=0;i<n;i++){
        const a=j*2.4+6.28*(i+rng()*.22)/n,y=.354+.067*j+.032*rng();
        const reach=r*(.8+rng()*.25);
        // Lower boughs droop, while new growth turns up near the leader.
        spray([0,y,0],at(reach,a,y-.112+.164*t+.026*rng()),a,r*.91,.69+.39*t+.23*rng());
      }
    }
  }else{
    const fork:P=[.007,.345,-.008];
    limb([0,.069,0],fork,.023,.017,8);
    limb(fork,[0,.831,.024],.017,.005,6);
    for(let i=0;i<10;i++){
      const a=i*2.4,r=i<6 ? .201+.023*rng():.118+.027*rng();
      const y=(i<6 ? .526:.724)+.076*rng(),joint=at(r*.55,a,y-.13);
      limb(i<6 ? fork:[0,.437,0],joint,.012,.006);
      limb(joint,at(r,a,y),.007,.002);
      cluster(at(r,a,y),a,.33+.03*rng(),.71+.034*i+.22*rng());
    }
    cluster(at(.027,.4,.796),.4,.423,1.08);
    cluster(at(.016,1.96,.583),1.96,.41,.87);
  }
  return finish();
}
