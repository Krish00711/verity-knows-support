-- ============================================================
-- Verity: Company-Aware Architecture Migration
-- ============================================================

-- 1. companies
CREATE TABLE IF NOT EXISTS public.companies (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT,
  status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.companies TO anon, authenticated;
GRANT ALL ON public.companies TO service_role;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone view active companies" ON public.companies
  FOR SELECT USING (status = 'active');

-- 2. company_members
CREATE TABLE IF NOT EXISTS public.company_members (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role        TEXT NOT NULL DEFAULT 'agent' CHECK (role IN ('admin','agent')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(company_id, user_id)
);
GRANT SELECT ON public.company_members TO authenticated;
GRANT ALL ON public.company_members TO service_role;
ALTER TABLE public.company_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view own membership" ON public.company_members
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- 3. Seed actual companies with stable IDs
INSERT INTO public.companies (id, name, slug, description) VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'Viscova',
    'viscova',
    'AI-native application security infrastructure for building, securing, deploying, and continuously monitoring software.'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'DomeLink',
    'domelink',
    'Home-design platform connecting families with verified architects and transparent architecture packages.'
  )
ON CONFLICT (slug) DO NOTHING;

-- 4. Add company_id to knowledge_articles (nullable to avoid breaking existing rows)
ALTER TABLE public.knowledge_articles
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE;

-- Assign existing articles to Acme Electronics
UPDATE public.knowledge_articles
  SET company_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  WHERE company_id IS NULL;

-- Fix source_type CHECK to include 'pdf'
ALTER TABLE public.knowledge_articles
  DROP CONSTRAINT IF EXISTS knowledge_articles_source_type_check;
ALTER TABLE public.knowledge_articles
  ADD CONSTRAINT knowledge_articles_source_type_check
  CHECK (source_type IN ('faq','manual','transcript','pdf'));

-- 5. Add company_id to tickets (nullable for backward compat)
ALTER TABLE public.tickets
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES public.companies(id) ON DELETE SET NULL;

-- Assign existing seed tickets to Acme Electronics
UPDATE public.tickets
  SET company_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  WHERE company_id IS NULL;

-- 6. updated_at trigger for companies
CREATE OR REPLACE FUNCTION public.set_companies_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER companies_updated_at BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.set_companies_updated_at();
