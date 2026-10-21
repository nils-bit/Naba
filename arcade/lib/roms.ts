import manifest from "./roms.json";

export type System = "nes" | "snes" | "gb" | "gbc" | "gba" | "nds" | "n64" | "genesis" | "psx" | "psp";

export type Rom = { system: System; file: string; title: string; size: number };

export const SYSTEMS: { id: System; name: string; core: string; accept: string }[] = [
  { id: "nes", name: "NES", core: "nes", accept: ".nes" },
  { id: "snes", name: "Super Nintendo", core: "snes", accept: ".sfc,.smc" },
  { id: "gb", name: "Game Boy", core: "gb", accept: ".gb" },
  { id: "gbc", name: "Game Boy Color", core: "gb", accept: ".gbc" },
  { id: "gba", name: "Game Boy Advance", core: "gba", accept: ".gba" },
  { id: "nds", name: "Nintendo DS", core: "nds", accept: ".nds" },
  { id: "n64", name: "Nintendo 64", core: "n64", accept: ".z64,.n64,.v64" },
  { id: "genesis", name: "Sega Genesis", core: "segaMD", accept: ".md,.gen,.bin" },
  { id: "psx", name: "PlayStation", core: "psx", accept: ".chd,.pbp,.bin,.cue" },
  { id: "psp", name: "PSP", core: "psp", accept: ".iso,.cso,.pbp" },
];

export const BIOS: Partial<Record<System, string>> = { psx: "/roms/bios/scph1001.bin" };

export const roms = manifest as Rom[];

export function systemInfo(id: string) {
  return SYSTEMS.find((s) => s.id === id);
}

export function romsFor(system: System) {
  return roms.filter((r) => r.system === system);
}

export function findRom(system: string, file: string) {
  return roms.find((r) => r.system === system && r.file === file);
}

export function formatSize(bytes: number) {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  return `${Math.round(bytes / 1e3)} KB`;
}
