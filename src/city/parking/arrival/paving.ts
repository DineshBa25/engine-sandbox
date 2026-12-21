import * as T from "three";

export const crossing=9.426;

// Five ceiling bays mirrored in the basalt. Project their highlights onto
// the drive instead of rendering six more reflection cameras downtown.
export function driveway(index:number,depth:number) {
  const mat=new T.MeshStandardMaterial({color:"#41403d",roughness:.57});
  const lamp=new T.Color(["#ffdf94","#88e7d9","#ff9959","#b2e3ff"][index]);
  const height=index===2 ? 4.3:4.48;
  mat.customProgramCacheKey=()=>"hotelDrive";
  mat.onBeforeCompile=shader=>{
    shader.uniforms.arrivalTone={value:lamp};
    shader.uniforms.courtHeight={value:height};
    shader.vertexShader="varying vec2 courtPoint; varying vec3 courtEye;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      courtPoint=position.xz-vec2(15.,0.);
      courtEye=(cameraPosition-(modelMatrix*vec4(position,1.)).xyz)*mat3(modelMatrix);`);
    shader.fragmentShader=`
      varying vec2 courtPoint;
      varying vec3 courtEye;
      uniform vec3 arrivalTone;
      uniform float courtHeight;
      float courtLine(float x,float w){
        float edge=max(.002,fwidth(x));
        return 1.-smoothstep(w-edge,w+edge,abs(x));
      }
      vec2 bay(vec2 p) {
        return vec2(p.x,p.y-3.35-clamp(floor((p.y-.56)/5.58),0.,4.)*5.58);
      }
    `+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec2 p=courtPoint;
      vec2 g=p/vec2(.895,.93);
      g.x+=.5*mod(floor(g.y),2.);
      float speck=fract(sin(dot(floor(p*116.),vec2(17.362,9.26)))*730.58);
      float value=fract(sin(dot(floor(g),vec2(2.861,6.94)))*916.37);
      vec2 q=(.5-abs(fract(g)-.5))/max(vec2(.002),fwidth(p/vec2(.895,.93)));
      float joint=min(abs(q.x),abs(q.y));
      vec3 basalt=vec3(.071,.077,.083)*(.65+.39*value+.18*speck);
      float x=abs(p.x);
      float stripe=courtLine(p.y-${crossing},.804)*courtLine(x,3.03)*courtLine(abs(mod(p.x+.4475,.895)-.4475),.236);
      float brass=courtLine(x-3.475,.048)+courtLine(x-3.577,.012);
      basalt=mix(basalt,arrivalTone*.67,brass);
      basalt=mix(basalt,vec3(.707,.616,.48),stripe);
      basalt*=1.-.256*(1.-smoothstep(0.,.76,joint));
      vec2 cell=bay(p);
      float wash=exp(-dot(cell,cell)*.203);
      float edge=exp(-1.69*abs(x-4.25));
      float post=1.-smoothstep(.29,1.58,abs(abs(cell.y)-2.79));
      float ao=1.-.85*edge*post;
      vec3 eye=normalize(courtEye);
      vec2 reflected=p-courtHeight*eye.xz/max(.049,eye.y);
      vec2 high=bay(reflected);
      float angle=.2+.8*pow(1.-clamp(eye.y,0.,1.),2.);
      float rim=exp(-2.6*abs(length(high)-.89))+.386*exp(-dot(high,high));
      float side=exp(-2.1*abs(abs(reflected.x)-4.31));
      float marking=courtLine(x-3.275,.047)*courtLine(abs(mod(p.y,.93)-.465),.226);
      float flare=(.42*rim+.232*side)*angle*(.75+.24*speck);
      diffuseColor.rgb=basalt*ao;
      totalEmissiveRadiance+=arrivalTone*ao*(basalt*(.571+.67*wash+.532*edge)+flare+marking*.64);
    `);
  };
  const geo=new T.PlaneGeometry(8.576,depth).rotateX(-Math.PI/2).translate(15,.151,depth*.5);
  const road=new T.Mesh(geo,mat);
  road.receiveShadow=true;
  road.name="Basalt drive";
  return road;
}
