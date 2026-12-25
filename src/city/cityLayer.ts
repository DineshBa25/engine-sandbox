import {Group} from "three";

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
