import { describe, expect, it } from "vitest";
import { newWord, wordChat, wordDistance, wordGift, wordTick, WORD_BANK } from "@/lib/games/word";
import { miraChat, miraGift, miraTick, newMira, type MiraState } from "@/lib/games/mira";
import { DEFAULT_PRESIDENTS, newPresidents, presidentsChat, presidentsGift } from "@/lib/games/presidents";
const v = (user: string) => ({ user, nickname: user });

describe("Qual é a Palavra?", () => {
  it("acerto tem proximidade 1 e encerra com o vencedor", () => {
    const s = wordChat(newWord(), v("ana"), "futebol", 10);
    expect(s.guesses[0]?.distance).toBe(1);
    expect(s.winner?.nickname).toBe("ana");
    expect(s.phase).toBe("ended");
  });
  it("palavra relacionada fica mais próxima que uma palavra distante", () => {
    const entry = WORD_BANK[0]!;
    expect(wordDistance(entry, "bola")).toBe(2);
    expect(wordDistance(entry, "astronomia")).toBeGreaterThan(100);
  });
  it("presente revela uma dica e cronômetro encerra a rodada", () => {
    let s = wordGift(newWord(), v("ana"), { name: "Rosa", count: 1 });
    expect(s.hints[0]).toBe("Categoria: Esporte");
    s = wordTick(s, 900);
    expect(s.phase).toBe("ended");
  });
});

describe("Na Mira", () => {
  it("presente vai ao lanterna e permite escapar do penúltimo", () => {
    let s = newMira(["A", "B", "C"]);
    s = miraChat(s, v("ana"), "A");
    s = miraGift({ ...s, players: s.players.map(p => ({ ...p, score: p.name === "A" ? 0 : 10 })) }, v("ana"), { name: "Rosa", count: 2 });
    expect(s.players.find(p => p.name === "A")?.score).toBe(20);
    expect(s.effect).toBe("ESCAPOU!");
    expect(s.targetId).not.toBe("team:a:0");
  });
  it("quinze segundos eliminam o alvo e dois sobreviventes abrem a final de 30", () => {
    let s: MiraState = { ...newMira(["A", "B", "C"]), phase: "running" };
    s = miraTick(s, 15);
    expect(s.eliminated).toEqual(["A"]);
    expect(s.final).toBe(true);
    expect(s.remaining).toBe(30);
    s = miraTick(s, 30);
    expect(s.phase).toBe("ended");
    expect(s.winner).toBeTruthy();
  });
});

describe("Duelo de Políticos", () => {
  it("13 tira 5 do azul e 22 tira 5 do vermelho", () => {
    let s = newPresidents();
    expect(s.duel?.config.names).toEqual({ azul: "Lula", vermelho: "Flávio" });
    s = presidentsChat(s, v("a"), "13", 1000);
    expect(s.hp.azul).toBe(995);
    s = presidentsChat(s, v("b"), "22", 2000);
    expect(s.hp.vermelho).toBe(995);
  });
  it("presente age imediatamente mesmo dentro do intervalo do comentário", () => {
    let s = presidentsChat(newPresidents(), v("a"), "!lula", 1000);
    s = presidentsGift(s, v("a"), { name: "Rosa", count: 1 }, 1001);
    expect(s.hp.vermelho).toBe(DEFAULT_PRESIDENTS.hp - 5 - 20);
  });
  it("Rosa tira 20, Donut 100 e Galáxia 200 do adversário", () => {
    let s = presidentsChat(newPresidents(), v("a"), "!lula", 1000);
    s = presidentsGift(s, v("a"), { name: "Rosa", count: 1 }, 2000);
    expect(s.hp.vermelho).toBe(DEFAULT_PRESIDENTS.hp - 5 - 20);
    s = presidentsGift(s, v("a"), { name: "Donut", count: 1 }, 3000);
    expect(s.hp.vermelho).toBe(DEFAULT_PRESIDENTS.hp - 125);
    s = presidentsGift(s, v("a"), { name: "Galáxia", count: 1 }, 4000);
    expect(s.hp.vermelho).toBe(DEFAULT_PRESIDENTS.hp - 325);
  });
});
