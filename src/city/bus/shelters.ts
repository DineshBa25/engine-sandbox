import { buildNow } from "../entry";
import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import type { City } from "../scenery";
import { shopGlass } from "../weather/shopGlass";
import { stops } from "./line";

const dark="#153245",mint="#36dbbc",gold="#ffbd45";
export const shelters=buildNow(buildShelters);

export function* buildShelters(city:City) {
  const glass=shopGlass(new T.MeshPhysicalMaterial({color:"#a1c6dc",transparent:true,
    opacity:.24,depthWrite:false,roughness:.18,side:T.DoubleSide}),city.front);
  for(const [i,stop] of stops.entries()) {
    const {point,lane,heading}=stop;
    const sign=canvasMap(1024,128,c=>{
      c.fillStyle=dark; c.fillRect(0,0,1024,128);
      c.fillStyle=gold; c.fillRect(8,8,112,112);
      c.font="900 98px sans-serif";c.fillStyle=dark;c.fillText("7",35,99);
      c.fillStyle="#ffffff";c.font="bold 76px sans-serif";c.fillText(stop.name,144,93,608);
      c.fillStyle=mint;c.font="bold 36px monospace";c.fillText("MARKET",813,56);c.fillText("LOOP",813,99);
    });
    const guide=canvasMap(384,640,c=>{
      c.fillStyle="#eff6e8";c.fillRect(0,0,384,640);
      c.fillStyle=dark;c.fillRect(0,0,384,111);
      c.fillStyle=gold;c.font="900 48px sans-serif";c.fillText("7",27,71);
      c.fillStyle="#fff";c.font="bold 40px sans-serif";c.fillText("Market Loop",78,71);
      c.fillStyle="#057577";c.fillRect(42,168,10,381);
      for(let n=0;n<=stops.length;n++){
        const y=167+76*n;
        c.fillStyle=n ? dark:"#b23e23";
        c.beginPath();c.arc(47,y,14,0,Math.PI*2);c.fill();
        c.font="bold 29px sans-serif";c.fillText(stops[(n+i)%stops.length].name,84,y+11,291);
      }
      c.fillStyle=dark;c.font="bold 21px monospace";c.fillText("ALDER TRANSIT / FREE FARE",24,612);
    });
    function slab(color:string,u:number,y:number,v:number,l:number,h:number,w:number,light=false) {
      const {x,z}=point(u,v);
      city.part(light ? "light":"box",color,x,y,z,lane.dx ? l:w,h,lane.dx ? w:l,true);
    }
    function solid(u:number,v:number,l:number,w:number,top:number,base=0) {
      const {x,z}=point(u,v);
      city.solids.add(x,z,lane.dx ? l:w,lane.dx ? w:l,top,base);
    }
    function label(map:T.CanvasTexture,u:number,y:number,v:number,w:number,h:number) {
      const {x,z}=point(u,v);
      const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
      mesh.position.set(x,y,z);
      mesh.rotation.y=Math.PI-heading;
      city.world.add(mesh);
    }
    const back=point(0,12.883);
    const wall=new T.Mesh(new T.PlaneGeometry(5.02,2.148),glass);
    wall.position.set(back.x,1.349,back.z);
    wall.rotation.y=-heading;
    city.world.add(wall);
    slab("#889ca4",0,.082,11.99,5.42,.166,1.96);
    slab(dark,0,2.737,11.973,5.52,.192,2.23);
    slab(mint,0,2.85,11.973,5.57,.049,2.28);
    slab(dark,0,2.51,10.856,5.52,.318,.143);
    slab("#fff2ce",0,2.632,12.02,4.711,.03,.096,true);
    solid(0,11.92,5.54,2.37,2.88,2.34);
    label(sign,0,2.594,10.77,4.04,.505);
    for(const u of [-2.53,-.79,2.53]) slab(dark,u,1.446,12.893,.124,2.56,.136);
    slab(dark,0,.286,12.89,5.15,.145,.134);
    solid(0,12.89,5.2,.16,2.682);
    for(const y of [.97,1.27]) slab(mint,0,y,12.875,5.05,.033,.04);
    slab(dark,-1.646,1.527,12.803,1.067,1.763,.092);
    label(guide,-1.646,1.527,12.747,1.008,1.68);
    for(let j=0;j<5;j++) slab("#ac623a",.821,.59,11.888+.122*j,2.769,.088,.101);
    for(const u of [-.274,.797,1.874]) slab(dark,u,.38,12.094,.098,.426,.427);
    solid(.821,12.096,2.77,.647,.658);
    slab(gold,0,.133,8.21,9.22,.024,.267);
    for(const u of [-4.86,4.86]) slab(gold,u,.013,6.94,.102,.014,1.899);
    city.shade.pool(back.x,back.z,5.6,true);
    city.shade.building(back.x,back.z,lane.dx ? 5.4:2.26,lane.dx ? 2.26:5.4,2.84);
    yield;
  }
}
