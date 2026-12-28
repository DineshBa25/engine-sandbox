import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {model} from "../../harbor/model";
import {steamPlume} from "../../steam";
import {ring,turn,soft,type Builder} from "../../highlands/interiors/decor";
import {grill,plate,seats} from "./plan";
import {flip,serve,slide,raise,flare,ramp,type Service,menu} from "./service";

const umber="#593021",rice="#fff2c9",gold="#ffc443",herb="#6cb037";

function ingredients(b:Builder,i:number){
  if(i===0){
    soft(b,"#b7502c",[0,.036,0],.132,.064,.193,.021);
    soft(b,"#ff8355",[0,.054,0],.135,.05,.192,.022);
    for(let k=-3;k<=3;k++){
      for(const d of [-1,1])b.span("#ffd19c",[0,.079,.022*k],[d*.053,.076,.023*k-.021],.005);
    }
    b.add(new T.CylinderGeometry(.045,.046,.015,18),gold,[.045,.084,.047]);
    ring(b,rice,[.045,.093,.047],.04,.003);
    for(let j=0;j<8;j++)b.span(rice,[.045,.093,.047],[.045+.034*Math.cos(j*.785),.093,.047+.034*Math.sin(j*.785)],.0017);
  }else if(i===1){
    for(let k=-2;k<=2;k++){
      soft(b,umber,[k*.037,.037,0],.043,.064,.163,.012,0,.039,-.36);
      soft(b,"#ba5142",[k*.037-.011,.034,.002],.021,.056,.144,.01,0,.039,-.36);
      for(let j=-2;j<=2;j++)b.box("#2b180e",[k*.037+.011,.071,j*.026],.031,.004,.007);
    }
  }else{
    for(let k=-1;k<=1;k++){
      const x=k*.07;
      turn(b,"#e3b779",[x,0,.012],[[.031,.003],[.034,.046],[.017,.052],[0,.052]]);
      b.add(new T.SphereGeometry(.043,10,6).scale(1,.56,1),"#98552b",[x,.052,.012]);
      for(const d of [-1,1])b.span(rice,[x-.021,.074,.012+d*.016],[x+.021,.074,.012-d*.016],.005);
    }
  }
  for(let d=0;d<3;d++){
    const z=-.117-.013*d;
    b.span(d===1 ? "#c34422":herb,[-.079,.017,z],[.071,.023,z+.021],.017);
    b.add(new T.SphereGeometry(.013,6,5).scale(1.3,1,1),herb,[.069,.024,z+.021]);
    for(let j=0;j<3;j++)ring(b,herb,[-.03+.013*d,.081,-.033+j*.016],.007,.0031);
    b.add(new T.SphereGeometry(.024,8,6),d===1 ? gold:"#c32123",[.048*d-.067,.026,.128]);
  }
}

function fire(root:T.Group,z:number){
  const mist=steamPlume(.74);
  mist.position.set(grill,1,z);
  const clock={value:0};
  const flame=new T.Mesh(new T.PlaneGeometry(.642,.792),new SceneShader({
    uniforms:{clock},transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform float clock;
      void main(){
        float y=v.y,t=clock*10.-y*8.;
        float x=v.x-.5+.118*y*sin(t*1.9)+.063*cos(t+y*4.);
        float f=1.-2.43*abs(x)-y+.139*sin(t+x*23.)+.155*sin(2.*t+x*42.);
        float a=smoothstep(.05,.28,f)*(1.-smoothstep(.6,1.,y));
        vec3 col=mix(vec3(1.,.158,.008),vec3(1.,.916,.431),smoothstep(.049,.878,f));
        gl_FragColor=vec4(col,a*.93);
        #include <colorspace_fragment>
      }`
  }));
  flame.rotation.y=-Math.PI/2;
  root.add(mist,flame);
  return (t:number,elapsed:number,pass:number)=>{
    const heat=ramp(elapsed*2)*ramp(serve-elapsed);
    mist.visible=heat>0 || pass>0;
    mist.position.x=grill+(plate-grill)*pass;
    mist.material.uniforms.seconds.value=t;
    mist.material.uniforms.heat.value=heat+.39*pass;
    clock.value=t;
    const intensity=flare(elapsed);
    flame.visible=intensity>.013;
    flame.position.set(grill-.064,1.004+.396*intensity,z);
    flame.scale.set(.64+.36*heat,intensity,1);
    return intensity;
  };
}

export function kitchens(root:T.Group){
  const dishes=menu.map((item,i)=>{
    const b=model();
    ingredients(b,i);
    return {name:item.name,geometry:b.finish()};
  });
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>",
      "#include <color_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.88,.64,.39);");
  };
  const stations=seats.map((z,i)=>{
    const heat=fire(root,z);
    const food=dishes.map(d=>{
      const mesh=new T.Mesh(d.geometry,material);
      mesh.name="Ember / "+d.name+" / "+i;
      root.add(mesh);
      return mesh;
    });
    return (t:number,{elapsed,course}:Service)=>{
      const pass=slide(elapsed);
      const toss=ramp((elapsed-flip+.25)/.555);
      for(let j=0;j<food.length;j++)food[j].visible=elapsed>=0 && j===course;
      const item=food[course];
      item.position.set(grill+(plate-grill)*pass,.999+Math.sin(toss*Math.PI)*.433+
        raise(elapsed)+ramp(.365-elapsed)*.482,z);
      item.scale.setScalar(ramp(elapsed*4));
      item.rotation.z=2*Math.PI*toss;
      return heat(t,elapsed,pass);
    };
  });
  return (t:number,orders:Service[],flames:T.IUniform<number>[])=>{
    stations.forEach((draw,i)=>flames[i].value=draw(t,orders[i]));
  };
}
