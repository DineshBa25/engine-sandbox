import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {SceneShader} from "../../SceneShader";
import {model} from "../harbor/model";
import type {City} from "../scenery";
import {courts,spray} from "./visit";

const radius=2.36,ringY=2.83,turn=.38,spacing=2;
const {jetStart,landing,row,surface}=spray;

// Both pools use the same local coordinates. The second instance turns
// through 180 degrees so the outer rings cant towards the other court.
function water(city:City) {
  const plane=new T.PlaneGeometry(15.38,7.38).rotateX(-Math.PI/2);
  const uv=plane.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,-1);
  const parts:T.BufferGeometry[]=[plane];
  for(const s of [-1,1])for(const d of [-1,1]){
    // A quadratic trajectory with constant horizontal velocity. End
    // below the surface and put the splash at the same horizontal range.
    const jet=new T.QuadraticBezierCurve3(
      new T.Vector3(s*jetStart,.092,d*row),
      new T.Vector3(s*(jetStart+landing)/2,2.33,d*row),
      new T.Vector3(s*landing,-.035,d*row));
    parts.push(new T.TubeGeometry(jet,24,.038,7,false));
  }
  const material=new SceneShader({
    uniforms:{time:city.front.clock,night:city.lamps,rain:city.front.rain},
    vertexShader:`
      varying vec2 flow;
      varying vec3 eye,local;
      void main(){
        mat4 basis=modelMatrix*instanceMatrix;
        vec4 at=basis*vec4(position,1.);
        local=position;
        flow=uv;
        eye=(cameraPosition-at.xyz)*mat3(basis);
        gl_Position=projectionMatrix*viewMatrix*at;
      }`,
    fragmentShader:`
      varying vec2 flow;
      varying vec3 eye,local;
      uniform float time,night,rain;

      // Cast the reflected ray against the three actual sculpture
      // planes. The rings move in perspective with the observer without
      // rendering the city again, including in the car's mirror pass.
      vec3 bronze(vec3 ray,vec3 sky){
        float nearest=17.;
        for(int i=-1;i<=1;i++){
          float j=float(i),a=j*${turn};
          vec2 n=vec2(sin(a),cos(a));
          vec3 offset=local-vec3(j*${spacing.toFixed(1)},${ringY-surface},0.);
          float angle=dot(n,ray.xz);
          if(abs(angle)<.012)continue;
          float t=-dot(n,offset.xz)/angle;
          if(t<=0. || t>=nearest)continue;
          float edge=abs(length(offset+t*ray)-${radius});
          if(edge>.18)continue;
          vec3 tint=i==0 ? vec3(.88,.47,.085):vec3(.68,.079,.023);
          sky=mix(sky,tint*(.94-.3*night),1.-smoothstep(.085,.18,edge));
          nearest=t;
        }
        return sky;
      }

      void main(){
        vec3 col;
        if(flow.x>=0.){
          float drops=sin(flow.x*82.-time*17.+sin(flow.y*19.));
          float light=sin(flow.y*12.56+flow.x*2.3)+drops*.44;
          col=mix(vec3(.32,.76,.85),vec3(.13,.64,.74),night)*(.81+.23*light);
          col+=vec3(.48,.57,.61)*smoothstep(.4,1.3,light+flow.x*.41);
        }else{
          vec2 p=local.xz;
          vec2 edges=vec2(7.68,3.68)-abs(p);
          float lip=min(edges.x,edges.y);
          float r=length(abs(p)-vec2(${landing},${row}));
          float wave=sin(30.*r-time*10.)*exp(-1.6*r);
          float a=sin(5.*p.x+9.*p.y+time*1.64)+cos(11.*p.y-time*2.1);
          float b=cos(12.*p.x-4.*p.y-time*.94+sin(p.y*3.))+sin(17.*p.y+time*.91);
          float chop=sin(p.x*42.+time*2.+a)*sin(p.y*51.-time*3.+b);
          vec2 slope=(.009+.009*rain)*vec2(a,b)+vec2(chop*.006+wave*.05);
          vec3 dir=normalize(eye);
          vec3 ray=reflect(-dir,normalize(vec3(slope.x,1.,slope.y)));
          vec3 sky=mix(vec3(.4,.61,.8),vec3(.026,.057,.105),night)*(1.-.48*rain);
          sky=bronze(ray,sky);
          float fresnel=pow(1.-clamp(dir.y,0.,1.),3.);
          vec2 tile=abs(fract((p+1.6*slope)*4.)-.5);
          float joint=smoothstep(.46,.5,max(tile.x,tile.y));
          float nearDetail=1.-smoothstep(.012,.09,length(fwidth(p)));
          float ripple=.44*a+.26*b+chop*.36+wave*.75;
          col=mix(vec3(.018,.26,.269),vec3(.006,.069,.104),night);
          col*=.94+.16*ripple-.24*joint*nearDetail;
          col*=.61+.39*smoothstep(.0,.32,lip);
          col=mix(col,sky,.19+.52*fresnel);
          col+=vec3(.068,.71,.76)*exp(-abs(lip-.1)*2.7)*(.18+.73*night)*(.9+.25*ripple);
          float foam=clamp(exp(-5.8*r)*(1.2+chop*.77+.4*a)+.5*wave,0.,1.);
          col+=vec3(.87,.98,1.)*(foam+.31*smoothstep(1.,1.69,ripple))*(1.-.4*night);
        }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new T.InstancedMesh(mergeGeometries(parts),material,courts.length);
  mesh.name="Crown Center / reflecting pools";
  for(const [i,{x,z,side}] of courts.entries())
    mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(side===1 ? 0:Math.PI).setPosition(x,surface,z));
  city.world.add(mesh);
}

export function fountains(city:City){
  const {box,part,solids,shade}=city;
  const bronze=model(),up=new T.Vector3(0,1,0);
  const slate="#334345",limestone="#ecdfc8",rim="#c6b79d",brass="#c18c48";
  for(const {x,z,side} of courts){
    // Recess the water under the coping and leave an open centre. The
    // former solid slab protruded through the bottom of each sculpture.
    box(slate,x,.211,z,15.86,.328,7.86);
    for(const d of [-1,1]){
      box(slate,x,.458,z+3.81*d,15.88,.166,.26);
      box(slate,x+7.81*d,.458,z,.26,.166,7.36);
      box(rim,x,.59,z+3.83*d,16,.106,.34);
      box(rim,x+7.83*d,.59,z,.34,.106,7.32);
      for(let i=-8;i<8;i++){
        const u=x+i+.5;
        box(i%3 ? limestone:"#e4d5bb",u,.662,z+3.83*d,.986,.043,.362,true);
        box(i%2 ? rim:"#baab93",u,.357,z+3.947*d,.984,.29,.037,true);
      }
      for(let i=-4;i<4;i++){
        const v=z+(i+.5)*.915;
        box(limestone,x+7.83*d,.662,v,.362,.043,.898,true);
        box(i%2 ? rim:"#baab93",x+7.947*d,.357,z+(i+.5)*.981,.037,.29,.965,true);
      }
      part("light","#92e4d4",x,.517,z+3.673*d,15.3,.027,.021,true);
      for(const s of [-1,1]){
        const u=x+s*jetStart,v=z+d*row;
        part("column",slate,u,.466,v,.31,.18,.31,true);
        part("column",brass,u,.568,v,.155,.066,.155,true);
      }
    }
    solids.add(x,z,16,8,.684);
    solids.add(x,z,9,2.16,5.31,.684);
    shade.building(x,z,16,8,.684);
    shade.pool(x,z+3.6,8,true,.67);
    for(let i=-1;i<=1;i++){
      const q=new T.Quaternion().setFromAxisAngle(up,side*i*turn);
      bronze.addOwned(new T.TorusGeometry(radius,.117,10,64),i===0 ? "#ebab50":"#b73322",
        [x+i*spacing,ringY,z],q);
      part("box",slate,x+i*spacing,.503,z,1.86,.256,.56,true,q);
      part("box",brass,x+i*spacing,.625,z,1.71,.052,.475,true,q);
    }
  }
  const finish=new T.MeshStandardMaterial({vertexColors:true,metalness:.23,roughness:.38});
  finish.onBeforeCompile=shader=>{
    shader.uniforms.night=city.lamps;
    // The pool lights strike the underside of the bronze. Interpolate
    // the falloff on the rings instead of adding lights to the city.
    shader.vertexShader="varying float poolLight;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float down=max(0.,dot(normal,normalize(vec3(.19,-1.,.37))));
      float height=max(position.y-${surface},0.);
      poolLight=(.31+.91*down+.37*pow(down,8.))/(1.+.044*height*height);`);
    shader.fragmentShader="uniform float night;varying float poolLight;\n"+shader.fragmentShader.replace("#include <color_fragment>",
      "#include <color_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*night*poolLight;");
  };
  const sculpture=new T.Mesh(bronze.finish(),finish);
  sculpture.name="Crown Center / bronze rings";
  city.world.add(sculpture);
  water(city);
}
