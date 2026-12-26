import {Group, type Object3D} from "three";
import type {Pose} from "./plan";
import type {cityView} from "./visibility";

/** A whole district can stay resident for re-entry without updating every
 * descendant's world transform while its parent layer is hidden. */
export class CityLayer extends Group {
  override updateMatrixWorld(force?:boolean) {
    if (!this.visible) {
      // A static parent may move only once while this layer is hidden.
      this.matrixWorldNeedsUpdate = true;
      return;
    }
    super.updateMatrixWorld(force);
  }
}

/** The other simulator's vehicle can be parked or moving in a second tab.
 * Only its drawing and matrix traversal depend on our current cameras. */
export function companionLayer(model:Object3D,view:ReturnType<typeof cityView>) {
  const group=new CityLayer().add(model);
  function checkView() {
    const {x,y,z}=group.position;
    // Enclose the whole Skyhawk, including its wingtips at any bank angle.
    group.visible=view.sees(x,y,z,10);
  }

  function place(eye:Pose,other:Pose,replaced:boolean) {
    const d2=(eye.x-other.x)**2+(eye.height-other.height)**2+(eye.z-other.z)**2;
    group.visible=!replaced && d2<1500**2;
    if(!group.visible)return;
    group.position.set(other.x,other.height,other.z);
    group.rotation.set(-other.bank,-other.heading,-other.pitch,"YZX");
    // Nearby bodies can cast a shadow into view from behind the camera.
    // All three sun shadow volumes fit within 100 city metres of the player.
    if(d2>100**2 && !view.waitForCamera(checkView))checkView();
  }
  return {group,place};
}
