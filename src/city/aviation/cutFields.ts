import {MathUtils} from "three";
import {seeded} from "../plan";
import {sprays} from "./foliage";
import {fieldRise,orchardLane,hayTurn,hayIsland as island} from "./farmGround";
import {roadsideHay} from "./hayMeadow";

// Distances across the cut are measured from the curving road. The baler
// leaves a rough border and a turning strip next to the windbreak.
export const cuts=[{x:989,half:26},{x:1163,half:39}];
const pitch=4.87,bend=.59,frequency=.123;
const {smoothstep}=MathUtils;

// The gap opposite the sunflowers leads to a turning loop. Two 60 degree
// arcs at the fork are tangent to the large arc around the upper island.
const {radius,split,shift,top}=hayTurn;
export function swathClearance(x:number,z:number){
  const d=hayTurn.z-z;
  const side=Math.abs(x-hayTurn.x-shift*smoothstep(d,4,34));
  const y=d-split;
  if(y<0)return side;
  const r=y<Math.sqrt(3)*(radius-side) ? Math.hypot(radius-side,y):Math.hypot(side,y-top);
  return Math.abs(r-radius);
}

export function cutStems({x:mid,half}:typeof cuts[number]){
  const brush=sprays(),rng=seeded(3773+mid);
  const base=orchardLane(mid);
  const open=(x:number,z:number)=>mid<hayTurn.x-100 ||
    swathClearance(x,z)>2.13 && Math.hypot(x-island.x,z-island.z)>radius;
  // Short, broken rows of combed stems and scattered loose straw. Leave
  // some passes clean where the baler has picked up the entire windrow.
  for(let row=2;row<=13;row++){
    const end=mid+half-1.6-rng()*2;
    for(let x=mid-half+1.6+rng()*2;x<end;x+=.56+.55*rng()){
      const d=row*pitch+bend*Math.sin(x*frequency);
      const z=orchardLane(x)-d;
      if(!open(x,z))continue;
      const pile=.49+.26*Math.sin(x*.5-row*3)+.24*Math.cos(x*1.68+row);
      if(rng()>pile+.24)continue;
      const angle=Math.atan(orchardLane(x+.5)-orchardLane(x-.5)-bend*frequency*Math.cos(x*frequency));
      const h=.129+pile*(row%4===2 ? .208:.113);
      for(const sign of [-1,1]){
        brush.card(6,x-mid,-.032,z-base+sign*(.13+.09*rng()),1.06+.55*rng(),h,
          angle+.23*(rng()-.5),sign<0 ? "#fff6d2":"#edd384",-sign*(.31+.21*rng()));
      }
    }
  }
  for(const {center} of roadsideHay){
    if(Math.abs(center.x-mid)>half)continue;
    for(let i=0;i<21;i++){
      const a=rng()*6.28,r=.77+.65*rng(),x=center.x+Math.cos(a)*r,z=center.z+Math.sin(a)*r;
      brush.card(6,x-mid,-.044,z-base,.54+rng()*.32,.18+.22*rng(),a+1.57,"#ffedc6",.32);
    }
  }
  // Taller uncut seed heads along the fences and across the crest.
  for(const side of [-1,1]){
    for(let i=0;i<half*9;i++){
      const x=mid+(rng()*2-1)*(half+1);
      const z=orchardLane(x)-(side<0 ? 8.94:68.3)-Math.sin(x*.6)*.48+(rng()-.5)*2.45;
      if(!open(x,z))continue;
      const h=.31+.38*rng()+.18*Math.cos(x*.41);
      const tile=i%11===1 ? 5:i%4===2 ? 6:4;
      brush.tuft(tile,x-mid,-.044,z-base,.83+.68*rng(),h,rng()*Math.PI,
        tile===6 ? "#f6d88f":i%3 ? "#ede4a2":"#fff8ce",2);
    }
    for(let i=0;i<81;i++){
      const x=mid+side*(half+rng()*1.2);
      const z=orchardLane(x)-9-59*rng();
      if(!open(x,z))continue;
      brush.tuft(i%15 ? 4:5,x-mid,-.048,z-base,1.38,.28+.58*rng(),rng()*Math.PI,"#e5e295",2);
    }
  }
  // Each end sits on the local slope, even across a crest. Reuse the
  // farm foliage sheet and its weather response for the whole parcel.
  const geometry=brush.finish(),p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const ground=fieldRise(mid+p.getX(i),base+p.getZ(i))-.09;
    p.setY(i,ground+p.getY(i));
  }
  geometry.computeBoundingSphere();
  return geometry;
}

// Use metre-space rows in the existing ground pass. The wide swaths
// survive the grazing angle from the car. Fade straw and tread separately
// before they shrink below a pixel. No transparent sheets over the slope.
export const cutSurface=`
  if(lateral< -2. && lateral> -75. && fieldMetres.x>957. && fieldMetres.x<1215.){
    float margin=min(${cuts.map(c=>"abs(fieldMetres.x-"+c.x+".)-"+c.half+".").join(",")});
    float bank=max(margin,abs(lateral+39.)-29.)+.52*gravel.r+.31*chips.g;
    float pixel=footprint.y+.37*footprint.x;
    if(bank<4.){
      float rake=lateral+${bend}*sin(fieldMetres.x*${frequency})+.24*gravel.r;
      float phase=rake/${pitch};
      float lay=cos(phase*3.14159)*(1.-smoothstep(1.,4.5,pixel));
      float strip=abs(fract(phase+.5)-.5)*${pitch};
      float straw=(1.-smoothstep(.08,.45,strip))*(1.-smoothstep(.19,.85,pixel));
      float tyre=1.-smoothstep(.075,.24,abs(strip-1.03));
      float growth=.39+.23*lay+.42*chips.r+.7*gravel.g+.38*coarse.x;
      vec3 hay=mix(vec3(.147,.148,.029),vec3(.48,.331,.084),clamp(growth,0.,1.));
      hay=mix(hay,vec3(.56,.369,.099),straw*.9);
      hay*=max(.29,1.+.21*straw+.79*flecks.b-.22*tyre*(1.-smoothstep(.12,.57,pixel)));
      vec3 verge=sward*(.78+.57*chips.r+.36*flecks.b);
      vec3 cut=mix(hay,verge,smoothstep(-1.31,.46,bank));
      diffuseColor.rgb=mix(cut,diffuseColor.rgb,smoothstep(1.1,3.75,bank));
    }
    // Two worn wheel paths through the gap, sharing a grass centre.
    vec2 track=vec2(fieldMetres.x-${hayTurn.x.toFixed(4)},${hayTurn.z.toFixed(4)}-fieldMetres.y);
    if(abs(track.x-9.)<14. && track.y<65.){
      float side=abs(track.x-${shift}*smoothstep(4.,34.,track.y));
      float y=track.y-${split}.;
      float clear=side;
      if(y>0.){
        vec2 radial=y<1.732051*(${radius}-side) ? vec2(${radius}-side,y):vec2(side,y-${top.toFixed(5)});
        clear=abs(length(radial)-${radius});
        float lawn=length(vec2(side,y-${top.toFixed(5)}));
        vec3 shaded=sward*max(.28,.86+.56*gravel.g+.68*chips.b+.54*flecks.r);
        shaded=mix(vec3(.137,.077,.032),shaded,smoothstep(1.16,2.5,lawn+chips.g));
        diffuseColor.rgb=mix(shaded,diffuseColor.rgb,smoothstep(8.,9.,lawn));
      }
      float grit=.14*gravel.g+.061*chips.b;
      float wheel=abs(clear-.97+grit);
      float rut=1.-smoothstep(.106,.342,wheel);
      float lip=1.-smoothstep(.34,.49,wheel);
      float trail=(1.-smoothstep(1.23,1.89,clear+grit))*smoothstep(2.36,4.27,-lateral);
      vec3 loam=mix(vec3(.148,.098,.049),vec3(.413,.279,.141),.46+.77*chips.r+.83*flecks.a);
      // Angled lugs either side of the centre rib, clearest just past
      // the gate. The bend scuffs the tread away before the fork.
      float width=max(footprint.x,footprint.y);
      if(width<.13 && track.y<34.){
        float stagger=.139*step(.97,clear);
        float bars=abs(fract((track.y+.83*wheel+.04*chips.b+stagger)/.314)-.5);
        float print=(1.-smoothstep(.03,.12,width))*(1.-smoothstep(25.,34.,track.y));
        loam*=1.+print*(.12-.53*(1.-smoothstep(.07,.21,bars)));
      }
      vec3 grass=mix(sward,vec3(.21,.165,.046),.23+.37*lip+.35*chips.g);
      grass*=max(.42,1.+.56*chips.g+.61*flecks.b);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(grass,loam,rut),trail);
    }
  }
`;
