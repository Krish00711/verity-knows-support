-- 1. Harden existing functions
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $function$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $function$;

REVOKE ALL ON FUNCTION public.set_updated_at() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon, authenticated;

-- 2. Staff check helper (SECURITY INVOKER: relies on profiles RLS -> own row)
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid())
$$;

GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated;

-- 3. tickets: staff-only access, no anon
DROP POLICY IF EXISTS "Anyone create tickets" ON public.tickets;
DROP POLICY IF EXISTS "Anyone view tickets" ON public.tickets;
DROP POLICY IF EXISTS "Auth delete tickets" ON public.tickets;
DROP POLICY IF EXISTS "Auth update tickets" ON public.tickets;

REVOKE ALL ON public.tickets FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tickets TO authenticated;
GRANT ALL ON public.tickets TO service_role;

CREATE POLICY "Staff view tickets" ON public.tickets
  FOR SELECT TO authenticated USING (public.is_staff());
CREATE POLICY "Staff create tickets" ON public.tickets
  FOR INSERT TO authenticated WITH CHECK (public.is_staff());
CREATE POLICY "Staff update tickets" ON public.tickets
  FOR UPDATE TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Staff delete tickets" ON public.tickets
  FOR DELETE TO authenticated USING (public.is_staff());

-- 4. messages: staff-only access, no anon
DROP POLICY IF EXISTS "Anyone insert messages" ON public.messages;
DROP POLICY IF EXISTS "Anyone view messages" ON public.messages;
DROP POLICY IF EXISTS "Auth update messages" ON public.messages;

REVOKE ALL ON public.messages FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;

CREATE POLICY "Staff view messages" ON public.messages
  FOR SELECT TO authenticated USING (public.is_staff());
CREATE POLICY "Staff insert messages" ON public.messages
  FOR INSERT TO authenticated WITH CHECK (public.is_staff());
CREATE POLICY "Staff update messages" ON public.messages
  FOR UPDATE TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

-- 5. profiles: own row only
DROP POLICY IF EXISTS "Profiles viewable" ON public.profiles;
CREATE POLICY "Users view own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

REVOKE ALL ON public.profiles FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

-- 6. knowledge_articles: public read, staff write
DROP POLICY IF EXISTS "Auth manage articles" ON public.knowledge_articles;
CREATE POLICY "Staff insert articles" ON public.knowledge_articles
  FOR INSERT TO authenticated WITH CHECK (public.is_staff());
CREATE POLICY "Staff update articles" ON public.knowledge_articles
  FOR UPDATE TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Staff delete articles" ON public.knowledge_articles
  FOR DELETE TO authenticated USING (public.is_staff());

GRANT SELECT ON public.knowledge_articles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.knowledge_articles TO authenticated;
GRANT ALL ON public.knowledge_articles TO service_role;