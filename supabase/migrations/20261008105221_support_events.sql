CREATE TABLE public.support_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE SET NULL,
  customer_id UUID,
  actor_type TEXT,
  actor_id UUID,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.support_events TO authenticated;
GRANT SELECT, INSERT ON public.support_events TO anon;
GRANT ALL ON public.support_events TO service_role;
ALTER TABLE public.support_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone view events" ON public.support_events FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone insert events" ON public.support_events FOR INSERT TO anon, authenticated WITH CHECK (true);
