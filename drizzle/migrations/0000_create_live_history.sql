CREATE TABLE public.live_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  game TEXT NOT NULL CHECK (game IN ('batalha', 'corrida')),
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'ended')),
  winner TEXT,
  participants INTEGER NOT NULL DEFAULT 0 CHECK (participants >= 0),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_matches TO authenticated;
GRANT ALL ON public.live_matches TO service_role;
ALTER TABLE public.live_matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own matches" ON public.live_matches FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users can create own matches" ON public.live_matches FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users can update own matches" ON public.live_matches FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users can delete own matches" ON public.live_matches FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX live_matches_user_started_idx ON public.live_matches (user_id, started_at DESC);

CREATE TABLE public.live_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  match_id UUID REFERENCES public.live_matches(id) ON DELETE SET NULL,
  provider_event_id TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('tiktok', 'streamerbot', 'simulador')),
  nickname TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('chat', 'gift')),
  text TEXT NOT NULL DEFAULT '',
  gift_name TEXT,
  gift_count INTEGER CHECK (gift_count IS NULL OR gift_count > 0),
  occurred_at TIMESTAMPTZ NOT NULL,
  is_test BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, platform, provider_event_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_events TO authenticated;
GRANT ALL ON public.live_events TO service_role;
ALTER TABLE public.live_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own events" ON public.live_events FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users can create own events" ON public.live_events FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (match_id IS NULL OR EXISTS (SELECT 1 FROM public.live_matches m WHERE m.id = match_id AND m.user_id = (select auth.uid()))));
CREATE POLICY "Users can update own events" ON public.live_events FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users can delete own events" ON public.live_events FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX live_events_user_occurred_idx ON public.live_events (user_id, occurred_at DESC);
CREATE INDEX live_events_match_occurred_idx ON public.live_events (match_id, occurred_at);