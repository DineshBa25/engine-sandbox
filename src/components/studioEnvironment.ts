import {PMREMGenerator, type Scene, type WebGLRenderer} from "three";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";

/** Prefiltered reflections live only on the GPU. Recreate them after Three restores its state. */
export function studioEnvironment(scene:Scene, renderer:WebGLRenderer) {
  function generate() {
    const room = new RoomEnvironment();
    const pmrem = new PMREMGenerator(renderer);
    try {
      const target = pmrem.fromScene(room);
      scene.environment = target.texture;
      return target;
    } finally {
      room.dispose();
      pmrem.dispose();
    }
  }
  let environment = generate();
  function restore() {
    environment.dispose();
    environment = generate();
  }
  renderer.domElement.addEventListener("webglcontextrestored",restore);
  return {
    dispose() {
      renderer.domElement.removeEventListener("webglcontextrestored",restore);
      if (scene.environment === environment.texture) scene.environment = null;
      environment.dispose();
    },
  };
}
