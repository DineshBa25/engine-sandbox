import * as T from "three";

export function sideGlass() {
  return new T.MeshStandardMaterial({name:"SideMirror",color:0xadbccb,roughness:.2,metalness:.54,side:T.DoubleSide});
}

// Builders draw parts in car coordinates. Rebase only the rotating pieces,
// keeping the column, stalks and dash fixed in the cabin.
export function steeringWheel(parent:T.Group,center:[number,number,number],slope:number,build:(rim:T.Group)=>void) {
  const rim=new T.Group();
  rim.name="SteeringWheel";
  rim.userData.slope=slope;
  rim.position.set(...center);
  build(rim);
  for(const child of rim.children) child.position.sub(rim.position);
  parent.add(rim);
}

export function paintwork(root:T.Group,hex:string) {
  root.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh) || mesh.material.name!=="paint") return;
    const m=mesh.material;
    m.userData.original ??= m.color.getHex();
    m.color.setHex(/^[0-9a-f]{6}$/i.test(hex) ? parseInt(hex,16) : m.userData.original);
  });
}
