export type RacePhase = 'lobby' | 'countdown' | 'running' | 'paused' | 'ended';
export type Runner = { user: string; nickname: string; avatar?: string; lane: number; progress: number; boostUntil: number; turboUntil: number; jumpUntil: number; turbos: number; finishedAt: number | null; color: string };
export type RaceState = { phase: RacePhase; runners: Runner[]; startedAt: number; elapsed: number; maxRunners: number; lanes: number };

export const BASE_SPEED = 0.018; // track fraction per second
const COLORS = ['#22e3a8', '#4cc9f0', '#f72585', '#ffd60a', '#b388ff', '#ff8c42', '#c6ff00', '#ff5d73'];

export function newRace(maxRunners = 12, lanes = 6): RaceState { return { phase: 'lobby', runners: [], startedAt: 0, elapsed: 0, maxRunners, lanes }; }

export function raceCommand(s: RaceState, ev: { user: string; nickname: string; avatar?: string }, cmd: string): RaceState {
  const t = s.elapsed;
  if (cmd === 'correr' || cmd === 'entrar') {
    if (s.phase === 'running' || s.phase === 'ended' || s.runners.length >= s.maxRunners || s.runners.some(r => r.user === ev.user)) return s;
    const i = s.runners.length;
    return { ...s, runners: [...s.runners, { user: ev.user, nickname: ev.nickname, ...(ev.avatar ? { avatar: ev.avatar } : {}), lane: i % s.lanes, progress: 0, boostUntil: 0, turboUntil: 0, jumpUntil: 0, turbos: 1, finishedAt: null, color: COLORS[i % COLORS.length] ?? '#22e3a8' }] };
  }
  if (s.phase !== 'running') return s;
  return { ...s, runners: s.runners.map(r => {
    if (r.user !== ev.user || r.finishedAt !== null) return r;
    if (cmd === 'acelerar') return { ...r, boostUntil: t + 2 };
    if (cmd === 'pular') return { ...r, jumpUntil: t + 0.8 };
    if (cmd === 'turbo' && r.turbos > 0) return { ...r, turbos: r.turbos - 1, turboUntil: t + 3 };
    if (cmd === 'esquerda') return { ...r, lane: Math.max(0, r.lane - 1) };
    if (cmd === 'direita') return { ...r, lane: Math.min(s.lanes - 1, r.lane + 1) };
    return r;
  }) };
}

// Obstacles at fixed track points; a runner not jumping there loses speed.
export const OBSTACLES = [0.25, 0.5, 0.75].map((at, i) => ({ at, lane: (i * 2 + 1) % 6 }));

export function speedOf(r: Runner, t: number, wobble = 1): number {
  let v = BASE_SPEED * wobble;
  if (t < r.boostUntil) v *= 1.6;
  if (t < r.turboUntil) v *= 2.4;
  const hit = OBSTACLES.some(o => o.lane === r.lane && Math.abs(o.at - r.progress) < 0.02);
  if (hit && t >= r.jumpUntil) v *= 0.25;
  return v;
}

export function raceTick(s: RaceState, dt: number, rand: () => number = Math.random): RaceState {
  if (s.phase !== 'running') return s;
  const t = s.elapsed + dt;
  const runners = s.runners.map(r => {
    if (r.finishedAt !== null) return r;
    const p = Math.min(1, r.progress + speedOf(r, t, 0.85 + rand() * 0.3) * dt);
    return { ...r, progress: p, finishedAt: p >= 1 ? t : null };
  });
  const done = runners.length > 0 && (runners.filter(r => r.finishedAt !== null).length >= Math.min(3, runners.length));
  return { ...s, elapsed: t, runners, phase: done ? 'ended' : 'running' };
}

export function ranking(s: RaceState): Runner[] {
  return [...s.runners].sort((a, b) => (a.finishedAt ?? Infinity) - (b.finishedAt ?? Infinity) || b.progress - a.progress);
}
