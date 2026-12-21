import { canvasMap } from "../../aircraft/geometry";

export const editions=[
  {
    title:"The Last Light",author:"SAM LIN",ink:"#182e49",accent:"#f7a25f",
    lines:[
      "All night, the keeper", "watched the dark bay.", "At dawn he found an", "empty boat. On board:",
      "a warm coffee and", "four oars. No motor.", "", "Across the river, two", "soaked rowers argued", "over who should have", "tied the knot.",
    ],
    question:"The boat in the bay... who lost it?",choices:["The keeper","The rowers"],correct:1,
    reply:"Four oars, two soaked rowers. Of course! I'll read it to the club tonight.",
    clue:"The keeper never left the tower. Look at the last page again.",
  },
  {
    title:"A Silent Encore",author:"ELI QUINN",ink:"#54283f",accent:"#ffbc68",
    lines:[
      "I stood in the middle","of the crowd at the","pier. The drummer hit","the final beat.", "",
      "Instantly the sky lit","up orange. One, two,","three seconds later","the bang reached us.","The flash was across","the bay.",
    ],
    question:"What was the orange flash?",choices:["Fireworks","Stage lights"],correct:0,
    reply:"That's it. The stage was right there, but the sound took three seconds!",
    clue:"The drums were close enough to touch. The bang came from far away.",
  },
  {
    title:"Two White Lines",author:"ADA FIELDS",ink:"#115556",accent:"#f8d878",
    lines:[
      "From the sky bar I","watched a little plane","circle Port Alder.", "My sister leaned over","the telescope.", "",
      "Below us, two long","white lines. A number","at each end. The pilot","lined up with 36 and","lowered the nose.",
    ],
    question:"Where was that pilot headed?",choices:["Grand Avenue","Runway 36"],correct:1,
    reply:"Runway 36! That's the whole set. I'll put them all on the little library cart.",
    clue:"A number at each end. One tells the pilot which way is north.",
  },
];

export function cover(index:number) {
  const {title,author,ink,accent}=editions[index];
  return canvasMap(512,720,c=>{
    c.fillStyle=ink;c.fillRect(0,0,512,720);
    c.strokeStyle=accent;c.lineWidth=4;c.strokeRect(18,18,476,684);
    c.textAlign="center";
    c.fillStyle=accent;c.font="bold 24px monospace";c.fillText("PORT ALDER    /    0"+(index+1),256,74);
    c.fillStyle="#fff4da";c.font="bold 65px Georgia, serif";
    c.fillText(title,256,173,445);
    c.fillStyle=accent;
    c.beginPath();c.arc(256,387,147,0,2*Math.PI);c.fill();
    c.fillStyle=ink;
    if(index===0) {
      c.beginPath();c.moveTo(193,530);c.lineTo(227,352);c.lineTo(278,352);c.lineTo(309,530);c.fill();
      c.fillRect(206,335,92,17);c.fillRect(215,292,74,46);
      c.beginPath();c.moveTo(206,293);c.lineTo(252,257);c.lineTo(298,293);c.fill();
      c.fillStyle="#fff8dd";c.fillRect(224,300,56,29);
      c.beginPath();c.moveTo(188,309);c.lineTo(48,270);c.lineTo(48,343);c.fill();
    } else if(index===1) {
      for(let i=0;i<17;i++) {
        const a=i*2*Math.PI/17;
        c.lineWidth=7;c.strokeStyle=ink;
        c.beginPath();c.moveTo(259+50*Math.sin(a),385+50*Math.cos(a));
        c.lineTo(259+120*Math.sin(a),385+120*Math.cos(a));c.stroke();
      }
    } else {
      c.beginPath();c.ellipse(256,391,16,124,0,0,Math.PI*2);c.fill();
      c.fillRect(126,357,260,34);c.fillRect(209,478,94,21);
    }
    for(let j=0;j<7;j++) {
      c.fillStyle=j%2 ? ink:accent;c.fillRect(73+j%3*15,525+j*9,338-j%3*14,7);
    }
    c.fillStyle="#fff4da";c.font="bold 32px monospace";c.fillText(author,256,656);
  });
}
