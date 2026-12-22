// Shows one film of the place look (films/): every frame is drawn by the film itself, in the browser, from the frame
// number alone, so any frame can be made again on its own.
import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { FILMS, type Film } from "./films";

export type PlaceProps = { film: string; data: unknown; seconds: number };

let film: Film | null = null;
let started: Promise<Film> | null = null;
function start(props: PlaceProps): Promise<Film> {
  started ??= (async () => {
    for (const [name, file, weight] of [["AmiriQ", "AmiriQuran-Regular.ttf", "400"], ["Garamond", "EBGaramond-Variable.ttf", "400 800"]] as const) {
      const face = new FontFace(name, `url('${staticFile(`fonts/${file}`)}') format('truetype')`, { weight });
      await face.load();
      document.fonts.add(face);
    }
    const make = FILMS[props.film];
    if (!make) throw new Error(`no film ${props.film}`);
    film = make(props.data);
    return film;
  })();
  return started;
}

export const PlaceFilm: React.FC<PlaceProps> = (props) => {
  const f = useCurrentFrame();
  const at = useRef<HTMLDivElement>(null);
  const [handle] = useState(() => delayRender("film", { timeoutInMilliseconds: 170000 }));
  const [ready, setReady] = useState(film !== null);
  useLayoutEffect(() => {
    start(props).then(() => { setReady(true); continueRender(handle); }, (e) => cancelRender(e));
  }, []);
  useLayoutEffect(() => {
    if (!ready || !film || !at.current) return;
    const c = film.frame(f, 2);
    if (c.parentElement !== at.current) at.current.replaceChildren(c);
  }, [f, ready]);
  return <AbsoluteFill ref={at} style={{ backgroundColor: "#efe6d2" }} />;
};
