import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { cover, editions } from "./editions";
import type { Loan } from "./club";

function leaf(index:number) {
  const book=editions[index];
  return canvasMap(720,1024,c=>{
    const light=c.createLinearGradient(0,0,720,0);
    light.addColorStop(0,"#aa9070");light.addColorStop(.086,"#ffeecb");
    light.addColorStop(.22,"#fff9df");light.addColorStop(1,"#f9ebcb");
    c.fillStyle=light;c.fillRect(0,0,720,1024);
    c.fillStyle=book.ink;
    c.font="bold 31px monospace";c.fillText("ALDER STORIES   /   "+book.author,69,84,589);
    c.fillRect(67,107,589,4);
    c.font="bold 56px Georgia, serif";
    book.lines.forEach((line,i)=>c.fillText(line,69,198+i*67,593));
    c.textAlign="center";
    c.font="bold 34px monospace";c.fillText("-    "+(index+1)+"    -",360,965);
  });
}

// The same physical book travels with the walker. It stays camera-relative
// on the moving bus and never changes the scale of the actual city.
export function paperback(camera:T.PerspectiveCamera) {
  const book=new T.Group();
  book.visible=false;
  book.name="Port Alder short stories";
  camera.add(book);
  const fronts:T.MeshBasicMaterial[]=[];
  const cloth=new T.MeshBasicMaterial();
  const paper=new T.MeshBasicMaterial({color:"#ede1c5"});
  const red=new T.MeshBasicMaterial({color:"#b52d28"});
  for(const side of [-1,1]) {
    const half=new T.Group();
    half.rotation.y=-side*.155;
    function block(mat:T.Material,l:number,h:number,w:number,z:number) {
      const mesh=new T.Mesh(new T.BoxGeometry(l,h,w),mat);
      mesh.position.set(side*.355,0,z);
      half.add(mesh);
    }
    block(cloth,.729,1.047,.024,-.057);
    block(paper,.712,1.012,.052,-.022);
    const face=new T.MeshBasicMaterial({toneMapped:false});
    fronts.push(face);
    const print=new T.Mesh(new T.PlaneGeometry(.706,1.007),face);
    print.position.set(side*.355,0,.005);
    half.add(print);
    book.add(half);
  }
  const marker=new T.Mesh(new T.BoxGeometry(.038,.169,.01),red);
  marker.position.set(.07,-.506,.015);
  book.add(marker);
  const opened=new Map<number,T.Texture[]>();
  let displayed=-1;
  function update(loan:Loan,riding:boolean) {
    if(!loan.reading || !loan.borrowed) { book.visible=false; return; }
    const index=loan.returned%editions.length;
    if(displayed!==index) {
      if(!opened.has(index)) opened.set(index,[cover(index),leaf(index)]);
      const pages=opened.get(index)!;
      for(let i=0;i<2;i++) { fronts[i].map=pages[i]; fronts[i].needsUpdate=true; }
      cloth.color.set(editions[index].ink);
      displayed=index;
    }
    // Reserve the bottom quarter of the sightline for transit controls.
    const distance=.59,h=distance*Math.tan(camera.fov*Math.PI/360);
    // On a phone show the full text page rather than two tiny pages.
    const portrait=camera.aspect<.87;
    book.children[0].visible=!portrait;
    const scale=h*Math.min(riding ? 1.056:1.19,(portrait ? 2.14:1.18)*camera.aspect);
    book.scale.setScalar(scale);
    book.position.set(portrait ? -.371*scale:0,h*(riding ? .108:.059),-distance);
    book.rotation.x=-.063;
    book.visible=true;
  }
  function dispose() {
    for(const pages of opened.values()) for(const texture of pages) texture.dispose();
    book.traverse(obj=>{if(obj instanceof T.Mesh) obj.geometry.dispose();});
    for(const material of [...fronts,cloth,paper,red]) material.dispose();
    book.removeFromParent();
  }
  return {update,dispose};
}
