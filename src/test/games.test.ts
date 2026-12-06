import { describe, expect, it } from "vitest";
import { battleChat, battleGift, battleTimeout, newBattle, teamFromText, CHAT_DAMAGE } from "@/lib/games/battle";
import { newRace, raceChat, raceGift, raceTick } from "@/lib/games/race";
import { normalizeTikfinity } from "@/lib/chat-hub";
import { formatEventsForAI, toLiveEventInput } from "@/lib/live-history";
const v = (n: string) => ({ user: n, nickname: n });
describe("batalha 1x1", () => {
  it("comentar a cor ataca o outro lado", () => {
    expect(teamFromText("vai AZUL")).toBe("azul");
    const s = battleChat({ ...newBattle(), phase: "running" }, v("a"), "azul");
    expect(s.hp.vermelho).toBe(1000 - CHAT_DAMAGE);
  });
  it("sem dano no fim do tempo é empate", () => {
    expect(battleTimeout({ ...newBattle(), phase: "running" }).winner).toBe("empate");
  });
  it("quem zera a vida do outro vence; rosa causa 10", () => {
    let s = battleChat({ ...newBattle(10), phase: "running" }, v("b"), "vermelho");
    expect(s.winner).toBe("vermelho");
    s = battleChat({ ...newBattle(), phase: "running" }, v("c"), "azul");
    s = battleGift(s, v("c"), { name: "Rose", count: 1 });
    expect(s.hp.vermelho).toBe(1000 - CHAT_DAMAGE - 10);
  });
});
describe("chat inicia a batalha", () => {
  it("no lobby, comentar azul já começa e tira vida do vermelho", () => {
    const s = battleChat(newBattle(), v("x"), "azul");
    expect(s.phase).toBe("running");
    expect(s.hp.vermelho).toBe(1000 - CHAT_DAMAGE);
  });
  it("ataque, defesa e especial funcionam depois de escolher o time", () => {
    let s = battleChat(newBattle(), v("x"), "azul");
    s = battleChat(s, v("x"), "!defender");
    expect(s.shield.azul).toBe(30);
    s = battleChat(s, v("y"), "vermelho");
    expect(s.hp.azul).toBe(1000);
    expect(s.shield.azul).toBe(20);
    s = battleChat(s, v("x"), "!especial");
    expect(s.hp.vermelho).toBe(1000 - CHAT_DAMAGE - CHAT_DAMAGE * 3);
  });
});
describe("corrida", () => {
  it("12 primeiros comentários entram e iniciam", () => {
    let s = newRace();
    for (let i = 0; i < 13; i++) s = raceChat(s, v(`u${i}`));
    expect(s.runners).toHaveLength(12);
    expect(s.phase).toBe("countdown");
  });
  it("com menos de 12, começa após 30 s", () => {
    let s = raceChat(newRace(), v("a"));
    for (let i = 0; i < 301; i++) s = raceTick(s, 0.1);
    expect(s.phase).toBe("countdown");
  });
  it("1 rosa avança 10 metros", () => {
    const s = raceGift({ ...raceChat(newRace(), v("a")), phase: "running" }, v("a"), { name: "Rosa", count: 1 });
    expect(s.runners[0]?.progress).toBeCloseTo(0.01);
  });
});
describe("integração e histórico do TikFinity", () => {
  it("aceita ID numérico e preserva o ID da mensagem para evitar duplicatas", () => {
    const event = normalizeTikfinity({ event: "chat", data: { userId: 12345, nickname: "Ana", comment: "azul", msgId: "msg-1" } });
    expect(event?.user).toBe("12345");
    expect(event?.id).toBe("msg-1");
    expect(event?.text).toBe("azul");
  });
  it("marca simulados como teste e guarda presentes com quantidade", () => {
    const event = normalizeTikfinity({ event: "gift", data: { uniqueId: "ana", nickname: "Ana", giftName: "Rosa", repeatCount: 3, msgId: "gift-1" } });
    expect(event).not.toBeNull();
    const saved = toLiveEventInput({ ...event!, platform: "simulador" });
    expect(saved.isTest).toBe(true);
    expect(saved.kind).toBe("gift");
    expect(saved.giftCount).toBe(3);
    expect(formatEventsForAI([{ ...saved, id: "row-1", matchId: null }])).toContain("Ana [TESTE] enviou Rosa x3");
  });
});
