import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const gameSchema = z.enum(["batalha", "corrida", "presidentes", "palavra", "mira", "clubes"]);
const eventSchema = z.object({
  providerEventId: z.string().min(1).max(160),
  platform: z.enum(["tiktok", "streamerbot", "simulador"]),
  nickname: z.string().min(1).max(80),
  kind: z.enum(["chat", "gift"]),
  text: z.string().max(500),
  giftName: z.string().max(100).optional(),
  giftCount: z.number().int().min(1).max(100000).optional(),
  occurredAt: z.string().datetime(),
  isTest: z.boolean(),
});

export const saveLiveEvents = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ matchId: z.string().uuid().nullable().optional(), events: z.array(eventSchema).min(1).max(100) }))
  .handler(async ({ data, context }) => {
    const rows = data.events.map((event) => ({
      user_id: context.userId,
      match_id: data.matchId ?? null,
      provider_event_id: event.providerEventId,
      platform: event.platform,
      nickname: event.nickname,
      kind: event.kind,
      text: event.text,
      gift_name: event.giftName ?? null,
      gift_count: event.giftCount ?? null,
      occurred_at: event.occurredAt,
      is_test: event.isTest,
    }));
    const { data: saved, error } = await context.supabase
      .from("live_events")
      .upsert(rows, { onConflict: "user_id,platform,provider_event_id", ignoreDuplicates: true })
      .select("id");
    if (error) throw new Error("Não foi possível salvar os eventos.");
    return { saved: saved?.length ?? 0 };
  });

export const createLiveMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ game: gameSchema, participants: z.number().int().min(0).max(50), startedAt: z.string().datetime().optional() }))
  .handler(async ({ data, context }) => {
    const { data: match, error } = await context.supabase
      .from("live_matches")
      .insert({
        user_id: context.userId,
        game: data.game,
        participants: data.participants,
        started_at: data.startedAt ?? new Date().toISOString(),
        status: "running",
      })
      .select("id")
      .single();
    if (error || !match) throw new Error("Não foi possível iniciar o registro da partida.");
    return { id: match.id };
  });

export const finishLiveMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), winner: z.string().min(1).max(120), participants: z.number().int().min(0).max(50), endedAt: z.string().datetime().optional() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("live_matches")
      .update({ winner: data.winner, participants: data.participants, ended_at: data.endedAt ?? new Date().toISOString(), status: "ended", updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error("Não foi possível salvar o resultado.");
    return { ok: true };
  });

export const listLiveHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ matchId: z.string().uuid().optional(), eventLimit: z.number().int().min(1).max(200).default(100) }))
  .handler(async ({ data, context }) => {
    const matchesQuery = context.supabase.from("live_matches").select("id, game, status, winner, participants, started_at, ended_at").order("started_at", { ascending: false }).limit(50);
    let eventsQuery = context.supabase.from("live_events").select("id, match_id, provider_event_id, platform, nickname, kind, text, gift_name, gift_count, occurred_at, is_test").order("occurred_at", { ascending: false }).limit(data.eventLimit);
    if (data.matchId) eventsQuery = eventsQuery.eq("match_id", data.matchId);
    const [{ data: matches, error: matchError }, { data: events, error: eventError }] = await Promise.all([matchesQuery, eventsQuery]);
    if (matchError || eventError) throw new Error("Não foi possível carregar o histórico.");
    return {
      matches: (matches ?? []).map((match) => ({ id: match.id, game: ["corrida", "presidentes", "palavra", "mira", "clubes"].includes(match.game) ? match.game as "corrida" | "presidentes" | "palavra" | "mira" | "clubes" : "batalha" as const, status: match.status === "ended" ? "ended" as const : "running" as const, winner: match.winner, participants: match.participants, startedAt: match.started_at, endedAt: match.ended_at })),
      events: (events ?? []).map((event) => ({ id: event.id, matchId: event.match_id, providerEventId: event.provider_event_id, platform: event.platform === "streamerbot" ? "streamerbot" as const : event.platform === "simulador" ? "simulador" as const : "tiktok" as const, nickname: event.nickname, kind: event.kind === "gift" ? "gift" as const : "chat" as const, text: event.text, ...(event.gift_name ? { giftName: event.gift_name } : {}), ...(event.gift_count !== null ? { giftCount: event.gift_count } : {}), occurredAt: event.occurred_at, isTest: event.is_test })),
    };
  });
