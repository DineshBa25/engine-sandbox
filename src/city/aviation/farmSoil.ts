import {tractorBeams,tractorShade} from "./tractorSite";
import {orchardSoil} from "./orchardSoil";
import {picnicLight,picnicLawn} from "./picnicVerge";
import {lawnGrain,lawnFinish} from "./lawn";
import {roadStone,stoneFinish,crushedStone} from "./roadStone";
import {flowerSoil,flowerLight} from "./lavenderSoil";
import {meadowSoil,meadowLight} from "./meadowSoil";
import {roseShade} from "./roseShade";
import {lightField} from "./fieldLighting";
import {grassLight} from "./berryStop";
import {ridgeLights} from "./vineyardLayout";
import {laneSurvey,valleyFunctions,valleySoil,canalSurface} from "./valleyLanes";
import {berrySoil} from "./blueberries";
import {pastureSoil,dairyGlow,pastureSurface} from "./pastureLayout";
import * as T from "three";
import {buildCanvasMap} from "../../aircraft/geometry";
import {seeded} from "../plan";
import {windmill,bottomland,farmLoop as drive,rake,tractor,serviceLoop as turns,yardSpurs,meadowGate as opening,footway,orchardGate,overlook,swales,visitorBay,visitorTurn,yards,picnicTable,pickingBoard} from "./farmGround";
import {groundGrain} from "./airfieldGrass";
import {berryBay,approachRun,fork,forkSlope,orchardEntry} from "./farmGround";
import {dayShadow,type Lighting} from "../lighting";
import type {Tree} from "./foliage";
import {orchardShade,shadeFrame,shadeLookup} from "./orchardShade";
import {fieldCrates,crateFoot} from "./fieldCrates";
import {gate,plot,ridge,rowPitch,rowZ,seedPitch,verge,headlandTrack} from "./sunflowerPlot";
import {fieldLamps} from "./fieldLamps";
import {yardLights} from "./yardLamps";
import {harvestLight} from "./harvestLane";
import {kitchenWalk,pathGlow,pathLights} from "./kitchenWalk";
import {gardenLight} from "./gardenGate";
import {bedLight} from "./porchBorder";
import {gravelStart} from "../orchardEntry";
import {meadowUV,type MeadowTracks} from "./meadowTracks";
import {arborLight,pathSection} from "./orchardArbor";
import {frontFence} from "./farmGround";
import {cutSurface} from "./cutFields";

const [north,south,sea,west]=bottomland;
type Point=[number,number];

// One 128 × 112 m survey of the residential yards. Local +Z points away
// from the lane, matching the house, beds and driveway on either bank.
function* courtyard(c:CanvasRenderingContext2D){
  const random=seeded(21308);
  c.translate(512,448);
  c.scale(8,8);
  function oval(x:number,z:number,w:number,h:number,color:string,angle=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,z,w,h,angle,0,Math.PI*2);c.fill();
  }
  function trace(points:Point[]){
    c.moveTo(...points[0]);
    for(let i=1;i<points.length-1;i++){
      const [a,b]=points[i],[x,z]=points[i+1];
      c.quadraticCurveTo(a,b,(a+x)*.5,(b+z)*.5);
    }
    c.lineTo(...points[points.length-1]);
  }
  function line(points:Point[],width:number,color:string){
    c.strokeStyle=color;c.lineWidth=width;
    c.beginPath();trace(points);
    c.stroke();
  }
  function rectangle(x:number,z:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(x-w/2,z-h/2,w,h);
  }
  function shade(x:number,z:number,w:number,h:number){
    for(const m of [2,1,.5,.25,.1])rectangle(x,z,w+m,h+m,"#1b211b30");
  }
  rectangle(0,0,128,112,"#788647");
  for(let i=0;i<46;i++)rectangle(0,i*2.46-55,128,1.23,"#b9c26829");
  for(let i=0;i<1800;i++){
    oval(random()*130-65,random()*114-57,.3+random()*5,.16+random()*1.5,random()<.6 ? "#38491e13":"#b4b85b23",random()*.36);
    if(i%450===0)yield;
  }
  c.lineJoin="round";c.lineCap="round";
  const tracks:Point[][]=[turns,drive,...yardSpurs];
  for(const course of tracks){
    const w=course===drive ? 6.5:course===turns ? 5.1:7.1;
    line(course,w+1.2,"#716e40");line(course,w+.35,"#90815d");line(course,w,"#ae9770");
  }
  rectangle(-23,-8,34,21,"#ad9974");
  rectangle(-24,15,24,16,"#a69875");
  const ruts:Point[][]=[];
  for(const course of tracks){
    for(const offset of [-.92,.92]){
      const p:Point[]=course.map(([x,z],i)=>{
        const [ax,az]=course[Math.max(i-1,0)],[bx,bz]=course[Math.min(i+1,course.length-1)];
        const k=offset/Math.hypot(bx-ax,bz-az);
        return [x-k*(bz-az),z+k*(bx-ax)];
      });
      ruts.push(p);
    }
  }
  for(let i=0;i<2200;i++){
    const x=random()*89-45,z=random()*54-29;
    oval(x,z,random()*.44+.06,random()*.25+.04,random()<.53 ? "#f6e2b321":"#281f1721");
    if(i%550===0)yield;
  }
  // A mown yard, gravel walk and pavers between the gate and veranda.
  // Keep the mown edge out of the return tyre tracks, all the way
  // around the bend towards the workshop.
  c.save();c.beginPath();c.moveTo(12.85,2);c.lineTo(40,2);c.lineTo(40,26);
  c.lineTo(7,26);c.lineTo(7,16.82);c.quadraticCurveTo(13,15,12.85,7);c.clip();
  rectangle(23,14,32,24,"#748b40");
  for(let i=0;i<19;i++)rectangle(7.7+i*1.71,14,.85,24,"#bdc86030");
  c.restore();
  line([[23,-7],[23,7]],2.52,"#887453");
  line([[23,-7],[23,7]],2.14,"#c5af86");
  for(let i=0;i<12;i++){
    rectangle(23,i*.6-.72,2,.548,"#7a6951");
    rectangle(23,i*.6-.68,1.91,.48,i%3===0?"#c5b898":"#baa98c");
  }
  for(const i of [-1,1]){
    rectangle(23+i*4.48,6.02,5.01,1.18,"#58472d");
    const {bays,length,mid,tree}=frontFence(i);
    rectangle(23+mid,1.9,length+.18,.57,"#526030");
    shade(23+i*4.48,6.02,4.96,.94);
    for(let j=0;j<=bays;j++)shade(23+i*(1.6+2.85*j),1.9,.42,.41);
    const x=23+tree;
    for(let k=0;k<90;k++){
      const a=random()*6.28,r=random()*3.7;
      oval(x+Math.cos(a)*r,5.5+Math.sin(a)*r,1.5,.91,"#182f1b11",a);
    }
    oval(x,5.5,1.32,1.34,"#4f4229");
  }
  for(let i=0;i<5;i++)rectangle(33+1.46*i,17,1.13,11.35,"#584830");
  // The side path is set in fines. Leave the dark bedding visible in
  // the joints between stones and along the uneven grass shoulders.
  const path:Point[]=kitchenWalk.map(p=>[23+p.x,14+p.z]);
  line(path,1.41,"#646431");
  line(path,1.18,"#816649");
  line(path,1.04,"#5f523d");
  rectangle(14.97,13.95,1.19,9.69,"#554125");
  shade(14.98,13.96,.79,9.18);
  for(const [x,z] of pathLights)shade(x+23,z+14,.18,.18);
  shade(23,13,15.4,13.68);shade(20,21,8,6);
  shade(-23,-9,32,16);shade(-25,17,20,13);
  // Draw the chassis and the six tyre patches in the same local
  // coordinates as both parked flatbeds. Keep the front axle offset
  // broad enough for the shorter cab at the other residential lots.
  shade(-4.55,0,2.64,8.17);
  rectangle(-4.55,-.14,2.42,7.67,"#1c1812a1");
  for(const d of [-2.71,1.646,2.846])for(const s of [-1,1]){
    const x=-4.55+1.034*s;
    oval(x,d,.71,.76,"#16180e4e");
    oval(x,d,.493,.46,"#18130975");
    oval(x,d,.314,.33,"#110d09b7");
  }
  shade(38,-19,8.36,4.33);
  for(const side of [-1,1]){
    rectangle(24*side,-35,40,14.56,"#b28c46");
    for(let i=0;i<16;i++)rectangle(24*side,-41.7+.87*i,40,.38,"#dfb361");
    for(let j=0;j<14;j++)shade(side*(4.55+j*3),-43.43,.23,.32);
    for(let i=0;i<78;i++){
      const a=random()*6.28,r=random()*4;
      oval(23+frontFence(side).tree+Math.cos(a)*r-.9,5.5+Math.sin(a)*r+1.5,1.66,1.21,"#192a1a13",a);
    }
  }
  for(const i of [0,1,2])rectangle(21,15+i,18,14,"#1a30132a");
  rectangle(-23,-7.5,33,18,"#2c241b61");
  rectangle(-25,18.8,22,14,"#2c241b63");

  // Keep the RGB survey. Encode gravel and compaction in its unused
  // alpha channel, with all the subpaths in a single stroke per pass.
  // This keeps crossing tracks from getting deeper with every pass.
  c.save();
  c.globalCompositeOperation="destination-out";
  c.beginPath();
  for(const course of tracks)trace(course);
  c.lineWidth=5.65;c.strokeStyle="#00000047";c.stroke();
  c.beginPath();
  for(const rut of ruts)trace(rut);
  for(const [width,strength] of [[.94,.10],[.52,.18],[.315,.28]]){
    c.lineWidth=width;c.globalAlpha=strength;
    c.strokeStyle="#000";c.stroke();
  }
  c.restore();
}

// Pack chipped stone in alpha and bent blades in blue. The same mipmapped
// tile is sampled once at rut scale and again for the view at arm's length.
function grit(){
  const texture=groundGrain(),rng=seeded(14591);
  const n=texture.image.width,data=texture.image.data!;
  const address=(x:number,z:number)=>4*((x+n)%n+n*((z+n)%n));
  for(let i=3;i<data.length;i+=4)data[i]=126;
  for(let i=0;i<2180;i++){
    const x=Math.floor(rng()*n),z=Math.floor(rng()*n);
    const a=.63+2.3*rng()**2,b=a*(.51+rng()*.52);
    const tone=97+rng()*114,t=rng()*Math.PI,cs=Math.cos(t),sn=Math.sin(t);
    for(let k=-3;k<=3;k++)for(let j=-3;j<=3;j++){
      const d=((k*cs-j*sn)/a)**2+((k*sn+j*cs)/b)**2;
      if(d>1.4)continue;
      const pixel=address(x+k,z+j)+3;
      data[pixel]=d>1 ? 72:Math.min(248,tone-29*(k+j)/a);
    }
  }
  for(let i=0;i<5160;i++){
    const x=Math.floor(rng()*n),z=Math.floor(rng()*n),a=rng()*Math.PI*2;
    const dx=Math.cos(a),dz=Math.sin(a),length=3+8*rng(),tone=66+rng()*131;
    for(let j=0;j<length;j++){
      const at=address(Math.round(x+j*dx),Math.round(z+j*dz))+2;
      data[at]=tone-41+86*j/length;
    }
  }
  texture.anisotropy=8;
  return texture;
}

export function* fieldMaterial(mat:T.MeshStandardMaterial,land:T.BufferGeometry,light:Lighting,trees:Tree[],
  slide:{value:number},marks:MeadowTracks,lights:{value:boolean},meadow?:T.Texture){
  const p=land.attributes.position;
  const frame=new T.BufferAttribute(new Float32Array(p.count*3),3);
  const sites=yards.filter(site=>site.kind==="house");
  // Blend back into the aerial map entirely within a shared triangle
  // neighbourhood. A second coplanar ground sheet would shimmer in motion.
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)+(north+south)/2,z=p.getZ(i)+(sea+west)/2;
    const site=sites.find(s=>Math.abs(x-s.x)<83 && Math.abs(z-s.z)<75);
    if(site)frame.setXYZ(i,x-site.x,(z-site.z)*Math.sign(site.d),Math.sign(site.d));
  }
  land.setAttribute("yardFrame",frame);
  laneSurvey(land);
  // This is one continuous height field. All triangles, including the
  // road and canal seams, face up. The underside on the far slope can
  // never be seen from a camera above the ground.
  mat.side=T.FrontSide;
  mat.roughnessMap=grit();
  const yard=yield* buildCanvasMap(1024,896,courtyard);
  yard.anisotropy=8;
  // Track the second map on the material so the normal city teardown owns it.
  mat.alphaMap=yard;
  const shade=orchardShade(trees);
  const aggregate=yield* roadStone();
  const lawn=yield* lawnGrain();
  mat.addEventListener("dispose",()=>{
    shade.dispose();marks.dispose();aggregate.dispose();lawn.dispose();
  });
  mat.customProgramCacheKey=()=>"south-inlet-gravel";
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=lightField(shader.fragmentShader,true);
    shader.uniforms.groveMap={value:shade};
    shader.uniforms.aggregateMap={value:aggregate};
    shader.uniforms.lawnGrain={value:lawn};
    shader.uniforms.wheelMarks=marks.mask;
    shader.uniforms.groveFrame={value:shadeFrame};
    shader.uniforms.groveTime=light.sky.phase;
    shader.uniforms.groveCloud=light.sky.cloud;
    shader.uniforms.gateSlide=slide;
    shader.uniforms.tractorLights=lights;
    shader.uniforms.fieldNight=light.lamps;
    shader.uniforms.moisture=light.front.wet;
    shader.uniforms.borderGrass={value:meadow??mat.map};
    shader.uniforms.canalClock=light.front.clock;
    shader.uniforms.riverSky=light.sky.haze;
    const survey="varying vec4 vLane,vGate;\n";
    shader.vertexShader=survey+"attribute vec4 laneGap,accessFrame; attribute vec3 yardFrame; varying vec4 vYard; varying vec3 vEyeRay;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>",`#include <begin_vertex>
        vLane=laneGap;
        vGate=accessFrame;
        vYard=vec4(yardFrame,position.y-${(yards[0].level+.09).toFixed(5)});
        vEyeRay=-(modelViewMatrix*vec4(position,1.)).xyz*mat3(modelViewMatrix);`);
    shader.fragmentShader=`
      ${survey}
      ${valleyFunctions}
      ${picnicLight}
      uniform sampler2D borderGrass, groveMap, wheelMarks, aggregateMap, lawnGrain;
      uniform float moisture, groveTime, groveCloud, gateSlide;
      uniform float canalClock;
      uniform bool tractorLights;
      uniform vec3 riverSky;
      uniform vec4 groveFrame;
      varying vec4 vYard;
      varying vec3 vEyeRay;
      ${fieldLamps}
      ${yardLights}
      ${harvestLight}
      ${pathGlow}
      ${gardenLight}
      ${bedLight}
      ${roseShade}
      ${arborLight}
      ${stoneFinish}
      // Scattered small chips in the worn return road. Rotate the grid
      // away from the wheel tracks and stop before individual chips alias.
      float roadChips(vec2 at,vec2 px){
        float width=max(px.x,px.y);
        if(width>.068)return 1.;
        vec2 tile=mat2(6.7,3.4,-3.4,6.7)*at;
        vec3 r=fract(floor(tile).xyx*vec3(.1031,.103,.0973));
        r+=dot(r,r.yzx+33.33);
        r=fract((r.xxy+r.yzz)*r.zyx);
        vec2 d=fract(tile)-.5-.54*(r.xy-.5);
        float radius=.054+.132*r.z;
        d.y+=d.x*(r.x-.5);
        d.x*=1.45;
        float aa=.016+4.*width;
        float body=1.-smoothstep(radius-aa,radius+aa,length(d));
        float lip=1.-smoothstep(radius-aa,radius+aa,length(d-vec2(.047,-.039)));
        float tone=.15+.42*r.x-.25*r.y;
        return 1.+(body*tone-.39*(lip-body))*(1.-smoothstep(.016,.068,width));
      }
      float wetGlint(vec3 lamp,vec3 p,vec3 eye,float grit){
        vec3 ray=lamp-p;
        float r=dot(ray,ray);
        if(r>=31.)return 0.;
        vec3 mirror=reflect(-normalize(ray),vec3(0.,1.,0.));
        float spec=pow(max(0.,dot(mirror,eye)),18.+10.*grit);
        return spec*(1.-smoothstep(5.,31.,r))/(1.+.36*r);
      }
    `+shader.fragmentShader
      .replace("#include <alphamap_fragment>",`
        vec2 fieldMetres=vec2(${north}.+${south-north}.*vMapUv.x,${west}.-${west-sea}.*vMapUv.y);
        vec3 coarse=texture2D(roughnessMap,fieldMetres*.0028).rgb-.5;
        vec4 chips=texture2D(roughnessMap,mat2(.108,.034,-.034,.108)*fieldMetres)-.5;
        vec4 flecks=texture2D(roughnessMap,mat2(.389,-.219,.219,.389)*fieldMetres)-.5;
        vec3 stones=chips.rgb;
        vec3 gravel=texture2D(roughnessMap,fieldMetres*.024).rgb-.5;
        vec2 local=vYard.xy;
        vec2 tile=.5+local*vec2(1./128.,-1./112.);
        float weight=(1.-smoothstep(.39,.495,max(abs(tile.x-.5),abs(tile.y-.5))))*smoothstep(.998,1.,abs(vYard.z));
        // Keep the footprint uniform across the garden edge, including
        // grazing views, without sampling its atlas out on the road.
        vec2 patioUV=tile+.0023*gravel.xy;
        vec2 patioDx=dFdx(patioUV),patioDy=dFdy(patioUV);
        float gravelBed=0.,rutDepth=0.;
        if(weight>0.){
          vec4 paint=textureGrad(alphaMap,patioUV,patioDx,patioDy);
          gravelBed=weight*(1.-smoothstep(.722,.96,paint.a));
          rutDepth=weight*clamp((.7216-paint.a)*2.97,0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,paint.rgb,weight);
        }
        // Tractor tracks climb out of the turning loop. The narrow
        // path turns at the end of the beds and crosses the crop gap.
        vec2 entryWay=fieldMetres-vec2(${gate.x.toFixed(3)},${gate.z.toFixed(3)});
        if(abs(entryWay.x)<19. && abs(entryWay.y+22.)<26.){
          vec2 bed=fieldMetres-vec2(${plot.x.toFixed(3)},${plot.z.toFixed(3)});
          float pitch=${rowPitch};
          float gap=abs(fieldMetres.y-(${rowZ(15.5).toFixed(3)}));
          float margin=max(max(-bed.x,bed.x-${((plot.plants-1)*seedPitch).toFixed(3)}),
            max(max(bed.y,-bed.y-${(rowPitch*(plot.rows-1)).toFixed(3)}),2.5*pitch-gap));
          float planted=1.-smoothstep(.19,.53,margin+.22*chips.g);
          float hillock=.5+.5*cos(6.283*bed.y/pitch+.77*chips.r);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.18,.108,.058),vec3(.089,.074,.027),hillock),planted);
          float tyre=abs(entryWay.y+.42*sin(.38*entryWay.x)+.12*chips.r);
          float wheel=1.-smoothstep(.08,.47,abs(tyre-.84));
          float run=smoothstep(-17.,-12.,entryWay.x)*(1.-smoothstep(11.,18.,entryWay.x));
          float path=run*(1.-smoothstep(1.18,1.76,tyre+.22*gravel.r));
          float wear=max(abs(entryWay.x-1.86),max(entryWay.y,-entryWay.y-41.));
          float line=min(wear,max(gap,max(1.9-entryWay.x,entryWay.x-16.)));
          float steps=1.-smoothstep(.11,.91,line+.24*chips.b);
          float dust=max(steps*.8,path*(.46+.48*wheel));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.336,.239,.129)-.045*wheel,dust);
        }

        // A footpath leaves the sunflower aisle and joins the third
        // tramline. Keep both wheel marks on the sloping soil itself.
        vec2 hill=fieldMetres-vec2(${ridge.x}.,${ridge.z.toFixed(3)});
        if(hill.x>-17. && hill.x<${ridge.length+4}. && hill.y>0. && hill.y<${ridge.width}.){
          float trail=mix(${(rowZ(15.5)-ridge.z).toFixed(3)},29.,smoothstep(-15.,0.,hill.x));
          float gap=abs(hill.y-trail+.13*chips.r+.19*gravel.g);
          float steps=(1.-smoothstep(.24,.87,gap))*(1.-smoothstep(-1.,6.,hill.x));
          float run=smoothstep(-1.,2.,hill.x)*(1.-smoothstep(${ridge.length-1}.,${ridge.length+3}.,hill.x));
          float track=abs(mod(hill.y+1.,12.)-6.+.07*gravel.x);
          float rut=1.-smoothstep(.055,.29,abs(track-.65)+.09*chips.b);
          float wear=run*(1.-smoothstep(.91,1.34,track+.11*chips.g));
          vec3 straw=mix(vec3(.39,.268,.098),vec3(.18,.105,.054),rut);
          diffuseColor.rgb=mix(diffuseColor.rgb,straw,.83*wear);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.336,.239,.129),.82*steps);
          // Worn gravel spreads out into the turning space in front of
          // the bench. The transition follows the same sloping soil.
          vec2 seat=hill-vec2(${(overlook.x-ridge.x).toFixed(3)},${(overlook.z-ridge.z).toFixed(3)});
          float clearing=length((seat+vec2(1.42,0.))*vec2(.61,.69))+.12*chips.g+.18*gravel.g;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.316,.196),1.-smoothstep(.87,1.26,clearing));
          if(fieldNight>.001 && abs(seat.x)<5.){
            vec3 d=vec3(seat.x-.29,1.3,abs(seat.y)-1.39);
            totalEmissiveRadiance+=vec3(1.,.56,.24)*diffuseColor.rgb*fieldNight*
              (2.5/(.39+dot(d,d)))*(1.-smoothstep(9.,22.,dot(d,d)));
          }
        }
        // Keep Orchard Walk and the driveway edges crisp at eye level.
        float beforeFork=min(fieldMetres.x-${fork}.,0.);
        float ease=max(0.,1.+beforeFork/${approachRun}.);
        float pathZ=-1150.+${(footway(fork)+1150).toFixed(6)}*smoothstep(775.,${fork}.,fieldMetres.x)
          +(${forkSlope.toFixed(8)})*beforeFork*ease*ease;
        float laneZ=-1120.+54.*sin(fieldMetres.x/304.)-17.*cos(fieldMetres.x/102.);
        float lateral=fieldMetres.y-(beforeFork<0. ? pathZ:laneZ);
        // Match the outer grass at the orchard edge. The existing
        // airfield texture repeats every 1350 m with a reversed Z axis.
        float fromGate=min(fieldMetres.x-${orchardGate[0]}.,${orchardGate[3]+1150}.-abs(fieldMetres.y+1150.));
        float inside=max(fromGate,fieldMetres.x-${north}.);
        float feather=smoothstep(0.,19.,inside*(1.+.4*coarse.b));
        vec2 borderUV=fieldMetres*vec2(1.,-1.)/1350.;
        vec2 borderDx=dFdx(borderUV),borderDy=dFdy(borderUV);
        vec2 dx=dFdx(fieldMetres),dy=dFdy(fieldMetres);
        vec2 footprint=abs(dx)+abs(dy);
        // The orchard road has completely blended into the valley
        // survey by station 1575. Keep screen derivatives outside.
        float apron=0.,route=0.;
        vec2 stoneTilt=vec2(0.);
        if(fieldMetres.x<1575.){
          float alley=(1.-smoothstep(24.,42.,abs(lateral)))*(1.-smoothstep(927.,1005.,fieldMetres.x));
          vec3 sward=mix(vec3(.094,.145,.037),vec3(.222,.251,.062),.55+.61*coarse.z+.3*gravel.x);
          diffuseColor.rgb=mix(diffuseColor.rgb,sward,alley);
          float mainPath=abs(lateral);
          float entry=min(abs(fieldMetres.x-${yards[0].x}.),abs(fieldMetres.x-${fork}.));
          float drive=max(entry,-lateral);
          // Radiused returns at both farm gates. Two pairs of worn paths
          // converge into the sealed apron at Southport Road.
          float corner=max(0.,6.-abs(mainPath-drive))*step(0.,lateral)*step(entry,11.);
          float shoulder=.29*coarse.x+.16*gravel.z+.11*chips.r+.086*flecks.b;
          float d=min(mainPath,drive)-corner*corner/24.+shoulder;
          apron=1.-smoothstep(${gravelStart}.,${gravelStart+3}.,fieldMetres.x+gravel.g);
          float radius=3.27+.43*apron;
          float edge=d-radius;
          float endZ=fieldMetres.x<1074. ? -960.:-1098.;
          // Carry gravel and the two wheel paths through the bend. Blend
          // back to the valley sheet before the next farm's access road.
          route=(1.-smoothstep(1500.,1575.,fieldMetres.x))*(1.-smoothstep(1.25,3.2,edge))*
            (1.-smoothstep(endZ,endZ+19.,fieldMetres.y))*(1.-weight);
          // Parallel seed drills stop short of the road. Leave a grassy
          // headland and carry the two wheel paths through the break.
          vec2 beds=fieldMetres-vec2(${headlandTrack.toFixed(4)},${verge.z.toFixed(4)});
          float fieldEdge=abs(beds.x)-${(headlandTrack-verge.x).toFixed(4)};
          if(fieldEdge<14. && lateral>2. && beds.y<5.){
            float axle=abs(beds.x+.13*gravel.x);
            float end=max(beds.y,${verge.setback}-lateral);
            float side=max(fieldEdge,${((verge.skip+1)*rowPitch/2).toFixed(4)}-axle);
            float vergeEdge=max(max(beds.y-.65,fieldEdge-(beds.x<0. ? 10.:0.)),6.-lateral)+.38*chips.g+.26*gravel.z;
            float grass=1.-smoothstep(1.14,3.24,vergeEdge);
            float tyre=1.-smoothstep(.115,.32,abs(axle-.91)+.045*chips.b);
            vec3 seam=mix(sward,vec3(.306,.207,.096),tyre*.77);
            float bed=1.-smoothstep(.17,.53,max(side,end)+.24*chips.g);
            float drill=-cos(6.283*beds.x/${rowPitch}+.75*chips.r)*(1.-smoothstep(.16,.64,footprint.x));
            vec3 loam=vec3(.139,.088,.034)*(1.-.27*drill+.55*gravel.y);
            // Keep the yellow crop in the aerial layer once individual heads fade.
            float nearCrop=1.-smoothstep(.11,.37,min(footprint.x,footprint.y));
            diffuseColor.rgb=mix(diffuseColor.rgb,mix(seam,loam,bed),grass*nearCrop);
          }
          ${cutSurface}
          ${berrySoil}
          if(route>0.){
            // Through traffic packs two pairs of paths into the crown.
            // Lighter tracks peel off into the side road and farm drive.
            float jitter=.17*coarse.x+.11*gravel.z+.058*chips.r;
            float wander=.104*sin(.154*fieldMetres.x+1.1*sign(lateral))+.15*coarse.g;
            float through=abs(abs(mainPath-1.64+jitter+wander)-.81);
            float turning=abs(abs(d-1.64)-.81);
            float rut=min(through,turning+.19*(1.-smoothstep(0.,5.,lateral)));
            float wear=1.-smoothstep(.054,.53+.28*gravel.r+.16*coarse.g,rut);
            float lane=route*(1.-smoothstep(-.16,.31,edge));
            gravelBed=max(gravelBed,lane);
            rutDepth=max(rutDepth,lane*wear);
            float width=max(footprint.x,footprint.y);
            float beads=(1.-smoothstep(.012,.058,abs(rut-.165)))*(1.-smoothstep(.024,.15,width));
            vec3 tone=mix(vec3(.365,.299,.221),vec3(.19,.146,.107),wear);
            tone*=1.-.24*apron+.089*beads+.21*gravel.b+.18*chips.r;
            ${crushedStone}
            vec3 verge=mix(tone,vec3(.128,.177,.047),smoothstep(-.15,.34,edge+.16*chips.b+.12*flecks.g));
            diffuseColor.rgb=mix(diffuseColor.rgb,verge,route);
          }
        }
        ${valleySoil}
        // Keep narrow tread marks in world metres instead of magnifying
        // the 125 mm survey texels at the visitor parking bay. Fade them
        // before the alternating lugs are too small to resolve.
        vec2 millWay=fieldMetres-vec2(${windmill.x.toFixed(3)},${windmill.z.toFixed(3)});
        vec2 yardPoint=fieldMetres-vec2(${yards[0].x.toFixed(3)},${yards[0].z.toFixed(3)});
        // The public road has two lanes. On the private drive most
        // vehicles run down the middle before peeling off into the yard.
        // Draw both wheel prints through the join with the yard survey.
        if(abs(yardPoint.x)<5. && yardPoint.y< -26. && lateral>7.){
          float u=yardPoint.x,v=yardPoint.y;
          float path=smoothstep(7.,16.,lateral)*(1.-smoothstep(-39.,-26.,v));
          float jitter=.24*gravel.r+.147*chips.g+.084*flecks.b;
          float edge=abs(u)+jitter+.096*sin(.37*v+.28*u);
          float drift=.147*sin(v*.32)+.23*sin(v*.134+1.1);
          float axle=abs(u+drift+.23*jitter);
          float wheel=abs(axle-.93);
          float track=1.-smoothstep(.068,.412,wheel+.23*jitter);
          float old=abs(abs(u-.44-.15*sin(v*.19))-.84);
          float wear=max(track*(.8+.32*gravel.r),.39*(1.-smoothstep(.04,.56,old)));
          float grit=.36*chips.r+.24*gravel.b+.27*flecks.g;
          float cut=abs(fract(v*4.92+wheel*2.43+gravel.z*.16+.37*step(0.,u))-.5);
          float tread=(1.-smoothstep(.085,.24,cut))*(1.-smoothstep(.089,.18,wheel));
          tread*=1.-smoothstep(.027,.104,footprint.y);
          float chunks=roadChips(yardPoint,footprint);
          vec3 compact=mix(vec3(.397,.306,.198),vec3(.239,.164,.098),wear);
          compact*=max(.31,1.+grit-.3*tread)*mix(chunks,1.,.45*wear);
          float grass=smoothstep(2.09,3.56,edge+gravel.g);
          vec3 strip=mix(compact,vec3(.136,.178,.038)*(1.+grit),.8*grass);
          // A windrow of pale crushed stone breaks up the road edge.
          // Darken the channel below it where runoff collects in the grass.
          float lip=1.-smoothstep(.04,.53,abs(edge-2.41+.36*chips.a));
          float channel=1.-smoothstep(.06,.69,abs(edge-4.03));
          strip+=vec3(.068,.062,.051)*lip*chunks*(1.+flecks.a);
          strip*=1.-(.35+.39*moisture)*channel;
          float bank=path*(1.-smoothstep(3.64,4.72,edge));
          diffuseColor.rgb=mix(diffuseColor.rgb,strip,bank);
          gravelBed=mix(gravelBed,1.-smoothstep(2.89,3.55,edge),bank);
          rutDepth=mix(rutDepth,wear,bank);
        }
        // The visitors' inside wheel cuts across the corner. Continue the
        // prints around an 11 m radius before joining the parking survey.
        if(abs(yardPoint.x-4.)<9. && abs(yardPoint.y+17.)<15.){
          vec2 turn=yardPoint-vec2(11.,-16.);
          float axle=length(vec2(min(0.,turn.x),max(0.,turn.y)))-11.;
          float grit=.22*gravel.r+.15*chips.g+.074*flecks.b;
          float track=abs(abs(axle+.061*sin(turn.y*1.78))-.93);
          float worn=1.-smoothstep(.036,.41,track+.31*grit);
          float edge=1.-smoothstep(1.76,2.95,abs(axle)+grit);
          float approach=smoothstep(-32.,-26.,yardPoint.y)*(1.-smoothstep(8.,13.,yardPoint.x));
          float lane=approach*edge;
          vec3 stone=vec3(.397,.306,.198)*(1.-.35*worn+.23*gravel.r+.26*chips.g);
          diffuseColor.rgb=mix(diffuseColor.rgb,stone,.72*lane);
          gravelBed=max(gravelBed,lane);
          rutDepth=max(rutDepth,worn*lane);
        }
        // Leave Orchard's stock fence clear. Elsewhere the paving,
        // planters and seat sit directly on the residential lawn.
        if(weight>.9 && abs(yardPoint.x)>95. && local.y>25. && local.y<39. && abs(local.x-19.8)<9.){
          vec2 g=local-vec2(19.8,14.);
          vec2 bed=abs(vec2(abs(g.x)-4.26,g.y-16.21))-vec2(2.74,.585);
          vec2 seat=abs(g-vec2(0.,21.43))-vec2(.92,.32);
          float base=min(max(bed.x,bed.y),max(seat.x,seat.y));
          float shade=1.-smoothstep(0.,.49,base);
          float walk=max(abs(g.x)-.63,abs(g.y-17.1)-4.51);
          float shrub=abs(g.y-21.11-1.36*sin((abs(g.x)-1.4)*.617)-.325);
          float border=smoothstep(1.,1.6,abs(g.x))*(1.-smoothstep(7.9,8.88,abs(g.x)));
          float sun=(1.-smoothstep(.0,.88,groveTime))*(1.-.94*min(1.,groveCloud));
          shade=max(shade,border*(1.-smoothstep(.15,1.48,shrub)));
          diffuseColor.rgb*=1.-.56*max(shade,1.-smoothstep(-.09,.18,walk));
          diffuseColor.rgb*=1.-vec3(.73,.67,.53)*sun*canopyShade(g,sign(vYard.z));
        }
        vec2 picnic=abs(fieldMetres-vec2(${picnicTable.x.toFixed(3)},${picnicTable.z.toFixed(3)}));
        vec2 service=yardPoint-vec2(-15.,17.);
        ${shadeLookup}
        if(fieldMetres.x<1575.){
          // Mown swaths follow the contour behind the machine shed. Keep
          // edge stubble, the grass through the gate and both tractor ruts
          // in world metres, independent of the aerial texture resolution.
          vec2 meadow=fieldMetres-vec2(${opening.x.toFixed(3)},${opening.z.toFixed(3)});
          if(abs(meadow.x)<55. && abs(meadow.y-24.)<35.){
            float fuzz=.27*chips.r+.39*gravel.g+.11*flecks.b;
            float d=meadow.y+${rake.bend}*sin(meadow.x*${rake.frequency});
            float phase=6.2831853*d/${rake.pitch};
            float swath=.5+.5*cos(phase+.29*gravel.r);
            float width=abs(fract(d/${rake.pitch}+.5)-.5)*${rake.pitch};
            float pixel=max(footprint.x,footprint.y);
            float row=(1.-smoothstep(.125,.58,width+.62*fuzz))*(1.-smoothstep(.36,1.6,pixel));
            // Stretched fibres run along the cut. Use gradients from the
            // continuous field so the tips filter away in a shallow view.
            mat2 comb=mat2(.079,.036,-.018,.52);
            vec2 fibres=textureGrad(roughnessMap,comb*vec2(meadow.x,d),comb*dx,comb*dy).rg-.5;
            float mulch=dot(fibres,vec2(.62,.32))+.41*flecks.b;
            float edge=1.-smoothstep(44.,53.,abs(meadow.x));
            float cut=edge*smoothstep(.61,1.45,meadow.y+fuzz)*(1.-smoothstep(41.,56.,meadow.y));
            float strip=1.-smoothstep(.79,2.56,abs(meadow.y-14.5)+2.4*fuzz);
            float dry=.16+.51*swath+.29*gravel.g+.31*chips.a+.17*coarse.b;
            vec3 hay=mix(vec3(.135,.156,.031),vec3(.46,.329,.082),clamp(dry,0.,1.));
            hay=mix(hay,vec3(.395,.238,.063),row*.79);
            hay*=max(.29,1.+mulch+.16*row*sin(phase*4.)*(1.-smoothstep(.12,.56,pixel)));
            vec3 hedge=vec3(.079,.136,.027)*(1.+.68*gravel.g+.51*chips.r);
            diffuseColor.rgb=mix(diffuseColor.rgb,mix(hay,hedge,strip),cut);
            float fence=smoothstep(2.79,3.39,abs(meadow.x))*(1.-smoothstep(.48,1.61,abs(meadow.y)+fuzz));
            diffuseColor.rgb=mix(diffuseColor.rgb,hedge,fence*edge);
            float axle=abs(meadow.x-${tractor.bend}*sin(meadow.y*${tractor.frequency}));
            float gate=smoothstep(-10.,-5.,meadow.y)*(1.-smoothstep(17.,32.,meadow.y));
            float wheel=abs(axle-${tractor.halfTrack});
            float tread=1.-smoothstep(.123,.275,wheel+.21*fuzz);
            float stagger=.11*step(0.,meadow.x)+.122*step(0.,axle-${tractor.halfTrack});
            float groove=fract((meadow.y+.76*wheel+.023*chips.b+stagger)/.269)-.5;
            float aa=clamp(pixel*2.3,.028,.17);
            float line=1.-smoothstep(.137-aa,.137+aa,abs(groove));
            float rim=1.-smoothstep(.072-aa,.072+aa,abs(groove+.203));
            float lug=smoothstep(.004,.023,wheel)*(1.-smoothstep(.154,.191,wheel+.016*chips.r));
            lug*=(1.-smoothstep(.031,.124,pixel))*(.69+.38*gravel.g+.35*chips.b);
            float verge=1.-smoothstep(1.58,2.26,axle+fuzz);
            vec3 rut=mix(vec3(.112,.163,.033),vec3(.284,.171,.077),tread);
            rut*=1.+.59*chips.a+.43*gravel.g+(.37*rim-.63*line)*lug+.29*flecks.g;
            diffuseColor.rgb=mix(diffuseColor.rgb,rut,.95*gate*verge);
            // Embedded in the sloping soil, including the view in the
            // mirrors. The mark can darken grass and uncover dry earth.
            float press=textureLod(wheelMarks,${meadowUV},0.).r*(1.-smoothstep(.12,.52,pixel));
            vec3 pressed=mix(diffuseColor.rgb*.47,vec3(.138,.078,.029),.38+.21*moisture);
            diffuseColor.rgb=mix(diffuseColor.rgb,pressed,press*(.9+.18*chips.r));
          }
          // Grass at the headland turns to moss and fallen leaves in the
          // shelter of the trees. Use the actual root and shrub footprints.
          if(fieldMetres.x>909. && fieldMetres.x<1241. && abs(lateral)>6.){
            float endRow=max(abs(fieldMetres.x-1219.)-6.,abs(lateral)-66.);
            float hill=max(abs(lateral+82.)-9.,abs(fieldMetres.x-1075.)-153.);
            float border=min(endRow,hill)+1.7*coarse.z+.74*gravel.r;
            float hedge=(1.-smoothstep(-.72,5.,border))*smoothstep(6.,10.,abs(lateral));
            float wood=smoothstep(.31,.88,contact.r+.39*chips.b+.21*flecks.r);
            vec3 ground=mix(vec3(.089,.134,.026),vec3(.185,.099,.038),wood);
            ground*=max(.37,1.+.89*chips.g+.85*flecks.b+.58*gravel.r);
            diffuseColor.rgb=mix(diffuseColor.rgb,ground,hedge*.92);
          }
          ${pastureSoil}
          // Widen the gravel shoulder for a pull-off just outside the
          // berry rows. Ruts ease out of the traffic lane at both ends.
          if(abs(fieldMetres.x-${berryBay.x.toFixed(2)})<${berryBay.taper.toFixed(2)} && lateral<0. && lateral>-11.){
            float station=abs(fieldMetres.x-${berryBay.x.toFixed(2)});
            float reach=1.-smoothstep(${berryBay.flat.toFixed(2)},${berryBay.taper.toFixed(2)},station);
            float depth=3.+${berryBay.extra}*reach;
            float grit=.14*gravel.g+.21*chips.g+.12*flecks.r;
            float blend=(1.-smoothstep(-.18,.42,-lateral-depth+grit))*smoothstep(2.33,3.69,-lateral);
            float lane=1.64+5.06*(1.-smoothstep(3.,${berryBay.taper.toFixed(2)},station));
            float tires=abs(abs(lateral+lane+.27*gravel.r)-.84);
            float press=1.-smoothstep(.062,.51,tires+.06*chips.b);
            float tint=1.-.24*press+.21*gravel.b+.29*chips.g+.068*flecks.b;
            vec3 stone=vec3(.329,.258,.178)*tint*roadChips(fieldMetres,footprint);
            diffuseColor.rgb=mix(diffuseColor.rgb,stone,blend*reach*1.18/(.18+reach));
          }
          // Continue both tire paths from the slab into loose aggregate.
          // Distances and the contact patch stay in metres at the threshold.
          if(abs(service.x-9.)<11. && abs(service.y)<7.){
            float run=smoothstep(-.35,.67,service.x)*(1.-smoothstep(14.,19.,service.x));
            float dust=.31*gravel.g+.109*chips.b+.105*flecks.a;
            float shift=.08*sin(service.x*.57)-.19*smoothstep(6.,14.,service.x);
            float margin=abs(service.y-shift)+dust;
            float path=run*(1.-smoothstep(3.11,3.72,margin));
            float tyre=abs(margin-.964);
            float wear=1.-smoothstep(.082,.37,tyre);
            gravelBed=max(gravelBed,path);
            rutDepth=max(rutDepth,path*wear);
            float print=abs(fract(service.x*6.+tyre*2.47+dust*.4)-.5);
            float tread=(1.-smoothstep(.03,.079,footprint.x))*(1.-smoothstep(.07,.188,tyre))*
              (1.-smoothstep(.13,.36,print));
            vec3 dustColor=vec3(.384,.283,.186)*(1.+.27*gravel.r+.39*chips.r-.28*wear-.37*tread);
            diffuseColor.rgb=mix(diffuseColor.rgb,dustColor*roadChips(service,footprint),.91*path);
            float tuft=run*smoothstep(3.29,3.86,margin)*(1.-smoothstep(4.24,5.82,margin));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.117,.164,.043)*(1.+.45*chips.g),.77*tuft);
          }
          if(abs(yardPoint.x-23.)<23. && abs(yardPoint.y+16.)<19.){
            vec2 path=abs(yardPoint-vec2(9.,-14.))-vec2(17.,4.);
            float offset=length(max(path,vec2(0.)))-5.;
            float grit=.116*chips.r+.083*flecks.a+.23*gravel.g;
            float wheel=abs(offset)-.94;
            float groove=1.-smoothstep(.105,.38,abs(wheel)+grit*.54);
            float lug=abs(fract(yardPoint.x/.22-abs(wheel)*2.85)-.5);
            float tread=1.-smoothstep(.066,.28,lug);
            tread*=(1.-smoothstep(.08,.169,abs(wheel)))*(1.-smoothstep(.029,.124,footprint.x));
            tread*=1.-smoothstep(24.,26.,yardPoint.x);
            float loop=smoothstep(6.,13.,yardPoint.x)*(1.-smoothstep(2.38,3.49,abs(offset)+grit));
            float pad=max(abs(millWay.x),abs(millWay.y))-1.91;
            float spur=abs(dot(millWay-vec2(-1.17,1.),vec2(.617,.787)));
            float pathEnd=max(spur-.74,max(millWay.y-7.1,-millWay.y));
            float well=1.-smoothstep(-.16,.43,min(pad,pathEnd)+grit*1.36);
            vec3 shale=vec3(.407,.298,.184)*(1.-.34*groove-.31*tread+.21*gravel.r);
            diffuseColor.rgb=mix(diffuseColor.rgb,shale,.73*loop);
            float channel=min(abs(yardPoint.y-(${swales[0]})),abs(yardPoint.y-(${swales[1]})));
            float reach=smoothstep(8.,12.,yardPoint.x)*(1.-smoothstep(25.,28.,yardPoint.x));
            float bank=reach*(1.-smoothstep(.72,1.29,channel+1.8*grit));
            gravelBed=max(gravelBed,loop)*(1.-bank);
            rutDepth=max(rutDepth,loop*groove)*(1.-bank);
            vec3 grass=mix(vec3(.094,.139,.029),vec3(.204,.218,.05),.47+chips.g);
            diffuseColor.rgb=mix(diffuseColor.rgb,grass*(1.-.29*moisture),bank);
            float gritCover=max(loop,well)*(1.-bank);
            if(gritCover>0.)
              diffuseColor.rgb*=mix(1.,roadChips(yardPoint,footprint),gritCover);
            // Let the same roots that darken the ground break up the verge.
            // Leave the tower's concrete pad and worn approach clear.
            float edgeGrowth=1.-smoothstep(1.74,2.35,abs(millWay.y-2.36));
            edgeGrowth*=1.-smoothstep(18.74,19.5,abs(yardPoint.x-25.));
            edgeGrowth*=smoothstep(.04,.39,contact.r+.24*chips.a+.16*flecks.g);
            vec3 moss=mix(vec3(.169,.13,.055),vec3(.137,.179,.035),smoothstep(.01,.33,contact.r));
            diffuseColor.rgb=mix(diffuseColor.rgb,moss,.89*edgeGrowth);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.268,.206,.142),well*.93);
          }
          // A worn shortcut from the cider counter joins the cut aisle
          // just before the sign. Keep the grass over its broken edges.
          if(abs(yardPoint.x-36.)<7. && abs(yardPoint.y-7.)<19.){
            ${pathSection}
            float aisle=abs(yardPoint.x-39.82+.21*sin(.58*yardPoint.y));
            float ends=abs(yardPoint.y-6.32)-15.99;
            float grit=.21*chips.r+.16*flecks.g+.46*gravel.g;
            // Two worn approaches join the orchard aisle. Let the grass
            // grow back in the strip under the planks between the seats.
            float feet=max(abs(picnic.x-1.22)-.38,picnic.y-1.12);
            float walk=min(feet,min(shortcut,max(aisle-.39,ends)))+.92*grit;
            float cut=1.-smoothstep(-.25,.37,max(aisle-1.21,ends-.36)+grit*.6);
            diffuseColor.rgb*=1.+vec3(.14,.18,.01)*cut;
            vec3 earth=vec3(.313,.214,.122)*(1.+.66*chips.a);
            float trodden=1.-smoothstep(-.56,.48,walk);
            diffuseColor.rgb=mix(diffuseColor.rgb,earth,trodden*(.68+.35*stones.b));
            // Let the gravel fan out at the first picking tree, then
            // thin to bare soil where the mower follows the trunks.
            float fork=min(shortcut,max(aisle-.56,ends));
            float fines=1.-smoothstep(-.27,.16,fork+.55*grit+.15*flecks.b);
            fines*=1.-smoothstep(-8.9,-4.2,yardPoint.y)*smoothstep(37.,39.4,yardPoint.x);
            float chipsLight=roadChips(yardPoint,footprint);
            vec3 sand=vec3(.398,.294,.173)*(.42+.93*chipsLight+.55*coarse.x);
            diffuseColor.rgb=mix(diffuseColor.rgb,sand,.91*fines);
            ${picnicLawn}
          }
        }
        // A 125 mm chalk line belongs only to the signed parking space.
        // Filter the edges in screen space so the two lines hold at an angle.
        vec2 bay=abs(fieldMetres-vec2(${visitorBay.x.toFixed(3)},${visitorBay.z.toFixed(3)}));
        float mark=max(bay.x-3.9,abs(bay.y-1.59)-.0625);
        float aa=max(.004,.54*fwidth(mark));
        float chalk=(1.-smoothstep(-aa,aa,mark+.025*stones.r))*(1.-smoothstep(.08,.24,aa));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.8,.64),chalk*(.85+.19*chips.a));
      `)
      .replace("#include <roughnessmap_fragment>",`
        float pasture=smoothstep(-.006,.045,diffuseColor.g-diffuseColor.r);
        float water=smoothstep(.04,.075,diffuseColor.b-diffuseColor.r);
        float grain=dot(stones,vec3(.26,.22,.15))+dot(gravel,vec3(.24,.15,.15))+.18*coarse.x;
        float rock=(1.17*chips.a+1.11*flecks.a+.31*flecks.r)*(1.-.72*apron*route);
        float blade=.79*flecks.b+.42*chips.b+.24*flecks.g;
        grain+=mix(rock,blade,pasture);
        float cut=fieldMetres.x*1.27+.1*coarse.y;
        float furrow=sin(cut*6.283)*(1.-smoothstep(.12,.39,fwidth(cut)));
        diffuseColor.rgb*=max(.15,1.+mix(grain,.14*coarse.b,water));
        diffuseColor.rgb*=1.+vec3(.25,.04,-.14)*pasture*(gravel.r+.61*blade);
        diffuseColor.rgb*=1.+pasture*(.29*coarse.g+.09*(1.-weight)*furrow);
        diffuseColor.rgb*=1.-.21*moisture;
        if(max(route,feather)<1.){
          vec3 border=textureGrad(borderGrass,borderUV,borderDx,borderDy).rgb;
          diffuseColor.rgb=mix(border,diffuseColor.rgb,max(route,feather));
        }
        // Work directly in the mirrored yard frame so mulch sits on
        // the grass surface, with no overlapping ground cards.
        vec2 bed=local-vec2(23.,14.);
        if(weight>.98 && abs(bed.x)<16.6 && abs(bed.y+11.)<3.4){
          float along=abs(bed.x);
          float walk=max(abs(along-1.55)-.51,abs(bed.y+10.24)-1.87);
          float edge=-13.263+.097*cos(bed.x*1.67)+.044*cos(bed.x*3.31);
          float row=max(max(edge-bed.y,bed.y+11.72),max(-10.14-bed.x,bed.x-15.8));
          row=max(row,max(1.46-along,1.86-abs(bed.x-6.)));
          // Round the end beneath the post without carrying the soil
          // out across the standing room in front of the mailbox.
          row=max(row,min(.67-abs(bed.x+1.98),-13.-bed.y));
          float bark=min(row,walk)+.19*chips.g+.094*flecks.a;
          float cover=1.-smoothstep(-.098,.074,bark);
          // The front lawn spans most of the screen when looking down.
          // Only evaluate the chipped soil within the actual bed and seam.
          if(cover>0.){
            vec3 mulch=vec3(.135,.073,.031)*max(.29,1.+1.66*chips.r+1.51*flecks.a+.61*gravel.g);
            mulch*=roadChips(bed*vec2(.72,1.45),footprint)*(1.-.32*moisture);
            diffuseColor.rgb=mix(diffuseColor.rgb,mulch,cover);
          }
          ${lawnFinish}
        }
        ${orchardSoil}
        ${flowerSoil}
        ${meadowSoil}
        // Fade the directional part with cloud and the setting sun.
        // Contact at roots and foundations survives the transition.
        float sunlight=(1.-smoothstep(.0,.88,groveTime))*(1.-.94*min(1.,groveCloud));
        // The lowland shadow map samples every 33 cm. Resolve the
        // narrower contact beneath each stack right on the ground.
        vec2 signBase=yardPoint-vec2(${pickingBoard.x},${pickingBoard.z});
        if(abs(signBase.x)<.73 && abs(signBase.y)<1.42){
          vec2 halfSize=vec2(${crateFoot.width/2},${crateFoot.depth/2});
          float gap=length(max(abs(signBase)-vec2(.15),vec2(0.)));
          ${fieldCrates.map(({u,v})=>`
            gap=min(gap,length(max(abs(signBase-vec2(${u},${v}))-halfSize,vec2(0.))));
          `).join("")}
          float ao=1.-smoothstep(0.,.128+.31*min(.22,length(footprint)),gap);
          contact.r=max(contact.r,.99*ao);
          diffuseColor.rgb*=1.-.47*ao;
        }
        // Project the moving rails and plaque onto the track. No
        // transparent shadow plane to fight the gravel in the mirrors.
        if(abs(entryWay.x-.53)<1. && abs(entryWay.y+2.)<5.){
          float h=(entryWay.x-${gate.offset})/${dayShadow.x.toFixed(4)};
          float u=abs(entryWay.y-gateSlide-h*(${dayShadow.y.toFixed(4)}));
          float frame=max(abs(h-.66)-.57,u-${(gate.span/2).toFixed(2)});
          float rail=abs(fract((h-.12)/.27+.5)-.5)*.27-.029;
          float signBoard=max(abs(h-.92)-.21,u-.78);
          float shade=min(max(rail,frame),signBoard);
          contact.g=max(contact.g,.69*(1.-smoothstep(-.05,.074,shade)));
        }
        ${tractorShade}
        float patches=clamp(.91+.63*gravel.g+.33*stones.r,.26,1.);
        diffuseColor.rgb*=1.-vec3(.68,.65,.56)*contact.r;
        diffuseColor.rgb*=1.-vec3(.78,.72,.56)*contact.g*patches*sunlight;
        ${tractorBeams}
        ${grassLight}
        ${flowerLight}
        ${meadowLight}
        ${ridgeLights}
        ${dairyGlow(pastureSurface,"fieldNight")}
        vec3 orchardPoint=vec3(yardPoint.x,vYard.w,yardPoint.y);
        if(fieldNight>.001 && inAppleAisle(orchardPoint)){
          vec3 p=orchardPoint,a=aisleBulb(p,0.),b=aisleBulb(p,1.);
          vec3 spill=diffuseColor.rgb*(aislePool(p-a)+aislePool(p-b));
          if(moisture>.01){
            vec3 eye=normalize(vEyeRay);
            spill+=.57*moisture*(wetGlint(a,p,eye,rock)+wetGlint(b,p,eye,rock))*
              max(.0,.52+.64*rock+.43*gravel.b);
          }
          totalEmissiveRadiance+=fieldNight*tungsten*spill;
        }
        if(fieldNight>.001 && abs(yardPoint.y+62.)<15. && abs(yardPoint.x)<11.){
          vec3 p=orchardPoint,bulb=harvestBulb(p.x);
          vec3 spill=diffuseColor.rgb*harvestPool(p-bulb);
          if(moisture>.01)spill+=moisture*wetGlint(bulb,p,normalize(vEyeRay),rock)*max(.0,.63+rock+.29*gravel.b);
          totalEmissiveRadiance+=fieldNight*tungsten*spill;
        }
        if(fieldNight>.001 && distance(yardPoint,vec2(${(visitorTurn.x-yards[0].x).toFixed(2)},${(visitorTurn.z-yards[0].z).toFixed(2)}))<4.){
          vec3 bulb=vec3(${(visitorTurn.x-yards[0].x).toFixed(2)},1.974,${(visitorTurn.z-yards[0].z-.253).toFixed(3)});
          vec3 delta=orchardPoint-bulb;
          float fade=(1.-smoothstep(6.,16.,dot(delta,delta)))*(1.-smoothstep(-.22,.26,delta.z));
          vec3 spill=diffuseColor.rgb*2.9/(1.+dot(delta,delta));
          if(moisture>.01)spill+=.42*moisture*wetGlint(bulb,orchardPoint,normalize(vEyeRay),rock);
          totalEmissiveRadiance+=tungsten*fieldNight*fade*spill;
        }
        if(fieldNight>.001 && abs(yardPoint.y+${(yards[0].z-orchardEntry.z).toFixed(2)})<5.5 && abs(yardPoint.x)<10.){
          // The verge slopes across the drive. Reflect each lamp about
          // its own foot so the wet highlight follows the driver.
          vec3 p=vec3(abs(yardPoint.x)-${orchardEntry.half},0.,fieldMetres.y-(${orchardEntry.z.toFixed(4)}));
          vec3 bulb=vec3(0.,${orchardEntry.bulb},0.);
          float d=dot(p,p);
          vec3 spill=diffuseColor.rgb*(1.-smoothstep(3.,26.,d))*4.2/(2.1+d);
          if(moisture>.01){
            vec3 eye=normalize(vEyeRay);
            eye.x*=sign(yardPoint.x);
            spill+=moisture*wetGlint(bulb,p,eye,rock)*max(.0,.61+.62*rock+.3*gravel.b);
          }
          totalEmissiveRadiance+=tungsten*fieldNight*spill;
        }
        if(fieldNight>.001 && weight>.99 && abs(local.x-23.)<5.6 && abs(local.y-1.9)<4.){
          vec3 bed=vec3(local.x-23.,0.,local.y-14.);
          totalEmissiveRadiance+=fieldNight*diffuseColor.rgb*tungsten*gardenPool(bed)*1.16;
        }
        if(fieldNight>.001 && weight>.99 && abs(local.x-23.)<6.73 && abs(local.y-14.-bedBulb.z)<2.5){
          vec3 bed=vec3(local.x-23.,0.,local.y-14.);
          totalEmissiveRadiance+=fieldNight*diffuseColor.rgb*tungsten*bedPool(bed)*1.57;
        }
        if(fieldNight>.001 && weight>.99 && local.x>8. && local.x<25. && local.y>13. && local.y<29.)
          totalEmissiveRadiance+=fieldNight*diffuseColor.rgb*kitchenLight(local-vec2(23.,14.));
        if(fieldNight>.001 && abs(yardPoint.x-32.)<5. && abs(yardPoint.y+2.)<6.)
          totalEmissiveRadiance+=fieldNight*diffuseColor.rgb*tungsten*trellisLight(vec3(yardPoint.x,0.,yardPoint.y));
        if(fieldNight>.001 && max(picnic.x,picnic.y)<4.35){
          float glow=parasolPool(picnic);
          totalEmissiveRadiance+=fieldNight*diffuseColor.rgb*tungsten*(1.18*glow);
        }
        if(fieldNight>.001 && abs(service.x-2.)<5. && abs(service.y)<8.){
          vec2 spot=vec2(service.x-.86,abs(service.y)-4.52);
          float falloff=1.-smoothstep(.2,4.,length(spot));
          totalEmissiveRadiance+=tungsten*fieldNight*diffuseColor.rgb*(2.14*falloff);
        }
        if(fieldNight>.001 && abs(millWay.x+.5)<16. && abs(millWay.y-12.)<19.){
          vec3 p=vec3(millWay.x,0.,millWay.y);
          vec3 spill=diffuseColor.rgb*yardLight(p);
          if(moisture>.01){
            vec3 eye=normalize(vEyeRay);
            float spec=wetGlint(yardLight0,p,eye,rock)+wetGlint(yardLight1,p,eye,rock)
                      +wetGlint(yardLight2,p,eye,rock)+wetGlint(yardLight3,p,eye,rock)
                      +wetGlint(yardLight4,p,eye,rock);
            spill+=moisture*spec*max(0.,.37+.61*rock+.27*gravel.b);
          }
          totalEmissiveRadiance+=tungsten*fieldNight*spill;
        }
        if(fieldNight>.001 && abs(entryWay.x)<6. && abs(entryWay.y+23.)<32.){
          vec3 p=vec3(entryWay.x,0.,entryWay.y);
          vec3 spill=diffuseColor.rgb*fieldLight(p)*.93;
          if(moisture>.01){
            vec3 eye=normalize(vEyeRay);
            float spec=wetGlint(leftLamp,p,eye,rock)+wetGlint(rightLamp,p,eye,rock);
            if(p.x>0.)spec+=wetGlint(railLamp(p.z),p,eye,rock)*.58;
            spill+=fieldNight*moisture*spec*max(0.,.37+.61*rock+.27*gravel.b);
          }
          totalEmissiveRadiance+=tungsten*spill;
        }
        ${canalSurface}
        float roughnessFactor=mix(.93-.17*moisture+.12*stones.g,.39,water);
        // The colour survey spans 128 m. Resolve stones in metres on
        // the lane instead of stretching those texels up to the camera.
        float roadFilm=0.;
        float bedCover=gravelBed*(1.-pasture)*(1.-water);
        if(bedCover>.001){
          float worn=clamp(rutDepth+.16*chips.g+.21*flecks.a,0.,1.);
          if(weight>.001){
            float pebbles=roadChips(fieldMetres,footprint);
            float loose=1.+.54*rock+.18*gravel.b+(pebbles-1.)*1.27;
            float fines=.71+.17*chips.a+.22*flecks.r;
            // Streaks of grey stone collect at the edges of a rut.
            float rim=1.-smoothstep(.04,.23,abs(worn-.36));
            vec3 bed=vec3(mix(max(.31,loose),fines,worn));
            bed+=vec3(.023,.072,.129)*rim;
            diffuseColor.rgb*=mix(vec3(1.),bed,bedCover*weight*(1.-chalk));
          }
          if(moisture>.001){
            float wet=moisture*bedCover;
            float low=.67*gravel.g+.38*chips.b+.16*flecks.b+.28*worn;
            float pools=smoothstep(.135,.305,low)*wet;
            float breaks=clamp(.6+.83*rock+.36*chips.g,.09,1.);
            roadFilm=wet*breaks*(.29+.32*worn+.39*pools);
            diffuseColor.rgb*=1.-(.19*wet+.39*pools)*(1.-chalk);
            roughnessFactor=mix(roughnessFactor,.61-.34*pools,wet);
            vec3 eye=normalize(vEyeRay);
            float sky=1.-smoothstep(.08,.83,abs(eye.y)+.17*rock);
            totalEmissiveRadiance+=riverSky*pools*sky*breaks*.43;
          }
        }
      `)
      .replace("#include <normal_fragment_maps>",`
        #include <normal_fragment_maps>
        if(stoneTilt!=vec2(0.)){
          vec3 slope=mat3(viewMatrix)*vec3(stoneTilt.x,0.,stoneTilt.y);
          normal=normalize(normal+slope*(1.-.56*roadFilm));
        }
      `);
  };
}
