import { useCallback, useEffect, useRef, useState } from "react";
import {
  type ChatEvent,
  normalizeTikfinity,
  normalizeStreamerbot,
  TIKFINITY_WS,
} from "@/lib/chat-hub";
import { giftDiamonds } from "@/lib/games/gifts";
export type HubStatus = "off" | "connecting" | "on" | "retrying";
export function useChatHub(onEvent: (e: ChatEvent) => void) {
  const [status, setStatus] = useState<HubStatus>("off");
  const [error, setError] = useState("");
  const [feed, setFeed] = useState<ChatEvent[]>([]);
  const want = useRef(false);
  const ws = useRef<WebSocket | null>(null);
  const retry = useRef<number | undefined>(undefined);
  const config = useRef({ endpoint: TIKFINITY_WS, source: "tikfinity" });
  const handler = useRef(onEvent);
  handler.current = onEvent;
  const seen = useRef(new Set<string>());
  const push = useCallback((e: ChatEvent) => {
    if (seen.current.has(e.id)) return;
    seen.current.add(e.id);
    if (seen.current.size > 500) seen.current.delete(seen.current.values().next().value ?? "");
    setFeed((f) => [...f.slice(-60), e]);
    handler.current(e);
  }, []);
  const open = useCallback(
    function openSocket() {
      if (!want.current) return;
      setStatus((s) => (s === "retrying" ? s : "connecting"));
      try {
        const sock = new WebSocket(config.current.endpoint);
        ws.current = sock;
        sock.onopen = () => {
          if (ws.current !== sock) return;
          setStatus("on");
          setError("");
          if (config.current.source === "streamerbot")
            sock.send(
              JSON.stringify({
                request: "Subscribe",
                id: "livescope-chat",
                events: { Twitch: ["ChatMessage"], YouTube: ["Message"] },
              }),
            );
        };
        sock.onmessage = (m) => {
          if (ws.current !== sock) return;
          try {
            const raw: unknown = JSON.parse(String(m.data));
            const e =
              config.current.source === "streamerbot"
                ? normalizeStreamerbot(raw)
                : normalizeTikfinity(raw);
            if (e) push(e);
          } catch {
            /* malformed event */
          }
        };
        sock.onerror = () => {
          if (ws.current === sock)
            setError(
              "Conexão indisponível. Confira o aplicativo e a permissão de rede local do navegador.",
            );
        };
        sock.onclose = () => {
          if (ws.current !== sock) return;
          ws.current = null;
          if (want.current) {
            setStatus("retrying");
            retry.current = window.setTimeout(openSocket, 3000);
          } else setStatus("off");
        };
      } catch {
        setStatus("off");
        want.current = false;
        setError(
          "O navegador bloqueou este endereço. Confira a conexão segura e a permissão de rede local.",
        );
      }
    },
    [push],
  );
  const disconnect = useCallback(() => {
    want.current = false;
    window.clearTimeout(retry.current);
    const sock = ws.current;
    ws.current = null;
    sock?.close();
    setStatus("off");
  }, []);
  const connect = useCallback(
    (endpoint = TIKFINITY_WS, source = "tikfinity") => {
      disconnect();
      setError("");
      try {
        const u = new URL(endpoint);
        if (!["ws:", "wss:"].includes(u.protocol) || u.username || u.password) throw new Error();
      } catch {
        setError("Informe um endereço ws:// ou wss:// sem credenciais.");
        return;
      }
      config.current = { endpoint, source };
      want.current = true;
      open();
    },
    [open, disconnect],
  );
  useEffect(() => disconnect, [disconnect]);
  const simulate = useCallback(
    (nickname: string, text: string) => {
      const user =
        nickname
          .trim()
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "") || "visitante";
      push({
        id: crypto.randomUUID(),
        user,
        nickname,
        platform: "simulador",
        text,
        at: Date.now(),
      });
    },
    [push],
  );
  const simulateGift = useCallback(
    (nickname: string, name: string, count = 1) => {
      const user = nickname.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") || "visitante";
      push({
        id: crypto.randomUUID(), user, nickname, platform: "simulador",
        text: `${name} × ${count}`, at: Date.now(), gift: { name, count: Math.max(1, Math.round(count)), diamonds: giftDiamonds(name) },
      });
    },
    [push],
  );
  return { status, error, feed, connect, disconnect, simulate, simulateGift };
}
