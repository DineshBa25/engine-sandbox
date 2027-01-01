import * as T from "three";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {seeded,type Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import {surface,type Batch} from "./bayPavement";
import type {FarmDetail} from "./farmDetail";
import type {FlowerGroup} from "./farmFlowers";
import {lightField} from "./fieldLighting";
import {dryingShed as shed} from "./lavenderLayout";

type V=[number,number,number];
const iron="#2f3739",brass="#d69c4d",oak="#bb8048";
const barX=.69,high=2.514,travelMetres=.758;
export type Bunch={start:number;end:number;spikes:number[]};

// Each whorl has a foot, two shoulders, a fold and a tip. When individual
// whorls are subpixel, span two or four with those same vertices. Keep
// every leaf, stem and tie, and share the result with the mirror pass.
export function bunchGroups(g:T.BufferGeometry,bunches:Bunch[],moving=false){
  const parts:FlowerGroup[]=[],v=new T.Vector3(),pos=g.attributes.position;
  const Type=pos.count<65535 ? Uint16Array:Uint32Array;
  const source=g.index!.array as Uint16Array|Uint32Array;
  const whorl=12;
  function range(start:number,end:number,spikes:number[]){
    if(start===end)return;
    const full=source.subarray(start,end),box=new T.Box3();
    for(const j of full)box.expandByPoint(v.fromBufferAttribute(pos,j));
    if(moving){
      box.min.x+=barX;box.max.x+=barX;
      box.min.y+=high-travelMetres;box.max.y+=high;
    }
    function simplified(span:number){
      if(!spikes.length)return full;
      const out=new Type(full.length-spikes.length*(4-4/span)*whorl);
      let at=0,last=start;
      for(const first of spikes){
        out.set(source.subarray(last,first),at);
        at+=first-last;
        for(let j=0;j<4;j+=span){
          const a=first+j*whorl,h=a+(span/2-1)*whorl;
          const foot=source[a],l=source[h+1],m=source[h+2],r=source[h+8];
          const tip=source[a+(span-1)*whorl+5];
          out.set([foot,l,m,m,l,tip,foot,m,r,r,m,tip],at);
          at+=whorl;
        }
        last=first+4*whorl;
      }
      out.set(source.subarray(last,end),at);
      return out;
    }
    parts.push({box,full,middle:simplified(2),far:simplified(4)});
  }
  let cursor=0;
  for(const {start,end,spikes} of bunches){
    range(cursor,start,[]);
    range(start,end,spikes);
    cursor=end;
  }
  range(cursor,source.length,[]);
  return parts;
}

// Stagger the whorls, narrowing towards a pale point. Vary the leaf
// angle separately from each stem so a bunch has depth from both sides.
export function bouquet(b:Batch,base:V,sign:number,seed:number):Bunch{
  const start=b.drawCount,spikes:number[]=[];
  const [x,y,z]=base,r=seeded(seed);
  const hues=["#7561b5","#67449b","#a984dc","#d3baff","#9070c9"];
  for(let i=0;i<39;i++){
    const a=2.4*i+r()*.26;
    const reach=.192*Math.sqrt(i/39),u=Math.cos(a),v=Math.sin(a);
    const h=sign*(.54-reach*.61+.09*r());
    const tip:V=[x+u*reach,y+h,z+v*reach];
    const point=(t:number,d:number):V=>[x+t*u*reach-v*d,y+t*h,z+t*v*reach+u*d];
    b.faces(i%2 ? "#719064":"#869768",[point(-.15,-.009),point(-.15,.009),point(.81,0)]);
    const leaf:V=[x+u*(reach*.67+.055),y+h*.58,z+v*(reach*.67+.055)];
    b.faces(i%3 ? "#90a071":"#677854",[point(.22,0),point(.48,.016),leaf,leaf,point(.48,-.016),point(.22,0)]);
    spikes.push(b.drawCount);
    for(let j=0;j<4;j++){
      const t=.66+j*.088,w=.021-j*.0026;
      const left=point(t+.055,-w),right=point(t+.055,w),foot=point(t-.02,0);
      const head=j===3 ? tip:point(t+.12,0);
      const mid:V=[x+u*(reach*t+w),y+h*(t+.065),z+v*(reach*t+w)];
      b.faces(j===3 && i%3 ? "#c4a0e4":hues[(i+j%2)%5],
        [foot,left,mid,mid,left,head,foot,mid,right,right,mid,head]);
    }
  }
  b.addOwned(new T.CylinderGeometry(.043,.044,.042,8),"#f3d69f",[x,y,z]);
  return {start,end:b.drawCount,spikes};
}

export function dryingRack(area:T.Group,light:Lighting,detail?:FarmDetail){
  const frame=new T.Group(),rack=model(),hoist=model(),wheel=model();
  const hanging:Bunch[]=[];
  frame.position.set(shed.x,shed.y,shed.z);
  area.add(frame);
  rack.box(oak,[0,0,0],.094,.086,5.28);
  for(let i=-5;i<=5;i++){
    const z=i*.459;
    rack.box("#d3ab69",[0,-.054,z],.111,.17,.026);
    hanging.push(bouquet(rack,[0,-.15,z],-1,176+i));
  }
  for(const s of [-1,1]){
    rack.box(iron,[0,0,s*2.51],.106,.097,.095);
    hoist.box("#cba476",[0,.5,s*2.51],.022,1,.022);
  }
  wheel.addOwned(new T.TorusGeometry(.218,.022,7,28).rotateY(Math.PI/2),iron,[0,0,0]);
  wheel.addOwned(new T.CylinderGeometry(.056,.056,.142,12).rotateZ(Math.PI/2),brass,[0,0,0]);
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    wheel.span(brass,[0,0,0],[0,.219*Math.cos(a),.219*Math.sin(a)],.028);
  }
  wheel.addOwned(new T.CylinderGeometry(.035,.035,.163,10).rotateZ(Math.PI/2),oak,[.08,.218,0]);
  const bundles=surface(frame,rack),ropes=surface(frame,hoist),crank=surface(frame,wheel);
  for(const part of [bundles,ropes,crank]){
    part.material.customProgramCacheKey=()=>"lavender-hoist";
    part.material.onBeforeCompile=s=>{s.fragmentShader=lightField(s.fragmentShader);};
  }
  bundles.name="Lavender Hill / drying rack";
  detail?.(bundles,frame,0,bunchGroups(bundles.geometry,hanging,true));
  ropes.name="Lavender Hill / tackle";
  crank.name="Lavender Hill / crank";
  crank.position.set(2.043,1.159,-1.6);
  const x=shed.x+crank.position.x,z=shed.z+crank.position.z;
  let down=false,travel=0,last=0;
  return (u:number,v:number,t:number,p?:Pose):Encounter|undefined=>{
    const dt=T.MathUtils.clamp(t-last,0,.25);
    last=t;
    frame.visible=(u-shed.x)**2+(v-shed.z)**2<56**2;
    if(!frame.visible)return;
    travel=T.MathUtils.clamp(travel+dt*(down ? .65:-.65),0,1);
    const h=high-travelMetres*T.MathUtils.smootherstep(travel,0,1);
    bundles.position.set(barX,h,0);
    ropes.position.copy(bundles.position);
    ropes.scale.y=2.872-h;
    crank.rotation.x=(high-h)/.071;
    const night=light.lamps.value;
    bundles.material.emissive.setRGB(.07*night,.038*night,.047*night);
    crank.material.emissive.setRGB(.12*night,.066*night,.027*night);
    if(!p || p.x<x || Math.hypot(p.x-x,p.z-z)>2.42 || Math.abs(p.height-shed.y-.09)>.23)return;
    return {name:"Lavender Hill",x,z,line:"Drying shed",reply:"",
      action:down ? "Raise drying rack":"Lower drying rack",
      use(){
        down=!down;
        return down ? "Lowering the lavender":"Hoisting the bundles to dry";
      }};
  };
}
