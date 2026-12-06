import { newBattle, type BattleState, type Team } from "./battle";
import { norm, type GiftInput } from "./gifts";

export type PresidentConfig = {
  names: Record<Team, string>; commands: Record<Team | "attack" | "defend" | "special", string>;
  hp: number; chatDamage: number; giftDamage: number; attackSpeed: number; cooldownMs: number; rounds: number; sounds: boolean;
};
export const DEFAULT_PRESIDENTS: PresidentConfig = {
  names: { azul: "Lula", vermelho: "Flávio" },
  commands: { azul: "!lula", vermelho: "!flavio", attack: "!atacar", defend: "!defender", special: "!especial" },
  hp: 1000, chatDamage: 5, giftDamage: 20, attackSpeed: 1, cooldownMs: 800, rounds: 3, sounds: false,
};
export type DuelRound = {
  config: PresidentConfig; round: number; wins: Record<Team, number>; elapsed: number;
  roundWinner: Team | "empate" | null; nextRoundAt: number | null; lastAttack: Record<string, number>;
};
type Viewer = { user: string; nickname: string; avatar?: string };
export function newPresidents(config: PresidentConfig = DEFAULT_PRESIDENTS): BattleState {
  return { ...newBattle(config.hp), duel: { config, round: 1, wins: { azul: 0, vermelho: 0 }, elapsed: 0, roundWinner: null, nextRoundAt: null, lastAttack: {} } };
}
function closeRound(s: BattleState, winner: Team | "empate"): BattleState {
  const d = s.duel;
  if (!d) return s;
  const wins = { ...d.wins };
  if (winner !== "empate") wins[winner]++;
  const done = d.round >= d.config.rounds || Math.max(wins.azul, wins.vermelho) > d.config.rounds / 2;
  const matchWinner = wins.azul === wins.vermelho ? "empate" : wins.azul > wins.vermelho ? "azul" : "vermelho";
  return { ...s, phase: done ? "ended" : "running", winner: done ? matchWinner : null,
    duel: { ...d, wins, roundWinner: winner, nextRoundAt: done ? null : d.elapsed + 3 } };
}
export function presidentsTimeout(s: BattleState): BattleState {
  return closeRound(s, s.hp.azul === s.hp.vermelho ? "empate" : s.hp.azul > s.hp.vermelho ? "azul" : "vermelho");
}
export function presidentsTick(s: BattleState, dt: number): BattleState {
  const d = s.duel;
  if (!d || s.phase !== "running") return s;
  const elapsed = d.elapsed + Math.max(0, dt);
  if (d.nextRoundAt !== null && elapsed >= d.nextRoundAt) {
    return { ...s, hp: { azul: d.config.hp, vermelho: d.config.hp }, shield: { azul: 0, vermelho: 0 }, fx: [],
      duel: { ...d, elapsed, round: d.round + 1, roundWinner: null, nextRoundAt: null, lastAttack: {} } };
  }
  return { ...s, duel: { ...d, elapsed } };
}
function act(s: BattleState, ev: Viewer, team: Team, kind: "atacar" | "defender" | "especial", damage: number, now: number, bypassCooldown = false): BattleState {
  const d = s.duel;
  if (!d || s.phase === "ended" || s.phase === "paused" || d.nextRoundAt !== null) return s;
  const last = d.lastAttack[ev.user];
  if (!bypassCooldown && last !== undefined && now - last < d.config.cooldownMs) return s;
  const old = s.players.find(p => p.user === ev.user);
  const players = [...s.players.filter(p => p.user !== ev.user), { ...ev, team, score: (old?.score ?? 0) + (kind === "defender" ? 0 : damage) }];
  const foe = team === "azul" ? "vermelho" : "azul";
  const absorbed = Math.min(s.shield[foe], damage);
  const shield = kind === "defender" ? { ...s.shield, [team]: Math.min(s.maxHp, s.shield[team] + d.config.chatDamage * 3) }
    : { ...s.shield, [foe]: s.shield[foe] - absorbed };
  const next: BattleState = { ...s, phase: "running", players, shield,
    hp: kind === "defender" ? s.hp : { ...s.hp, [foe]: Math.max(0, s.hp[foe] - damage + absorbed) },
    seq: s.seq + 1, fx: [...s.fx.slice(-12), { id: s.seq + 1, team, kind, user: ev.nickname, damage, ...(ev.avatar ? { avatar: ev.avatar } : {}) }],
    duel: { ...d, lastAttack: bypassCooldown ? d.lastAttack : { ...d.lastAttack, [ev.user]: now } } };
  return next.hp[foe] === 0 ? closeRound(next, team) : next;
}
export function presidentsChat(s: BattleState, ev: Viewer, text: string, now: number): BattleState {
  const d = s.duel;
  if (!d) return s;
  const t = norm(text.trim());
  const cmd = d.config.commands;
  // Homologation contract: 13 hits the blue fighter; 22 hits the red fighter.
  const picked = t === norm(cmd.azul) || t === "22" ? "azul" : t === norm(cmd.vermelho) || t === "13" ? "vermelho" : null;
  const team = picked ?? s.players.find(p => p.user === ev.user)?.team;
  if (!team) return s;
  if (picked || t === norm(cmd.attack) || t === "!soco" || t === "!chute")
    return act(s, ev, team, "atacar", Math.round(d.config.chatDamage * (t === "!chute" ? 1.5 : 1)), now);
  if (t === norm(cmd.defend)) return act(s, ev, team, "defender", 0, now);
  if (t === norm(cmd.special)) return act(s, ev, team, "especial", d.config.chatDamage * 3, now);
  return s;
}
export function presidentsGift(s: BattleState, ev: Viewer, gift: GiftInput, now: number): BattleState {
  const team = s.players.find(p => p.user === ev.user)?.team;
  if (!s.duel || !team || (s.phase !== "running" && s.phase !== "lobby" && s.phase !== "countdown")) return s;
  const name = norm(gift.name);
  const unit = name.includes("rosa") || name.includes("rose") ? 20
    : name.includes("donut") || name.includes("doughnut") || name.includes("rosquinha") ? 100
      : name.includes("coracao") || name.includes("heart") || name.includes("galax") ? 200
        : s.duel.config.giftDamage;
  const next = act(s, ev, team, "especial", unit * Math.max(1, Math.min(1000, gift.count ?? 1)), now, true);
  const last = next.fx.at(-1);
  if (last && last.user === ev.nickname) return { ...next, fx: [...next.fx.slice(0, -1), { ...last, gift: gift.name }] };
  return next;
}