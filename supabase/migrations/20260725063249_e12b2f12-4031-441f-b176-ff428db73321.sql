
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'agent' CHECK (role IN ('agent','admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO anon;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles viewable" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (NEW.id, NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1)),
    CASE WHEN NEW.email = 'admin@verity.ai' THEN 'admin' ELSE 'agent' END)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('technical','billing','account','general')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','closed')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tickets TO authenticated;
GRANT SELECT, INSERT ON public.tickets TO anon;
GRANT ALL ON public.tickets TO service_role;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone view tickets" ON public.tickets FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone create tickets" ON public.tickets FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Auth update tickets" ON public.tickets FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth delete tickets" ON public.tickets FOR DELETE TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER tickets_updated_at BEFORE UPDATE ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('customer','bot','agent')),
  sender_name TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.messages TO authenticated;
GRANT SELECT, INSERT ON public.messages TO anon;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone view messages" ON public.messages FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone insert messages" ON public.messages FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Auth update messages" ON public.messages FOR UPDATE TO authenticated USING (true);

CREATE TABLE public.knowledge_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  source_type TEXT NOT NULL CHECK (source_type IN ('faq','manual','transcript')),
  status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('indexed','processing')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.knowledge_articles TO authenticated;
GRANT SELECT ON public.knowledge_articles TO anon;
GRANT ALL ON public.knowledge_articles TO service_role;
ALTER TABLE public.knowledge_articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone view articles" ON public.knowledge_articles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Auth manage articles" ON public.knowledge_articles FOR ALL TO authenticated USING (true) WITH CHECK (true);

INSERT INTO public.tickets (id, customer_name, customer_email, subject, category, status, priority, created_at, updated_at) VALUES
('11111111-1111-1111-1111-000000000001','Sarah Chen','sarah.chen@acme.com','Cannot reset password','account','open','high', now() - interval '2 hours', now() - interval '1 hour'),
('11111111-1111-1111-1111-000000000002','Marcus Rivera','m.rivera@company.io','Duplicate charge on my invoice','billing','in_progress','high', now() - interval '5 hours', now() - interval '30 minutes'),
('11111111-1111-1111-1111-000000000003','Priya Patel','priya.p@example.com','API integration timing out','technical','open','medium', now() - interval '1 day', now() - interval '20 hours'),
('11111111-1111-1111-1111-000000000004','James Wu','j.wu@studio.co','How do I export my data?','general','resolved','low', now() - interval '2 days', now() - interval '1 day'),
('11111111-1111-1111-1111-000000000005','Elena Costa','elena@design.com','Two-factor auth locked me out','account','in_progress','high', now() - interval '3 hours', now() - interval '1 hour'),
('11111111-1111-1111-1111-000000000006','Yuki Tanaka','yuki.t@labs.jp','Refund request for annual plan','billing','open','medium', now() - interval '6 hours', now() - interval '2 hours'),
('11111111-1111-1111-1111-000000000007','David Okafor','d.okafor@works.com','Webhook returning 500 errors','technical','in_progress','high', now() - interval '8 hours', now() - interval '3 hours'),
('11111111-1111-1111-1111-000000000008','Anya Volkov','anya@ventures.io','Team seats and pricing','general','resolved','low', now() - interval '4 days', now() - interval '3 days'),
('11111111-1111-1111-1111-000000000009','Tom Fielding','tom.f@retail.com','SSO configuration help','technical','closed','medium', now() - interval '7 days', now() - interval '5 days'),
('11111111-1111-1111-1111-00000000000a','Nadia Rahim','nadia@agency.co','Update billing address','billing','resolved','low', now() - interval '2 days', now() - interval '1 day'),
('11111111-1111-1111-1111-00000000000b','Luca Rossi','luca.r@studio.it','Email notifications not arriving','technical','open','medium', now() - interval '4 hours', now() - interval '1 hour'),
('11111111-1111-1111-1111-00000000000c','Maya Johnson','maya.j@nonprofit.org','How does the trial work?','general','open','low', now() - interval '30 minutes', now() - interval '10 minutes');

INSERT INTO public.messages (ticket_id, sender_type, sender_name, content, created_at) VALUES
('11111111-1111-1111-1111-000000000001','customer','Sarah Chen','I clicked the reset password link but nothing happens.', now() - interval '2 hours'),
('11111111-1111-1111-1111-000000000001','bot','Verity AI','I''ve checked our systems — reset emails were briefly delayed. Please try again.', now() - interval '119 minutes'),
('11111111-1111-1111-1111-000000000001','customer','Sarah Chen','Still nothing. I need to log in urgently.', now() - interval '90 minutes'),
('11111111-1111-1111-1111-000000000001','bot','Verity AI','Escalating to our support team — you''ll hear back shortly.', now() - interval '85 minutes'),
('11111111-1111-1111-1111-000000000002','customer','Marcus Rivera','I was charged twice for November.', now() - interval '5 hours'),
('11111111-1111-1111-1111-000000000002','bot','Verity AI','I can see two charges. Creating a ticket for billing.', now() - interval '290 minutes'),
('11111111-1111-1111-1111-000000000002','agent','Priya S.','Refund initiated. 3-5 business days.', now() - interval '35 minutes'),
('11111111-1111-1111-1111-000000000003','customer','Priya Patel','POST requests to /v1/messages timing out at 30s.', now() - interval '1 day'),
('11111111-1111-1111-1111-000000000003','bot','Verity AI','Couldn''t find a matching KB entry. Ticket created.', now() - interval '23 hours'),
('11111111-1111-1111-1111-000000000003','customer','Priya Patel','Happening on all staging keys.', now() - interval '22 hours'),
('11111111-1111-1111-1111-000000000004','customer','James Wu','Where do I export my account data?', now() - interval '2 days'),
('11111111-1111-1111-1111-000000000004','bot','Verity AI','Settings → Data → Export creates a CSV bundle.', now() - interval '2 days' + interval '2 minutes'),
('11111111-1111-1111-1111-000000000004','customer','James Wu','Perfect, thanks!', now() - interval '2 days' + interval '10 minutes'),
('11111111-1111-1111-1111-000000000005','customer','Elena Costa','Lost my phone with the authenticator.', now() - interval '3 hours'),
('11111111-1111-1111-1111-000000000005','bot','Verity AI','For security an agent needs to verify identity before resetting 2FA.', now() - interval '179 minutes'),
('11111111-1111-1111-1111-000000000005','agent','Marcus H.','Emailing you verification steps now.', now() - interval '1 hour'),
('11111111-1111-1111-1111-000000000006','customer','Yuki Tanaka','I''d like to cancel the annual plan.', now() - interval '6 hours'),
('11111111-1111-1111-1111-000000000006','bot','Verity AI','Full refund within 30 days of purchase. Ticket created.', now() - interval '350 minutes'),
('11111111-1111-1111-1111-000000000007','customer','David Okafor','Webhooks returning 500 for the last hour.', now() - interval '8 hours'),
('11111111-1111-1111-1111-000000000007','bot','Verity AI','Escalating — this looks like a systemic issue.', now() - interval '470 minutes'),
('11111111-1111-1111-1111-000000000007','agent','Priya S.','SSL cert expired on your side. Details in email.', now() - interval '3 hours'),
('11111111-1111-1111-1111-000000000008','customer','Anya Volkov','How many seats does team plan include?', now() - interval '4 days'),
('11111111-1111-1111-1111-000000000008','bot','Verity AI','5 seats starting; $12/mo per extra seat.', now() - interval '4 days' + interval '1 minute'),
('11111111-1111-1111-1111-000000000008','customer','Anya Volkov','Great, thanks!', now() - interval '4 days' + interval '3 minutes'),
('11111111-1111-1111-1111-000000000009','customer','Tom Fielding','Need SAML SSO help with Okta.', now() - interval '7 days'),
('11111111-1111-1111-1111-000000000009','bot','Verity AI','Linked our SSO guide.', now() - interval '7 days' + interval '1 minute'),
('11111111-1111-1111-1111-000000000009','customer','Tom Fielding','Sorted — working.', now() - interval '5 days'),
('11111111-1111-1111-1111-00000000000a','customer','Nadia Rahim','Update my billing address please.', now() - interval '2 days'),
('11111111-1111-1111-1111-00000000000a','bot','Verity AI','Settings → Billing → Address.', now() - interval '2 days' + interval '1 minute'),
('11111111-1111-1111-1111-00000000000a','customer','Nadia Rahim','Done, thanks!', now() - interval '2 days' + interval '5 minutes'),
('11111111-1111-1111-1111-00000000000b','customer','Luca Rossi','No notification emails for 3 days.', now() - interval '4 hours'),
('11111111-1111-1111-1111-00000000000b','bot','Verity AI','Emails are bouncing. Creating a ticket.', now() - interval '230 minutes'),
('11111111-1111-1111-1111-00000000000c','customer','Maya Johnson','How long is the free trial?', now() - interval '30 minutes'),
('11111111-1111-1111-1111-00000000000c','bot','Verity AI','14-day free trial, no card required.', now() - interval '29 minutes'),
('11111111-1111-1111-1111-00000000000c','customer','Maya Johnson','Perfect.', now() - interval '20 minutes');

INSERT INTO public.knowledge_articles (title, content, source_type, status, created_at) VALUES
('Password Reset Flow','Step-by-step guide for resetting passwords securely.','faq','indexed', now() - interval '10 days'),
('Refund Policy','Full refunds within 30 days of purchase, prorated after.','manual','indexed', now() - interval '15 days'),
('API Rate Limits','Standard: 100 req/min. Pro: 1000 req/min. Enterprise: custom.','manual','indexed', now() - interval '20 days'),
('SSO Configuration Guide','SAML SSO setup with Okta, Azure AD, Google Workspace.','manual','indexed', now() - interval '30 days'),
('Common Billing Questions','Duplicate charges, invoice access, subscription changes.','faq','processing', now() - interval '2 hours');
