import * as T from "three";
import {model} from "../harbor/model";
import type {obstacles,Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import {cameraPartition} from "../partition";
import type {cityView} from "../visibility";
import {pasture} from "./farmGround";
import {pasturePoint,fenceLine,boardCentre,barnLights} from "./pastureLayout";
import {canvasMap} from "../../aircraft/geometry";
import {surface,type Batch} from "./bayPavement";
import {farmFinishes} from "./farmFinishes";
import type {Lighting} from "../lighting";

const {tank,front,gate}=pasture;
const zinc="#acb9b6",iron="#364342",edge="#778481",brass="#bc8039";
type Solids=ReturnType<typeof obstacles>;

function rails(b:Batch,solids:Solids){
  for(const [i,a] of fenceLine.entries()){
    const {x,y,z}=a,next=fenceLine[(i+1)%fenceLine.length];
    const dx=next.x-x,dy=next.y-y,dz=next.z-z;
    const roadside=dx>0;
    const wide=roadside && Math.abs(x-gate)===3;
    const w=wide ? .22:.153;
    b.box(i%3 ? "#765138":"#89613d",[x,y+.59,z],w,1.46,w);
    b.box(wide ? edge:"#bb955f",[x,y+1.338,z],w+.018,.04,w+.018);
    if(dx===6){
      // Two 3 m steel leaves climb gently between the hinge pins.
      for(const side of [1,-1]){
        const point=(u:number,h:number):[number,number,number]=>{
          const f=side>0 ? u:1-u;
          return [x+f*dx,y+f*dy+h,z+f*dz];
        };
        for(const h of [.22,.46,.69,.93,1.17])
          b.span("#375c50",point(.024,h),point(.495,h),.056);
        for(const u of [.026,.261,.492])
          b.span("#375c50",point(u,.21),point(u,1.19),.061);
        b.span("#3c6b53",point(.025,.23),point(.49,1.17),.046);
        for(const h of [.33,1.08])b.box(edge,point(.022,h),.161,.104,.105);
        b.box("#f8c674",point(.467,.94),.19,.081,.068);
      }
      b.box(zinc,[x+dx*.5,y+dy*.5+.82,z+dz*.5-.04],.31,.086,.071);
    }else{
      const atTank=roadside && Math.abs(x+dx*.5-tank)<1;
      for(const h of atTank ? [.21,.43]:[.43,.79,1.15]){
        const offset=roadside ? -.076:0;
        b.span(i%3 ? "#b39261":"#a87143",[x,y+h,z+offset],[next.x,next.y+h,next.z+offset],.095);
        if(roadside)b.box(iron,[x+.018,y+h,z-.126],.028,.028,.009);
      }
      if(i%15===0)b.span("#926743",[x,y+.42,z],[next.x,next.y+1.16,next.z],.084);
    }
    // Clip to the individual span, including the end post on the bend.
    solids.add(x+dx/2,z+dz/2,Math.abs(dx)+.24,Math.abs(dz)+.28,Math.max(y,next.y)+1.36,
      Math.min(y,next.y)-.14,(u,v,r)=>{
        const t=T.MathUtils.clamp(((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz),0,1);
        return (u-x-dx*t)**2+(v-z-dz*t)**2<(r+.127)**2;
      });
  }
}

function dairyBoard(root:T.Group,b:Batch){
  const {x,y,z}=boardCentre;
  const green="#27473e",ivory="#fdf3d7",gold="#efbf69";
  const paint=canvasMap(512,256,c=>{
    c.fillStyle=green;c.fillRect(0,0,512,256);
    c.strokeStyle=gold;c.lineWidth=4;c.strokeRect(10,10,492,236);
    c.textAlign="center";c.textBaseline="middle";
    c.fillStyle=gold;c.font="bold 28px sans-serif";c.fillText("O R C H A R D   F A R M",256,50);
    c.fillStyle=ivory;c.font="bold 74px serif";c.fillText("Dairy Pasture",256,121,441);
    c.fillStyle=gold;c.fillRect(16,173,480,65);
    c.fillStyle=green;c.font="bold 31px sans-serif";c.fillText("PLEASE KEEP GATE CLOSED",256,208,442);
  });
  const sign=new T.Mesh(new T.PlaneGeometry(2.42,1.21),new T.MeshStandardMaterial({
    map:paint,emissiveMap:paint,emissive:"#ffd08c",roughness:.74
  }));
  sign.name="Dairy pasture / gate notice";
  // The plate sits in front of the existing rails. Its backing follows
  // the centre line of this span, with the painted side facing the road.
  const left=pasturePoint(x-1.5,front),right=pasturePoint(x+1.5,front);
  const yaw=-Math.atan2(right.z-left.z,3);
  const align=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
  for(const [h,height,depth] of [[1.344,1.26,.082],[.706,.072,.172],[1.993,.081,.218]])
    b.addOwned(new T.BoxGeometry(2.53,height,depth),"#a87143",[x,y+h,z-.18],align);
  sign.position.set(x-.231*Math.sin(yaw),y+1.344,z-.231*Math.cos(yaw));
  sign.rotation.y=Math.PI+yaw;
  root.add(sign);
  for(const [i,p] of barnLights.entries()){
    const post=i ? z:pasturePoint(p.x,front).z;
    const h=i ? 1.56:2.36;
    b.box(iron,[p.x,p.y+.24-h*.5,post],.084,h,.084);
    b.box(edge,[p.x,p.y+.24,(post+p.z)*.5],.09,.066,post-p.z+.08);
    b.addOwned(new T.CylinderGeometry(.047,.069,.11,12),edge,[p.x,p.y+.216,p.z]);
    b.addOwned(new T.CylinderGeometry(.07,.284,.181,14),green,[p.x,p.y+.129,p.z]);
    b.addOwned(new T.CylinderGeometry(.233,.187,.074,14),"#ffd688",[p.x,p.y+.015,p.z]);
  }
  return sign;
}

export function pastureFence(root:T.Group,solids:Solids,light:Lighting,queue:(()=>void)[],view?:ReturnType<typeof cityView>){
  const b=model();
  rails(b,solids);
  const sign=dairyBoard(root,b);
  const {x:cx,y:base,z:cz}=pasturePoint(tank,front+1.1);
  // Folded galvanized sheet tank on two sleepers, with a rolled lip.
  const board=(color:string,x:number,y:number,z:number,l:number,h:number,w:number)=>
    b.box(color,[cx+x,base+y,cz+z],l,h,w);
  for(const d of [-.36,.36])board("#735333",0,.026,d,2.7,.21,.22);
  board(iron,0,.16,0,2.61,.08,1.06);
  for(const side of [-1,1]){
    board(edge,0,.426,.51*side,2.61,.514,.044);
    board(edge,1.282*side,.426,0,.044,.514,.985);
    for(const h of [.198,.32,.533,.686]){
      board(zinc,0,h,.51*side,2.65,.033,.067);
      board(zinc,1.29*side,h,0,.069,.033,.97);
    }
  }
  const stem=.91,lip=1.207,outlet=.39;
  function pipe(x:number,y:number,z:number,r:number,length:number,paint:string,flat=false){
    const tube=new T.CylinderGeometry(r,r,length,12);
    if(flat)tube.rotateX(Math.PI*.5);
    b.addOwned(tube,paint,[cx+x,base+y,cz+z]);
  }
  pipe(stem,.56,-1.28,.046,1.4,edge);
  pipe(stem,lip,-.72,.041,1.12,zinc,true);
  for(const z of [-1.267,-.16])pipe(stem,lip,z,.062,.128,edge);
  b.addOwned(new T.CylinderGeometry(.041,.041,stem-outlet,12).rotateZ(Math.PI*.5),zinc,
    [cx+(stem+outlet)*.5,base+lip,cz-.16]);
  pipe(outlet,lip,-.16,.062,.128,edge);
  pipe(outlet,1.105,-.16,.043,.144,zinc);
  pipe(outlet,1.037,-.16,.059,.052,brass);
  pipe(stem,.977,-1.28,.081,.144,brass);
  for(const h of [.48,.823,1.064])pipe(stem,h,-1.28,.062,.054,zinc);
  board(brass,stem,.97,-1.38,.075,.084,.166);
  board(iron,stem,.05,-1.28,.31,.14,.29);
  solids.add(cx,cz,2.72,1.1,base+.71,base-.14);
  solids.add(cx+stem,cz-1.28,.28,.32,base+1.28,base-.14);
  const railsMesh=surface(root,b);
  farmFinishes(railsMesh,light);
  railsMesh.name="Dairy pasture / rails and trough";
  if(view){
    const frame=cameraPartition(railsMesh,p=>Math.floor(p.x/10)+128*Math.floor(p.z/9));
    const passes=(box:T.Box3)=>view.boxMask(box,198);
    queue.push(()=>frame(passes));
  }

  const tap=new T.Group();
  tap.position.set(cx,base,cz);
  root.add(tap);
  const lever=model();
  lever.box("#b62d1c",[.139,0,0],.341,.063,.052);
  lever.box("#ea5034",[.226,0,0],.182,.079,.062);
  lever.addOwned(new T.CylinderGeometry(.048,.048,.096,8).rotateX(Math.PI*.5),zinc,[0,0,0]);
  const handle=surface(tap,lever);
  handle.position.set(stem,.97,-1.47);
  const pool=new T.Mesh(new T.PlaneGeometry(2.526,.988).rotateX(-Math.PI*.5),
    new T.MeshStandardMaterial({color:"#477d82",roughness:.19,metalness:.12}));
  pool.receiveShadow=true;
  tap.add(pool);
  const splash=new T.MeshStandardMaterial({color:"#bde1e1",roughness:.24});
  const flow=new T.Mesh(new T.CylinderGeometry(.027,.018,1,8),splash);
  tap.add(flow);
  // Shade small wavelets and the disturbance where the jet actually hits
  // the water. Fade the fine rings when they approach a pixel in width.
  const ripples=new T.Vector3(outlet,-.16,0);
  pool.material.onBeforeCompile=s=>{
    s.uniforms.impact={value:ripples};
    s.uniforms.waterTime=light.front.clock;
    s.uniforms.night=light.lamps;
    s.vertexShader="varying vec2 vPool;\n"+s.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n vPool=position.xz;");
    s.fragmentShader="varying vec2 vPool; uniform vec3 impact; uniform float waterTime,night;\n"+
      s.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        float pixel=length(fwidth(vPool));
        float r=length(vPool-impact.xy);
        float wave=sin(r*49.-waterTime*14.);
        float foam=impact.z*(1.-smoothstep(.01,.65,r))*(.24+.42*wave+.49*wave*wave);
        float caustic=sin(15.*vPool.x+waterTime*2.7+sin(27.*vPool.y+waterTime*1.8));
        float sky=.12+.072*caustic+.17*vPool.y;
        float edge=max(abs(vPool.x)-1.263,abs(vPool.y)-.494);
        float sun=(1.-.69*night)*(1.-smoothstep(-.14,0.,edge))*(1.-smoothstep(.026,.096,pixel));
        totalEmissiveRadiance+=sun*(vec3(.49,.71,.99)*sky+vec3(.4,.66,.76)*foam);`);
  };
  // The float closes at 44 cm depth. The initial 60 L shortfall
  // takes half a minute to top up from the yard's pressure line.
  const capacity=1080,area=2.52*.976;
  let litres=capacity-60,running=false,last:number|undefined;
  return (x:number,z:number,time:number,walker?:Pose):Encounter|undefined=>{
    const dt=last===undefined ? 0:T.MathUtils.clamp(time-last,0,.25);
    last=time;
    sign.visible=(x-boardCentre.x)**2+(z-boardCentre.z)**2<162**2;
    sign.material.emissiveIntensity=light.lamps.value*.66;
    if(running){
      litres=Math.min(capacity,litres+2*dt);
      if(litres>=capacity)running=false;
    }
    tap.visible=(x-cx)**2+(z-cz)**2<55**2;
    if(!tap.visible)return;
    const level=.2+litres/(1000*area);
    pool.material.emissive.setRGB(.039,.064,.045).multiplyScalar(light.lamps.value);
    handle.material.emissive.setRGB(.18,.026,.006).multiplyScalar(light.lamps.value);
    splash.emissive.setRGB(.43,.46,.33).multiplyScalar(light.lamps.value);
    pool.position.y=level;
    handle.rotation.z=running ? -Math.PI/2:0;
    flow.visible=running;
    ripples.z=running ? 1:0;
    if(running){
      flow.position.set(outlet,(1.02+level)*.5,-.16);
      flow.scale.set(1,1.02-level,1+.077*Math.sin(time*36));
    }
    const u=cx+stem,v=cz-1.47;
    if(!walker || Math.abs(walker.height-base)>.54 || Math.hypot(walker.x-u,walker.z-v)>2.05)return;
    return {name:"Dairy pasture",line:"Water trough · "+Math.floor(litres)+" L",x:u,z:v,reply:"",
      action:running ? "Close valve":litres>=capacity ? "Check trough":"Fill trough",
      use(){
        if(litres>=capacity)return "Trough full · Float valve closed";
        running=!running;
        return running ? "Filling · Float stops at 1,080 L":"Valve closed";
      }};
  };
}
