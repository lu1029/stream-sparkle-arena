// Viewer race: the first 12 commenters become runners; with fewer, the lobby starts after 30 s. Comments boost, gifts advance meters.
import { giftPower, type GiftInput } from "./gifts";
import { DEFAULT_RACE_COMMANDS, type RaceCommands } from "./presentation";
export type RacePhase = "lobby" | "countdown" | "running" | "paused" | "ended";
export type Runner = { user: string; nickname: string; avatar?: string; lane: number; progress: number; boostUntil: number; turboUntil: number; jumpUntil: number; turbos: number; finishedAt: number | null; color: string };
export type RaceState = { phase: RacePhase; runners: Runner[]; startedAt: number; elapsed: number; maxRunners: number; lanes: number; lobbyLeft: number };
type Viewer = { user: string; nickname: string; avatar?: string };

export const BASE_SPEED = 0.018; // track fraction per second
export const TRACK_METERS = 1000;
export const MAX_RUNNERS = 12;
export const LOBBY_SECONDS = 30;
const COLORS = ["#22e3a8", "#4cc9f0", "#f72585", "#ffd60a", "#b388ff", "#ff8c42", "#c6ff00", "#ff5d73"];

export function newRace(maxRunners = MAX_RUNNERS, lanes = 6): RaceState {
  return { phase: "lobby", runners: [], startedAt: 0, elapsed: 0, maxRunners, lanes, lobbyLeft: LOBBY_SECONDS };
}

/** Any comment: joins during the lobby (until full), gives a short boost while running. */
export function raceChat(s: RaceState, ev: Viewer, text = "", commands: RaceCommands = DEFAULT_RACE_COMMANDS): RaceState {
  const command = text.trim().toLowerCase();
  const enter = [commands.enter, commands.race, "!correr"].map(c => c.toLowerCase()).includes(command);
  if (s.phase === "lobby") {
    if (commands.commandsOnly && !enter) return s;
    if (s.runners.length >= s.maxRunners || s.runners.some((r) => r.user === ev.user)) return s;
    const i = s.runners.length;
    const runners = [...s.runners, { user: ev.user, nickname: ev.nickname, ...(ev.avatar ? { avatar: ev.avatar } : {}), lane: i % s.lanes, progress: 0, boostUntil: 0, turboUntil: 0, jumpUntil: 0, turbos: 0, finishedAt: null, color: COLORS[i % COLORS.length] ?? "#22e3a8" }];
    return { ...s, runners, phase: runners.length >= s.maxRunners ? "countdown" : "lobby" };
  }
  if (s.phase !== "running") return s;
  return { ...s, runners: s.runners.map((r) => {
    if (r.user !== ev.user || r.finishedAt !== null) return r;
    if (command === commands.turbo.toLowerCase()) return { ...r, turboUntil: s.elapsed + 2.5, turbos: r.turbos + 1 };
    if (command === "!pular") return { ...r, jumpUntil: s.elapsed + 0.8 };
    if (command === "!esquerda") return { ...r, lane: Math.max(0, r.lane - 1) };
    if (command === "!direita") return { ...r, lane: Math.min(s.lanes - 1, r.lane + 1) };
    if (commands.commandsOnly && !enter && command !== "!acelerar") return r;
    return { ...r, boostUntil: s.elapsed + 1.5 };
  }) };
}

/** A gift moves the sender's runner forward by the gift's meters. */
export function raceGift(s: RaceState, ev: Viewer, gift: GiftInput): RaceState {
  if (s.phase !== "running") return s;
  const meters = giftPower(gift);
  return finish({ ...s, runners: s.runners.map((r) => {
    if (r.user !== ev.user || r.finishedAt !== null) return r;
    const p = Math.min(1, r.progress + meters / TRACK_METERS);
    return { ...r, progress: p, turboUntil: s.elapsed + 1.5, finishedAt: p >= 1 ? s.elapsed : null };
  }) });
}

// Obstacles at fixed track points; a runner there loses speed unless jumping.
export const OBSTACLES = [0.25, 0.5, 0.75].map((at, i) => ({ at, lane: (i * 2 + 1) % 6 }));

export function speedOf(r: Runner, t: number, wobble = 1): number {
  let v = BASE_SPEED * wobble;
  if (t < r.boostUntil) v *= 1.6;
  if (t < r.turboUntil) v *= 2.4;
  const hit = OBSTACLES.some((o) => o.lane === r.lane && Math.abs(o.at - r.progress) < 0.02);
  if (hit && t >= r.jumpUntil) v *= 0.25;
  return v;
}

function finish(s: RaceState): RaceState {
  const done = s.runners.length > 0 && s.runners.filter((r) => r.finishedAt !== null).length >= Math.min(3, s.runners.length);
  return done ? { ...s, phase: "ended" } : s;
}

export function raceTick(s: RaceState, dt: number, rand: () => number = Math.random): RaceState {
  if (s.phase === "lobby") {
    if (s.runners.length === 0) return s;
    const left = Math.max(0, s.lobbyLeft - dt);
    return { ...s, lobbyLeft: left, phase: left === 0 ? "countdown" : "lobby" };
  }
  if (s.phase !== "running") return s;
  const t = s.elapsed + dt;
  const runners = s.runners.map((r) => {
    if (r.finishedAt !== null) return r;
    // Runners hop obstacles on their own; the hop still costs a little time.
    const ahead = OBSTACLES.some((o) => o.lane === r.lane && o.at - r.progress > 0 && o.at - r.progress < 0.03);
    const jr = ahead && t >= r.jumpUntil ? { ...r, jumpUntil: t + 0.8 } : r;
    const p = Math.min(1, jr.progress + speedOf(jr, t, 0.85 + rand() * 0.3) * dt);
    return { ...jr, progress: p, finishedAt: p >= 1 ? t : null };
  });
  return finish({ ...s, elapsed: t, runners });
}

export function ranking(s: RaceState): Runner[] {
  return [...s.runners].sort((a, b) => (a.finishedAt ?? Infinity) - (b.finishedAt ?? Infinity) || b.progress - a.progress);
}
