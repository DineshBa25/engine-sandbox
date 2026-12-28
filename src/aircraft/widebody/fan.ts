// Trent 900 reference speed at 100% LP (EASA E.012). The aircraft
// simulates indicated N1 as physical shaft speed, without FADEC corrections.
export const bladesPerFan=24;
export const fanHz=(n1:number)=>n1*2900/6000;
export const inboard=(index:number)=>index===1 || index===2;
