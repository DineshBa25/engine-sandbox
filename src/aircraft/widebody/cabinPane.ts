import * as T from "three";
import {SceneShader} from "../../SceneShader";
import {seeded} from "../../city/plan";
import type {V} from "../jet/shape";
import type {PaneWater} from "./windshield";

// One pair of channels for stationary beads, another for the larger
// drops that run together. Each stores highlight and extinction. Pack
// the optical profile once so subpixel beads can use ordinary mipmaps.
function beads(){
  const size=512,random=seeded(9711),pixels=new Uint8Array(size*size*4);
  for(let i=0;i<3300;i++){
    const moving=i<195,channel=moving ? 2:0;
    const radius=moving ? 1.35+random()**2*2.55:.48+random()**3*2.07;
    const cx=random()*size,cy=random()*size;
    const length=moving ? random()**2*49:0;
    const sway=random()-.5;
    for(let j=Math.floor(-radius);j<=radius+length+1;j++){
      const y=Math.floor(cy)+j,v=(y-cy)/radius,tail=Math.max(0,v);
      const x0=cx+sway*Math.sin(j*.23)*Math.min(2,tail);
      for(let x=Math.floor(x0-radius);x<=x0+radius;x++){
        const u=(x-x0)/radius;
        const r=Math.sqrt(u*u+v*v);
        const film=length ? Math.max(0,1-j/length)*Math.max(0,1-Math.abs(u)*2)*Math.min(1,tail):0;
        const edge=Math.min(1,Math.max(0,(1-r)*3.8));
        if(!film && !edge)continue;
        const glint=Math.max(0,1-4.9*((u+.27)**2+(v-.46)**2));
        const light=edge*(.73*glint+.48*Math.max(0,-v))+.115*film;
        const k=4*(((y+size)%size)*size+(x+size)%size)+channel;
        pixels[k]=Math.max(pixels[k],Math.round(255*light));
        pixels[k+1]=Math.max(pixels[k+1],Math.round(255*(.75*edge+.22*film)));
      }
    }
  }
  const map=new T.DataTexture(pixels,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

// Cabin coordinates are metres aft and up from the centre of each
// opening. Keep the water, seal and vent on the window as the eye moves.
export function cabinPanes(){
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  function add(ring:V[],centre:V){
    const base=positions.length/3;
    positions.push(...centre);
    uv.push(0,0);
    for(const [i,p] of ring.entries()){
      positions.push(...p);
      uv.push(p[2]-centre[2],p[1]-centre[1]);
      if(i)indices.push(base,base+i,base+i+1);
    }
  }
  function finish(parent:T.Object3D,upper:boolean){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    const water=new T.Vector4(),night={value:0};
    const drops={value:null as T.DataTexture|null};
    const material=new SceneShader({
      uniforms:{water:{value:water},night,drops,tilt:{value:upper ? .44:0}},
      side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,
      vertexShader:`
        varying vec2 pane;
        varying vec3 ray;
        varying vec2 offset;
        void main(){
          pane=uv;
          ray=position-cameraPosition;
          float side=sign(position.x);
          ray.x*=side;
          offset=vec2((position.z-uv.x)*.81,side*.287);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 pane;
        varying vec3 ray;
        varying vec2 offset;
        uniform float night,tilt;
        uniform vec4 water;
        uniform sampler2D drops;
        float edgeDistance(vec2 p){
          vec2 d=abs(p)-vec2(.022,.087);
          return .134-length(max(d,vec2(0.)));
        }
        void main(){
          vec3 normal=normalize(vec3(1.,tilt+.23*pane.y,0.));
          float incidence=abs(dot(normal,normalize(ray)));
          vec2 slope=ray.zy/max(.08,ray.x);
          // A faint offset reflection of the inner lip behind the seal.
          float rim=edgeDistance(pane-.016*slope);
          float second=1.-smoothstep(.001,.0045,abs(rim-.002));
          float edge=1.-smoothstep(.001,.024,edgeDistance(pane));
          float grazing=pow(1.-incidence,4.);
          float opacity=.019+.21*grazing+.095*second+.12*edge;
          vec3 tint=mix(vec3(.26,.47,.59),vec3(.12,.19,.27),night);
          vec3 light=tint*opacity;
          // Small vent in the inner pane, seen through the lining.
          float vent=length(pane-.017*slope-vec2(0.,-.176));
          float hole=1.-smoothstep(.0012,.0019,vent);
          light+=vec3(.25)*hole*smoothstep(.00073,.0013,vent);
          opacity+=.76*hole;
          if(water.x>0.) {
            vec2 q=pane*2.+offset;
            vec2 fixedDrops=texture2D(drops,q).rg;
            vec2 drift=vec2(water.y,-water.z);
            // Trade falling beads for faster horizontal trails. Both
            // wrap at whole repeats in their own fixed pane axes.
            vec2 falling=texture2D(drops,q-drift).ba;
            vec2 sliding=texture2D(drops,(q-drift).yx*vec2(1.,-1.)).ba;
            vec2 fine=texture2D(drops,(q*1.63-2.*drift).yx*vec2(1.,-1.)).ba;
            vec2 film=water.x*((.89-.42*water.w)*fixedDrops+
              mix(falling,sliding+.57*fine,smoothstep(.04,.51,water.w)));
            float a=min(.85,film.y);
            light=light*(1.-a)+mix(vec3(.82,.93,1.),vec3(.34,.45,.57),night)*film.x;
            opacity=mix(opacity,1.,a);
          }
          gl_FragColor=vec4(light/opacity,opacity);
          #include <colorspace_fragment>
        }`
    });
    material.forceSinglePass=true;
    material.addEventListener("dispose",()=>drops.value?.dispose());
    const mesh=new T.Mesh(geometry,material);
    mesh.name="Passenger window glazing";
    parent.add(mesh);
    return (wet:PaneWater,dark:number)=>{
      if(wet.film)drops.value??=beads();
      night.value=dark;
      water.set(wet.film,wet.aft,wet.down,wet.flow);
    };
  }
  return {add,finish};
}
