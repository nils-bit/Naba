# Arcade

Free browser games site. The library fills itself from the GameMonetize
publisher feed (title, thumbnail, category, embed URL) and is re-pulled
every hour via `use cache` + `cacheLife("hours")` in `lib/games.ts`.

```bash
npm run dev     # http://localhost:3016 via .claude/launch.json "arcade"
npm run build
```

Deploy: Vercel, root directory `arcade`.

## Sources

- GameMonetize feed (newest first, 1 200 games) and GamePix feed (by quality, 960 games).
- Games in the feed category "AI" or tagged as AI-made are skipped.
- To hide a specific game, add its id (the part after `/game/`) to `lib/hidden.json`.

## Retro consoles (`/retro`)

Visitors can play their own game files from their device, nothing is uploaded.
To put games on the shelf, drop files into `public/roms/<system>/` (see the README
there) and restart. PlayStation needs `public/roms/bios/scph1001.bin`.
