import type { Point } from "../plan";
import type { StreetSession } from "../walk";
import { cart, desk, distance, entrance, insideBooks, reader } from "./plan";
import { editions } from "./editions";

export type Loan={
  returned:number; borrowed:boolean; reading:boolean; quiz:boolean; answer?:0|1;
};
export const newLoan=():Loan=>({returned:0,borrowed:false,reading:false,quiz:false});
export const current=(loan:Loan)=>editions[loan.returned%editions.length];
export const atReader=(p:Point)=>distance(p,reader)<3.08 && p.x>cart.x+.46;
export const atDesk=(p:Point)=>insideBooks(p) && p.z>desk.z-.34 && distance(p,desk)<2.82;

export function handoff(loan:Loan,p:Point) {
  if(atDesk(p)) {
    if(loan.borrowed) return "You've got "+current(loan).title+". Look for Tess and her dog at Library Street.";
    loan.borrowed=true;
    loan.reading=true;
    return "Take the 7 across the river. Tess runs the book cart at Library Street.";
  }
  if(!atReader(p)) return;
  if(!loan.borrowed) return "Nell has our next story at Central Books. It's by Market Station.";
  loan.quiz=true;
  loan.answer=undefined;
}

export function submit(loan:Loan) {
  if(!loan.borrowed || !loan.quiz || loan.answer===undefined) return;
  const edition=current(loan);
  const right=loan.answer===edition.correct;
  loan.quiz=false;
  loan.answer=undefined;
  loan.reading=!right;
  if(!right) return edition.clue;
  loan.returned++;
  loan.borrowed=false;
  return edition.reply;
}

export function canRead(s:StreetSession) {
  return !!s.pose && s.loan.borrowed && !s.cycle && !s.chat && !s.taxiMenu && !s.waitBus && !s.match && !s.sailing && !s.waitFerry && !s.launch &&
    !s.seat && !s.ride && !s.fetch && !s.transit && !s.trip && !s.tower && !s.spotter && !s.spectator && !s.balloon;
}

export function loanHint(p:Point,loan:Loan) {
  if(insideBooks(p)) return loan.borrowed ? "Library Street / Map > Ride bus 7":"Books desk / "+Math.ceil(distance(p,desk))+" m";
  if(loan.borrowed && distance(p,reader)<90) return "Tess / "+Math.ceil(distance(p,reader))+" m";
  if(loan.borrowed && distance(p,entrance)<54) return "Library Street / Map > Ride bus 7";
  if(distance(p,entrance)<18) return "Central Books / "+Math.ceil(distance(p,entrance))+" m";
  if(distance(p,reader)<22) return "Little Library / "+Math.ceil(distance(p,reader))+" m";
}
