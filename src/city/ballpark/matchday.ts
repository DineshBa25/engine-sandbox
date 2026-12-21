import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { seeded, type Pose } from "../plan";
import { choose, kits, match, pitch, type Choice, type Match, type Lane } from "./shootout";
import { players } from "./team";

function scoreboards(root:T.Group) {
  const map=canvasMap(1024,320,()=>{});
  const c=(map.image as HTMLCanvasElement).getContext("2d")!;
  const face=new T.MeshBasicMaterial({map,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3});
  const geometry=new T.PlaneGeometry(17.86,5.78);
  for(const dir of [-1,1])for(const side of [-1,1]) {
    const screen=new T.Mesh(geometry,face);
    // One legible face for the stands, another for the plaza and skyline.
    screen.rotation.y=side*dir*Math.PI/2;
    screen.position.set(dir*(58+side*.39),8.2,0);
    root.add(screen);
  }
  let last="";
  function update(m:Match){
    const key=m.status+m.index+m.score.join(":");
    if(last===key) return;
    last=key;
    c.fillStyle="#0a1b26";
    c.fillRect(0,0,1024,320);
    c.textAlign="center";
    c.fillStyle="#ffdf85";
    c.font="bold 39px monospace";
    c.fillText("PORT ALDER   /   SHOOTOUT   /   "+(1+Math.floor(m.index/2))+" OF 5",512,53);
    ["ALDER","ROVERS"].forEach((team,i)=>{
      c.fillStyle=kits[i];
      c.fillRect(16+i*718,81,274,140);
      c.fillStyle="#ffffff";
      c.font="900 64px sans-serif";
      c.fillText(team,153+i*718,176,255);
      c.font="bold 150px monospace";
      c.fillText(String(m.score[i]),419+i*186,207);
    });
    c.fillRect(501,146,22,12);
    c.font="bold 53px sans-serif";
    c.fillStyle=m.result ? "#ffe28a":"#d5fff6";
    c.fillText(m.status.toUpperCase(),512,294);
    map.needsUpdate=true;
  }
  return {update,face};
}

function supporters(root:T.Group) {
  const rng=seeded(3826);
  const palette=["#fbead6","#9c5441","#e4a275","#5f392e"];
  const jackets=[...kits,"#ffdf94","#14354a","#f3d6c2","#295d50"];
  const mat=new T.MeshLambertMaterial();
  const frame=new T.Matrix4(),color=new T.Color();
  const geometry=new T.DodecahedronGeometry(.5);
  const arms=new T.BoxGeometry();
  const fans:T.Group[][]=[[],[]];
  // Seats are distributed over six animation phases per team. Move groups
  // instead of re-uploading thousands of spectator transforms every frame.
  for(let team=0;team<2;team++) for(let i=0;i<6;i++) {
    const block=new T.Group();
    const person=new T.InstancedMesh(geometry,mat,792);
    const scarf=new T.InstancedMesh(arms,mat,396);
    person.count=scarf.count=0;
    block.add(person,scarf);
    root.add(block);
    fans[team].push(block);
  }
  function instance(b:T.InstancedMesh,style:string,x:number,y:number,z:number,w:number,h:number,d:number) {
    b.setMatrixAt(b.count,frame.makeScale(w,h,d).setPosition(x,y,z));
    b.setColorAt(b.count++,color.set(style));
  }
  for(const s of [-1,1]) for(let i=-4;i<=4;i++) for(let j=-7;j<=7;j++) for(let r=0;r<9;r++) {
    const x=i*12.6+j*.74;
    if(rng()<.16 || (s>0 && Math.abs(x-41)<2.2 && r>=4)) continue;
    const z=s*(25.57+r*.86);
    const y=1.45+r*.7+rng()*.16;
    const team=Number(i*s>0);
    const phase=Math.floor(rng()*6);
    const [b,flag]=fans[team][phase].children as T.InstancedMesh[];
    const face=palette[Math.floor(rng()*4)];
    const shirt=rng()<.58 ? kits[team]:jackets[Math.floor(rng()*jackets.length)];
    instance(b,shirt,x,y+.37,z,.59,.85,.41);
    instance(b,face,x,y+.93,z-s*.035,.35,.4,.34);
    instance(b,rng()<.34 ? shirt:"#281d21",x,y+1.05,z,.38,.227,.39);
    if(rng()<.32) {
      instance(flag,kits[team],x,y+1.41,z,.78,.177,.056);
      for(const a of [-1,1]) instance(flag,shirt,x+a*.31,y+.969,z,.11,.867,.14);
    }
  }
  return (time:number,m:Match)=>{
    for(const [i,blocks] of fans.entries()) {
      const cheering=m.result && m.cheer===(i===0);
      blocks.forEach((block,j)=>{
        const wave=Math.sin(time*(cheering ? 10:3.3)+j);
        block.position.y=cheering ? .24*(1+wave):.053*wave;
      });
    }
  };
}

export function matchday(world:T.Group,initial:Choice[]=[]) {
  const root=new T.Group();
  root.name="Alder FC";
  root.position.set(pitch.x,0,pitch.z);
  world.add(root);
  const draw=players(root),board=scoreboards(root),crowd=supporters(root);
  let book=initial;
  let state=match(0);
  function update(eye:Pose,time:number,packet?:Choice[]) {
    if(packet && Array.isArray(packet) && packet.length<=11 &&
        packet.every(c=>Number.isInteger(c?.kick) && [-1,0,1].includes(c.lane))) book=packet;
    root.visible=Math.hypot(eye.x-pitch.x,eye.z-pitch.z,eye.height)<470;
    if(!root.visible) return;
    state=match(time,book);
    board.update(state);
    draw(time,state);
    crowd(time,state);
    return state;
  }
  function shoot(time:number,lane:Lane) {
    book=choose(book,time,lane);
    state=match(time,book);
  }
  return {update,shoot,scoreboard:board.face,get state(){return state;},get decisions(){return book;}};
}
