import {shoreClip} from "./shoreline";
import * as T from "three";
import {coastalTerrain} from "../../aircraft/coastalTerrain";
import {bay} from "../../aircraft/gannet";

// Local d and u increase north and east from the threshold of 09L.
// The waterfront and the foot of the ridge share a single tidal shelf.
const north=800,west=-1840,step=80,rows=60,cols=88;
const {smoothstep}=T.MathUtils;
const bell=(n:number)=>Math.exp(-n*n);

function height(d:number,u:number){
  const bend=120*Math.sin(u*.0024)+70*Math.sin(u*.0047);
  const foot=2530+bend;
  const near=bell((d-foot-360)/510)*(.6+.31*Math.cos(u*.0031));
  const far=bell((d-4060+240*Math.sin(u*.0021))/827);
  const spine=.51+.34*bell((u-1670)/670)+.27*bell((u-3690)/520);
  // Oblique gullies interrupt the crest and give it a different profile
  // from the west bridge, the wing and the two runway ends.
  const gully=u+.47*(d-3900)+bend*.45;
  const folds=66*Math.sin(.009*gully)+35*Math.sin(.018*u+.006*d)+18*Math.cos(.031*d-.013*u);
  const relief=smoothstep(d,2240,foot+400)*(296*near+far*(910*spine+folds)+.48*folds);
  const edge=81*Math.sin(.007*d)+110*Math.cos(d*.0041)+41*Math.sin(.022*d);
  const extent=smoothstep(u,-1710+edge,-1110+edge*.45)*(1-smoothstep(u,4350+edge*.45,5110+edge))*
    (1-smoothstep(d,4750+bend,5510+bend))*smoothstep(d,800,880);
  // Keep the first submerged row steep below the pier foundations.
  return d===north ? -86:-7+(7.7+Math.max(0,relief))*extent;
}

export function bayRidge(){
  const positions:number[]=[],colors:number[]=[],faces:number[]=[];
  const spruce=new T.Color("#265444"),fir=new T.Color("#406646"),stone=new T.Color("#878887");
  const ice=new T.Color("#e6edf3"),grass=new T.Color("#628554"),gravel=new T.Color("#b3a888");
  const paint=new T.Color();
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const d=north+i*step,u=west+j*step,h=height(d,u);
    const snow=h+42*Math.sin(d*.02+u*.012)+29*Math.cos(.028*u);
    const steep=Math.abs(height(d+30,u)-height(d-30,u))/60;
    paint.copy(spruce).lerp(fir,.5+.42*Math.sin(.011*u)*Math.sin(.016*d))
      .lerp(grass,1-smoothstep(h,1,38)).lerp(gravel,1-smoothstep(h,-.6,.56))
      .lerp(stone,smoothstep(h+steep*225,374,630)).lerp(ice,smoothstep(snow-steep*110,626,735));
    positions.push(-d,h,-u);
    colors.push(paint.r,paint.g,paint.b);
  }
  const beaches:number[]=[],triangle=shoreClip(positions,colors);
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const d=north+i*step,u=west+j*step;
    // Avoid coplanar turf under the road grid.
    if(d>=1040 && d<2160 && u>=-960 && u<4160)continue;
    const a=i*(cols+1)+j,b=a+cols+1;
    // Use the island material's small depth offset at the outer beaches.
    // Keep the streets, pier and building pads on the normal depth plane.
    const batch=u< -1040 || u>=4240 || d>=2240 ? beaches:faces;
    triangle(batch,a,a+1,b);
    triangle(batch,b,a+1,b+1);
  }
  const geometry=new T.BufferGeometry();
  const points=new T.Float32BufferAttribute(positions,3);
  geometry.setAttribute("position",points);
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(faces.concat(beaches));
  geometry.addGroup(0,faces.length,0);
  geometry.addGroup(faces.length,beaches.length,1);
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,[coastalTerrain(),coastalTerrain(true)]);
  mesh.name="Gannet Bay • north ridge";
  // Use the same diagonal as the index buffer even on steep slopes.
  function elevation(x:number,z:number){
    const r=(bay.x-x-north)/step,c=(bay.z-z-west)/step;
    if(r<0 || r>=rows || c<0 || c>=cols)return -Infinity;
    const i=Math.floor(r),j=Math.floor(c),y=r-i,v=c-j;
    const a=i*(cols+1)+j,b=a+cols+1;
    return y+v<=1 ? points.getY(a)*(1-y-v)+points.getY(b)*y+points.getY(a+1)*v:
      points.getY(b+1)*(v+y-1)+points.getY(b)*(1-v)+points.getY(a+1)*(1-y);
  }
  return {mesh,elevation};
}
