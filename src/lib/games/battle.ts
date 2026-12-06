// 1x1 battle: Blue champion vs Red champion. The chat types "azul" or "vermelho" to hit the other side; gifts hit harder.
import { giftPower, norm, type GiftInput } from "./gifts";
import type { DuelRound } from "./presidents";
export type Team = "azul" | "vermelho";
export type Winner = Team | "empate";
export type Phase = "lobby" | "countdown" | "running" | "paused" | "ended";
export type Fighter = { user: string; nickname: string; avatar?: string; team: Team; score: number };
export type BattleFx = { id: number; team: Team; kind: "atacar" | "defender" | "especial"; user: string; damage?: number; avatar?: string; gift?: string };
export type BattleState = { phase: Phase; hp: Record<Team, number>; shield: Record<Team, number>; players: Fighter[]; winner: Winner | null; fx: BattleFx[]; seq: number; specials: Record<string, number>; maxHp: number; maxPlayers: number; duel?: DuelRound };
type Viewer = { user: string; nickname: string; avatar?: string };

export const BATTLE_HP = 1000;
export const CHAT_DAMAGE = 10;

export function newBattle(maxHp = BATTLE_HP): BattleState {
  return { phase: "lobby", hp: { azul: maxHp, vermelho: maxHp }, shield: { azul: 0, vermelho: 0 }, players: [], winner: null, fx: [], seq: 0, specials: {}, maxHp, maxPlayers: Infinity };
}

/** Plain comment → team, only when it names exactly one color ("azul", "!vermelho", "vai azul"). */
export function teamFromText(text: string): Team | null {
  const t = norm(text);
  const a = /(^|[^a-z])azul([^a-z]|$)/.test(t);
  const v = /(^|[^a-z])vermelho([^a-z]|$)/.test(t);
  return a !== v ? (a ? "azul" : "vermelho") : null;
}

const other = (t: Team): Team => (t === "azul" ? "vermelho" : "azul");

function resolve(s: BattleState): BattleState {
  const dead = (["azul", "vermelho"] as const).filter((t) => s.hp[t] <= 0);
  if (dead.length === 0) return s;
  const first = dead[0];
  if (!first) return s;
  return { ...s, phase: "ended", winner: dead.length === 2 ? "empate" : other(first) };
}

function strike(s: BattleState, ev: Viewer, team: Team, dmg: number, kind: BattleFx["kind"]): BattleState {
  const known = s.players.find((p) => p.user === ev.user);
  const players = known
    ? s.players.map((p) => (p.user === ev.user ? { ...p, team, score: p.score + dmg } : p))
    : [...s.players, { user: ev.user, nickname: ev.nickname, ...(ev.avatar ? { avatar: ev.avatar } : {}), team, score: dmg }];
  const foe = other(team);
  const fx = [...s.fx.slice(-12), { id: s.seq + 1, team, kind, user: ev.nickname }];
  return resolve({ ...s, seq: s.seq + 1, fx, players, hp: { ...s.hp, [foe]: Math.max(0, s.hp[foe] - dmg) } });
}

/** A chat comment: naming a color picks that side and, while running, hits the other champion. */
export function battleChat(s: BattleState, ev: Viewer, text: string): BattleState {
  const team = teamFromText(text);
  if (!team || s.phase === "ended") return s;
  // In the lobby, the first color comment starts the match and already hits.
  if (s.phase === "lobby" || s.phase === "countdown") s = { ...s, phase: "running" };
  if (s.phase !== "running") {
    if (s.players.some((p) => p.user === ev.user && p.team === team)) return s;
    return {
      ...s,
      players: [...s.players.filter((p) => p.user !== ev.user), { user: ev.user, nickname: ev.nickname, ...(ev.avatar ? { avatar: ev.avatar } : {}), team, score: s.players.find((p) => p.user === ev.user)?.score ?? 0 }],
    };
  }
  return strike(s, ev, team, CHAT_DAMAGE, "atacar");
}

/** A gift hits for the sender's last chosen color; senders with no color yet are ignored. */
export function battleGift(s: BattleState, ev: Viewer, gift: GiftInput): BattleState {
  const me = s.players.find((p) => p.user === ev.user);
  if (!me || s.phase !== "running") return s;
  return strike(s, ev, me.team, giftPower(gift), "especial");
}

/** Clock ran out: more life wins; equal life (including nobody hit) is a draw. */
export function battleTimeout(s: BattleState): BattleState {
  if (s.phase === "ended") return s;
  const winner: Winner = s.hp.azul === s.hp.vermelho ? "empate" : s.hp.azul > s.hp.vermelho ? "azul" : "vermelho";
  return { ...s, phase: "ended", winner };
}
