import * as T from "three";
import {seeded} from "../../city/plan";
import type {WingWake} from "./wingWake";

// Two curved samples through the cold air in front of the fan. Both
// clear the spinner and the most forward point of the swept blades.
// The inner and outer limits dissolve before the neighbouring metal.
export function inletMist(root:T.Group,pylons:{mount:T.Group}[]){
  const positions=[],faces=[],slices=48;
  for(const layer of [.78,.51]){
    for(const [j,r] of [.37,.72,1.15,1.495].entries()){
      for(let i=0;i<slices;i++){
        const a=i*2*Math.PI/slices;
        const u=positions.length/3,v=i===slices-1 ? u+1-slices:u+1;
        positions.push(layer-.083*r*r,r*Math.sin(a),r*Math.cos(a));
        if(j)faces.push(u-slices,u,v,v,v-slices,u-slices);
      }
    }
  }
  const density=new T.InstancedBufferAttribute(new Float32Array(pylons.length),1);
  const g=new T.BufferGeometry().setIndex(faces).setAttribute("water",density)
    .setAttribute("position",new T.Float32BufferAttribute(positions,3));
  const data=new Uint8Array(64*64),random=seeded(4789);
  for(let i=0;i<data.length;i++)data[i]=Math.floor(256*random());
  const texture=new T.DataTexture(data,64,64,T.RedFormat);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  const m=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
  const time=new T.Uniform(0);
  m.addEventListener("dispose",()=>texture.dispose());
  m.onBeforeCompile=shader=>{
    shader.uniforms.clock=time;
    shader.uniforms.eddies={value:texture};
    const vary="varying vec3 duct; varying vec2 flow;\n";
    shader.vertexShader=vary+"attribute float water;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      duct=position;
      flow=vec2(water,float(gl_InstanceID));`);
    shader.fragmentShader=vary+"uniform float clock; uniform sampler2D eddies;\n"+shader.fragmentShader
      .replace("#include <color_fragment>",`
        #include <color_fragment>
        float r=length(duct.yz);
        float depth=smoothstep(.38,1.18,r)*(1.-smoothstep(1.31,1.495,r));
        // Incoming turbulent air crosses the stationary throat. The
        // two depths move at different rates and shear towards the lip.
        float a=duct.x+.083*r*r;
        vec2 p=duct.yz+vec2(flow.y*.93,a);
        vec2 drift=vec2(.039+a*.032,.048-a*.083)*clock;
        float large=texture2D(eddies,p*.049+drift).r;
        float small=texture2D(eddies,p*.136-drift+vec2(large*.019,0.)).r;
        float scatter=.46+.91*large+.24*small;
        diffuseColor.a*=flow.x*depth*scatter*(.188-.088*duct.y/r);`);
  };
  const mesh=new T.InstancedMesh(g,m,pylons.length);
  mesh.name="Fan inlet condensation";
  mesh.frustumCulled=false;
  root.add(mesh);
  return (wake:WingWake,elapsed:number,night:number,scan:number)=>{
    mesh.visible=wake.inletPeak>.003;
    if(!mesh.visible)return;
    time.value=elapsed;
    m.color.setRGB(.78,.89,1).multiplyScalar(1-.93*night+.25*scan);
    for(let i=0;i<pylons.length;i++){
      const {mount}=pylons[i];
      mount.updateMatrix();
      mesh.setMatrixAt(i,mount.matrix);
      density.setX(i,wake.inlets[i]);
    }
    density.needsUpdate=mesh.instanceMatrix.needsUpdate=true;
  };
}
