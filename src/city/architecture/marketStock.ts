// Extend the forecourt sign sheet with four backlit beverage displays.
// Each strip spans a pair of doors. Shelves, rails and pulls sit in front.
export const shelfRows=4;
export function marketStock(c:CanvasRenderingContext2D,top:number) {
  const labels=["#38a8b7","#c54930","#8cad52","#f2a842","#3869a7","#b5394c"];
  c.save();
  c.translate(0,top);
  c.fillStyle="#1a333d";
  c.fillRect(0,0,512,64*shelfRows);
  for(let row=0;row<shelfRows;row++) {
    for(let pack=0;pack<4;pack++) {
      const color=labels[(row*2+pack)%labels.length];
      const bottle=(row+pack)%3!==0;
      for(let i=0;i<5;i++) {
        const x=pack*128+i*24+5;
        const y=64*row+58;
        c.fillStyle=bottle ? "#aed6d3":"#ced6c7";
        c.fillRect(x,y-36,21,36);
        if(bottle) {
          c.fillRect(x+3,y-41,15,6);
          c.fillRect(x+6,y-50,9,11);
          c.fillStyle=color;
          c.fillRect(x+5,y-54,11,6);
        }
        c.fillStyle=color;
        c.fillRect(x,y-33,21,bottle ? 22:30);
        c.fillStyle="#fff7da";
        c.fillRect(x+3,y-28,15,4);
        c.fillRect(x+5,y-21,11,2);
        c.fillStyle="#0b25374d";
        c.fillRect(x+15,y-36,6,36);
        c.fillStyle="#ffffff69";
        c.fillRect(x+3,y-35,3,33);
      }
      c.fillStyle="#daf6ff15";
      c.fillRect(pack*128,64*row,35,64);
    }
  }
  c.restore();
}
