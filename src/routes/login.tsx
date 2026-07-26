import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ensureOwnProfile } from "@/lib/auth-hooks";
import { Logo } from "@/components/verity/logo";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In — Verity" },
      { name: "description", content: "Sign in to your Verity agent dashboard." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("agent@verity.ai");
  const [password, setPassword] = useState("verity123");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    let { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error && /invalid|credentials|not found/i.test(error.message)) {
      // Fallback: sign up the demo account on the fly
      const { error: signUpErr } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: email === "admin@verity.ai" ? "Admin" : "Agent",
          },
        },
      });
      if (signUpErr) {
        toast.error(signUpErr.message);
        setLoading(false);
        return;
      }
      const retry = await supabase.auth.signInWithPassword({ email, password });
      error = retry.error;
    }
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Welcome back.");
    // Staff access is granted by having a profile row; make sure it exists before entering.
    await ensureOwnProfile();
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      <div className="bg-[#111118] p-12 flex flex-col justify-between border-r border-[#2A2A38]">
        <Logo />
        <div className="max-w-md">
          <h1 className="font-display text-5xl leading-tight mb-8">
            Your team's
            <br />
            command center.
          </h1>
          <ul className="space-y-3 text-[#8A8A9A]">
            {[
              "Full ticket queue with conversation history",
              "Real-time status updates from Verity AI",
              "Analytics across all support categories",
            ].map((s) => (
              <li key={s} className="flex items-start gap-3">
                <span className="h-2 w-2 bg-[#E8B84B] mt-2 shrink-0" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-[#525260]">Verity — Support that actually knows.</p>
      </div>

      <div className="bg-[#09090E] p-12 flex items-center justify-center">
        <div className="w-full max-w-sm">
          <h2 className="font-display text-3xl mb-8">Sign in to Verity</h2>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-xs uppercase tracking-wider text-[#525260] block mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-[#111118] border border-[#2A2A38] rounded-md px-3 py-2.5 focus:outline-none focus:border-[#E8B84B]"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-[#525260] block mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full bg-[#111118] border border-[#2A2A38] rounded-md px-3 py-2.5 focus:outline-none focus:border-[#E8B84B]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#E8B84B] hover:bg-[#F0C660] text-[#09090E] font-medium py-2.5 rounded-md disabled:opacity-60"
            >
              {loading ? "..." : "Sign in"}
            </button>
          </form>
          <p className="text-xs text-[#525260] mt-6">
            Demo: agent@verity.ai / verity123 · admin@verity.ai / verity123
          </p>
          <p className="text-xs text-[#525260] mt-2">
            <Link to="/" className="hover:text-[#E8B84B]">← Back home</Link>
          </p>
        </div>
      </div>
    </div>
  );
}