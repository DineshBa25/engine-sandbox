import type { SetTime } from "../../city/festival/show";

export function radioPanel(c:CanvasRenderingContext2D,set:SetTime) {
  const {width,height}=c.canvas;
  const {track,beat}=set;
  c.save();
  c.scale(width/640,height/320);
  c.fillStyle="#131122";
  c.fillRect(0,0,640,320);
  c.fillStyle=track.color;
  c.fillRect(0,0,640,6);
  c.font="bold 32px monospace";
  c.fillText("94.7 FM",24,51);
  c.fillStyle="#fff3d7";
  c.font="bold 26px monospace";
  c.fillText("SOUND PIER  /  LIVE",300,50);
  // Mirror the sunset motif and the meter animation on the physical stage.
  c.fillStyle="#382139";
  c.fillRect(24,76,170,170);
  const sun=c.createLinearGradient(0,99,0,222);
  sun.addColorStop(0,"#ffdd87"); sun.addColorStop(1,"#ff4964");
  c.fillStyle=sun;
  c.beginPath(); c.arc(109,161,62,0,Math.PI*2); c.fill();
  c.fillStyle="#382139";
  for(let i=0;i<8;i++) c.fillRect(24,163+i*9,170,2+i);
  c.font="bold 52px sans-serif";
  c.fillStyle="#fff8ea";
  c.fillText(track.title,219,146,386);
  c.font="36px sans-serif";
  c.fillStyle=track.color;
  c.fillText("Low Water",220,202);
  for(let i=0;i<52;i++) {
    const bar=6+33*Math.abs(Math.sin(.54*i+beat*.88)*Math.sin(beat*Math.PI-.2*i));
    c.fillStyle=bar>30 ? "#ffba73":track.color;
    c.fillRect(24+i*11.5,299-bar,8,bar);
  }
  c.restore();
}
