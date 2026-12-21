import * as T from "three";
import { canvasMap, mesh, paint } from "./geometry";

// Knock out the opening after painting the perimeter so the rubber seal
// follows the same curve as the glass, even around the rounded corners.
export function cutWindow(ctx: CanvasRenderingContext2D, path: Path2D) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#6c7986";
  ctx.lineWidth = 0.034;
  ctx.stroke(path);
  ctx.strokeStyle = "#101925";
  ctx.lineWidth = 0.027;
  ctx.stroke(path);
  ctx.globalCompositeOperation = "destination-out";
  ctx.fill(path);
  ctx.restore();
}

export function windscreenFrame(front: boolean) {
  const frame = paint("#fafafa");
  frame.alphaTest = 0.5;
  frame.map = canvasMap(1536, 1024, (ctx) => {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 1536, 1024);
    // Draw from the lower sill to the roof on both windshields.
    const length = front ? 0.6 : 0.84;
    ctx.translate(768, front ? 1024 : 0);
    ctx.scale(1536 / 1.2, (front ? -1024 : 1024) / length);
    const base = front ? 0.454 : 0.374;
    const top = front ? 0.479 : 0.434;
    const pane = new Path2D();
    pane.moveTo(-base + 0.09, 0.052);
    pane.quadraticCurveTo(0, 0.009, base - 0.09, 0.052);
    pane.quadraticCurveTo(base, 0.063, base, 0.14);
    pane.lineTo(top, length - 0.118);
    pane.quadraticCurveTo(top, length - 0.045, top - 0.087, length - 0.044);
    pane.quadraticCurveTo(0, length - 0.027, -top + 0.087, length - 0.044);
    pane.quadraticCurveTo(-top, length - 0.045, -top, length - 0.118);
    pane.lineTo(-base, 0.14);
    pane.quadraticCurveTo(-base, 0.063, -base + 0.09, 0.052);
    pane.closePath();
    cutWindow(ctx, pane);
  });
  return frame;
}

export function addGlazing(parent: T.Group, surface: T.BufferGeometry, skin: T.MeshStandardMaterial, glass: T.Material) {
  // Preserve the cutouts on both sides, but don't print exterior paint and
  // lettering on the inside of the cabin.
  skin.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
      #include <map_fragment>
      if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.045, 0.063, 0.083);
    `);
  };
  mesh(parent, surface, skin);
  // The opaque shell writes depth everywhere except the window openings.
  // Reuse its exact surface behind it so there is no seam or protruding pane.
  mesh(parent, surface, glass);
}
