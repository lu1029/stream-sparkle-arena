// Browser-safe rules for free chat narration (Web Speech API) and chat-driven live actions.
import type { ChatEvent } from "./chat-hub";
import { parseCommand } from "./chat-hub";

export type VoiceSettings = {
  comments: boolean; gifts: boolean; onlyCommand: boolean; minDiamonds: number;
  maxLength: number; blocked: string[]; rate: number; voice: string;
};
export const DEFAULT_VOICE: VoiceSettings = { comments: true, gifts: true, onlyCommand: false, minDiamonds: 1, maxLength: 120, blocked: [], rate: 1, voice: "" };

const LINK = /(https?:\/\/|www\.)\S+/gi;
export function cleanSpeech(text: string, max = 120): string {
  return text.replace(LINK, "link").replace(/(.)\1{4,}/g, "$1$1$1").replace(/\s+/g, " ").trim().slice(0, max);
}
const fold = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Returns the sentence to speak, or null when settings say this event stays silent. */
export function speechFor(e: ChatEvent, s: VoiceSettings): string | null {
  const nick = cleanSpeech(e.nickname, 30) || "Alguém";
  if (e.gift) {
    if (!s.gifts) return null;
    const total = (e.gift.diamonds ?? 1) * e.gift.count;
    if (total < s.minDiamonds) return null;
    return `${nick} enviou ${e.gift.count > 1 ? `${e.gift.count} ` : ""}${cleanSpeech(e.gift.name, 40)}. Obrigado!`;
  }
  if (!s.comments) return null;
  let text = e.text.trim();
  if (s.onlyCommand) {
    const m = /^!(falar|tts)\s+(.+)/i.exec(text);
    if (!m?.[2]) return null;
    text = m[2];
  } else if (text.startsWith("!")) return null;
  const folded = fold(text);
  if (s.blocked.some((w) => w && folded.includes(fold(w)))) return null;
  const clean = cleanSpeech(text, s.maxLength);
  return clean ? `${nick} disse: ${clean}` : null;
}

export type LiveAction =
  | { type: "festa"; by: string }
  | { type: "destaque"; by: string; text: string }
  | { type: "voto"; by: string; option: 1 | 2 };
export type ControlSettings = { festa: boolean; destaque: boolean; enquete: boolean };
export const DEFAULT_CONTROL: ControlSettings = { festa: true, destaque: true, enquete: true };

/** Maps chat commands to live actions the streamer allowed. Votes accept "1"/"2" or !voto 1 while a poll is open. */
export function actionFor(e: ChatEvent, s: ControlSettings, pollOpen: boolean): LiveAction | null {
  const by = cleanSpeech(e.nickname, 30) || "Alguém";
  const plain = e.text.trim();
  if (e.gift) return null;
  if (pollOpen && s.enquete && (plain === "1" || plain === "2")) return { type: "voto", by: e.user, option: plain === "1" ? 1 : 2 };
  const cmd = parseCommand(plain);
  if (!cmd) return null;
  if (cmd.name === "festa" && s.festa) return { type: "festa", by };
  if (cmd.name === "destaque" && s.destaque) { const text = cleanSpeech(cmd.args.join(" "), 80); return text ? { type: "destaque", by, text } : null; }
  if (cmd.name === "voto" && pollOpen && s.enquete && (cmd.args[0] === "1" || cmd.args[0] === "2")) return { type: "voto", by: e.user, option: cmd.args[0] === "1" ? 1 : 2 };
  return null;
}

export type Poll = { question: string; options: [string, string]; votes: Record<string, 1 | 2>; open: boolean };
export function vote(p: Poll, user: string, option: 1 | 2): Poll {
  return p.open ? { ...p, votes: { ...p.votes, [user]: option } } : p;
}
export function tally(p: Poll): [number, number] {
  const v = Object.values(p.votes);
  return [v.filter((x) => x === 1).length, v.filter((x) => x === 2).length];
}
