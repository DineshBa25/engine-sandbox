import { MathUtils } from "three";
import { degrees, feet, type Flight } from "./flight";

export function drawPanel(c: CanvasRenderingContext2D, s: Flight) {
  const finish = c.createLinearGradient(0, 0, 0, 540);
  finish.addColorStop(0, "#282e35");
  finish.addColorStop(0.4, "#424952");
  finish.addColorStop(1, "#222830");
  c.fillStyle = finish;
  c.fillRect(0, 0, 1600, 540);
  c.lineWidth = 3;
  c.textAlign = "center";
  const text = (x: number, y: number, label: string, size: number, color = "#e6edf6") => {
    c.fillStyle = color;
    c.font = "bold " + size + "px monospace";
    c.fillText(label, x, y);
  };
  const line = (x: number, y: number, w: number, h: number, color = "#eef5ff") => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const circle = (x: number, y: number, r: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  function bezel(x: number, y: number) {
    c.save();
    c.translate(x, y);
    line(-110, -110, 220, 220, "#171c22");
    circle(0, 0, 112, "#08090b");
    circle(0, 0, 106, "#545b65");
    circle(0, 0, 103, "#0f1317");
    for (let i = 0; i < 4; i++) {
      circle(91, 91, 5, "#555c63");
      line(87, 90, 8, 2, "#0d1015");
      c.rotate(Math.PI / 2);
    }
  }
  function dial(x: number, y: number, name: string, value: number, step: number, zero = -135, scale = 1) {
    bezel(x, y);
    const arc = (a: number, b: number, color: string, radius = 97) => {
      c.beginPath();
      c.arc(0, 0, radius, (zero - 90 + a / step * 33.75) / degrees, (zero - 90 + b / step * 33.75) / degrees);
      c.strokeStyle = color;
      c.lineWidth = 6;
      c.stroke();
    };
    if (name === "KNOTS") {
      arc(48,129,"#48c095");
      arc(129,160,"#ffcf4d");
      arc(40,85,"#fff",89);
    }
    if (name === "RPM x100") {
      arc(2100,2700,"#48c095");
      arc(2700,2790,"#ff4949");
    }
    if (name === "FUEL") arc(0,5,"#ff4949");
    for (let i = 0; i <= 40; i++) {
      c.save();
      const a = (-135 + i * 6.75) / degrees;
      c.rotate(a);
      line(-1.5, -98, 3, i % 5 === 0 ? 14 : 6);
      if (i % 5 === 0) {
        c.translate(0, -71);
        c.rotate(-a);
        const mark = Math.round((i * 6.75 - 135 - zero) / 33.75) * step;
        text(0, 6, String(mark / scale), 17);
      }
      c.restore();
    }
    text(0, -28, name, 14, "#c7d6de");
    line(-40, 39, 80, 26, "#030508");
    text(0, 58, String(Math.round(value)), 21, "#a7ffd2");
    c.rotate(MathUtils.clamp(zero + value / step * 33.75, -135, 135) / degrees);
    c.fillStyle = "#ffe1a4";
    c.fill(new Path2D("M0 -94L4 -60L5 21H-5L-4 -60Z"));
    circle(0, 0, 10, "#adbaca");
    c.restore();
  }
  dial(143, 135, "KNOTS", s.ias, 20);
  bezel(385, 135);
  c.beginPath();
  c.arc(0, 0, 95, 0, Math.PI * 2);
  c.clip();
  c.save();
  c.rotate(-s.bank);
  c.translate(0, s.pitch * degrees * 2.7);
  line(-150, -240, 300, 240, "#346eac");
  line(-150, 0, 300, 240, "#995d32");
  line(-120, -2, 240, 4);
  for (let i = -4; i <= 4; i++) {
    line(-22, i * 27, 44, 3);
    line(-11, i * 27 + 13, 22, 2);
    if (i) text(40, i * 27 + 6, String(Math.abs(i*10)), 14);
  }
  c.restore();
  for (const tick of [-60,-45,-30,-20,-10,10,20,30,45,60]) {
    c.save();
    c.rotate(tick / degrees);
    line(-2, -95, 4, tick % 30 ? 9 : 16);
    c.restore();
  }
  c.fillStyle = "#ffce52";
  c.fill(new Path2D("M0 -94L8 -78H-8Z"));
  line(-80, -4, 55, 8, "#ffce52");
  line(25, -4, 55, 8, "#ffce52");
  circle(0, 0, 5, "#ffce52");
  c.restore();
  dial(627, 135, "FT x1000", s.height * feet, 1000, -135, 1000);
  dial(143, 380, "BANK", s.bank * degrees, 15, 0);
  bezel(385, 380);
  c.rotate(-s.heading);
  for (let i = 0; i < 36; i++) {
    line(-1.5, -100, 3, 11);
    if (!(i % 3)) text(0, -62, ["N", "E", "S", "W"][i / 9] || String(i), 22);
    c.rotate(Math.PI / 18);
  }
  c.rotate(s.heading);
  line(-4, -101, 8, 24, "#ffa433");
  line(-4, -38, 8, 76);
  line(-40, -10, 80, 7);
  line(-17, 28, 34, 6);
  c.restore();
  dial(627, 380, "VSI x100", s.climb * feet * 60, 500, 0, 100);
  dial(1230, 137, "RPM x100", s.rpm, 400, -135, 100);
  dial(1460, 137, "FUEL", s.fuel, 7);
  line(760, 22, 343, 474, "#06090d");
  for (const [i, name] of ["COM 1", "NAV 1", "XPDR"].entries()) {
    const y = 49 + 147 * i;
    line(770, y - 12, 323, 124, "#21282e");
    line(814, y, 235, 92, "#0a1317");
    text(879, y + 25, name, 17);
    text(992, y + 25, i === 2 ? "ALT" : "STBY", 16, "#88a1b5");
    text(876, y + 58, ["118.300", "110.500", "1200"][i], 24, "#81e4cb");
    text(991, y + 58, ["121.900", "114.100", "VFR"][i], 22, "#fcbe63");
    for (const [j,label] of ["VOL","ID","MEM","XFR"].entries()) {
      line(824+j*56, y+75, 47, 24, "#070d11");
      text(848+j*56, y+93, label, 15, "#cad4dc");
    }
    for (const x of [793,1070]) circle(x, y + 55, 18, "#050709");
  }
  line(1122, 273, 447, 225, "#0c1118");
  text(1345, 307, "SKYHAWK   /   N172ES", 23);
  for (const [i, [name, val, full, unit]] of ([
    ["FLOW", s.flow, 14, "GPH"], ["FLAPS", s.flapAngle, 30, "DEG"], ["POWER", s.power, 180, "HP"],
  ] as const).entries()) {
    const y = 346 + i * 40;
    text(1180, y, name, 20, "#a5afbc");
    line(1230, y-12, 185, 12, "#2f3844");
    line(1230, y-12, 185 * val / full, 12, "#60bea9");
    text(1490, y, val.toFixed(i === 0 ? 1 : 0) + " " + unit, 20);
  }
  for (const [i, [label, on]] of ([
    ["BRAKE", s.pedal>.05], ["LOW FUEL", s.fuel < 6], ["STALL", s.stallWarning],
  ] as const).entries()) {
    line(1138+i*142,452,132,32,on ? i === 2 ? "#dc3027" : "#e89e40" : "#212a34");
    text(1204+i*142,475,label,18,on ? "#110f0e" : "#657785");
  }
}
