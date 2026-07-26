import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: "agent" | "admin";
};

export function useSession() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (u: User) => {
    const { data: p } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", u.id)
      .maybeSingle();
    if (p) return p as Profile;
    // First sign-in: create the caller's own profile row (role is forced to 'agent' by RLS).
    const { data: created } = await supabase
      .from("profiles")
      .insert({
        id: u.id,
        email: u.email ?? null,
        full_name:
          (u.user_metadata?.full_name as string | undefined) ??
          u.email?.split("@")[0] ??
          null,
        role: "agent",
      })
      .select("*")
      .maybeSingle();
    return (created as Profile | null) ?? null;
  };

  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!mounted) return;
      setUser(data.user);
      if (data.user) {
        setProfile(await loadProfile(data.user));
      }
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (_e, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        setProfile(await loadProfile(session.user));
      } else {
        setProfile(null);
      }
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { user, profile, loading };
}