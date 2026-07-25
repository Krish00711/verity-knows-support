import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useSession } from "@/lib/auth-hooks";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/settings")({
  head: () => ({ meta: [{ title: "Settings — Verity" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { profile } = useSession();
  const [tab, setTab] = useState<"profile" | "team" | "notifications">("profile");
  const isAdmin = profile?.role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex gap-1 border-b border-[#2A2A38]">
        {(["profile", "team", "notifications"] as const).map((t) => {
          if (t === "team" && !isAdmin) return null;
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`text-sm px-4 py-2 -mb-px border-b-2 capitalize transition-colors ${
                tab === t
                  ? "border-[#E8B84B] text-[#E8B84B]"
                  : "border-transparent text-[#8A8A9A] hover:text-[#F0EFE9]"
              }`}
            >
              {t}
            </button>
          );
        })}
      </div>

      {tab === "profile" && <ProfileTab profile={profile} />}
      {tab === "team" && isAdmin && <TeamTab />}
      {tab === "notifications" && <NotificationsTab />}
    </div>
  );
}

function ProfileTab({ profile }: { profile: any }) {
  const [name, setName] = useState(profile?.full_name || "");
  const save = async () => {
    if (!profile) return;
    const { error } = await supabase.from("profiles").update({ full_name: name }).eq("id", profile.id);
    if (error) return toast.error(error.message);
    toast.success("Settings saved.");
  };
  return (
    <div className="max-w-xl bg-[#111118] border border-[#2A2A38] rounded-md p-6 space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Full Name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-[#1C1C27] border border-[#2A2A38] rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#E8B84B]"
          />
        </Field>
        <Field label="Email">
          <input value={profile?.email ?? ""} disabled className="w-full bg-[#1C1C27]/60 border border-[#2A2A38] rounded-md px-3 py-2 text-sm text-[#525260]" />
        </Field>
      </div>
      <Field label="Role">
        <span className="inline-block text-xs uppercase tracking-wider px-2 py-1 border border-[#2A2A38] rounded-sm text-[#E8B84B]">
          {profile?.role ?? "agent"}
        </span>
      </Field>
      <div className="flex justify-end">
        <button onClick={save} className="bg-[#E8B84B] hover:bg-[#F0C660] text-[#09090E] font-medium text-sm px-4 py-2 rounded-md">
          Save changes
        </button>
      </div>
    </div>
  );
}

function TeamTab() {
  return (
    <div className="space-y-5">
      <div className="bg-[#111118] border border-[#2A2A38] rounded-md overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#1C1C27] text-[10px] uppercase tracking-wider text-[#525260]">
            <tr>
              <th className="text-left px-4 py-3">Name</th>
              <th className="text-left px-4 py-3">Email</th>
              <th className="text-left px-4 py-3">Role</th>
              <th className="text-left px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {[
              { n: "Priya S.", e: "priya@verity.ai", r: "Agent" },
              { n: "Marcus H.", e: "marcus@verity.ai", r: "Agent" },
              { n: "Sana K.", e: "sana@verity.ai", r: "Admin" },
            ].map((m) => (
              <tr key={m.e} className="border-t border-[#2A2A38]">
                <td className="px-4 py-3">{m.n}</td>
                <td className="px-4 py-3 text-[#8A8A9A]">{m.e}</td>
                <td className="px-4 py-3">
                  <span className="text-xs uppercase tracking-wider px-2 py-0.5 border border-[#2A2A38] rounded-sm text-[#E8B84B]">
                    {m.r}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs space-x-3">
                  <button className="text-[#8A8A9A] hover:text-[#E8B84B]">Change Role</button>
                  <button className="text-[#8A8A9A] hover:text-[#EF4444]">Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="bg-[#111118] border border-[#2A2A38] rounded-md p-6">
        <h4 className="text-sm font-medium mb-4">Invite Agent</h4>
        <div className="flex gap-2">
          <input placeholder="email@company.com" className="flex-1 bg-[#1C1C27] border border-[#2A2A38] rounded-md px-3 py-2 text-sm" />
          <select className="bg-[#1C1C27] border border-[#2A2A38] rounded-md px-3 py-2 text-sm">
            <option>Agent</option><option>Admin</option>
          </select>
          <button
            onClick={() => toast.success("Invitation sent.")}
            className="bg-[#E8B84B] hover:bg-[#F0C660] text-[#09090E] font-medium text-sm px-4 py-2 rounded-md"
          >
            Send Invite
          </button>
        </div>
      </div>
    </div>
  );
}

function NotificationsTab() {
  const items = [
    { k: "new_ticket", label: "New ticket created", def: true },
    { k: "assigned", label: "Ticket assigned to me", def: true },
    { k: "reply", label: "Customer replied", def: true },
    { k: "closed", label: "Ticket closed", def: false },
    { k: "daily", label: "Daily summary email", def: false },
  ];
  const [state, setState] = useState(() => Object.fromEntries(items.map((i) => [i.k, i.def])));
  return (
    <div className="max-w-xl bg-[#111118] border border-[#2A2A38] rounded-md p-6 divide-y divide-[#2A2A38]">
      {items.map((i) => (
        <div key={i.k} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
          <span className="text-sm">{i.label}</span>
          <button
            onClick={() => setState((s) => ({ ...s, [i.k]: !s[i.k] }))}
            className={`w-10 h-5 rounded-full transition-colors relative ${
              state[i.k] ? "bg-[#E8B84B]" : "bg-[#2A2A38]"
            }`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 bg-[#F0EFE9] rounded-full transition-transform ${
                state[i.k] ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
      ))}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-wider text-[#525260] block mb-2">{label}</label>
      {children}
    </div>
  );
}