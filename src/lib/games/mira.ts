import { giftPower, norm, type GiftInput } from "./gifts";
import type { Phase } from "./battle";

export type MiraPlayer = { id: string; name: string; avatar?: string; score: number; alive: boolean };
export type MiraDonor = { user: string; nickname: string; avatar?: string; total: number };
export type MiraGiftNotice = { id: number; nickname: string; amount: number; target: string };
export type MiraState = {
  phase: Phase;
  players: MiraPlayer[];
  targetId: string | null;
  remaining: number;
  final: boolean;
  winner: string | null;
  effect: string;
  effectId: number;
  donors: MiraDonor[];
  eliminated: string[];
  lastGift?: MiraGiftNotice;
};
type Viewer = { user: string; nickname: string; avatar?: string };
export const MIRA_SECONDS = 15;
export const MIRA_FINAL_SECONDS = 30;
export const DEFAULT_MIRA_TEAMS = [
  "Flamengo", "Corinthians", "Palmeiras", "São Paulo",
  "Vasco", "Grêmio", "Inter", "Cruzeiro",
  "Botafogo", "Fluminense", "Bahia", "Fortaleza",
];

export function newMira(names = DEFAULT_MIRA_TEAMS): MiraState {
  const players = names.slice(0, 24).map((name, i) => ({ id: `team:${norm(name)}:${i}`, name, score: 0, alive: true }));
  return { phase: "lobby", players, targetId: lowest(players)?.id ?? null, remaining: MIRA_SECONDS, final: false, winner: null, effect: "", effectId: 0, donors: [], eliminated: [] };
}

function lowest(players: MiraPlayer[]) {
  return [...players.filter(p => p.alive)].sort((a, b) => a.score - b.score || a.id.localeCompare(b.id))[0] ?? null;
}
function effect(s: MiraState, text: string): MiraState {
  return { ...s, effect: text, effectId: s.effectId + 1 };
}
function retarget(s: MiraState, text = "ESCAPOU!"): MiraState {
  const alive = s.players.filter(p => p.alive);
  const target = lowest(s.players);
  const final = alive.length === 2;
  return effect({ ...s, targetId: target?.id ?? null, remaining: final ? MIRA_FINAL_SECONDS : MIRA_SECONDS, final }, text);
}

export function miraChat(s: MiraState, ev: Viewer, text: string): MiraState {
  if (s.phase === "ended" || s.phase === "paused") return s;
  const typed = norm(text);
  const team = s.players.find(p => norm(p.name) === typed);
  if (team) return s.phase === "lobby" ? effect({ ...s, phase: "running" }, `${team.name.toUpperCase()} ENTROU!`) : s;
  const id = `viewer:${ev.user}`;
  if (s.players.some(p => p.id === id)) return s.phase === "lobby" ? { ...s, phase: "running" } : s;
  if (s.players.length >= 24) return s.phase === "lobby" ? { ...s, phase: "running" } : s;
  const player: MiraPlayer = { id, name: ev.nickname, ...(ev.avatar ? { avatar: ev.avatar } : {}), score: 0, alive: true };
  return retarget({ ...s, phase: "running", players: [...s.players, player] }, `${ev.nickname.toUpperCase()} ENTROU!`);
}

export function miraGift(s: MiraState, ev: Viewer, gift: GiftInput): MiraState {
  if (s.phase === "ended" || s.phase === "paused") return s;
  const running = s.phase === "lobby" ? { ...s, phase: "running" as const } : s;
  const target = running.players.find(p => p.id === running.targetId && p.alive) ?? lowest(running.players);
  if (!target) return running;
  const amount = giftPower(gift);
  const players = running.players.map(p => p.id === target.id ? { ...p, score: p.score + amount } : p);
  const donors = [...running.donors.filter(d => d.user !== ev.user), { user: ev.user, nickname: ev.nickname, ...(ev.avatar ? { avatar: ev.avatar } : {}), total: (running.donors.find(d => d.user === ev.user)?.total ?? 0) + amount }].sort((a, b) => b.total - a.total);
  const lastGift: MiraGiftNotice = { id: running.effectId + 1, nickname: ev.nickname, amount, target: target.name };
  const next = { ...running, players, donors, lastGift };
  return target.id !== lowest(players)?.id ? retarget(next, "ESCAPOU!") : effect(next, `+${amount} PARA ${target.name.toUpperCase()}`);
}

export function miraTick(s: MiraState, dt: number): MiraState {
  if (s.phase !== "running") return s;
  const remaining = Math.max(0, s.remaining - Math.max(0, dt));
  if (remaining > 0) return { ...s, remaining };
  if (s.final) {
    const champion = [...s.players.filter(p => p.alive)].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))[0];
    return effect({ ...s, phase: "ended", winner: champion?.name ?? null, remaining: 0 }, "CAMPEÃO!");
  }
  const target = s.players.find(p => p.id === s.targetId && p.alive) ?? lowest(s.players);
  if (!target) return { ...s, phase: "ended" };
  const players = s.players.map(p => p.id === target.id ? { ...p, alive: false } : p);
  const alive = players.filter(p => p.alive);
  if (alive.length <= 1) return effect({ ...s, players, phase: "ended", winner: alive[0]?.name ?? null, targetId: alive[0]?.id ?? null, eliminated: [...s.eliminated, target.name], remaining: 0 }, "CAMPEÃO!");
  return retarget({ ...s, players, eliminated: [...s.eliminated, target.name] }, alive.length === 2 ? "FINAL 1 × 1!" : `${target.name.toUpperCase()} SAIU!`);
}

export function miraRanking(s: MiraState) {
  return [...s.players].sort((a, b) => Number(b.alive) - Number(a.alive) || b.score - a.score);
}
