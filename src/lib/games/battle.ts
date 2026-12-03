export type Team = 'azul' | 'vermelho';
export type Phase = 'lobby' | 'countdown' | 'running' | 'paused' | 'ended';
export type Fighter = { user: string; nickname: string; avatar?: string; team: Team; score: number };
export type BattleFx = { id: number; team: Team; kind: 'atacar' | 'defender' | 'especial'; user: string };
export type BattleState = { phase: Phase; hp: Record<Team, number>; shield: Record<Team, number>; players: Fighter[]; winner: Team | null; fx: BattleFx[]; seq: number; specials: Record<string, number> };

export const BATTLE_HP = 1000;
export const DAMAGE = { atacar: 12, especial: 60 } as const;
export const SPECIAL_COOLDOWN_MS = 20000;

export function newBattle(): BattleState {
  return { phase: 'lobby', hp: { azul: BATTLE_HP, vermelho: BATTLE_HP }, shield: { azul: 0, vermelho: 0 }, players: [], winner: null, fx: [], seq: 0, specials: {} };
}
const other = (t: Team): Team => (t === 'azul' ? 'vermelho' : 'azul');
const teamOf = (cmd: string): Team | null => (cmd === 'azul' || cmd === 'time1' ? 'azul' : cmd === 'vermelho' || cmd === 'time2' ? 'vermelho' : null);

export function battleCommand(s: BattleState, ev: { user: string; nickname: string; avatar?: string }, cmd: string, now = Date.now()): BattleState {
  const join = teamOf(cmd);
  if (join) {
    if (s.phase === 'ended' || s.players.some(p => p.user === ev.user)) return s; // once per round
    return { ...s, players: [...s.players, { user: ev.user, nickname: ev.nickname, ...(ev.avatar ? { avatar: ev.avatar } : {}), team: join, score: 0 }] };
  }
  if (s.phase !== 'running') return s;
  const me = s.players.find(p => p.user === ev.user);
  if (!me || (cmd !== 'atacar' && cmd !== 'defender' && cmd !== 'especial')) return s;
  const fx = [...s.fx.slice(-12), { id: s.seq + 1, team: me.team, kind: cmd, user: me.nickname } as BattleFx];
  if (cmd === 'defender') return { ...s, seq: s.seq + 1, fx, shield: { ...s.shield, [me.team]: Math.min(s.shield[me.team] + 15, 120) } };
  if (cmd === 'especial') {
    const last = s.specials[ev.user];
    if (last !== undefined && now - last < SPECIAL_COOLDOWN_MS) return s;
  }
  const foe = other(me.team);
  const dmg = DAMAGE[cmd];
  const absorbed = Math.min(s.shield[foe], dmg);
  const hpFoe = Math.max(0, s.hp[foe] - (dmg - absorbed));
  const players = s.players.map(p => (p.user === ev.user ? { ...p, score: p.score + dmg } : p));
  return { ...s, seq: s.seq + 1, fx, players, hp: { ...s.hp, [foe]: hpFoe }, shield: { ...s.shield, [foe]: s.shield[foe] - absorbed },
    specials: cmd === 'especial' ? { ...s.specials, [ev.user]: now } : s.specials,
    ...(hpFoe === 0 ? { phase: 'ended' as const, winner: me.team } : {}) };
}
