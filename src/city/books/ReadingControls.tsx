import type { StreetSession } from "../walk";
import { current } from "./club";
import { editions } from "./editions";

export function ReadingControls({street}:{street:StreetSession}) {
  const {loan,reply}=street;
  const book=current(loan);
  if(loan.quiz) return <section className="street-chat local-chat" aria-label="Little Library">
    <div><strong>Tess / {book.title}</strong><span>{book.question}</span></div>
    <button className="end-chat" type="button" aria-label="Leave conversation" onClick={()=>loan.quiz=false}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
    </button>
    <div className="chat-options">
      {book.choices.map((choice,i)=><button key={i} type="button" onClick={()=>loan.answer=i===0 ? 0:1}>
        {choice}<kbd>{i+1}</kbd>
      </button>)}
    </div>
  </section>;
  return <section className="street-chat" aria-label={book.title}>
    <div aria-live="polite">
      <strong>{reply ? street.speaker:book.title+" / "+(loan.returned%editions.length+1)+" of "+editions.length}</strong>
      <span>{reply??"Bring the book to Tess at Library Street. The 7 stops at Market Station."}</span>
      <span className="story-text">{book.lines.join(" ")}</span>
    </div>
    <button type="button" onClick={()=>loan.reading=false}>Close book<kbd>L</kbd></button>
  </section>;
}
