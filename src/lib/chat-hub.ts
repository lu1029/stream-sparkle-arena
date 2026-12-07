// Browser-safe chat core: normalizes events (TikFinity local WebSocket or simulator), parses !commands and enforces per-user cooldowns.
import { giftDiamonds, type GiftInput } from "./games/gifts";
export type ChatEvent = {
  id: string;
  user: string;
  nickname: string;
  avatar?: string;
  platform: "tiktok" | "streamerbot" | "simulador";
  text: string;
  at: number;
  gift?: GiftInput;
};
export type Command = { name: string; args: string[] };

export const TIKFINITY_WS = "ws://localhost:21213/";

export function parseCommand(text: string): Command | null {
  const t = text.trim();
  if (!t.startsWith("!")) return null;
  const [head, ...args] = t.slice(1).split(/\s+/);
  const name = (head ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return /^[a-z0-9]{1,20}$/.test(name) ? { name, args } : null;
}

export function normalizeTikfinity(raw: unknown, now = Date.now()): ChatEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const msg = raw as { event?: unknown; data?: Record<string, unknown> };
  if (!msg.data || (msg.event !== "chat" && msg.event !== "gift")) return null;
  const d = msg.data;
  const user =
    typeof d["userId"] === "string" || typeof d["userId"] === "number"
      ? String(d["userId"])
      : typeof d["uniqueId"] === "string"
        ? d["uniqueId"]
        : "";
  if (msg.event === "gift" && d["giftType"] === 1 && d["repeatEnd"] !== true) return null;
  const rawCount = Number(d["repeatCount"] ?? 1);
  const count = Number.isFinite(rawCount) ? Math.max(1, Math.round(rawCount)) : 1;
  const rawDiamonds = Number(d["diamondCount"]);
  const gift =
    msg.event === "gift"
      ? {
          name: String(d["giftName"] ?? "Presente").slice(0, 60),
          count,
          ...(Number.isFinite(rawDiamonds) && rawDiamonds >= 0 ? { diamonds: Math.round(rawDiamonds) } : {}),
        }
      : undefined;
  const text = gift
    ? `${gift.name} × ${gift.count}`
    : typeof d["comment"] === "string"
      ? d["comment"].slice(0, 200)
      : "";
  if (!user || !text) return null;
  const nickname =
    typeof d["nickname"] === "string" && d["nickname"] ? d["nickname"].slice(0, 40) : user;
  const avatar =
    typeof d["profilePictureUrl"] === "string" && d["profilePictureUrl"].startsWith("https://")
      ? d["profilePictureUrl"]
      : undefined;
  return {
    id:
      typeof d["msgId"] === "string"
        ? d["msgId"]
        : `${user}-${now}-${Math.random().toString(36).slice(2, 7)}`,
    user,
    nickname,
    ...(avatar ? { avatar } : {}),
    platform: "tiktok",
    text,
    at: now,
    ...(gift ? { gift } : {}),
  };
}

export class Cooldowns {
  private last = new Map<string, number>();
  constructor(private ms: number) {}
  allow(key: string, now = Date.now()): boolean {
    const prev = this.last.get(key);
    if (prev !== undefined && now - prev < this.ms) return false;
    this.last.set(key, now);
    return true;
  }
  reset() {
    this.last.clear();
  }
}

// Streamer.bot WebSocket subscription: Twitch.ChatMessage and YouTube.Message.
export function normalizeStreamerbot(raw: unknown, now = Date.now()): ChatEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as { event?: { source?: string; type?: string }; data?: Record<string, unknown> };
  if (
    !m.data ||
    !(
      (m.event?.source === "Twitch" && m.event.type === "ChatMessage") ||
      (m.event?.source === "YouTube" && m.event.type === "Message")
    )
  )
    return null;
  const data = m.data;
  const d =
    data["message"] && typeof data["message"] === "object"
      ? (data["message"] as Record<string, unknown>)
      : data;
  const user = String(d["userId"] ?? data["userId"] ?? "");
  const text =
    typeof d["message"] === "string"
      ? d["message"]
      : typeof d["text"] === "string"
        ? d["text"]
        : "";
  if (!user || !text) return null;
  const nickname = String(d["displayName"] ?? d["username"] ?? data["userName"] ?? user).slice(
    0,
    40,
  );
  return {
    id: String(d["msgId"] ?? `${user}-${now}`),
    user,
    nickname,
    platform: "streamerbot",
    text: text.slice(0, 200),
    at: now,
  };
}
