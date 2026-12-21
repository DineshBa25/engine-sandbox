import type { Point } from "../plan";
import { stops } from "../bus/line";

export const books={x:-451,z:-436};
export const store={half:10.35,back:-10.56,front:.27,door:1.29,floor:.15,ceiling:3.65};
export const local=(u:number,v:number)=>({x:books.x+u,z:books.z+v});
export const desk=local(0,-4.84);
export const entrance=local(0,store.front);
// Park south of the work zone outside the shop, clear of the patrol,
// taxi ranks, bus pull-in and live traffic lane.
export const shopParking={name:"Central Books",...local(14,9.6),heading:0};
export const library=stops.find(s=>s.name==="Library Street")!;
export const cart=library.point(7.5,15);
export const reader=library.point(8.74,13.98);
export const returnParking={name:"Library Street",...library.point(24,6.4),heading:library.heading+Math.PI};

export function isBooks(p:Point) {
  return p.x===books.x && p.z===books.z;
}
export function insideBooks(p:Point) {
  return Math.abs(p.x-books.x)<store.half && p.z<books.z+store.front && p.z>books.z+store.back;
}

export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
export function byShop(driver:Point,blocked:(x:number,z:number,y:number,r:number)=>boolean) {
  if(distance(driver,shopParking)>2) return;
  return [5.2,4.4,3.6,2.8].map(v=>local(0,v)).find(p=>!blocked(p.x,p.z,0,.41));
}
export function entryAim(p:Point) {
  if(Math.abs(p.x-books.x)<11 && p.z>books.z && p.z<books.z+9) return entrance;
  if(distance(p,cart)<23 && p.x< -1008 && p.x> -1017) return reader;
}
