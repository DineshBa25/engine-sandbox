export const ink="#080e18",white="#e3f6fd",green="#63f7b1",amber="#ffbc5a",rose="#ea7bec";
export type Brush=CanvasRenderingContext2D;
export function label(c:Brush,s:string,x:number,y:number,size=14,colour=white){
  c.fillStyle=colour;c.font="bold "+size+"px monospace";c.textAlign="center";c.fillText(s,x,y);
}
export function line(c:Brush,x:number,y:number,u:number,v:number,colour=white,w=2){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=colour;c.lineWidth=w;c.stroke();
}
export function dial(c:Brush,x:number,y:number,r:number,start:number,end:number,color:string,w:number){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,start,end);c.stroke();
}
