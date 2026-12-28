import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {instances,model} from "../../harbor/model";
import {seeded} from "../../plan";
import {leaf} from "../../highlands/interiors/decor";
import {pod} from "./pod";

type Point=[number,number,number];

// Open-front diorama: from any viewing angle a ray through the glass hits
// deep water rather than the next deck. All fauna share its moving sunlight.
function water(root:T.Group,clock:T.IUniform<number>){
  const mat=new SceneShader({
    uniforms:{clock},side:T.BackSide,
    vertexShader:`
      varying vec3 p;
      void main(){
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 p;
      uniform float clock;
      void main(){
        float y=smoothstep(-3.,8.,p.y);
        float x=p.z+.426*p.y-.248*p.x;
        float t=clock*.124;
        float bands=sin(x*2.+sin(x*7.+t)+t)+.42*cos(x*9.-t);
        float rays=pow(.5+.5*cos(x*.934+.623*sin(2.7*x-t)),5.);
        float beam=(.63*rays+.237*pow(.5+.5*sin(3.3*x+bands),4.))*(.31+y);
        vec3 sea=mix(vec3(.001,.019,.061),vec3(.009,.481,.656),y);
        sea+=vec3(.117,.64,.709)*beam*(.41+.21*sin(t+x*.413));
        sea+=vec3(.044,.29,.33)*exp(-.1*abs(x+6.))*y;
        gl_FragColor=vec4(sea,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  root.add(new T.Mesh(new T.BoxGeometry(18,17,43).translate(23.82,5,0),mat));
}

function forest(root:T.Group,clock:T.IUniform<number>){
  const b=model(),rand=seeded(10746);
  for(let i=0;i<147;i++){
    const x=16.199+rand()*12,z=(rand()-.5)*30;
    const lane=Math.abs(z)<10.89 && x<25.77 && (x>16.86 || Math.abs(z)<6.2);
    const edge=lane ? 0:Math.min(1,Math.abs(z)*.119);
    const y=-1.87+edge*edge*2.218+rand()*.55;
    const r=.27+rand()*.984;
    b.add(new T.DodecahedronGeometry(1).scale(.91*r,1.2*r,1.51*r).rotateY(i),
      ["#143f5a","#123354","#0c5d6d"][i%3],[x,y-.463,z]);
    if(lane)continue;
    const h=rand()**2*6.88+1.1;
    const stem=(j:number):Point=>[x+.169*Math.sin(j*.75+i),y+h*j/12,z+.208*Math.sin(j*.53+i)];
    const kelp=["#19534e","#467852","#306e5b","#729452"][i%4];
    for(let j=0;j<12;j++){
      b.span(kelp,stem(j),stem(j+1),.023);
      leaf(b,stem(j),i+j*2.48,.218+rand()*.35,.526+rand()*.6,.097+rand()*.075,kelp);
    }
  }
  const mat=new SceneShader({uniforms:{clock},vertexColors:true,side:T.DoubleSide,
    vertexShader:`
      uniform float clock;
      varying vec3 tint;
      void main(){
        vec3 p=position;
        p.z+=.082*max(0.,p.y)*sin(clock*.836+p.z*.33+p.x*.27);
        float strip=pow(.5+.5*sin(p.x*4.+sin(9.*p.z+clock)+clock),4.);
        float lambert=.42+.524*abs(normal.y)+.531*strip;
        tint=mix(color*vec3(.372,.866,.91)*lambert,vec3(.005,.238,.342),.78*smoothstep(16.,29.,p.x));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  root.add(new T.Mesh(b.finish(),mat));
}

function plankton(root:T.Group){
  const rand=seeded(847),b=model();
  b.add(new T.SphereGeometry(.32,20,9,0,6.283,0,1.769).scale(1,.82,1),"#f788d8",[0,0,0]);
  b.add(new T.TorusGeometry(.307,.022,5,18).rotateX(Math.PI/2),"#ffdeed",[0,-.058,0]);
  for(let i=0;i<10;i++){
    const a=i*2.399,r=.054+.184*rand(),length=.38+.524*rand();
    const at=(j:number):Point=>[r*Math.cos(a)+.04*Math.sin(a+1.11*j),-j*length/8,r*Math.sin(a)+.057*Math.sin(j*.965+a)];
    for(let j=0;j<8;j++)b.span(i%2 ? "#ec65bc":"#efcff5",at(j),at(j+1),.013);
  }
  const jellies=instances(root,b.finish(),12,new T.MeshBasicMaterial({vertexColors:true,
    blending:T.AdditiveBlending,transparent:true,opacity:.67,depthWrite:false}));
  const particles=instances(root,new T.IcosahedronGeometry(1),204,
    new T.MeshBasicMaterial({color:"#97f6ff",transparent:true,opacity:.54,depthWrite:false}));
  jellies.frustumCulled=particles.frustumCulled=false;
  const bubbles=Array.from({length:particles.count},()=>[15.31+rand()*6.3,rand()*14-7,rand(),rand()]);
  const o=new T.Object3D();
  return (t:number)=>{
    for(let i=0;i<jellies.count;i++){
      const a=t*.478+i*1.988,s=.45+.378*Math.cos(i*1.145),pulse=.113*Math.sin(a*3.18);
      o.position.set(15.51+.389*Math.cos(a),1.854+.99*Math.sin(4*i)+.486*Math.sin(a)+pulse*.67,
        (i%2 ? 1:-1)*(3.238+i*.255)+.295*Math.sin(a));
      o.scale.set(s*(1+pulse),s*(1-pulse),s*(1+pulse));
      o.rotation.x=.194*Math.sin(a);
      o.updateMatrix();jellies.setMatrixAt(i,o.matrix);
    }
    bubbles.forEach(([x,z,seed,r],i)=>{
      o.position.set(x,((t*(.11+.183*r)+seed*9)%9)-2,z+.165*Math.sin(t+i));
      o.scale.setScalar(.004+.014*r);
      o.updateMatrix();particles.setMatrixAt(i,o.matrix);
    });
    particles.instanceMatrix.needsUpdate=jellies.instanceMatrix.needsUpdate=true;
  };
}

export function channel(root:T.Group,clock:T.IUniform<number>){
  water(root,clock);
  forest(root,clock);
  const life=pod(root,clock),drift=plankton(root);
  return (t:number)=>{clock.value=t;life(t);drift(t);};
}
