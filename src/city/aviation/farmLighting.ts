import * as T from "three";
import type {Lighting} from "../lighting";
import type {Batch} from "./bayPavement";
import {dial} from "./farmKitchen";

// All rooms share one local light calculation. Avoid changing the global
// list of WebGL light sources when a walker reaches the door.
export function roomFinish(parts:Batch,light:Lighting){
  const geometry=parts.finish(),color=geometry.attributes.color;
  const materials=[
    ["#b37d50"],["#ae7040","#94552d","#5e3926"],["#86412e"],["#ffe2a6"],["#1c2426"],
    ["#30535a","#487270","#66837a","#8ba295","#923c2e"],
    ["#9cbbaa"],["#526a5b"],[dial.face]
  ].map(group=>group.map(tone=>new T.Color(tone)));
  const roles=new Uint8Array(color.count),c=new T.Color();
  for(let i=0;i<roles.length;i++){
    c.fromBufferAttribute(color,i);
    roles[i]=1+materials.findIndex(group=>group.some(m=>
      Math.abs(c.r-m.r)+Math.abs(c.g-m.g)+Math.abs(c.b-m.b)<.0001));
  }
  geometry.setAttribute("varnish",new T.Uint8BufferAttribute(roles,1));
  const power={value:1},fire={value:0},clock={value:0};
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  material.customProgramCacheKey=()=>"orchard-rooms";
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{evening:light.lamps,power,fire,clock,cloudCover:light.sky.cloud});
    s.vertexShader="attribute float varnish; varying vec4 sampleAt; varying vec3 faceDir;\n"+s.vertexShader
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        sampleAt=vec4(position,varnish);faceDir=normal;`);
    s.fragmentShader=`
      varying vec4 sampleAt;
      varying vec3 faceDir;
      uniform float power,fire,clock,evening,cloudCover;
      float gap(float a,float w){
        float t=max(.001,fwidth(a));
        return (1.-smoothstep(w,w+t,abs(fract(a)-.5)))*(1.-smoothstep(.21,.59,t));
      }
      float mote(vec2 p){return fract(sin(dot(p,vec2(25.36,143.22)))*5327.1);}
      float falloff(vec2 p,vec2 scale){vec2 v=p*scale;return 1./(1.+dot(v,v));}
      float hand(vec2 p,float turns,float reach,float width,float blur){
        float a=turns*6.2831853;
        vec2 axis=vec2(sin(a),cos(a));
        float dist=length(p-clamp(dot(p,axis),-.026,reach)*axis);
        return (1.-smoothstep(width,width+blur,dist))*width/(width+.31*blur);
      }
      vec3 carpet(vec2 p,vec3 tint,vec3 edge){
        float d=max(abs(p.x),abs(p.y));
        float bar=abs(fract(d*24.)-.5);
        vec2 base=fract(p*vec2(3.,4.)+.5)-.5;
        float diamond=dot(abs(base),vec2(1.));
        float softEdge=min(.19,.8*fwidth(diamond));
        float band=1.-smoothstep(.036,.04+softEdge,min(abs(diamond-.41),abs(diamond-.18)));
        vec3 wool=d>.833 ? edge:tint;
        vec3 trim=vec3(.78,.54,.253);
        if(d>.825)band=1.-smoothstep(.16,.2+softEdge,bar);
        return mix(wool,trim,band*.82);
      }
    `+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec3 pos=sampleAt.xyz;
      vec3 n=normalize(faceDir);
      vec3 paint=diffuseColor.rgb;
      // Interpolation may round a constant material index between vertices.
      float kind=floor(sampleAt.w+.5);
      float y=pos.y-(pos.y<3.41?.64:3.48);
      float sky=(1.-.91*evening)*(1.-.24*cloudCover);
      vec2 xz=pos.xz;
      vec2 xy=vec2(abs(n.x)>.6?pos.z:pos.x,abs(n.y)>.6?pos.z:pos.y);
      float grainScale=1.-smoothstep(.007,.041,length(fwidth(xy)));
      float faceWidth=max(.001,length(fwidth(xy)));
      float grain=(mote(floor(xy*vec2(98.,257.)))-.5)*grainScale;
      if(kind==1.){
        float row=pos.x/.174;
        float offset=mote(vec2(floor(row),21.));
        float board=pos.z/1.89+offset;
        float stain=mote(vec2(floor(row),floor(board)));
        float grainLine=sin(row*28.+2.3*sin(pos.z*4.+row)+stain*17.);
        paint*=.8+.29*stain-.33*max(gap(row+.5,.018),gap(board+.5,.0023))
          +.088*grainLine*grainScale;
        vec2 rug=(xz-vec2(4.678,1.218))/vec2(1.708,2.357);
        if(pos.y<1. && max(abs(rug.x),abs(rug.y))<1.)
          paint=carpet(rug,vec3(.337,.071,.046),vec3(.028,.103,.11));
        vec2 runner=(xz-vec2(-.237,-.277))/vec2(.727,3.626);
        if(max(abs(runner.x),abs(runner.y))<1.)
          paint=carpet(runner,vec3(.063,.167,.154),vec3(.37,.096,.041));
        if(pos.y>3.){
          vec2 quilt=(xz-vec2(4.93,0.))/vec2(1.649,1.941);
          if(max(abs(quilt.x),abs(quilt.y))<1.)
            paint=carpet(quilt,vec3(.061,.189,.185),vec3(.264,.072,.049));
          paint*=1.-.47*falloff(xz-vec2(5.822,0.),vec2(.72,.84))
            -.41*falloff(xz-vec2(-2.96,-3.59),vec2(.91,1.42));
        }
        if(pos.z>4.73 && pos.y<1.){
          vec2 tile=xz/.32;
          paint=mix(vec3(.248,.32,.248),vec3(.737,.656,.497),mod(floor(tile.x)+floor(tile.y),2.));
          paint*=1.-.51*max(gap(tile.x+.5,.018),gap(tile.y+.5,.018));
        }
        if(pos.y<1.)paint*=1.-.47*falloff(xz-vec2(4.69,-.29),vec2(.63,2.2))
          -.49*falloff(xz-vec2(-4.63,-.14),vec2(.85,.58))
          -.52*falloff(xz-vec2(4.69,1.685),vec2(1.25,2.6))
          -.49*falloff(xz-vec2(-4.45,6.794),vec2(1.81,2.34))
          -.38*falloff(xz-vec2(-3.2,8.989),vec2(.22,3.92));
      }else if(kind==2.)paint*=1.+.111*grainScale*sin(132.*xy.y+sin(15.*xy.x+sin(xy.y*72.)));
      else if(kind==3.){
        float r=xy.y*10.;
        float seam=xy.x*4.6+mod(floor(r),2.)*.5;
        float lines=max(gap(r+.5,.039),gap(seam+.5,.018));
        paint=mix(paint*(.84+.31*mote(floor(vec2(r,seam)))),vec3(.42,.29,.207),lines);
      }else if(kind==6.)paint*=1.+.14*grainScale*sin(xy.x*362.)*sin(xy.y*322.);
      else if(kind==7.){
        // 3 by 6 inch running bond. Ease the bevel out before the grout
        // goes subpixel through the window or across the dining room.
        float row=(pos.y-1.583)/.0762;
        float tile=(pos.z-6.596)/.1524+.5*mod(floor(row),2.);
        float seam=max(gap(row+.5,.019),gap(tile+.5,.01));
        float sheen=gap(row+.55,.031)-gap(row+.451,.031);
        paint*=.91+.16*mote(floor(vec2(tile,row)))+.13*sheen-.49*seam;
        paint+=power*vec3(.34,.284,.19)*falloff(vec2(pos.z-7.734,pos.y-2.52),vec2(1.6,4.7));
      }else if(kind==8. && pos.z>4.8){
        float board=pos.x/.11;
        paint*=1.-.35*gap(board,.032)+.14*gap(board+.062,.036);
      }else if(kind==9.){
        // Advance the kitchen clock with the simulation, including pause.
        vec2 d=pos.xy-vec2(${dial.x},${dial.y});
        float minutes=610.+clock/60.;
        float hh=hand(d,minutes/720.,.147,.014,faceWidth);
        float mm=hand(d,minutes/60.,.205,.008,faceWidth);
        paint=mix(paint,vec3(.022,.038,.04),max(hh,mm));
        paint=mix(paint,vec3(.54,.049,.016),hand(d,clock/60.,.217,.003,faceWidth));
      }
      float edge=min(7.084-abs(pos.x),4.63-abs(pos.z));
      if(pos.z>4.1 && pos.y<3.37 && pos.x<.27 && pos.x> -6.671)
        edge=min(3.52-abs(pos.x+3.2),9.64-pos.z);
      float rim=smoothstep(.0,.63,max(0.,edge));
      float bounce=abs(n.y)>.76 ? .64+.36*rim:.63+.37*smoothstep(.0,.49,min(y,2.64-y));
      float lamp=falloff(xz-vec2(-4.628,-.14),vec2(.56))
        +falloff(xz-vec2(4.68,1.46),vec2(.47))
        +falloff(xz-vec2(-3.17,7.12),vec2(.59));
      if(pos.y>3.41)lamp=falloff(xz-vec2(-4.414,.126),vec2(.46))
        +falloff(vec2(pos.x-6.65,abs(pos.z)-1.431),vec2(.548,.69));
      float facing=.85+.16*n.y+.091*n.z-.064*n.x;
      vec3 glow=vec3(1.,.73,.45)*power*(.234+.795*lamp)*(1.-.31*sky);
      float pane=falloff(vec2(abs(pos.z)-4.53,pos.x),vec2(.56,.13));
      vec3 daylight=vec3(.92,1.,1.08)*sky*(.415+.43*pane+.18*(1.-rim));
      float coal=fire*(.85+.09*sin(clock*8.)+.064*sin(clock*4.7));
      glow+=vec3(1.,.334,.081)*coal*falloff(xz-vec2(4.94,3.91),vec2(.94))*1.75*(1.-smoothstep(1.6,2.67,y))*step(pos.y,3.34);
      paint*=bounce*facing*(glow+daylight+vec3(.091,.102,.123));
      if(pos.z>4.82 && pos.z<4.84 && pos.y<3.2){
        vec2 p=pos.xy-vec2(${dial.x}-.023,${dial.y}-.028);
        float shelf=min(abs(pos.y-1.85),abs(pos.y-2.418));
        float shade=(1.-smoothstep(.78,1.,abs(pos.x+5.543)))*(1.-smoothstep(.01,.17,shelf));
        paint*=1.-.39*shade-.43*(1.-smoothstep(.29,.371,length(p)));
      }
      // Contact shading around skirtings, furniture feet and cabinet plinths.
      if(kind!=1. && kind!=4.)paint*=.7+.3*smoothstep(.0,.19,y);
      if(kind==4.)paint+=power*vec3(1.46,.96,.46);
      if(kind==5.){
        vec2 hearth=vec2(pos.x-4.94,pos.y-.891);
        float t=clock*3.;
        float tongues=max(.015,.39+.129*sin(hearth.x*23.+t)+.111*sin(hearth.x*34.-t*1.6)
          +.127*cos(hearth.x*11.+t*.4)-.43*abs(hearth.x));
        paint+=vec3(1.54,.227,.017)*coal*(1.-smoothstep(.0,tongues+.07,hearth.y))
          +vec3(1.,.721,.12)*coal*(1.-smoothstep(-.07,tongues*.72,hearth.y));
      }
      diffuseColor.rgb=paint*(1.+.154*grain);`);
  };
  return {mesh:new T.Mesh(geometry,material),power,fire,clock};
}
