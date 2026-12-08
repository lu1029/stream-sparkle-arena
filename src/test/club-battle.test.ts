import { describe, expect, it } from "vitest";
import { activeClubs, clubChat, clubGift, clubGiftPoints, clubTick, newClubBattle, type ClubBattleState } from "@/lib/games/club-battle";
import { normalizeTikfinity } from "@/lib/chat-hub";

const v = (user: string) => ({ user, nickname: user });
const support = (s: ClubBattleState, user: string, club: string) => clubChat(s, v(user), club);
const gift = (s: ClubBattleState, user: string, diamonds: number, count = 1) => clubGift(s, v(user), { name: "Teste", diamonds, count });
const finish = (s: ClubBattleState) => clubTick(s, s.remaining);
const finishElimination = (s: ClubBattleState) => clubTick(s, s.remaining);

describe("Batalha de Clubes", () => {
  it("cada diamante vale um ponto e a quantidade multiplica", () => {
    let s = support(newClubBattle(["Corinthians", "São Paulo", "Mirassol"]), "ana", "Corinthians");
    s = gift(s, "ana", 10, 2);
    expect(s.clubs.find(c => c.name === "Corinthians")?.roundScore).toBe(20);
    expect(clubGiftPoints({ name: "Rosa", count: 1 }, s.config)).toEqual({ diamonds: 1, points: 1 });
  });

  it("usa os diamantes enviados pelo TikFinity", () => {
    const event = normalizeTikfinity({ event: "gift", data: { uniqueId: "ana", nickname: "Ana", giftName: "Rosa", repeatCount: 3, diamondCount: 10, repeatEnd: true } });
    expect(event?.gift).toEqual({ name: "Rosa", count: 3, diamonds: 10 });
    let s = support(newClubBattle(["Corinthians", "Palmeiras"]), "tiktok:ana", "Corinthians");
    if (!event?.gift) throw new Error("Presente não normalizado");
    s = clubGift(s, { user: "tiktok:ana", nickname: "Ana" }, event.gift);
    expect(s.clubs[0]?.roundScore).toBe(30);
  });

  it("elimina somente o menor, preserva o total e zera os pontos da próxima rodada", () => {
    let s = support(newClubBattle(["Corinthians", "São Paulo", "Mirassol"], { roundSeconds: 60 }), "a", "Corinthians");
    s = support(s, "b", "São Paulo");
    s = support(s, "c", "Mirassol");
    s = gift(s, "a", 500);
    s = gift(s, "b", 350);
    s = gift(s, "c", 100);
    s = finish(s);
    expect(s.stage).toBe("elimination");
    expect(s.pendingElimination).toHaveLength(1);
    s = finishElimination(s);
    expect(s.eliminated.map(c => c.name)).toEqual(["Mirassol"]);
    expect(s.round).toBe(2);
    expect(s.remaining).toBe(60);
    expect(s.clubs.find(c => c.name === "Corinthians")).toMatchObject({ total: 500, roundScore: 0 });
  });

  it("três clubes zerados entram no desempate e somente o menor sai", () => {
    let s = newClubBattle(["Criciúma", "Corinthians", "São Paulo"], { tieBreakSeconds: 30 });
    s = support(s, "a", "Criciúma");
    s = support(s, "b", "Corinthians");
    s = support(s, "c", "São Paulo");
    s = finish(s);
    expect(s.stage).toBe("tiebreak");
    expect(s.tiePoolIds).toHaveLength(3);
    expect(s.remaining).toBe(30);
    s = gift(s, "a", 150);
    s = gift(s, "b", 90);
    s = gift(s, "c", 20);
    s = finishElimination(finish(s));
    expect(s.eliminated.map(c => c.name)).toEqual(["São Paulo"]);
    expect(activeClubs(s).map(c => c.name)).toEqual(["Criciúma", "Corinthians"]);
    expect(s.stage).toBe("main");
  });

  it("empate no menor desempate abre nova disputa sem eliminar aleatoriamente", () => {
    let s = newClubBattle(["A", "B", "C", "D"]);
    for (const [user, club] of [["a", "A"], ["b", "B"], ["c", "C"], ["d", "D"]] as const) s = support(s, user, club);
    s = finish(s);
    s = gift(s, "a", 100);
    s = gift(s, "b", 50);
    s = gift(s, "c", 20);
    s = gift(s, "d", 20);
    s = finish(s);
    expect(s.stage).toBe("tiebreak");
    expect(s.tiePoolIds).toHaveLength(2);
    expect(s.eliminated).toHaveLength(0);
    expect(s.clubs.find(c => c.name === "A")?.tieScore).toBe(0);
    s = gift(s, "c", 30);
    s = gift(s, "d", 10);
    s = finishElimination(finish(s));
    expect(s.eliminated.map(c => c.name)).toEqual(["D"]);
    expect(activeClubs(s)).toHaveLength(3);
  });

  it("seis zerados não são eliminados de uma vez e o número de classificados é configurável", () => {
    let s = newClubBattle(["A", "B", "C", "D", "E", "F"], { advanceCount: 3, tieBreakSeconds: 30 });
    const users = ["a", "b", "c", "d", "e", "f"];
    const names = ["A", "B", "C", "D", "E", "F"];
    names.forEach((name, i) => { const user = users[i]; if (user) s = support(s, user, name); });
    s = finish(s);
    expect(s.tiePoolIds).toHaveLength(6);
    s = gift(s, "a", 60);
    s = gift(s, "b", 50);
    s = gift(s, "c", 40);
    s = gift(s, "d", 30);
    s = gift(s, "e", 20);
    s = gift(s, "f", 10);
    s = finishElimination(finish(s));
    expect(s.eliminated.map(c => c.name)).toEqual(["F"]);
    expect(s.stage).toBe("tiebreak");
    expect(s.tiePoolIds).toHaveLength(5);
  });

  it("declara campeão com total, rodadas vencidas e histórico de eliminados", () => {
    let s = newClubBattle(["A", "B"]);
    s = support(s, "a", "A");
    s = support(s, "b", "B");
    s = gift(s, "a", 100);
    s = gift(s, "b", 20);
    s = finishElimination(finish(s));
    expect(s.phase).toBe("ended");
    expect(s.winner).toBe("A");
    expect(s.clubs.find(c => c.name === "A")).toMatchObject({ total: 100, roundsWon: 1 });
    expect(s.eliminated.map(c => c.name)).toEqual(["B"]);
  });

  it("presente sem clube escolhido ou durante pausa não pontua", () => {
    let s = newClubBattle(["A", "B"]);
    s = gift(s, "a", 100);
    expect(s.clubs[0]?.total).toBe(0);
    s = support(s, "a", "A");
    s = { ...s, phase: "paused" };
    s = gift(s, "a", 100);
    expect(s.clubs[0]?.total).toBe(0);
  });
});
