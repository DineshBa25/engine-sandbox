import type {Kit} from "./kit";
import type {Layout,Bay} from "./layout";

// The galley faces local +Z, whether it sits on the left or right wall.
// Use the same cabinet module in apartments, houses and restaurant kitchens.
export function kitchen(k:Kit,l:Layout,b:Bay){
  const {box,lit,padded,round,ring}=k;
  const {wood,ink,gold,stone,rust}=l.palette;
  const slate="#172229",steel="#9faeb2",quartz="#f6eada";
  const finish=[ink,wood,stone,rust][(l.style??b.id)%4];
  const sides=[-1,1];

  // Brushed steel fridge, freezer drawer and water dispenser.
  padded(slate,-1.249,1.045,0,.78,2.09,2.14);
  padded(steel,-1.249,.312,1.07,.748,.524,.128);
  box(slate,-1.249,.481,1.158,.622,.027,.083);
  for(const s of sides){
    padded(steel,-1.249+s*.189,1.32,1.07,.369,1.436,.128);
    box(slate,-1.249+s*.061,1.327,1.159,.028,.777,.085);
  }
  box(slate,-1.469,1.306,1.144,.182,.34,.036);
  lit("#b1dfeb",-1.469,1.426,1.167,.103,.036,.014);

  // Recessed plinth, coloured lacquer fronts and a tile backsplash.
  box(slate,.393,.451,0,2.45,.893,1.822);
  box(quartz,.398,.934,0,2.494,.082,2.067);
  box(wood,.393,1.48,-.951,2.45,1.628,.129);
  for(let j=0;j<4;j++)for(let i=0;i<12;i++)
    box((i+j+b.id)%9 ? stone:gold,-.729+i*.204,1.067+j*.172,-.87,.196,.163,.063);
  for(let i=0;i<3;i++){
    const x=.536+i*.435;
    box(finish,x,.495,.946,.421,.769,.092);
    box(gold,x,.801,1.018,.216,.026,.072);
    box(finish,x,1.948,-.451,.419,.639,.793);
    box(gold,x,1.726,-.039,.193,.026,.074);
  }
  lit("#ffe1ac",.972,1.613,-.291,1.279,.038,.231);

  // Sink, mixer and a pair of stoneware canisters.
  padded(steel,.791,.971,.153,.848,.042,1.109);
  padded("#515f62",.791,.992,.153,.758,.022,.96);
  round(steel,.791,1.013,.22,.129,.021,.129);
  round(gold,.791,1.155,-.55,.073,.381,.073);
  box(gold,.791,1.341,-.312,.073,.065,.532);
  round(gold,.791,1.301,-.064,.073,.126,.073);
  for(const s of sides){
    const y=1.131+s*.041;
    round(s===1 ? rust:ink,1.432,y,s*.269,.257,2*(y-.969),.257);
    round(wood,1.432,2*y-.957,s*.269,.271,.037,.271);
  }

  // Range, oven and extractor. Slide the hot elements up through the
  // ceramic when powered; no extra light or animation loop per appliance.
  box(steel,-.263,.493,.95,1.068,.78,.092);
  padded(slate,-.263,.408,1.018,.947,.524,.082);
  box(gold,-.263,.669,1.11,.866,.038,.135);
  for(let i=0;i<4;i++)round(slate,-.649+i*.257,.789,1.032,.082,.084,.082,0,Math.PI/2);
  box(slate,-.263,.989,.042,1.064,.035,1.701);
  box(steel,-.263,2.074,-.553,.543,.516,.523);
  box(slate,-.263,1.787,-.222,1.08,.133,1.245);
  lit("#ffdfaa",-.263,1.718,.239,.842,.021,.155);
  for(const s of sides)for(const t of sides){
    const x=-.263+s*.255,z=.049+t*.404;
    ring(steel,x,1.006,z,.411,.567,.139,0,Math.PI/2);
    k.track(0,.031,()=>Number(l.controls?.cooktops.has(b.id)??false));
    for(const r of [.165,.291,.371])ring("#ff4d14",x,.987,z,r,r*1.38,.17,0,Math.PI/2);
    k.track();
  }
}
