// Scans public/roms/<system>/ and writes lib/roms.json. Runs before dev and build.
import { readdirSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, basename } from "node:path";

const SYSTEMS = ["nes", "snes", "gb", "gbc", "gba", "nds", "n64", "genesis", "psx", "psp"];
const SKIP = new Set([".md", ".txt", ".gitkeep", ".ds_store", ".cue", ".sbi", ".m3u"]);
const root = join(process.cwd(), "public", "roms");
mkdirSync(root, { recursive: true });

const games = [];
for (const system of SYSTEMS) {
  const dir = join(root, system);
  let files = [];
  try { files = readdirSync(dir); } catch { continue; }
  for (const f of files.sort()) {
    const ext = extname(f).toLowerCase();
    if (f.startsWith(".") || SKIP.has(ext)) continue;
    const size = statSync(join(dir, f)).size;
    if (size === 0) continue;
    const title = basename(f, extname(f)).replace(/[_.]+/g, " ").replace(/\s*[\[(].*?[\])]/g, "").trim();
    games.push({ system, file: f, title, size });
  }
}
writeFileSync(join(process.cwd(), "lib", "roms.json"), JSON.stringify(games, null, 2) + "\n");
console.log(`roms: ${games.length} game(s) found in public/roms`);
