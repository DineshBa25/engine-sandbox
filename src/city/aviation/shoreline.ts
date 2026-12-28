import * as T from "three";

export function shoreClip(positions:number[],colors:number[]){
  const vertices=positions.length/3;
  // At cabin near-plane distances even a submerged triangle can win
  // the depth test across the bay. Clip once at the ocean's actual level
  // and share each new edge vertex with the neighbouring triangle.
  const tide=-2,links=new Map<number,number>();
  const level=(index:number)=>positions[index*3+1];
  function shore(a:number,b:number){
    const key=Math.min(a,b)*vertices + Math.max(a,b);
    const saved=links.get(key);
    if(saved!==undefined)return saved;
    const f=(tide-level(a))/(level(b)-level(a));
    const index=positions.length/3;
    for(let k=0;k<3;k++){
      const p=a*3+k,q=b*3+k;
      positions.push(k===1 ? tide:T.MathUtils.lerp(positions[p],positions[q],f));
      colors.push(T.MathUtils.lerp(colors[p],colors[q],f));
    }
    links.set(key,index);
    return index;
  }
  function triangle(faces:number[],a:number,b:number,c:number){
    if(level(a)>=tide && level(b)>=tide && level(c)>=tide){faces.push(a,b,c);return;}
    if(level(a)<tide && level(b)<tide && level(c)<tide)return;
    const polygon:number[]=[];
    let prev=c;
    for(const cur of [a,b,c]){
      if((level(prev)<tide)!==(level(cur)<tide))polygon.push(shore(prev,cur));
      if(level(cur)>=tide)polygon.push(cur);
      prev=cur;
    }
    for(let k=2;k<polygon.length;k++)faces.push(polygon[0],polygon[k-1],polygon[k]);
  }
  return triangle;
}
