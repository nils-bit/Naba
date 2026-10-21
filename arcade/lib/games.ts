import { cacheLife } from "next/cache";
import { getHidden } from "./hidden";

export type Game = {
  id: string;
  source: "gamemonetize" | "gamepix";
  title: string;
  description: string;
  instructions: string;
  url: string;
  category: string;
  tags: string[];
  thumb: string;
  width: number;
  height: number;
};

type FeedGame = {
  id: string;
  title: string;
  description: string;
  instructions: string;
  url: string;
  category: string;
  tags: string;
  thumb: string;
  width: string;
  height: string;
};

const FEED = "https://gamemonetize.com/feed.php?format=0&num=100&page=";
const PAGES = 12; // 1 200 newest games, refreshed every hour

// GamePix: a second publisher feed, ordered by quality. sid=1 is the public demo id.
const GP_FEED = "https://feeds.gamepix.com/v2/json?sid=1&pagination=96&order=quality&page=";
const GP_PAGES = 10;

type GamePixItem = {
  id: string; title: string; namespace: string; description: string; category: string;
  width: number; height: number; banner_image: string; url: string;
};

const GP_CATEGORY: Record<string, string> = {
  "2048": "Puzzle", block: "Puzzle", board: "Puzzle", brain: "Puzzle", card: "Puzzle", "hidden-object": "Puzzle",
  "match-3": "Puzzle", math: "Puzzle", memory: "Puzzle", trivia: "Puzzle", drawing: "Puzzle", educational: "Puzzle",
  airplane: "Action", battle: "Action", fighting: "Action", "first-person-shooter": "Shooting", shooter: "Shooting",
  tanks: "Shooting", zombie: "Shooting", robots: "Action", stickman: "Stickman", platformer: "Adventure",
  runner: "Hypercasual", "hyper-casual": "Hypercasual", casual: "Hypercasual", fun: "Hypercasual", snake: "Arcade",
  retro: "Arcade", io: "Multiplayer", ball: "Sports", basketball: "Sports", golf: "Sports", sports: "Sports",
  car: "Racing", racing: "Racing", "games-for-girls": "Girls", animal: "Girls", cats: "Girls", christmas: "Girls",
  building: "Simulation", farming: "Simulation", simulation: "Simulation", idle: "Clicker", clicker: "Clicker",
  strategy: "Strategy",
};

function normalizeGamePix(g: GamePixItem): Game {
  const raw = g.category || "arcade";
  const cat = GP_CATEGORY[raw] ?? raw.charAt(0).toUpperCase() + raw.slice(1);
  return {
    id: "gp-" + g.namespace,
    source: "gamepix",
    title: decode(g.title),
    description: decode(g.description),
    instructions: "",
    url: g.url,
    category: cat,
    tags: [raw.replace(/-/g, " ")],
    thumb: String(g.banner_image).replace(/\?w=\d+$/, "?w=512"),
    width: g.width || 800,
    height: g.height || 600,
  };
}

async function fetchGamePixPage(page: number): Promise<GamePixItem[]> {
  try {
    const res = await fetch(GP_FEED + page, { headers: { accept: "application/json" } });
    if (!res.ok) return [];
    const data = (await res.json()) as { items?: GamePixItem[] };
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return [];
  }
}

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’",
  hellip: "…", ndash: "–", mdash: "—",
};

function decode(s: string | undefined | null): string {
  return (s ?? "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name] ?? m)
    .replace(/<[^>]+>/g, "")
    .trim();
}

function normalize(g: FeedGame): Game {
  return {
    id: String(g.id),
    source: "gamemonetize",
    title: decode(g.title),
    description: decode(g.description),
    instructions: decode(g.instructions),
    url: g.url,
    category: g.category || "Arcade",
    tags: (g.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
    thumb: g.thumb,
    width: Number(g.width) || 800,
    height: Number(g.height) || 600,
  };
}

// Skip the feed's AI-generated games (category "AI" or tagged as AI-made).
function isAi(g: FeedGame): boolean {
  if ((g.category ?? "").trim().toLowerCase() === "ai") return true;
  const tags = (g.tags ?? "").toLowerCase();
  return /(^|,)\s*(ai|ai generated|ai-generated|ai games?)\s*(,|$)/.test(tags);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchPage(page: number, attempt = 0): Promise<FeedGame[]> {
  try {
    const res = await fetch(FEED + page, { headers: { accept: "application/json" } });
    if (res.status === 429 && attempt < 2) {
      await sleep(4000 * (attempt + 1));
      return fetchPage(page, attempt + 1);
    }
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    return Array.isArray(data) ? (data as FeedGame[]) : [];
  } catch {
    return [];
  }
}

// Last successful pull per source, so a rate-limited refresh never empties the library.
let lastGM: Game[] = [];
let lastGP: Game[] = [];

async function pullGameMonetize(): Promise<Game[]> {
  const games: Game[] = [];
  for (let page = 1; page <= PAGES; page++) {
    const items = await fetchPage(page);
    if (items.length === 0) break;
    for (const g of items) {
      if (!g?.id || !g.url || !g.thumb || isAi(g)) continue;
      games.push(normalize(g));
    }
    await sleep(150);
  }
  if (games.length > 0) lastGM = games;
  return games.length > 0 ? games : lastGM;
}

async function pullGamePix(): Promise<Game[]> {
  const pages = await Promise.all(Array.from({ length: GP_PAGES }, (_, i) => fetchGamePixPage(i + 1)));
  const games: Game[] = [];
  for (const g of pages.flat()) {
    if (!g?.namespace || !g.url || !g.banner_image) continue;
    games.push(normalizeGamePix(g));
  }
  if (games.length > 0) lastGP = games;
  return games.length > 0 ? games : lastGP;
}

/** Every game we know about: newest GameMonetize first, then GamePix by quality. Refreshed hourly. */
export async function getAllGames(): Promise<Game[]> {
  "use cache";
  cacheLife("hours");
  const [gm, gp] = await Promise.all([pullGameMonetize(), pullGamePix()]);
  const seen = new Set<string>();
  const games: Game[] = [];
  for (const g of [...gm, ...gp]) {
    if (seen.has(g.id)) continue;
    seen.add(g.id);
    games.push(g);
  }
  return games;
}

export function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

/** Games minus the owner's hidden list. */
export async function getVisibleGames(): Promise<Game[]> {
  const [games, hidden] = await Promise.all([getAllGames(), getHidden()]);
  if (hidden.length === 0) return games;
  const h = new Set(hidden);
  return games.filter((g) => !h.has(g.id));
}

export async function getHiddenGames(): Promise<Game[]> {
  const [games, hidden] = await Promise.all([getAllGames(), getHidden()]);
  const h = new Set(hidden);
  return games.filter((g) => h.has(g.id));
}

export async function getCategories(): Promise<{ name: string; slug: string; count: number }[]> {
  const games = await getVisibleGames();
  const counts = new Map<string, number>();
  for (const g of games) counts.set(g.category, (counts.get(g.category) ?? 0) + 1);
  return [...counts.entries()]
    .map(([name, count]) => ({ name, slug: slug(name), count }))
    .sort((a, b) => b.count - a.count);
}

export async function getGame(id: string): Promise<Game | undefined> {
  const games = await getAllGames();
  return games.find((g) => g.id === id);
}

export type Query = { q?: string; cat?: string; page?: number };

export const PAGE_SIZE = 48;

export async function searchGames(query: Query) {
  const games = await getVisibleGames();
  const q = (query.q ?? "").trim().toLowerCase();
  const cat = query.cat ?? "";
  let list = games;
  if (cat) list = list.filter((g) => slug(g.category) === cat);
  if (q) {
    list = list.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q)) ||
        g.category.toLowerCase().includes(q),
    );
  }
  const page = Math.max(1, query.page ?? 1);
  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return {
    games: list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total,
    page: Math.min(page, pages),
    pages,
  };
}

export async function getRelated(game: Game, n = 8): Promise<Game[]> {
  const games = await getVisibleGames();
  return games.filter((g) => g.id !== game.id && g.category === game.category).slice(0, n);
}
