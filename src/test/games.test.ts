import { describe, expect, it } from "vitest";
import { Cooldowns, normalizeTikfinity, normalizeStreamerbot, parseCommand } from "@/lib/chat-hub";
import { BATTLE_HP, battleCommand, battleTimeout, newBattle } from "@/lib/games/battle";
import { newRace, raceCommand, raceTick, ranking, speedOf } from "@/lib/games/race";

const a = { user: "ana", nickname: "Ana" },
  b = { user: "bia", nickname: "Bia" };

describe("chat hub", () => {
  it("parses commands case and accent insensitive", () => {
    expect(parseCommand("!AZUL agora")).toEqual({ name: "azul", args: ["agora"] });
    expect(parseCommand("oi")).toBeNull();
  });
  it("normalizes TikFinity chat events", () => {
    const e = normalizeTikfinity({
      event: "chat",
      data: {
        uniqueId: "ana",
        nickname: "Ana",
        comment: "!correr",
        profilePictureUrl: "https://x/p.jpg",
      },
    });
    expect(e?.user).toBe("ana");
    expect(e?.avatar).toBe("https://x/p.jpg");
    expect(normalizeTikfinity({ event: "like", data: {} })).toBeNull();
  });
  it("applies per-user cooldown", () => {
    const c = new Cooldowns(1000);
    expect(c.allow("ana", 0)).toBe(true);
    expect(c.allow("ana", 500)).toBe(false);
    expect(c.allow("ana", 1000)).toBe(true);
  });
});

describe("Arena de Batalha", () => {
  it("lets each viewer join only once per round", () => {
    let s = battleCommand(newBattle(), a, "azul");
    s = battleCommand(s, a, "vermelho");
    expect(s.players).toHaveLength(1);
    expect(s.players[0]?.team).toBe("azul");
  });
  it("attacks reduce enemy life, defense absorbs, and zero life wins", () => {
    let s = battleCommand(battleCommand(newBattle(), a, "azul"), b, "vermelho");
    s = { ...s, phase: "running" };
    s = battleCommand(s, a, "atacar");
    expect(s.hp.vermelho).toBe(BATTLE_HP - 12);
    s = battleCommand(s, b, "defender");
    s = battleCommand(s, a, "atacar");
    expect(s.hp.vermelho).toBe(BATTLE_HP - 12);
    s = { ...s, hp: { ...s.hp, vermelho: 10 }, shield: { azul: 0, vermelho: 0 } };
    s = battleCommand(s, a, "atacar");
    expect(s.phase).toBe("ended");
    expect(s.winner).toBe("azul");
  });
  it("ignores commands before the battle starts and limits special", () => {
    let s = battleCommand(battleCommand(newBattle(), a, "azul"), b, "vermelho");
    expect(battleCommand(s, a, "atacar").hp.vermelho).toBe(BATTLE_HP);
    s = { ...s, phase: "running" };
    s = battleCommand(s, a, "especial", 0);
    expect(battleCommand(s, a, "especial", 5000).hp.vermelho).toBe(s.hp.vermelho);
  });
});

describe("Corrida dos Espectadores", () => {
  it("respects max runners and single entry", () => {
    let s = newRace(1);
    s = raceCommand(raceCommand(raceCommand(s, a, "correr"), a, "correr"), b, "correr");
    expect(s.runners).toHaveLength(1);
  });
  it("turbo makes a runner faster and the race ends with a podium", () => {
    let s = raceCommand(raceCommand(newRace(), a, "correr"), b, "correr");
    s = { ...s, phase: "running" };
    s = raceCommand(s, a, "turbo");
    s = raceTick(s, 1, () => 0.5);
    expect(s.runners[0]?.progress ?? 0).toBeGreaterThan(s.runners[1]?.progress ?? 0);
    for (let i = 0; i < 400 && s.phase === "running"; i++) s = raceTick(s, 0.5, () => 0.5);
    expect(s.phase).toBe("ended");
    expect(ranking(s)[0]?.user).toBe("ana");
  });
});

describe("battle config", () => {
  const a = { user: "a", nickname: "A" };
  const b = { user: "b", nickname: "B" };
  it("stops joining at the player cap", () => {
    const s = battleCommand(battleCommand(newBattle(500, 1), a, "azul"), b, "vermelho");
    expect(s.players).toHaveLength(1);
  });
  it("gives the round to the team with more life when time runs out", () => {
    let s = battleCommand(battleCommand(newBattle(500), a, "azul"), b, "vermelho");
    s = battleCommand({ ...s, phase: "running" }, a, "atacar", 0);
    const end = battleTimeout(s);
    expect(end.phase).toBe("ended");
    expect(end.winner).toBe("azul");
    expect(s.hp.vermelho).toBe(488);
  });
});

describe("visual interaction rules", () => {
  it("defense and special do not change life while paused", () => {
    let s = battleCommand(battleCommand(newBattle(), a, "azul"), b, "vermelho");
    s = { ...s, phase: "paused" };
    expect(battleCommand(s, a, "especial", 0)).toEqual(s);
    expect(battleCommand(s, b, "defender", 0)).toEqual(s);
  });
  it("jump clears an obstacle and directions change the lane", () => {
    let s = raceCommand(newRace(), a, "correr");
    s = {
      ...s,
      phase: "running",
      elapsed: 1,
      runners: s.runners.map((r) => ({ ...r, lane: 1, progress: 0.25 })),
    };
    const blocked = s.runners[0];
    if (!blocked) throw new Error("Missing runner");
    s = raceCommand(s, a, "pular");
    const jumping = s.runners[0];
    if (!jumping) throw new Error("Missing runner");
    expect(speedOf(jumping, 1)).toBeGreaterThan(speedOf(blocked, 1));
    expect(raceCommand(s, a, "esquerda").runners[0]?.lane).toBe(0);
    expect(raceCommand(s, a, "direita").runners[0]?.lane).toBe(2);
  });
  it("turbo is temporary and cannot be reused in the same race", () => {
    let s = raceCommand(newRace(), a, "correr");
    s = { ...s, phase: "running" };
    s = raceCommand(s, a, "turbo");
    const r = s.runners[0];
    if (!r) throw new Error("Missing runner");
    expect(speedOf(r, 1)).toBeGreaterThan(speedOf(r, 4));
    expect(raceCommand({ ...s, elapsed: 4 }, a, "turbo").runners[0]?.turboUntil).toBe(3);
  });
  it("Streamer.bot messages enter the same command pipeline", () => {
    const e = normalizeStreamerbot(
      {
        event: { source: "Twitch", type: "ChatMessage" },
        data: { message: { userId: "42", displayName: "Ana", message: "!azul" } },
      },
      100,
    );
    expect(e?.user).toBe("42");
    expect(e?.text).toBe("!azul");
    if (!e) throw new Error("Missing event");
    expect(
      battleCommand(newBattle(), e, parseCommand(e.text)?.name ?? "").players[0]?.nickname,
    ).toBe("Ana");
  });
});

describe("gift event safety", () => {
  it("waits for a completed gift streak and preserves provider IDs", () => {
    const data = {
      uniqueId: "ana",
      userId: "42",
      msgId: "gift-7",
      giftType: 1,
      giftName: "Rosa",
      repeatCount: 3,
      repeatEnd: false,
    };
    expect(normalizeTikfinity({ event: "gift", data }, 100)).toBeNull();
    const event = normalizeTikfinity({ event: "gift", data: { ...data, repeatEnd: true } }, 100);
    expect(event?.id).toBe("gift-7");
    expect(event?.user).toBe("42");
    expect(event?.gift).toEqual({ name: "Rosa", count: 3 });
    expect(parseCommand(event?.text ?? "")).toBeNull();
  });
});
