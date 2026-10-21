"use client";

import { useEffect } from "react";

const CDN = "https://cdn.emulatorjs.org/stable/data/";

type Props = { core: string; gameUrl: string; name: string; biosUrl?: string };

declare global {
  interface Window {
    EJS_player?: string; EJS_core?: string; EJS_gameUrl?: string; EJS_gameName?: string;
    EJS_pathtodata?: string; EJS_startOnLoaded?: boolean; EJS_color?: string; EJS_biosUrl?: string;
    EJS_backgroundColor?: string; EJS_emulator?: unknown; EJS_defaultOptions?: Record<string, string>;
  }
}

/** Mounts EmulatorJS. Pages using this should be loaded fresh (plain <a> links), not client-navigated. */
export function Emulator({ core, gameUrl, name, biosUrl }: Props) {
  useEffect(() => {
    // EmulatorJS owns the DOM once loaded; only ever start it once per page load.
    if (document.getElementById("ejs-loader")) return;
    const w = window;
    w.EJS_player = "#ejs-game";
    w.EJS_core = core;
    w.EJS_gameUrl = gameUrl;
    w.EJS_gameName = name;
    w.EJS_pathtodata = CDN;
    w.EJS_startOnLoaded = true;
    w.EJS_color = "#c8f542";
    w.EJS_backgroundColor = "#000000";
    // Saves: keep save states in the browser and write in-game saves every minute.
    w.EJS_defaultOptions = { "save-state-location": "browser", "system-save-interval": "1 minute" };
    if (biosUrl) w.EJS_biosUrl = biosUrl;
    const s = document.createElement("script");
    s.id = "ejs-loader";
    s.src = CDN + "loader.js";
    document.body.appendChild(s);
  }, [core, gameUrl, name, biosUrl]);

  return (
    <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-line bg-black sm:aspect-video" style={{ maxHeight: "80vh" }}>
      <div id="ejs-game" />
    </div>
  );
}
