import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { ChatEvent } from "@/lib/chat-hub";
import { toLiveEventInput, type LiveEventInput } from "@/lib/live-history";
import { createLiveMatch, finishLiveMatch, saveLiveEvents } from "@/lib/live-history.functions";
import { useLiveUser } from "@/hooks/use-live-user";

export function useLiveRecorder(enabled: boolean) {
  const { signedIn, loading } = useLiveUser();
  const saveEvents = useServerFn(saveLiveEvents);
  const createMatch = useServerFn(createLiveMatch);
  const finishMatch = useServerFn(finishLiveMatch);
  const queue = useRef<LiveEventInput[]>([]);
  const matchId = useRef<string | null>(null);
  const flushing = useRef(false);
  const [savedEvents, setSavedEvents] = useState(0);
  const [error, setError] = useState("");

  const flush = useCallback(async () => {
    if (!enabled || !signedIn || flushing.current || queue.current.length === 0) return;
    flushing.current = true;
    const events = queue.current.splice(0, 100);
    try {
      const result = await saveEvents({ data: { matchId: matchId.current, events } });
      setSavedEvents((count) => count + result.saved);
      setError("");
    } catch {
      queue.current.unshift(...events);
      setError("O histórico não foi salvo. Confira sua conexão e tente novamente.");
    } finally {
      flushing.current = false;
    }
  }, [enabled, signedIn, saveEvents]);

  useEffect(() => {
    if (!enabled || !signedIn) return;
    const id = window.setInterval(() => void flush(), 1500);
    return () => window.clearInterval(id);
  }, [enabled, signedIn, flush]);

  const record = useCallback((event: ChatEvent) => {
    if (!enabled || !signedIn) return;
    queue.current.push(toLiveEventInput(event));
    if (queue.current.length > 500) queue.current.splice(0, queue.current.length - 500);
  }, [enabled, signedIn]);

  const begin = useCallback(async (game: "batalha" | "corrida" | "presidentes" | "palavra" | "mira" | "clubes", participants: number) => {
    if (!enabled || !signedIn) return null;
    try {
      const result = await createMatch({ data: { game, participants } });
      matchId.current = result.id;
      setError("");
      return result.id;
    } catch {
      setError("A partida está funcionando, mas o registro não foi iniciado.");
      return null;
    }
  }, [enabled, signedIn, createMatch]);

  const finish = useCallback(async (winner: string, participants: number) => {
    const id = matchId.current;
    if (!enabled || !signedIn || !id) return;
    try {
      await flush();
      await finishMatch({ data: { id, winner, participants } });
      matchId.current = null;
      setError("");
    } catch {
      setError("O resultado ainda não foi salvo. Atualize o histórico em instantes.");
    }
  }, [enabled, signedIn, finishMatch, flush]);

  return { record, begin, finish, matchId, savedEvents, error, signedIn, loading };
}
