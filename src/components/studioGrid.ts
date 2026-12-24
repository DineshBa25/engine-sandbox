import * as T from "three";

// A common ground reference for both orbit cameras. Scale the texture with the model.
export function studioGrid(size: number, center: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2048;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(1024, 1024);
  ctx.strokeStyle = "#afbfd8";
  ctx.lineWidth = 1.25;
  ctx.globalAlpha = 0.19;
  for (let n = -16; n <= 16; n++) {
    ctx.beginPath();
    ctx.moveTo(n * 64, -1024);
    ctx.lineTo(n * 64, 1024);
    ctx.moveTo(-1024, n * 64);
    ctx.lineTo(1024, n * 64);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.58;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 384, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 180; i++) {
    ctx.rotate(Math.PI / 90);
    ctx.fillStyle = i % 15 ? "#bdcce4" : "#ff7952";
    if (i % 15) ctx.fillRect(390, -1, i % 5 ? 6 : 13, 2);
    else ctx.fillRect(390, -3, 21, 6);
  }
  ctx.globalCompositeOperation = "destination-in";
  ctx.globalAlpha = 1;
  const mask = ctx.createRadialGradient(0, 0, 190, 0, 0, 890);
  mask.addColorStop(0, "#000");
  mask.addColorStop(1, "#0000");
  ctx.fillStyle = mask;
  ctx.fillRect(-1024, -1024, 2048, 2048);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const lines = new T.Mesh(new T.PlaneGeometry(size, size),
    new T.MeshBasicMaterial({ map, transparent: true, opacity: .72, depthWrite: false }));
  lines.rotation.x = -Math.PI / 2;
  lines.position.x = center;
  lines.renderOrder = -1;
  return lines;
}
