import * as T from "three";

type Point=[number,number];
type Lamp={x:number;y:number;color:string};
export const fleet=360,interval=8;
export const acts=["Daybreak","Wild orca","Monarch","Lotus bloom"];
export const length=interval*acts.length;
const ivory="#fff3c2",gold="#ffb33e",ice="#64f4ff",rose="#ff5f87",jade="#54ffc5",blue="#449dff";
export function formation(act:number){
  const beads:Lamp[]=[];
  function ellipse(x:number,y:number,w:number,h:number,count:number,color:string,start=0,end=2*Math.PI){
    for(let i=0;i<count;i++){
      const a=start+(end-start)*i/count;
      beads.push({x:x+w*Math.cos(a),y:y+h*Math.sin(a),color});
    }
  }
  // Sample the ink by distance, including short strokes and sharp corners.
  function pen(path:Point[],count:number,color:string){
    const line=new T.CurvePath<T.Vector2>();
    for(let i=1;i<path.length;i++)line.add(new T.LineCurve(new T.Vector2(...path[i-1]),new T.Vector2(...path[i])));
    for(let i=0;i<count;i++){
      const p=line.getPoint(i/count);
      beads.push({x:p.x,y:p.y,color});
    }
  }
  if(act===0){
    ellipse(1,5,13,13,48,gold,0,Math.PI);
    for(let j=0;j<13;j++){
      const a=Math.PI*j/12;
      pen([[1+16*Math.cos(a),5+16*Math.sin(a)],[1+(j%2 ? 20:23)*Math.cos(a),5+(j%2 ? 20:23)*Math.sin(a)]],5,ivory);
    }
    pen([[-44,-8],[-31,7],[-21,-1],[-13,9],[5,-7],[19,8],[26,2],[32,5],[44,-9]],92,ice);
    pen([[-37,.2],[-32,-1],[-30,2],[-27,1],[-23,0]],12,ivory);
    pen([[-19,1],[-15,-1],[-12,3],[-8,0],[-5,2]],12,ivory);
    pen([[13,1],[18,3],[21,0],[23,1]],11,ivory);
    for(let i=0;i<6;i++) {
      const r=32-i*4,y=-12-i*2.61;
      pen([[-r,y],[-5,y]],7,blue);
      pen([[-4,y],[4,y]],6,gold);
      pen([[5,y],[r,y]],7,blue);
    }
  }else if(act===1){
    pen([[-32,-10],[-27,4],[-18,13],[-11,16],[-15,19],[-24,22],[-17,24],[-9,23],[-1,18],
      [12,19],[24,16],[31,11],[32,8],[30,6],[21,5],[11,2],[6,-4],[-1,-7],[-4,-6],[-2,1],[-7,0],
      [-19,-6],[-27,-13]],120,ice);
    pen([[-24,-7],[-16,-4],[-11,-3],[-8,1],[-2,3],[3,1],[11,5],[21,6],[31,7]],45,ivory);
    ellipse(15,11,5.6,1.946,20,ivory);
    ellipse(23,9.5,.64,.61,5,ivory);
    for(let j=0;j<3;j++){
      const pts:Point[]=[];
      for(let i=0;i<=72;i++)pts.push([(i-36)*(1.19-j*.17),-14.5-j*4.9+1.72*Math.sin(i*.38+j)]);
      pen(pts,50,j===0 ? jade:blue);
    }
    for(let i=0;i<10;i++)for(const d of [-1,1])
      beads.push({x:-30+d*(3+.966*i),y:-11+1.883*i-.169*i*i,color:ivory});
  }else if(act===2){
    for(const d of [-1,1]){
      const wing=(pts:Point[],n:number,c:string)=>pen(pts.map(([x,y])=>[d*x,y]),n,c);
      wing([[2,2],[8,12],[19,21],[30,24],[37,23],[36,16],[30,5],[24,0],[29,-5],[27,-13],
        [19,-19],[15,-25],[14,-19],[8,-17],[1,-5]],72,ice);
      wing([[4,3],[12,10],[29,19],[31,17],[23,6],[4,1]],36,blue);
      wing([[4,-3],[17,-2],[23,-7],[19,-13],[11,-12],[4,-5]],27,rose);
      wing([[2,6],[3,12],[9,17]],9,ivory);
      ellipse(15*d,-7,3.16,2.59,11,gold);
      ellipse(19*d,10,3.52,2.469,12,ivory);
      wing([[0,8],[1.79,1],[0,-12]],13,gold);
    }
  }else{
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      const pts:Point[]=[];
      for(let j=0;j<=34;j++){
        const t=j*Math.PI/34;
        const r=9+Math.sin(t)*(i%2 ? 14:19);
        const s=Math.sin(2*t)*3.884;
        pts.push([r*Math.sin(a)+s*Math.cos(a),r*Math.cos(a)-s*Math.sin(a)]);
      }
      pen(pts,26,i%2 ? rose:gold);
    }
    ellipse(0,0,7,7,32,ivory);
    for(let j=0;j<68;j++){
      const a=j*Math.PI/17;
      const r=32+Math.sin(a*3)*2;
      beads.push({x:r*Math.sin(a),y:r*Math.cos(a),color:j%2 ? ice:jade});
    }
  }
  return beads;
}
