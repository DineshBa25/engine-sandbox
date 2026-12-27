import * as T from "three";
import type { groundShade } from "./shade";
import { concreteFinish } from "./weather/concrete";
import type { WeatherFront } from "./weather/conditions";
import {bays,flank} from "./architecture/homeBays";

// Work in metres on the original block, not scene coordinates: the plane
// recentres the city every frame and the drive scene scales it to car units.
export function facadeMaterial(lamps:{value:number},residential=false) {
  const material=new T.MeshStandardMaterial({roughness:.51});
  material.customProgramCacheKey=()=>residential ? "home":"commercial";
  const varying=`
    varying vec3 wall;
    varying vec3 blockSize;
    varying vec3 axis;
    varying float variation;
    varying float facing;
  `;
  material.onBeforeCompile=shader=>{
    shader.uniforms.lamps=lamps;
    shader.vertexShader=varying+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      blockSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      wall=(position+.5)*blockSize;
      axis=abs(normal);
      facing=sign(instanceMatrix[2].z);
      variation=fract(dot(instanceMatrix[3].xz,vec2(.3719,.5321))+.023*blockSize.y);
    `);
    shader.fragmentShader=varying+`
      uniform float lamps;
      float band(float d,float size,float aa) {return 1.-smoothstep(size-aa,size+aa,abs(d));}
      float room(vec2 id) {
        vec3 p=fract(vec3(id.xyx)*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
    `+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 along=axis.zx;
      float span=max(1.,dot(blockSize.xz,along));
      float across=dot(wall.xz,along);
      bool house=${residential ? "true":"false"};
      bool tower=!house && (blockSize.y>27. || diffuseColor.b>diffuseColor.r);
      bool glazed=tower && variation>.32;
      float columns=max(2.,floor(span/(tower ? 2.5+variation : 2.85+variation*1.1)+.5));
      float floors=max(1.,floor(blockSize.y/3.65+.5));
      vec2 tile=vec2(across*columns/span,wall.y*floors/blockSize.y);
      // Front, back and side windows stay in their own bays. The garage
      // masks the lower right flank; the centre front bay belongs to the door.
      bool blank=false;
      if(house) {
        if(axis.z>.5 && wall.z>14.9 && abs(wall.x-7.)<.709 && wall.y>.595 && wall.y<2.74)discard;
        if(axis.z>.5 && wall.z<.1 && abs(wall.x-7.-4.*facing)<.709 && wall.y>.595 && wall.y<2.74)discard;
        bool side=axis.x>.5;
        float floorNo=step(3.66,wall.y);
        float spacing=side ? ${flank.pitch}:${bays.pitch.toFixed(2)};
        float row=mix(${bays.low},${bays.high},floorNo);
        tile=vec2((across-span*.5)/spacing+(side ? 2.:2.5),(wall.y-row)/3.66+.5+floorNo);
        blank=!side && wall.z>14.9 && floorNo<.5 && abs(wall.x-7.)<spacing*.5;
        blank=blank || (!side && wall.z<.1 && floorNo<.5 && abs(wall.x-7.-4.*facing)<spacing*.5);
        blank=blank || (floorNo>.5 && blockSize.y<6.);
        blank=blank || (!side && abs(wall.x-7.)>1.5*spacing);
        // Reject the entire side bay when its jamb would meet the garage.
        // Testing the fragment instead leaves half a lit window at the corner.
        float bayEnd=(floor(tile.x)+.5)*spacing+${flank.halfWidth}+.027*spacing;
        blank=blank || (side && (wall.x-7.)*facing>6.9 && floorNo<.5 && bayEnd>${flank.garageStart.toFixed(1)});
      }
      vec2 aa=min(fwidth(tile)*.63,vec2(.44))+.00045;
      vec2 q=fract(tile)-.5;
      float detail=1.-smoothstep(.023,.115,max(aa.x,aa.y));
      float n=room(floor(tile)+floor(variation*131.));
      float h=smoothstep(3.,69.,wall.y);
      float lower=1.-smoothstep(3.42,3.65,wall.y);
      float shop=lower*(house ? 0.:1.);
      float roundTop=(!tower && !house && variation<.25) ? max(0.,q.y-.155) : 0.;
      vec2 size=glazed ? vec2(.477,.433):tower ? vec2(.37,.357):vec2(.268+.07*variation,.292);
      size=mix(size,vec2(.43,.341),shop);
      if(house) size=vec2(axis.x>.5 ? ${flank.halfWidth/flank.pitch}:${bays.halfWidth/bays.pitch},${bays.halfHeight/3.66});
      float w=abs(q.x)+roundTop*roundTop*5.3;
      float recess=band(w,size.x+.027,aa.x)*band(q.y,size.y+.034,aa.y);
      float pane=band(w,size.x,aa.x)*band(q.y,size.y,aa.y);
      if(blank) { pane=0.; recess=0.; }
      vec3 finish=diffuseColor.rgb;
      // Staggered brick joints, clapboard in the suburbs, piers on glass towers.
      vec2 joint=vec2(across/.34,wall.y/.122);
      joint.x+=.5*mod(floor(joint.y),2.);
      vec2 grain=abs(fract(joint)-.5);
      float brickDetail=1.-smoothstep(.22,1.,fwidth(joint.y));
      if (house) {
        float boards=band(fract(wall.y*4.)-.5,.055,.045);
        float battens=band(fract(across*2.5)-.5,.051,.036);
        float mortar=smoothstep(.42,.49,max(grain.x,grain.y));
        if(variation<.28) finish*=1.+brickDetail*(.32*mortar+.18*(room(floor(joint))-.5));
        else finish*=1.-.22*detail*(variation>.78 ? battens:boards);
        finish*=.75+.25*smoothstep(0.,.38,blockSize.y-wall.y);
        if(axis.z>.5 && wall.z>14.9) {
          float door=1.-smoothstep(1.65,2.69,abs(wall.x-7.));
          float canopy=smoothstep(1.35,2.96,wall.y)*(1.-smoothstep(2.96,3.22,wall.y));
          finish*=1.-.44*door*canopy;
        }
      } else if(!tower) {
        float mortar=smoothstep(.422,.49,max(grain.x,grain.y));
        finish*=1.+brickDetail*(.19*mortar+.14*(room(floor(joint))-.5));
        finish*=1.-.14*band(abs(q.x)-.49,.023,aa.x);
      } else {
        finish*=.86+.22*band(abs(q.x)-.5,.055,aa.x);
      }
      vec3 surround=house ? vec3(.74,.69,.56) : glazed ? vec3(.057,.102,.14):finish*.41;
      vec3 surface=mix(finish,surround,recess);
      vec3 sky=mix(vec3(.16,.29,.37),vec3(.41,.61,.72),h);
      float horizon=smoothstep(.0,.175,q.y+.17+.16*sin(tile.x*1.3+variation*13.));
      vec3 glass=mix(vec3(.017,.049,.071),sky,.1+.12*n+.11*h+.2*horizon);
      if(house) {
        // Paired linen panels behind each opening, with the same spacing as
        // the frame. Prevent the facade pattern bleeding through the edges.
        float fraction=abs(q.x)/size.x;
        float drape=smoothstep(.57,.72,fraction-.06*cos(q.y*21.))*step(.28,n);
        float fold=.61+.27*sin(fraction*58.);
        glass=mix(glass,vec3(.53,.47,.38)*fold,detail*drape*.73);
        glass*=.66+.34*smoothstep(.0,.143,1.-fraction);
      }
      glass*=1.-.34*shop;
      if (n>.904 && !glazed) glass=mix(glass,vec3(.88,.57,.259),.56);
      // Roller shades stop at a different height in each apartment.
      float shade=smoothstep(.28-n*.49-aa.y,.28-n*.49+aa.y,q.y)*step(.64,n);
      if(house) shade*=.55+.45*smoothstep(-.086,.074,q.y);
      glass=mix(glass,vec3(.49,.48,.426),shade*(tower ? .25:.62));
      float mullion=max(band(q.x,.012,aa.x),band(q.y-.128,.013,aa.y));
      if(house && variation>.42) mullion=max(mullion,band(abs(q.x)-.154,.008,aa.x));
      vec3 frame=house ? surround:vec3(.035,.059,.066);
      glass=mix(glass,frame,detail*mullion);
      glass*=1.-detail*.34*smoothstep(size.y-.065,size.y,q.y);
      surface=mix(surface,glass,pane);
      float sill=band(q.y+size.y+.044,.024,aa.y)*band(q.x,size.x+.049,aa.x);
      if(!glazed && !blank) surface=mix(surface,mix(finish,vec3(.75,.69,.57),.59),sill*detail);
      float course=band(abs(q.y)-.47,.025,aa.y);
      if (variation>.54) surface*=1.+course*(tower ? .28:.16);
      surface*=.7+.3*smoothstep(.0,5.,wall.y);
      diffuseColor.rgb=mix(surface,diffuseColor.rgb,axis.y);
      if(lamps>0. && axis.y<.5) {
        // Use the same panes, mullions and shades as the daylight facade.
        // Offices share a light circuit across part of a floor.
        float circuit=room(floor(tile*vec2(.27,1.))+variation*51.);
        float on=step(tower ? .655:.535,mix(n,circuit,tower ? .64:.23));
        vec3 bulb=mix(vec3(1.,.504,.162),vec3(.57,.794,1.),tower ? step(.29,n):.115);
        float level=(.24+.66*n)*(.76+.34*q.y)*(1.-.72*shade)*(1.-detail*mullion);
        totalEmissiveRadiance+=lamps*bulb*level*on*pane;
      }
    `);
  };
  return material;
}

export function sidewalkMaterial(shade:ReturnType<typeof groundShade>,front:WeatherFront,tiles=true) {
  const material=new T.MeshStandardMaterial({roughness:.94});
  shade.receive(material,1,true);
  concreteFinish(material,front);
  if(!tiles)material.customProgramCacheKey=()=>"sidewalk-approach";
  const shadows=material.onBeforeCompile;
  material.onBeforeCompile=(shader,renderer)=>{
    shadows.call(material,shader,renderer);
    const varying="varying vec2 paving; varying vec2 edgeDistance; varying float yard;\n";
    shader.vertexShader=varying+shader.vertexShader.replace(
      "#include <begin_vertex>",`#include <begin_vertex>
      vec2 size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
      paving=(position.xz+.5)*size;
      edgeDistance=size;
      yard=step(.1,instanceMatrix[3].y+length(instanceMatrix[1].xyz)*.5);
    `);
    shader.fragmentShader=varying+shader.fragmentShader.replace(
      "#include <color_fragment>",`#include <color_fragment>
      vec2 d=min(paving,edgeDistance-paving);
      float curb=min(d.x,d.y);
      vec2 aa=fwidth(paving)*.55+.001;
      bool path=yard>.5 && edgeDistance.x<2.;
      vec2 pitch=yard<.5 ? vec2(1.65) : path ? vec2(.38,.235):vec2(2.4,2.72);
      // Adjacent sections cut to the same ramp share one joint grid.
      vec2 slab=(${tiles} ? paving:site.xz)/pitch;
      if(path)slab.x+=mod(floor(slab.y),2.)*.5;
      vec2 gap=abs(fract(slab+.5)-.5)*pitch;
      vec2 seams=1.-smoothstep(vec2(.011)-aa,vec2(.011)+aa,gap);
      float fine=1.-smoothstep(.036,.24,max(aa.x,aa.y));
      float line=max(seams.x,seams.y);
      float n=fract(sin(dot(floor(slab),vec2(17.81,52.23)))*481.754);
      diffuseColor.rgb*=.95+n*.09-line*fine*.52;
      float border=yard<.5 ? .32 : path ? .11:.223;
      float boundary=1.-smoothstep(.011,.045,abs(curb-border));
      if(${tiles})diffuseColor.rgb*=1.+.185*(1.-smoothstep(border-.03,border+.01,curb))-.58*fine*boundary;
      else diffuseColor.rgb*=1.-.44*fine*(1.-smoothstep(.003,.012+max(aa.x,aa.y),curb));
      if(yard>.5) {
        diffuseColor.rgb*=mix(vec3(.46,.42,.39),vec3(1.),smoothstep(border-.02,border,curb));
        // Faint, feathered wheel tracks on concrete, away from the front walk.
        if(!path) diffuseColor.rgb*=1.-.105*exp(-9.*pow(abs(d.x-1.54),2.));
      }
      // Rust-coloured tactile tiles at both corners of each zebra crossing.
      if(${tiles} && yard<.5 && min(d.x,d.y)<.94 && min(d.x,d.y)>.4 && abs(max(d.x,d.y)-1.85)<1.17) {
        vec2 dotCell=fract(paving*16.)-.5;
        float bump=1.-smoothstep(.17,.29,length(dotCell));
        diffuseColor.rgb*=vec3(1.,.47,.19)*(.88+.3*bump*fine);
      }
    `);
  };
  return material;
}
