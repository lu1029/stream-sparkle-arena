import { giftDiamonds, norm, type GiftInput } from "./gifts";
import type { Phase } from "./battle";

export type ClubDefinition = { name: string; abbr: string; primary: string; secondary: string };
export type ClubBattleConfig = {
  roundSeconds: number;
  tieBreakSeconds: number;
  /** 0 = automatic: every tied club except one advances. */
  advanceCount: number;
  pointsPerDiamond: number;
};
export type ClubContestant = ClubDefinition & {
  id: string;
  total: number;
  roundScore: number;
  tieScore: number;
  roundsWon: number;
  eliminated: boolean;
};
export type ClubScore = { id: string; name: string; points: number };
export type ClubRoundHistory = {
  round: number;
  tieRound: number;
  stage: "main" | "tiebreak";
  scores: ClubScore[];
  resting: string[];
  eliminated: string[];
};
export type EliminatedClub = { id: string; name: string; round: number; total: number };
export type ClubGiftNotice = { id: number; nickname: string; club: string; points: number; diamonds: number };
export type ClubBattleState = {
  phase: Phase;
  stage: "main" | "tiebreak" | "elimination";
  clubs: ClubContestant[];
  round: number;
  tieRound: number;
  remaining: number;
  config: ClubBattleConfig;
  supporters: Record<string, string>;
  tieGroupIds: string[];
  tiePoolIds: string[];
  tieTarget: number;
  pendingElimination: string[];
  eliminationFrom: "main" | "tiebreak";
  history: ClubRoundHistory[];
  eliminated: EliminatedClub[];
  winner: string | null;
  notice: string;
  effectId: number;
  lastGift?: ClubGiftNotice;
};
type Viewer = { user: string; nickname: string };

export const DEFAULT_CLUB_CONFIG: ClubBattleConfig = {
  roundSeconds: 60,
  tieBreakSeconds: 30,
  advanceCount: 0,
  pointsPerDiamond: 1,
};

// Monogram shields use club-inspired colors and remain expandable without remote image dependencies.
export const CLUB_LIBRARY: ClubDefinition[] = [
  { name: "Corinthians", abbr: "SCCP", primary: "#171717", secondary: "#f5f5f5" },
  { name: "São Paulo", abbr: "SPFC", primary: "#dc2626", secondary: "#f8fafc" },
  { name: "Mirassol", abbr: "MIR", primary: "#facc15", secondary: "#15803d" },
  { name: "Palmeiras", abbr: "SEP", primary: "#166534", secondary: "#f8fafc" },
  { name: "Santos", abbr: "SFC", primary: "#f8fafc", secondary: "#171717" },
  { name: "Flamengo", abbr: "CRF", primary: "#dc2626", secondary: "#171717" },
  { name: "Vasco", abbr: "CRVG", primary: "#171717", secondary: "#f8fafc" },
  { name: "Fluminense", abbr: "FFC", primary: "#7f1d1d", secondary: "#166534" },
  { name: "Botafogo", abbr: "BFR", primary: "#171717", secondary: "#f8fafc" },
  { name: "Grêmio", abbr: "GFPA", primary: "#0ea5e9", secondary: "#171717" },
  { name: "Internacional", abbr: "SCI", primary: "#dc2626", secondary: "#f8fafc" },
  { name: "Cruzeiro", abbr: "CEC", primary: "#1d4ed8", secondary: "#f8fafc" },
  { name: "Atlético-MG", abbr: "CAM", primary: "#171717", secondary: "#f8fafc" },
  { name: "Bahia", abbr: "ECB", primary: "#2563eb", secondary: "#dc2626" },
  { name: "Vitória", abbr: "ECV", primary: "#dc2626", secondary: "#171717" },
  { name: "Fortaleza", abbr: "FEC", primary: "#1e40af", secondary: "#dc2626" },
  { name: "Ceará", abbr: "CSC", primary: "#171717", secondary: "#f8fafc" },
  { name: "Sport", abbr: "SCR", primary: "#dc2626", secondary: "#171717" },
  { name: "Goiás", abbr: "GEC", primary: "#15803d", secondary: "#f8fafc" },
  { name: "Coritiba", abbr: "CFC", primary: "#15803d", secondary: "#f8fafc" },
  { name: "Athletico-PR", abbr: "CAP", primary: "#dc2626", secondary: "#171717" },
  { name: "Criciúma", abbr: "CRI", primary: "#facc15", secondary: "#171717" },
  { name: "Chapecoense", abbr: "ACF", primary: "#16a34a", secondary: "#f8fafc" },
  { name: "Remo", abbr: "CR", primary: "#1e3a8a", secondary: "#f8fafc" },
  { name: "Paysandu", abbr: "PSC", primary: "#2563eb", secondary: "#f8fafc" },
  { name: "América-MG", abbr: "AME", primary: "#15803d", secondary: "#f8fafc" },
  { name: "Juventude", abbr: "ECJ", primary: "#15803d", secondary: "#f8fafc" },
  { name: "Bragantino", abbr: "RBB", primary: "#f8fafc", secondary: "#dc2626" },
  { name: "Náutico", abbr: "CAP", primary: "#dc2626", secondary: "#f8fafc" },
  { name: "Santa Cruz", abbr: "SC", primary: "#171717", secondary: "#dc2626" },
  { name: "Avaí", abbr: "AFC", primary: "#2563eb", secondary: "#f8fafc" },
  { name: "Figueirense", abbr: "FFC", primary: "#171717", secondary: "#16a34a" },
];
export const DEFAULT_CLUB_TEAMS = ["Corinthians", "São Paulo", "Mirassol", "Palmeiras", "Flamengo", "Vasco", "Grêmio", "Internacional"];
const keyOf = (name: string) => norm(name).replace(/[^a-z0-9]/g, "");
const clampInt = (value: number, min: number, max: number, fallback: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;

export function cleanClubConfig(config: Partial<ClubBattleConfig> = {}): ClubBattleConfig {
  return {
    roundSeconds: clampInt(config.roundSeconds ?? 60, 5, 3600, 60),
    tieBreakSeconds: clampInt(config.tieBreakSeconds ?? 30, 5, 600, 30),
    advanceCount: clampInt(config.advanceCount ?? 0, 0, 31, 0),
    pointsPerDiamond: clampInt(config.pointsPerDiamond ?? 1, 1, 100, 1),
  };
}

function definitionFor(name: string): ClubDefinition {
  const found = CLUB_LIBRARY.find(club => keyOf(club.name) === keyOf(name));
  if (found) return found;
  const clean = name.trim().slice(0, 28) || "Clube";
  const hues = [145, 205, 25, 350, 85, 265];
  const hue = hues[[...clean].reduce((sum, char) => sum + char.charCodeAt(0), 0) % hues.length] ?? 205;
  return { name: clean, abbr: clean.replace(/[^a-zA-Z]/g, "").slice(0, 4).toUpperCase() || "FC", primary: `oklch(0.48 0.16 ${hue})`, secondary: "oklch(0.96 0.01 100)" };
}

export function newClubBattle(names = DEFAULT_CLUB_TEAMS, config: Partial<ClubBattleConfig> = {}): ClubBattleState {
  const unique = names.map(name => name.trim().slice(0, 28)).filter((name, index, all) => name && all.findIndex(other => keyOf(other) === keyOf(name)) === index).slice(0, 32);
  const selected = unique.length >= 2 ? unique : DEFAULT_CLUB_TEAMS;
  const clubs = selected.map((name, index): ClubContestant => ({
    ...definitionFor(name), id: `club:${keyOf(name)}:${index}`, name: name.trim().slice(0, 28),
    total: 0, roundScore: 0, tieScore: 0, roundsWon: 0, eliminated: false,
  }));
  const settings = cleanClubConfig(config);
  return {
    phase: "lobby", stage: "main", clubs, round: 1, tieRound: 0, remaining: settings.roundSeconds,
    config: settings, supporters: {}, tieGroupIds: [], tiePoolIds: [], tieTarget: 0,
    pendingElimination: [], eliminationFrom: "main", history: [], eliminated: [], winner: null,
    notice: "COMENTE O NOME DE UM CLUBE PARA APOIAR", effectId: 0,
  };
}

export function activeClubs(s: ClubBattleState) {
  return s.clubs.filter(club => !club.eliminated);
}
export function clubRanking(s: ClubBattleState) {
  const score = (club: ClubContestant) => s.stage === "tiebreak" && s.tiePoolIds.includes(club.id) ? club.tieScore : club.roundScore;
  return [...s.clubs].sort((a, b) => Number(a.eliminated) - Number(b.eliminated) || score(b) - score(a) || b.total - a.total || a.name.localeCompare(b.name));
}
export function clubFromText(s: ClubBattleState, text: string) {
  const typed = norm(text);
  const custom = typed.replace(/^!time\s+/, "");
  return s.clubs.find(club => !club.eliminated && (keyOf(club.name) === keyOf(custom) || keyOf(club.abbr) === keyOf(custom) || typed === `!${norm(club.abbr)}` || typed === `!${norm(club.name).replace(/\s+/g, "")}`)) ?? null;
}

export function clubChat(s: ClubBattleState, ev: Viewer, text: string): ClubBattleState {
  if (s.phase === "ended" || s.phase === "paused" || s.stage === "elimination") return s;
  const club = clubFromText(s, text);
  if (!club) return s;
  const changed = s.supporters[ev.user] !== club.id;
  return {
    ...s,
    phase: s.phase === "lobby" ? "running" : s.phase,
    supporters: { ...s.supporters, [ev.user]: club.id },
    notice: changed ? `@${ev.nickname} APOIA ${club.name.toUpperCase()}` : s.notice,
    effectId: changed ? s.effectId + 1 : s.effectId,
  };
}

export function clubGiftPoints(gift: GiftInput, config: ClubBattleConfig) {
  const count = clampInt(gift.count, 1, 100000, 1);
  const unit = clampInt(gift.diamonds ?? giftDiamonds(gift.name), 0, 1000000, giftDiamonds(gift.name));
  return { diamonds: unit * count, points: unit * count * config.pointsPerDiamond };
}

export function clubGift(s: ClubBattleState, ev: Viewer, gift: GiftInput): ClubBattleState {
  if (s.phase === "ended" || s.phase === "paused" || s.stage === "elimination") return s;
  const clubId = s.supporters[ev.user];
  const club = s.clubs.find(item => item.id === clubId && !item.eliminated);
  if (!club || (s.stage === "tiebreak" && !s.tiePoolIds.includes(club.id))) return s;
  const { diamonds, points } = clubGiftPoints(gift, s.config);
  if (points <= 0) return s;
  const running = s.phase === "lobby" ? { ...s, phase: "running" as const } : s;
  return {
    ...running,
    clubs: running.clubs.map(item => item.id === club.id ? {
      ...item, total: item.total + points,
      roundScore: running.stage === "main" ? item.roundScore + points : item.roundScore,
      tieScore: running.stage === "tiebreak" ? item.tieScore + points : item.tieScore,
    } : item),
    lastGift: { id: running.effectId + 1, nickname: ev.nickname, club: club.name, points, diamonds },
    notice: `+${points} PARA ${club.name.toUpperCase()}`, effectId: running.effectId + 1,
  };
}

function historyEntry(s: ClubBattleState, ids: string[], stage: "main" | "tiebreak", eliminated: string[] = []): ClubRoundHistory {
  const scores = s.clubs.filter(club => ids.includes(club.id)).map(club => ({ id: club.id, name: club.name, points: stage === "main" ? club.roundScore : club.tieScore }));
  return { round: s.round, tieRound: s.tieRound, stage, scores, resting: stage === "tiebreak" ? s.tieGroupIds.filter(id => !ids.includes(id)).map(id => s.clubs.find(club => club.id === id)?.name ?? id) : [], eliminated };
}
function withHistory(s: ClubBattleState, entry: ClubRoundHistory): ClubBattleState {
  return { ...s, history: [...s.history.slice(-99), entry] };
}
function queueElimination(s: ClubBattleState, ids: string[], from: "main" | "tiebreak", entry: ClubRoundHistory): ClubBattleState {
  const names = ids.map(id => s.clubs.find(club => club.id === id)?.name ?? id);
  return withHistory({
    ...s, stage: "elimination", eliminationFrom: from, pendingElimination: ids,
    remaining: 2.2, notice: `${names.join(" E ").toUpperCase()} ELIMINADO${names.length > 1 ? "S" : ""}`, effectId: s.effectId + 1,
  }, { ...entry, eliminated: names });
}
function beginMain(s: ClubBattleState): ClubBattleState {
  const alive = s.clubs.filter(club => !club.eliminated);
  if (alive.length <= 1) {
    return { ...s, phase: "ended", stage: "main", winner: alive[0]?.name ?? null, remaining: 0, tieGroupIds: [], tiePoolIds: [], tieTarget: 0, pendingElimination: [], notice: "CAMPEÃO!", effectId: s.effectId + 1 };
  }
  return {
    ...s, phase: "running", stage: "main", round: s.round + 1, tieRound: 0, remaining: s.config.roundSeconds,
    clubs: s.clubs.map(club => ({ ...club, roundScore: 0, tieScore: 0 })),
    tieGroupIds: [], tiePoolIds: [], tieTarget: 0, pendingElimination: [],
    notice: `RODADA ${s.round + 1}`, effectId: s.effectId + 1,
  };
}
function resolveMain(s: ClubBattleState): ClubBattleState {
  const alive = activeClubs(s);
  if (alive.length <= 1) return beginMain(s);
  const highest = Math.max(...alive.map(club => club.roundScore));
  const scored = highest > 0 ? { ...s, clubs: s.clubs.map(club => !club.eliminated && club.roundScore === highest ? { ...club, roundsWon: club.roundsWon + 1 } : club) } : s;
  const lowest = Math.min(...alive.map(club => club.roundScore));
  const last = alive.filter(club => club.roundScore === lowest);
  const entry = historyEntry(scored, alive.map(club => club.id), "main");
  if (last.length === 1 && last[0]) return queueElimination(scored, [last[0].id], "main", entry);
  const ids = last.map(club => club.id);
  const target = scored.config.advanceCount > 0 ? Math.min(ids.length - 1, scored.config.advanceCount) : ids.length - 1;
  return withHistory({
    ...scored, stage: "tiebreak", tieRound: 1, remaining: scored.config.tieBreakSeconds,
    tieGroupIds: ids, tiePoolIds: ids, tieTarget: Math.max(1, target), pendingElimination: [],
    clubs: scored.clubs.map(club => ids.includes(club.id) ? { ...club, tieScore: 0 } : club),
    notice: `${ids.length} CLUBES EMPATADOS · DESEMPATE RELÂMPAGO`, effectId: scored.effectId + 1,
  }, entry);
}
function resolveTiebreak(s: ClubBattleState): ClubBattleState {
  const pool = s.clubs.filter(club => !club.eliminated && s.tiePoolIds.includes(club.id));
  if (pool.length === 0) return beginMain(s);
  const lowest = Math.min(...pool.map(club => club.tieScore));
  const last = pool.filter(club => club.tieScore === lowest);
  const entry = historyEntry(s, pool.map(club => club.id), "tiebreak");
  if (last.length === 1 && last[0]) return queueElimination(s, [last[0].id], "tiebreak", entry);
  const ids = last.map(club => club.id);
  return withHistory({
    ...s, tieRound: s.tieRound + 1, remaining: s.config.tieBreakSeconds, tiePoolIds: ids,
    clubs: s.clubs.map(club => ids.includes(club.id) ? { ...club, tieScore: 0 } : { ...club, tieScore: 0 }),
    notice: `EMPATE PERSISTE · ${ids.length} CLUBES SEGUEM NO MATA-MATA`, effectId: s.effectId + 1,
  }, entry);
}
function commitElimination(s: ClubBattleState): ClubBattleState {
  const eliminatedNow = s.clubs.filter(club => s.pendingElimination.includes(club.id) && !club.eliminated);
  const clubs = s.clubs.map(club => s.pendingElimination.includes(club.id) ? { ...club, eliminated: true } : club);
  const eliminated = [...s.eliminated, ...eliminatedNow.map(club => ({ id: club.id, name: club.name, round: s.round, total: club.total }))];
  const next = { ...s, clubs, eliminated, pendingElimination: [] };
  if (s.eliminationFrom === "main") return beginMain(next);
  const group = s.tieGroupIds.filter(id => !s.pendingElimination.includes(id));
  if (group.length <= s.tieTarget || activeClubs(next).length <= 1) return beginMain({ ...next, tieGroupIds: group });
  return {
    ...next, stage: "tiebreak", tieRound: s.tieRound + 1, remaining: s.config.tieBreakSeconds,
    tieGroupIds: group, tiePoolIds: group,
    clubs: next.clubs.map(club => ({ ...club, tieScore: 0 })),
    notice: `${group.length} CLUBES · ${s.tieTarget} AVANÇAM`, effectId: next.effectId + 1,
  };
}

export function clubTick(s: ClubBattleState, dt: number): ClubBattleState {
  if (s.phase !== "running") return s;
  const remaining = Math.max(0, s.remaining - Math.max(0, dt));
  if (remaining > 0) return { ...s, remaining };
  if (s.stage === "elimination") return commitElimination(s);
  return s.stage === "main" ? resolveMain(s) : resolveTiebreak(s);
}
