import { describe, expect, it } from "vitest";
import { actionFor, DEFAULT_CONTROL, DEFAULT_VOICE, speechFor, tally, vote } from "@/lib/chat-voice";
import type { ChatEvent } from "@/lib/chat-hub";
const ev = (text: string, extra: Partial<ChatEvent> = {}): ChatEvent => ({ id: "1", user: "u1", nickname: "Ana", platform: "tiktok", text, at: 0, ...extra });
describe("voz do chat", () => {
  it("lê comentários e presentes", () => {
    expect(speechFor(ev("boa noite"), DEFAULT_VOICE)).toBe("Ana disse: boa noite");
    expect(speechFor(ev("Rosa × 3", { gift: { name: "Rosa", count: 3, diamonds: 1 } }), DEFAULT_VOICE)).toBe("Ana enviou 3 Rosa. Obrigado!");
  });
  it("respeita filtros", () => {
    expect(speechFor(ev("palavrão aqui"), { ...DEFAULT_VOICE, blocked: ["palavrao"] })).toBeNull();
    expect(speechFor(ev("oi"), { ...DEFAULT_VOICE, onlyCommand: true })).toBeNull();
    expect(speechFor(ev("!falar oi"), { ...DEFAULT_VOICE, onlyCommand: true })).toBe("Ana disse: oi");
    expect(speechFor(ev("Rosa", { gift: { name: "Rosa", count: 1, diamonds: 1 } }), { ...DEFAULT_VOICE, minDiamonds: 5 })).toBeNull();
  });
});
describe("controle pelo chat", () => {
  it("só conta votos com enquete aberta", () => {
    expect(actionFor(ev("1"), DEFAULT_CONTROL, false)).toBeNull();
    expect(actionFor(ev("2"), DEFAULT_CONTROL, true)).toEqual({ type: "voto", by: "u1", option: 2 });
    expect(actionFor(ev("!festa"), { ...DEFAULT_CONTROL, festa: false }, false)).toBeNull();
  });
  it("um voto por pessoa", () => {
    let p = { question: "?", options: ["A", "B"] as [string, string], votes: {}, open: true };
    p = vote(vote(p, "u1", 1), "u1", 2);
    expect(tally(vote(p, "u2", 2))).toEqual([0, 2]);
  });
});
