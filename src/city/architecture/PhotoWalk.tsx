import { useEffect, useRef } from "react";
import type { StreetSession } from "../walk";
import { photoWalk, type Album } from "./album";
import { trail } from "./trail";
import "./photos.css";

export function PhotoWalk({street}:{street:StreetSession}) {
  const route=photoWalk(street);
  if(!route) return null;
  const {v,hint}=route;
  const {album}=street;
  const saved=v && album.photos.has(v.piece.index);
  return <section className="street-chat photo-walk" aria-label="Exchange Street murals">
    <div aria-live="polite">
      <strong>{v ? v.piece.name+" / "+v.piece.artist:"Exchange St murals"}</strong>
      <span>{album.error || (saved || !v ? hint:v.guide || "Drag to frame your shot")}</span>
    </div>
    {v?.framed && <button type="button" onClick={()=>album.shutter=true}>
      {saved ? "Retake":"Take photo"}<kbd>P</kbd>
    </button>}
    {!!album.photos.size && <button className="prints" type="button" aria-label="Open mural album"
      onClick={()=>album.reviewing=saved ? v.piece.index:album.last}>
      <img alt="" src={album.photos.get(album.last!)}/>{album.photos.size}/{trail.length}
    </button>}
  </section>;
}

export function AlbumViewer({album}:{album:Album}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const index=album.reviewing;
  useEffect(()=>{
    const node=dialog.current;
    if(index!==undefined && node && !node.open) node.showModal();
    if(index===undefined && node?.open) node.close();
  },[index]);
  const piece=index!==undefined ? trail[index]:undefined;
  return <dialog className="exchange-album" ref={dialog} aria-label="Exchange Street photo album"
      onCancel={()=>album.reviewing=undefined}>
    {piece && <>
      <header>
        <b>Exchange St &middot; {album.photos.size} / {trail.length}</b>
        <button type="button" onClick={()=>album.reviewing=undefined}>Close</button>
      </header>
      <img className="print" src={album.photos.get(piece.index)} alt={piece.name}/>
      <div className="caption">
        <div>
          <strong>{piece.name} &middot; {piece.artist}</strong>
          <div>{piece.story}</div>
        </div>
        <a download={"Exchange-"+(piece.index+1)+".jpg"} href={album.photos.get(piece.index)}>Save JPG</a>
      </div>
      <nav aria-label="Collected photos">
        {trail.map(t=>
          <button key={t.index} type="button" aria-pressed={piece===t} disabled={!album.photos.has(t.index)}
            aria-label={t.name} onClick={()=>album.reviewing=t.index}>
            {album.photos.has(t.index) ? <img alt="" src={album.photos.get(t.index)}/>:"0"+(t.index+1)}
          </button>)}
      </nav>
    </>}
  </dialog>;
}
