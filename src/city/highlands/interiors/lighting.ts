import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {upper,rooftop} from "../floors";

// Bake three floor plans into one texture. Red stores contact shadows and green
// stores fixture footprints; night and the wall switch change their intensity.
export function roomLighting() {
  type Patch=[number,number,number,number,number,boolean];
  const patches:Patch[]=[];
  const power={value:0};
  const field={value:null as T.Texture|null};
  function contact(x:number,z:number,l:number,w:number,base:number) {
    if(l>29 || w>31 || base>rooftop+.1 || base>5 && base<rooftop || base>1 && base<4) return;
    patches.push([x,z,l,w,base,false]);
  }
  function light(x:number,z:number,r:number,y=0) {
    patches.push([x,z,r*2,r*2,y,true]);
  }
  function bake() {
    field.value=canvasMap(1024,2304,c=>{
      c.fillStyle="#000";c.fillRect(0,0,1024,2304);
      c.scale(24,24);
      c.globalCompositeOperation="lighter";
      for(const [x,z,l,w,base,lit] of patches) {
        c.save();
        c.translate(0,base>=rooftop ? 64:base>4 ? 32:0);
        c.beginPath();c.rect(0,0,1024/24,32);c.clip();
        c.translate(x+5,z+16);
        if(lit) {
          const g=c.createRadialGradient(0,0,0,0,0,l/2);
          g.addColorStop(0,"#00bd00");g.addColorStop(.45,"#005500");g.addColorStop(1,"#000");
          c.fillStyle=g;c.fillRect(-l/2,-w/2,l,w);
        } else {
          c.fillStyle="#160000";
          for(let i=0;i<10;i++) {
            const d=(i/9)**2*.61-.073;
            c.fillRect(-l/2-d,-w/2-d,l+2*d,w+2*d);
          }
        }
        c.restore();
      }
    });
    // The shader samples only the two masks. Keep the canvas for context restores.
    field.value.format=T.RGFormat;
    field.value.flipY=false;
    field.value.colorSpace=T.NoColorSpace;
    patches.length=0;
  }
  return {power,field,contact,light,bake};
}

export const lightingShader=`
  float upstairs=step(4.205,villaPos.y);
  float roof=step(9.19,villaPos.y);
  float localY=villaPos.y-mix(mix(.061,${upper},upstairs),${rooftop},roof);
  vec2 atlas=(villaPos.xz+vec2(5.,16.+32.*(upstairs+roof)))*vec2(.0234375,.01041666667);
  vec2 glowMap=texture2D(interiorField,atlas).rg;
  float floorMask=(1.-smoothstep(.025,.51,abs(localY)))*villaNormal.y;
  float bounce=glowMap.g*(.48+.52*smoothstep(.3,3.45,localY));
  float roomMask=step(-4.,villaPos.x)*step(villaPos.x,35.)*step(abs(villaPos.z),15.5)*step(localY,3.88);
  float shade=1.-floorMask*glowMap.r*.91;
  diffuseColor.rgb*=mix(1.,shade*(.82+.61*bounce),roomMask);
  totalEmissiveRadiance+=roomMask*diffuseColor.rgb*vec3(1.,.69,.38)*
    (.06+.36*interiorNight+(.23+1.35*max(interiorNight,interiorPower))*bounce);
`;
