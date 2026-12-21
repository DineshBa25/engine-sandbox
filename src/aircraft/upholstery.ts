import { canvasMap, paint } from "./geometry";

type Finish = "grain" | "quilt" | "weave" | "seam";
const size = 512;

// Bake the upholstery once. The same height field supplies the shallow
// leather grain, recessed stitch channels and highlights on each padded cell.
function swatch(finish: Finish) {
  const height = canvasMap(size, size, c => {
    const pixels = c.createImageData(size, size);
    let seed = 172;
    const grain = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = 4 * (y * size + x);
        const u = x / size, v = y / size;
        let h = 209 + 26 * (grain() - 0.5);
        if (finish === "weave") {
          h += ((x + y) % 4 < 2 ? 1 : -1) * 21 + (y % 2 ? 11 : -11);
        } else {
          h += 9 * Math.sin(2*Math.PI*(u*70 + 0.45*Math.cos(257*v))) *
            Math.sin(2*Math.PI*(v*58 + 0.31*Math.sin(192*u)));
          if (finish === "quilt") {
            const diamond = Math.abs(Math.sin(Math.PI * (u*5 + v*5)) * Math.sin(Math.PI * (u*5 - v*5)));
            h += 60 * Math.sqrt(diamond) - 27;
            if ((x % 9 - 4) ** 2 + (y % 9 - 4) ** 2 < 2.5) h -= 53;
          }
        }
        pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = h;
        pixels.data[i+3] = 255;
      }
    }
    c.putImageData(pixels, 0, 0);
    if (finish === "grain" || finish === "weave") return;
    const stitch = (path: Path2D) => {
      c.strokeStyle = "#724e3f";
      c.lineWidth = 5;
      c.stroke(path);
      c.setLineDash([7,5]);
      c.strokeStyle = "#fff4d7";
      c.lineWidth = 2;
      c.stroke(path);
      c.setLineDash([]);
    };
    if (finish === "quilt") {
      const diamonds = new Path2D();
      for (let j = -5; j <= 10; j++) {
        const x = j * size / 5;
        diamonds.moveTo(x, 0);
        diamonds.lineTo(x + size, size);
        diamonds.moveTo(x, 0);
        diamonds.lineTo(x - size, size);
      }
      stitch(diamonds);
    } else {
      for (const offset of [27, 37]) {
        const line = new Path2D();
        line.roundRect(offset, offset, size - offset * 2, size - offset * 2, 45);
        stitch(line);
      }
    }
  });
  height.anisotropy = 4;
  return (color: string, roughness = 0.52) => {
    const material = paint(color, 0, roughness);
    material.map = height;
    material.bumpMap = height;
    material.bumpScale = finish === "quilt" ? 0.0011 : 0.00045;
    return material;
  };
}

export type CabinFinishes = ReturnType<typeof cabinFinishes>;

export function cabinFinishes() {
  const grain = swatch("grain");
  const seam = swatch("seam");
  const weave = swatch("weave");
  return {
    saddle: grain("#b36b42"),
    trim: seam("#b86c44"),
    inlay: swatch("quilt")("#f4ad72", 0.56),
    dash: grain("#303944", 0.71),
    armrest: seam("#73412f"),
    fabric: weave("#d2bfaa", 0.95),
    carpet: weave("#293441", 0.97),
    belt: weave("#353840", 0.86),
  };
}
