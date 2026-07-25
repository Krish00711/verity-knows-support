import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth-hooks";
import { StatusBadge, CategoryChip } from "@/components/verity/status-badge";
import { shortId, relativeTime, todayDateStr } from "@/lib/format";
import { LineChart, Line, ResponsiveContainer, XAxis, Tooltip } from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({ meta: [{ title: "Overview — Verity Dashboard" }] }),
  component: Overview,
});

function CountUp({ value }: { value: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const dur = 800;
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setN(Math.round(p * value));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{n}</>;
}

function StatCard({
  label,
  value,
  trend,
  isNumeric = true,
}: {
  label: string;
  value: number | string;
  trend?: string;
  isNumeric?: boolean;
}) {
  return (
    <div className="bg-[#111118] border border-[#2A2A38] rounded-md p-6">
      <p className="text-[10px] uppercase tracking-[0.2em] text-[#525260] mb-3">{label}</p>
      <p className="font-display text-4xl text-[#F0EFE9]">
        {isNumeric ? <CountUp value={value as number} /> : value}
      </p>
      {trend && <p className="text-xs text-[#3ECF8E] mt-2">{trend}</p>}
    </div>
  );
}

function Overview() {
  const { profile } = useSession();
  const [stats, setStats] = useState({ open: 0, resolved: 0 });
  const [recent, setRecent] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const [{ count: open }, { count: resolved }, { data: rec }] = await Promise.all([
        supabase.from("tickets").select("*", { count: "exact", head: true }).eq("status", "open"),
        supabase.from("tickets").select("*", { count: "exact", head: true }).eq("status", "resolved"),
        supabase.from("tickets").select("*").order("created_at", { ascending: false }).limit(5),
      ]);
      setStats({ open: open ?? 0, resolved: resolved ?? 0 });
      setRecent(rec ?? []);
    })();
  }, []);

  const hourly = Array.from({ length: 24 }, (_, h) => ({
    hour: `${h}:00`,
    v: Math.round(3 + Math.sin(h / 3) * 4 + Math.random() * 3),
  }));

  const greet =
    new Date().getHours() < 12
      ? "morning"
      : new Date().getHours() < 18
      ? "afternoon"
      : "evening";

  return (
    <div className="space-y-10">
      <div>
        <h2 className="font-display text-4xl">
          Good {greet}, {profile?.full_name?.split(" ")[0] || "there"}.
        </h2>
        <p className="text-sm font-mono text-[#525260] mt-1">{todayDateStr()}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Open Tickets" value={stats.open} trend="↑ 3 from yesterday" />
        <StatCard label="Resolved Today" value={stats.resolved} trend="↑ 8 this week" />
        <StatCard label="Avg Response Time" value="2.4s" isNumeric={false} trend="↓ 0.3s vs last week" />
        <StatCard label="AI Resolution Rate" value="68%" isNumeric={false} trend="↑ 4% vs last week" />
      </div>

      <section>
        <div className="flex items-center justify-between mb-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#525260]">Recent Tickets</p>
          <Link
            to="/dashboard/tickets"
            className="text-xs text-[#E8B84B] hover:text-[#F0C660]"
          >
            View all tickets →
          </Link>
        </div>
        <div className="bg-[#111118] border border-[#2A2A38] rounded-md overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[#1C1C27] text-[10px] uppercase tracking-wider text-[#525260]">
              <tr>
                <th className="text-left px-4 py-3">ID</th>
                <th className="text-left px-4 py-3">Subject</th>
                <th className="text-left px-4 py-3">Customer</th>
                <th className="text-left px-4 py-3">Category</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Time</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((t) => (
                <tr
                  key={t.id}
                  className="border-t border-[#2A2A38] hover:bg-[#1C1C27]/60 cursor-pointer"
                  onClick={() => (window.location.href = `/dashboard/tickets/${t.id}`)}
                >
                  <td className="px-4 py-3 font-mono text-[#E8B84B]">{shortId(t.id)}</td>
                  <td className="px-4 py-3 text-[#F0EFE9] max-w-xs truncate">{t.subject}</td>
                  <td className="px-4 py-3 text-[#8A8A9A]">{t.customer_name}</td>
                  <td className="px-4 py-3"><CategoryChip category={t.category} /></td>
                  <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                  <td className="px-4 py-3 font-mono text-xs text-[#525260]">{relativeTime(t.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <p className="text-[10px] uppercase tracking-[0.2em] text-[#525260] mb-4">Verity AI Status</p>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-[#111118] border border-[#2A2A38] rounded-md p-6">
            <p className="text-xs text-[#8A8A9A] mb-1">Conversations today</p>
            <p className="font-display text-3xl">47</p>
          </div>
          <div className="bg-[#111118] border border-[#2A2A38] rounded-md p-6">
            <p className="text-xs text-[#8A8A9A] mb-1">Auto-resolved</p>
            <p className="font-display text-3xl">31 <span className="text-sm text-[#3ECF8E]">(66%)</span></p>
          </div>
          <div className="bg-[#111118] border border-[#2A2A38] rounded-md p-6 md:col-span-1">
            <p className="text-xs text-[#8A8A9A] mb-2">Hourly volume</p>
            <div className="h-16">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={hourly}>
                  <XAxis dataKey="hour" hide />
                  <Tooltip contentStyle={{ background: "#1C1C27", border: "1px solid #2A2A38", fontSize: 12 }} />
                  <Line type="monotone" dataKey="v" stroke="#E8B84B" strokeWidth={1.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}