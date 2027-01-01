import {SceneShader} from "../../SceneShader";
import {galleries} from "../../aircraft/widebody/galleries";
import {pierZ} from "../../aircraft/jet/causeway";
import {bay} from "../../aircraft/gannet";
import * as T from "three";
import { viewingRoof } from "../central";
import {canopy,crown} from "../crown/visit";
import { harbor, seeded } from "../plan";
import { coffeeStand, fishStand, ticketStand, stallRoof } from "../harbor/booths";
import { stands as festivalStands } from "../festival/show";
import { marketRoof, pumpRoof, pavilion } from "../fuel";
import { pavilionGLSL } from "./shelter";
import { nearbyHouse, orchardCoverGLSL } from "../aviation/orchardCover";
import { depth, entrance } from "../motors/lot";
import { flagship, room } from "../cafe/plan";
import { books, store, cart } from "../books/plan";
import { passage, line, stops } from "../rail/line";
import { passage as crossing } from "../ferry/line";
import type { WeatherFront } from "./conditions";
import type { Bus } from "../bus/line";

export type LobbyRoof={roof:T.Vector4;canopy:T.Vector4};

// Rain disappears 27 m from the eye. Cache the roofs needed anywhere
// in this 16 m cell, including projecting or offset entrance canopies.
// The densest downtown cells fit in sixteen pairs of rectangles.
export function rainCover(roofs:readonly LobbyRoof[]) {
  const cover={value:Array.from({length:32},()=>new T.Vector4())};
  const coverCount={value:0};
  let lastX=Infinity,lastZ=Infinity;
  function move(x:number,z:number) {
    const cx=Math.round(x/16)*16,cz=Math.round(z/16)*16;
    if(cx===lastX && cz===lastZ)return;
    lastX=cx;lastZ=cz;
    let n=0;
    const outside=(r:T.Vector4)=>Math.abs(cx-r.x)>35+r.z || Math.abs(cz-r.y)>35+r.w;
    for(const {roof,canopy} of roofs) {
      if(outside(roof) && outside(canopy))continue;
      cover.value[n++].copy(roof);
      cover.value[n++].copy(canopy);
    }
    coverCount.value=n;
  }
  return {cover,coverCount,move};
}

// A repeating volume of drops in city coordinates. Wrap relative to each
// camera (including the reversing camera), never relative to its heading.
export function rainfall(world:T.Group,front:WeatherFront,roofs:readonly LobbyRoof[]=[]) {
  const {cover,coverCount,move}=rainCover(roofs);
  const rand=seeded(91003);
  const count=18500;
  const drops=new Float32Array(count*4);
  for(let i=0;i<drops.length;i++) drops[i]=rand();
  const geometry=new T.InstancedBufferGeometry();
  // Share the diagonal's endpoints. Each vertex runs all the roof
  // tests, including for rain watched from inside the farmhouse.
  geometry.setIndex([0,1,2,0,2,3]);
  geometry.setAttribute("position",new T.Float32BufferAttribute(
    [-1,0,0, 1,0,0, 1,1,0, -1,1,0],3));
  geometry.setAttribute("drop",new T.InstancedBufferAttribute(drops,4));
  const speed={value:new T.Vector2()};
  const breeze={value:new T.Vector4()};
  const visibility={value:1};
  const trainX={value:0};
  const ferry={value:new T.Vector3()};
  const coach={value:new T.Vector4(1e5,1e5,1,0)};
  const farm={value:new T.Vector4(0,0,0,0)};
  const shelter=(r:typeof marketRoof)=>({value:new T.Vector4(r.x,r.z,r.length/2,r.width/2)});
  // Project the connected bridge roofs into the same terminal coordinates
  // as the B2 canopy. Keep precipitation visible outside the glass.
  const covers=galleries.map(({floor,corner,door})=>`
    if(p.y<${(floor(corner.z)+2.71).toFixed(2)} && b2.x<330. && (
      (abs(b2.y-(${corner.z.toFixed(2)}))<1.54 && b2.x>${(door.x-1.54).toFixed(2)}) ||
      (abs(b2.x-${door.x.toFixed(2)})<1.54 && b2.y>${corner.z.toFixed(2)} && b2.y<${(door.z+2.9).toFixed(2)})
    ))exposure=0.;`).join("");
  // Compare against the striped roofs only for drops on the water side
  // of the seawall. Stalls on both piers share the same footprint.
  const booths=[coffeeStand,fishStand,ticketStand,...festivalStands].map(({x,z})=>
    `all(lessThan(abs(p.xz-vec2(${x.toFixed(2)},${(z+stallRoof.offset).toFixed(2)})),halfRoof))`
  ).join(" || ");
  const material=new SceneShader({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{speed,breeze,visibility,rain:front.rain,seconds:front.clock,trainX,coach,ferry,farm,cover,coverCount,
      market:shelter(marketRoof),pumps:shelter(pumpRoof),viewing:shelter(viewingRoof),plaza:shelter(canopy),
      stationTops:{value:new T.Vector2(marketRoof.top,pumpRoof.top)},
      showroom:{value:new T.Vector4(entrance.x,entrance.z-depth/2,12,depth/2+.3)},
      bookstore:{value:new T.Vector4(books.x-store.half,books.z+store.back,books.x+store.half,books.z+1.88)},
      cart:{value:new T.Vector2(cart.x,cart.z)},
      track:{value:new T.Vector4(stops[1].x,stops[0].x,line.z,line.deck)},
      cafe:{value:new T.Vector4(flagship.x+room.left,flagship.z+room.back,flagship.x+room.right,flagship.z+1.88)}},
    vertexShader:`
      attribute vec4 drop;
      uniform vec2 speed;
      uniform vec4 breeze, farm;
      uniform vec4 cafe, track, showroom, coach, bookstore, market, pumps, viewing, plaza;
      uniform vec4 cover[${cover.value.length}];
      uniform int coverCount;
      uniform vec2 cart, stationTops;
      uniform vec3 ferry;
      uniform float rain, seconds, trainX, visibility;
      varying float alpha;
      varying vec2 edge;
      ${pavilionGLSL}
      void main() {
        float scale=length(modelMatrix[0].xyz);
        vec3 eye=(cameraPosition-modelMatrix[3].xyz)/scale;
        vec3 span=vec3(54.,24.,54.);
        vec3 velocity=vec3(breeze.x,-11.-drop.w*4.,breeze.y);
        vec3 motion=vec3(breeze.z,velocity.y*seconds,breeze.w);
        vec3 local=mod((drop.xyz+.5)*span+motion-eye,span)-.5*span;
        vec3 p=local+eye;
        float dist=length(local);
        float underCloud=1.-smoothstep(640.,980.,p.y);
        float exposure=smoothstep(1.9,3.7,dist)*(1.-smoothstep(13.,27.,dist));
        if(p.y<0. || (p.y<27. && abs(p.x+970.)<42. && abs(p.z-1680.)<50.)) exposure=0.;
        if(p.y<5. && all(lessThan(abs(p.xz-showroom.xy),showroom.zw))) exposure=0.;
        vec2 b2=p.xz-vec2(${bay.x}.0,${bay.z-bay.gate-15}.0);
        if(p.y<7. && b2.x> -878. && b2.x< -820. && abs(b2.y-${pierZ}.0)<6.7)exposure=0.;
        if(p.y<16. && b2.x>329. && b2.x<398. && b2.y> -105. && b2.y<16.)exposure=0.;
        ${covers}
        if(p.y<10. && b2.x>=398. && b2.x<405. && abs(b2.y)<187.)exposure=0.;
        if(p.y<6.1 && b2.x>305. && b2.x<330. && b2.y> -1.6 && b2.y<15.)exposure=0.;
        if(p.y<${viewingRoof.top} && all(lessThan(abs(p.xz-viewing.xy),viewing.zw))) exposure=0.;
        if(p.y<${canopy.top} && all(lessThan(abs(p.xz-plaza.xy),plaza.zw))) exposure=0.;
        // The glass shaft has a fixed head above the upper landing.
        if(p.y<${(crown.level+4.5).toFixed(1)} && all(lessThan(
          abs(p.xz-vec2(${crown.x.toFixed(1)},${(crown.z+crown.lift).toFixed(1)})),vec2(1.6,1.48)))) exposure=0.;
        if(p.y<stationTops.x && all(lessThan(abs(p.xz-market.xy),market.zw))) exposure=0.;
        if(p.y<stationTops.y && all(lessThan(abs(p.xz-pumps.xy),pumps.zw))) exposure=0.;
        ${orchardCoverGLSL}
        if(p.y<${pavilion.peak}){
          float depth=pavilionDepth(p.xz);
          if(depth>0. && p.y<${pavilion.eave}+depth*${(pavilion.peak-pavilion.eave)/pavilion.edge})exposure=0.;
        }
        if(p.y<${stallRoof.top.toFixed(2)} && p.z<${harbor.toFixed(1)} && exposure>0.){
          vec2 halfRoof=vec2(${(stallRoof.pitch*stallRoof.stripes/2).toFixed(3)},${stallRoof.depth/2});
          if(${booths})exposure=0.;
        }
        if(p.y<5.45 && exposure>0.) {
          for(int i=0;i<coverCount;i+=2) {
            vec4 room=cover[i],awning=cover[i+1];
            if(all(lessThan(abs(p.xz-room.xy),room.zw)) ||
               (p.y<4.149 && all(lessThan(abs(p.xz-awning.xy),awning.zw)))) {
              exposure=0.;
              break;
            }
          }
        }
        vec2 rel=p.xz-coach.xy;
        if(p.y<ferry.y+3.1 && all(lessThan(abs(p.xz-ferry.xz),vec2(12.5,4.48)))) exposure=0.;
        if(p.y<2.82 && abs(dot(rel,coach.zw))<3.96 && abs(dot(rel,vec2(-coach.w,coach.z)))<1.18) exposure=0.;
        if(p.y<3.76 && all(greaterThan(p.xz,cafe.xy)) && all(lessThan(p.xz,cafe.zw))) exposure=0.;
        if(p.y<3.76 && all(greaterThan(p.xz,bookstore.xy)) && all(lessThan(p.xz,bookstore.zw))) exposure=0.;
        if(p.y<2.66 && all(lessThan(abs(p.xz-cart),vec2(.99,2.03)))) exposure=0.;
        float dz=track.z-p.z;
        float stopDist=min(abs(p.x-track.x),abs(p.x-track.y));
        if(abs(dz)<1.64 && p.x>track.x-22. && p.x<track.y+22.) {
          if(p.y<track.w-1.1 || (abs(p.x-trainX)<16.6 && p.y<track.w+2.71)) exposure=0.;
        }
        if(stopDist<19. && p.y<track.w+3.2 && dz>1.5 && dz<11.43) exposure=0.;
        if(stopDist<1.5 && dz>11.43 && dz<13.8 && p.y<track.w+3.2) exposure=0.;
        float strength=step(drop.w, .15+.85*rain);
        alpha=visibility*exposure*underCloud*strength*rain*(.16+.22*drop.z);
        vec3 trail=velocity-vec3(speed.x,0.,speed.y);
        vec3 side=cross(local,trail);
        side/=max(.001,length(side));
        edge=position.xy;
        p+=side*position.x*(.004+dist*.00057);
        p+=trail*(position.y-.5)*(.012+.007*drop.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying float alpha;
      varying vec2 edge;
      void main() {
        float taper=(1.-abs(edge.x))*smoothstep(0.,.49,edge.y);
        gl_FragColor=vec4(.66,.82,.97,alpha*taper);
        #include <colorspace_fragment>
      }`,
  });
  material.forceSinglePass=true;
  const mesh=new T.Mesh(geometry,material);
  mesh.name="Port Alder precipitation";
  const eye=new T.Vector3();
  mesh.onBeforeRender=(_renderer,_scene,camera)=>{
    mesh.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld));
    move(eye.x,eye.z);
    const h=nearbyHouse(eye.x,eye.z);
    if(h)farm.value.set(h.x,h.level,h.z,h.side);
    else farm.value.w=0;
  };
  mesh.frustumCulled=false;
  mesh.visible=false;
  mesh.renderOrder=2;
  world.add(mesh);
  const previous=new T.Vector2();
  let last=-1;
  return (x:number,z:number,time:number,height:number,bus?:Bus,indoor=false,transmission=1)=>{
    visibility.value=transmission;
    const dt=time-last;
    // Integrate lateral travel so changing wind only redirects the
    // streaks. Multiplying a new velocity by total time jumps every drop.
    const b=breeze.value,{wind}=front;
    const elapsed=last<0 || dt<0 ? time:dt;
    b.set(wind.x,wind.z,((dt<0 ? 0:b.z)+wind.x*elapsed)%54,((dt<0 ? 0:b.w)+wind.z*elapsed)%54);
    const dx=x-previous.x,dz=z-previous.y;
    if(last>=0 && dt>0 && dt<.4 && Math.hypot(dx,dz)<dt*94) {
      speed.value.x+=(dx/dt-speed.value.x)*Math.min(1,dt*8);
      speed.value.y+=(dz/dt-speed.value.y)*Math.min(1,dt*8);
    } else speed.value.set(0,0);
    previous.set(x,z);
    last=time;
    mesh.visible=!indoor && front.rain.value>0 && height<1020;
    if(mesh.visible) {
      trainX.value=passage(time).x;
      const boat=crossing(time);
      ferry.value.set(boat.x,boat.y,boat.z);
      if(bus) coach.value.set(bus.x,bus.z,Math.cos(bus.heading),Math.sin(bus.heading));
      else coach.value.set(1e5,1e5,1,0);
    }
    geometry.instanceCount=Math.ceil(count*(.12+.88*front.rain.value));
  };
}
