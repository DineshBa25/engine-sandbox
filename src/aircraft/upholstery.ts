import { canvasMap, paint } from "./geometry";

type Finish = "grain" | "quilt" | "weave" | "seam";
const size = 512;

// All four materials use the same seeded noise. Grain and seam share
// the same source pixels, then the stitches go onto their own canvas.
// Keep the quilt height at full precision until the last color conversion.
function* swatches() {
  const leather = new ImageData(size, size);
  const weave = new ImageData(size, size);
  const quilt = new ImageData(size, size);
  let seed = 172;
  const grain = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Each diagonal in the diamond pattern has a single phase.
  const diagonal = Float64Array.from({length: size * 3}, (_, i) => Math.sin(Math.PI * ((i - size) * 5 / size)));
  const warp = Float64Array.from({length: size}, (_, x) => 0.31*Math.sin(192*x/size));
  for (let y = 0; y < size; y++) {
    const v = y / size, ripple = 0.45*Math.cos(257*v);
    for (let x = 0; x < size; x++) {
      const i = 4 * (y * size + x);
      const noise = 209 + 26 * (grain() - 0.5);
      const h = noise + 9 * Math.sin(2*Math.PI*(x/size*70 + ripple)) * Math.sin(2*Math.PI*(v*58 + warp[x]));
      const thread = ((x + y) % 4 < 2 ? 1 : -1) * 21 + (y % 2 ? 11 : -11);
      const diamond = Math.abs(diagonal[size + x + y] * diagonal[size + x - y]);
      let cell = h + (60 * Math.sqrt(diamond) - 27);
      if ((x % 9 - 4) ** 2 + (y % 9 - 4) ** 2 < 2.5) cell -= 53;
      gray(leather.data, i, h);
      gray(weave.data, i, noise + thread);
      gray(quilt.data, i, cell);
    }
    if ((y+1) % 32 === 0) yield;
  }
  return {leather, weave, quilt};
}

function gray(data: Uint8ClampedArray, i: number, value: number) {
  data[i] = data[i+1] = data[i+2] = value;
  data[i+3] = 255;
}

function swatch(finish: Finish, pixels: ImageData) {
  const height = canvasMap(size, size, c => {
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
  return (color: string, roughness = 0.52) => {
    const material = paint(color, 0, roughness);
    material.map = height;
    material.bumpMap = height;
    material.bumpScale = finish === "quilt" ? 0.0011 : 0.00045;
    return material;
  };
}

export type CabinFinishes = Record<"saddle" | "trim" | "inlay" | "dash" | "armrest" | "fabric" | "carpet" | "belt",
  ReturnType<typeof paint>>;

export function* buildCabinFinishes(): Generator<void, CabinFinishes> {
  const pixels = yield* swatches();
  const grain = swatch("grain", pixels.leather);
  const seam = swatch("seam", pixels.leather);
  const weave = swatch("weave", pixels.weave);
  return {
    saddle: grain("#b36b42"),
    trim: seam("#b86c44"),
    inlay: swatch("quilt", pixels.quilt)("#f4ad72", 0.56),
    dash: grain("#303944", 0.71),
    armrest: seam("#73412f"),
    fabric: weave("#d2bfaa", 0.95),
    carpet: weave("#293441", 0.97),
    belt: weave("#353840", 0.86),
  };
}
