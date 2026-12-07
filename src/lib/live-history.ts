import type { ChatEvent } from "@/lib/chat-hub";

export type LiveEventInput = {
  providerEventId: string;
  platform: ChatEvent["platform"];
  nickname: string;
  kind: "chat" | "gift";
  text: string;
  giftName?: string;
  giftCount?: number;
  occurredAt: string;
  isTest: boolean;
};

export type SavedLiveEvent = LiveEventInput & {
  id: string;
  matchId: string | null;
};

export type SavedLiveMatch = {
  id: string;
  game: "batalha" | "corrida" | "presidentes" | "palavra" | "mira" | "clubes";
  status: "running" | "ended";
  winner: string | null;
  participants: number;
  startedAt: string;
  endedAt: string | null;
};

export function toLiveEventInput(event: ChatEvent): LiveEventInput {
  return {
    providerEventId: event.id.slice(0, 160),
    platform: event.platform,
    nickname: event.nickname.slice(0, 80),
    kind: event.gift ? "gift" : "chat",
    text: event.text.slice(0, 500),
    ...(event.gift
      ? { giftName: event.gift.name.slice(0, 100), giftCount: Math.max(1, event.gift.count) }
      : {}),
    occurredAt: new Date(event.at).toISOString(),
    isTest: event.platform === "simulador",
  };
}

export function formatEventsForAI(events: SavedLiveEvent[]): string {
  return events
    .slice()
    .reverse()
    .map((event) => {
      const time = new Date(event.occurredAt).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      const test = event.isTest ? " [TESTE]" : "";
      const body = event.kind === "gift" ? `enviou ${event.giftName} x${event.giftCount}` : `: ${event.text}`;
      return `${time} ${event.nickname}${test} ${body}`;
    })
    .join("\n")
    .slice(0, 30000);
}
