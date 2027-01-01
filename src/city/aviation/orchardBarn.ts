import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import type {cityView} from "../visibility";
import type {obstacles,Pose} from "../plan";
import type {RoadUser} from "../fleet/footprint";
import type {Encounter} from "../sidewalks";
import {packingHouse as site} from "./farmGround";
import {surface,type Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";
import {farmFinishes} from "./farmFinishes";
import {barnFrame,barnDoor,doorX,run} from "./barnFrame";
import {packingLine} from "./packingLine";
import {rollers} from "./rollerDrive";
import {throughGlass} from "./farmDetail";
import {applePanel,orchardApple} from "./orchardBoard";

// Each leaf moves past the fixed wall lights. Use the live object offset
// so the pools remain anchored to the building while the doors travel.
function exterior(mesh:ReturnType<typeof surface>,light:Lighting){
  farmFinishes(mesh,light);
  const mat=mesh.material,finish=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>"packing-house-walls";
  mat.onBeforeCompile=(shader,renderer)=>{
    finish.call(mat,shader,renderer);
    shader.uniforms.barnOffset={value:mesh.position};
    shader.fragmentShader="uniform vec3 barnOffset;\n"+shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        vec3 local=vFinish.xyz+barnOffset;
        bool leaf=barnOffset.x>16.;
        if(style==2.){
          // Old paint on the vertical grain. Use leaf coordinates for
          // the wear and joinery so neither swims as the door moves.
          float wide=fwidth(wood);
          float w=wood*46.+.35*sin(13.*wood+4.*up)+.18*sin(5.*up);
          float fibres=joint(w,.11);
          float wash=knot(vec2(floor(w),floor(up*.85)));
          float wear=(1.-smoothstep(.13,.66+.42*wash,up))*(1.-smoothstep(.012,.041,wide));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.143,.082),wear*(.25+.49*wash));
          diffuseColor.rgb*=1.05-.19*fibres+.16*(wash-.5)*(1.-smoothstep(.012,.044,wide));
          float shade=1.;
          if(leaf){
            vec2 q=abs(vec2(abs(vFinish.z)-1.539,up-1.595));
            float frame=min(1.357-q.x,1.435-q.y);
            float brace=abs(dot(q,vec2(.7265,-.6871)))-.0715;
            shade=.48+.52*smoothstep(-.024,.109,min(frame,brace));
          }else if(local.x>15.97){
            float fascia=min(5.852-up,7.741-abs(local.z));
            if(up>6.)fascia=8.95-abs(local.z)*.38-up;
            float hood=max(abs(local.z)-6.84,4.61-up);
            if(up<4.71)fascia=min(fascia,hood);
            shade=.52+.48*smoothstep(-.07,.43,fascia);
            if(up<5.85 && abs(local.z)>3.22){
              float batten=joint(wood/.53+.25,.096);
              shade*=1.-.42*batten;
            }
          }
          diffuseColor.rgb*=shade*(.6+.4*smoothstep(.01,.6,up));
        }
        if(leaf && style==4.){
          // Diffusing safety glass in the top lights, backlit by the
          // packing room. Resolve the wire lattice only at arm's length.
          vec2 glass=vFinish.zy-vec2(sign(vFinish.z)*1.539,3.61);
          float edge=min(.39-abs(glass.y),.302-abs(mod(glass.x,.68)-.34));
          float wire=max(joint(glass.x*32.,.04),joint(glass.y*32.,.04));
          float rim=(.56+.44*smoothstep(-.02,.11,edge))*(1.-.23*wire);
          diffuseColor.rgb*=rim*(.74+.49*smoothstep(-.37,.36,glass.y));
          totalEmissiveRadiance+=vec3(1.,.56,.196)*rim*farmNight*(.32+.32*glass.y);
        }
        if(local.x>15.93 && farmNight>.0){
          vec2 side=vec2(local.y-3.21,abs(local.z)-7.195);
          vec2 strip=vec2(local.y-4.55,max(0.,abs(local.z)-2.96));
          float wall=(1.-smoothstep(-.14,.21,side.x))*1.94/(1.+dot(side,side));
          float door=(1.-smoothstep(.0,.18,strip.x))*1.46/(1.+dot(strip,strip));
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.614,.311)*(wall+door)*farmNight;
        }
        // The same enamel hood lights the apple board and the siding
        // either side of it. Keep the spill outside the window reveals.
        if(!leaf && local.z< -7.985 && farmNight>.0){
          vec2 delta=local.xy-vec2(${applePanel.x},${applePanel.y+applePanel.bulb});
          float falloff=1.-smoothstep(6.,16.,dot(delta,delta));
          float hood=1.-smoothstep(-.2,.19,delta.y);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.61,.29)*farmNight*
            (3.6*hood*falloff/(1.+dot(delta,delta)));
        }
        // The six hanging lamps wash the inner siding between windows.
        if(style==2. && abs(local.z)>7.77 && abs(local.z)<7.96 && up<6. && abs(local.x)<15.8){
          float bay=abs(local.x-clamp(floor((local.x+6.74)/8.99),-1.,1.)*8.99+2.25);
          float wash=(1.-smoothstep(3.71,5.3,up))/(1.+.19*bay*bay+.27*(up-2.95)*(up-2.95));
          totalEmissiveRadiance+=vec3(1.,.73,.45)*diffuseColor.rgb*wash*(.25+.42*farmNight);
        }
      `);
  };
}

function board(){
  const map=canvasMap(2048,256,c=>{
    c.fillStyle="#103f33";c.fillRect(0,0,2048,256);
    c.strokeStyle="#edba62";c.lineWidth=6;c.strokeRect(13,12,2022,232);
    c.textAlign="center";c.fillStyle="#fff9de";c.font="bold 164px Georgia, serif";
    c.fillText("ORCHARD FARM",1024,149,1500);
    c.font="bold 70px sans-serif";
    c.fillStyle="#ffc768";c.fillText("P A C K I N G   H O U S E",1024,224,911);
    for(const s of [-1,1]){
      c.fillStyle="#edba62";
      c.fillRect(1024+s*609-131,195,262,6);
      c.save();c.translate(1024+s*881,128);
      c.beginPath();c.arc(0,0,96,0,Math.PI*2);
      c.fillStyle="#ffe2a1";c.fill();c.stroke();
      orchardApple(c);c.restore();
    }
  });
  map.anisotropy=8;
  const mesh=new T.Mesh(new T.PlaneGeometry(7.18,.94),new T.MeshBasicMaterial({map,toneMapped:false}));
  mesh.rotation.y=Math.PI/2;mesh.position.set(16.217,5.292,0);
  return mesh;
}

function interior(b:Batch,light:Lighting,travel:{value:number},line:ReturnType<typeof packingLine>){
  for(const x of [-11.23,-2.25,6.75])for(const z of [-3.5,3.5]){
    b.box("#343631",[x,4.987,z],.035,1.016,.035);
    b.addOwned(new T.CylinderGeometry(.107,.397,.231,16),"#205348",[x,4.389,z]);
    b.addOwned(new T.SphereGeometry(.179,10,6),"#ffe6aa",[x,4.266,z]);
  }
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  material.customProgramCacheKey=()=>"packing-shed";
  // Local lighting in the building frame. The strip of daylight widens
  // with the doors and reaches the floor and the packing machinery.
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{travel,night:light.lamps,cloud:light.sky.cloud,feed:line.phase,
      spin:line.spin,barnSun:light.sky.direction});
    s.vertexShader="varying vec3 barnPoint,barnNormal; uniform vec2 spin;\n"+s.vertexShader
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        barnPoint=position;
        barnNormal=normal;
        #ifdef USE_INSTANCING
          mat2 turn=mat2(spin.x,spin.y,-spin.y,spin.x);
          transformed.xy=turn*position.xy;
          barnPoint=(instanceMatrix*vec4(transformed,1.)).xyz;
          barnNormal=mat3(instanceMatrix)*vec3(turn*normal.xy,normal.z);
        #endif
      `);
    s.fragmentShader=`
      varying vec3 barnPoint,barnNormal;
      uniform float travel,night,cloud,feed;
      uniform vec3 barnSun;
    `+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec3 p=barnPoint;
      vec3 n=normalize(barnNormal);
      float day=(1.-.92*night)*(1.-.43*cloud);
      float dx=abs(p.x-clamp(floor((p.x+6.74)/8.99),-1.,1.)*8.99+2.25);
      float dz=abs(p.z)-3.5;
      vec3 d=vec3(dx,p.y-4.266,dz);
      float pool=1./(1.+dot(d,d)*.123);
      float door=(1.-smoothstep(travel-.1,travel+.3,abs(p.z)))*smoothstep(5.,16.,p.x)*smoothstep(.0,.6,travel);
      float window=1.-smoothstep(1.29,2.42,abs(mod(p.x+4.5,9.)-4.5));
      window*=smoothstep(1.86,7.34,abs(p.z));
      float reach=day*(.35+.64*door+.54*window);
      vec3 light=vec3(.095)+vec3(.96,.77,.51)*pool+vec3(.95,.99,1.)*reach;
      // Project toward the sun through the south windows. Match their
      // actual sills, headers and muntins, and soften at distance.
      if(p.y<3.84 && p.z<7.8 && night<.76){
        vec2 hit=p.xy+barnSun.xy*((7.9-p.z)/max(.01,barnSun.z));
        vec2 glass=abs(vec2(mod(hit.x+4.5,9.)-4.5,hit.y-2.89));
        float edge=min(min(1.365-glass.x,.889-glass.y),min(abs(glass.x-.48)-.034,glass.y-.038));
        float penumbra=.03+.014*(7.9-p.z);
        float pane=smoothstep(-penumbra,penumbra,edge)*step(abs(hit.x),10.44);
        light+=vec3(1.,.824,.55)*pane*max(0.,dot(n,barnSun))*(1.-smoothstep(.05,.76,night))
          *(1.-smoothstep(.06,.76,cloud));
      }
      float uplight=.713+.25*n.y+.133*n.x-.118*n.z;
      if(p.y<-.025){
        vec2 q=p.xz/4.;
        vec2 line=abs(fract(q+.5)-.5);
        vec2 width=max(fwidth(q),vec2(.0001));
        vec2 joint=1.-smoothstep(vec2(.002),.003+width,line);
        float grit=fract(sin(dot(floor(71.*p.xz),vec2(17.49,64.08)))*3424.7);
        light*=1.-.39*max(joint.x,joint.y)+.13*(grit-.5)*(1.-smoothstep(.003,.016,length(width)));
        light*=.45+.55*smoothstep(.0,1.32,min(7.87-abs(p.z),p.x>0. ? 8.:15.88+p.x));
        float lineShadow=max(abs(p.x)-5.16,abs(p.z-4.22)-.65);
        lineShadow=min(lineShadow,max(abs(p.x)-4.75,abs(p.z+5.45)-.58));
        light*=.53+.47*smoothstep(-.1,.41,lineShadow);
        float bins=max(abs(abs(p.x)-11.635)-2.66,abs(abs(p.z)-6.35)-.59);
        bins=min(bins,max(abs(p.x-5.524)-.64,abs(p.z-4.22)-.61));
        light*=.38+.62*smoothstep(-.14,.49,bins);
        float paint=1.-smoothstep(.024,.044+fwidth(p.z),abs(abs(p.z)-2.12));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.48,.085),paint*(.38+.44*grit));
      }else if(abs(p.z-${line.z})<.544 && abs(p.x)<4.93 && p.y>.955 && p.y<1.031){
        // The same three lanes and conveyor phase drive the soft shadows.
        float lane=clamp(floor((p.z-${line.z})/${line.lanes}+.5),-1.,1.);
        float u=p.x-(${line.start})-feed-(lane+1.)*${line.stagger};
        vec2 delta=vec2(mod(u+${line.pitch/2},${line.pitch})-${line.pitch/2},p.z-${line.z}-lane*${line.lanes});
        light*=.29+.71*smoothstep(.016,.104,length(delta));
        float glint=max(0.,dot(n,normalize(vec3(-.18,1.,.0))));
        light*=.35+.48*max(0.,n.y)+.84*pow(glint,26.);
      }else if(diffuseColor.r>diffuseColor.g*1.48 && diffuseColor.g>diffuseColor.b*1.42){
        float along=abs(n.x)>.6 ? p.z:p.x;
        float wood=(p.y+.008*sin(7.*along)+.004*sin(5.*along+83.*p.y))*58.;
        light*=1.+.092*sin(wood*6.283)*(1.-smoothstep(.18,.53,fwidth(wood)));
      }
      diffuseColor.rgb*=light*uplight;
      if(dot(d,d)<.035)diffuseColor.rgb=vec3(1.,.76,.38);
    `);
  };
  return new T.Mesh(b.finish(),material);
}

// Include the footprint behind the pickup's origin when the driver steps out.
function inTrack(p?:RoadUser,outside=0){
  if(!p)return false;
  const f=p.footprint,x=p.x-site.x-doorX,z=p.z-site.z;
  if(!f)return Math.abs(x)<.58 && Math.abs(z)<run+3.54 && Math.abs(z)+.44>=outside;
  const center=(f.front+f.rear)*.5,length=(f.rear-f.front)*.5;
  return Math.abs(x+center*f.c)<Math.abs(length*f.c)+f.radius+.23 &&
    Math.abs(z+center*f.s)<Math.abs(length*f.s)+f.radius+run+3.18 &&
    Math.abs(z+center*f.s)+Math.abs(length*f.s)+f.radius+.14>=outside;
}

export function orchardBarn(root:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>,lamp:Lamp,
  view?:ReturnType<typeof cityView>){
  const barn=new T.Group(),room=new T.Group(),frame=model(),contents=model(),travel={value:0};
  barn.name="Orchard Farm / Packing house";
  barn.position.set(site.x,site.level,site.z);root.add(barn);
  barnFrame(frame,contents,solids);
  const shell=surface(barn,frame);
  exterior(shell,light);
  const line=packingLine(contents,solids,light);
  const sign=board();
  room.name="Orchard Farm / packing equipment";
  const equipment=interior(contents,light,travel,line);
  room.add(equipment,line.load,line.pilot,rollers(equipment.material,line.z));
  const frameTools=view && throughGlass(equipment,view,site,
    {wall:7.9,centres:[-9,0,9],half:1.46,sill:1.92,head:3.86});
  barn.add(room,sign);
  const doors=[-1,1].map(s=>{
    const b=model();
    barnDoor(b,s);
    const mesh=surface(barn,b);
    exterior(mesh,light);
    mesh.name="Packing house / door "+s;
    mesh.position.x=doorX;
    lamp(-site.z-s*7.195,site.x+16.389,site.level+3.241,"#ffdb94",1.07);
    // The broad phase covers the whole rail. Only the moving leaf is solid.
    solids.add(site.x+doorX,site.z+s*(run+3.077)*.5,.321,run+3.077,site.level+4.21,-Infinity,
      (_x,z,r)=>Math.abs(z-site.z-s*(travel.value+1.539))<1.541+r);
    // The collision callback covers the whole rail. Only the moving
    // leaf should shorten the camera, even halfway through a slide.
    const panel=solids.cameraWall(site.x+doorX,site.z+s*1.539,.321,3.077,site.level+4.21,site.level);
    return {mesh,s,panel};
  });
  // The gable ends and roof are opaque. The side windows are real
  // openings, so keep the room as soon as either eye clears a corner.
  function canSeeRoom(eye:T.Vector3){
    const x=eye.x-site.x;
    if(Math.abs(eye.z-site.z)>7.78)return true;
    if(x>doorX+.14)return travel.value>0;
    return x>=-16.05 && eye.y<site.level+9.24;
  }
  function visibility(){
    room.visible=sign.visible && (!view || view.fromCamera(canSeeRoom));
    if(room.visible)frameTools?.(travel.value>0);
  }
  let open=false,previous=0;
  return (x:number,z:number,seconds:number,p?:Pose,driver?:RoadUser):Encounter|undefined=>{
    const dt=T.MathUtils.clamp(seconds-previous,0,.1);
    previous=seconds;
    const dx=x-site.x,dz=z-site.z;
    sign.visible=dx*dx+dz*dz<153**2;
    if(sign.visible)line.update(dt);
    const blocked=inTrack(p)||inTrack(driver);
    if(blocked && !open && travel.value>0)open=true;
    // A late arrival in the opening reverses the doors. If someone is
    // standing in a side pocket, pause before the outer edge reaches them.
    const outer=travel.value+3.077;
    if(!open || !inTrack(p,outer) && !inTrack(driver,outer))
      travel.value=T.MathUtils.clamp(travel.value+(open ? 1:-1)*dt*1.54,0,run);
    for(const {mesh,s,panel} of doors){
      mesh.position.z=s*travel.value;
      panel.z=site.z+mesh.position.z+s*1.539;
    }
    if(!sign.visible)room.visible=false;
    else if(!view?.waitForCamera(visibility))visibility();
    if(!p || Math.abs(p.height-site.level)>.35)return;
    if(Math.abs(dx-doorX)<2.84 && Math.abs(dz)<3.44){
      return {x:site.x+doorX,z:site.z,name:"Orchard Farm",line:"Packing house",
        action:open ? "Close barn doors":"Open barn doors",reply:"",
        use(){
          if(open && blocked)return "Move clear of the doors first.";
          open=!open;
          return open ? "Doors opening":"Doors closing";
        }};
    }
    return line.offer(dx,dz);
  };
}
