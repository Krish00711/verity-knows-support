import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { StatusBadge, CategoryChip, PriorityDot } from "@/components/verity/status-badge";
import { shortId, relativeTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/dashboard/tickets/")({
  head: () => ({ meta: [{ title: "Tickets — Verity" }] }),
  component: TicketsList,
});

const STATUSES = ["all", "open", "in_progress", "resolved", "closed"] as const;

function TicketsList() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");
  const [priority, setPriority] = useState<string>("all");
  const [q, setQ] = useState("");

  useEffect(() => {
    supabase
      .from("tickets")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setTickets(data ?? []);
        setLoading(false);
      });
  }, []);

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (status !== "all" && t.status !== status) return false;
      if (category !== "all" && t.category !== category) return false;
      if (priority !== "all" && t.priority !== priority) return false;
      if (q && !`${t.subject} ${t.customer_name}`.toLowerCase().includes(q.toLowerCase()))
        return false;
      return true;
    });
  }, [tickets, status, category, priority, q]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div />
        <button className="bg-[#E8B84B] hover:bg-[#F0C660] text-[#09090E] font-medium px-4 py-2 rounded-md text-sm">
          New Ticket +
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex gap-1 border-b border-[#2A2A38]">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`text-sm px-3 py-2 -mb-px border-b-2 transition-colors ${
                status === s
                  ? "border-[#E8B84B] text-[#E8B84B]"
                  : "border-transparent text-[#8A8A9A] hover:text-[#F0EFE9]"
              }`}
            >
              {s === "all" ? "All" : s === "in_progress" ? "In Progress" : s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-[#1C1C27] border border-[#2A2A38] rounded-md px-2 py-1.5 text-sm"
        >
          <option value="all">All Categories</option>
          <option value="technical">Technical</option>
          <option value="billing">Billing</option>
          <option value="account">Account</option>
          <option value="general">General</option>
        </select>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="bg-[#1C1C27] border border-[#2A2A38] rounded-md px-2 py-1.5 text-sm"
        >
          <option value="all">All Priority</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by subject or customer..."
          className="flex-1 min-w-[200px] bg-[#1C1C27] border border-[#2A2A38] rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-[#E8B84B]"
        />
      </div>

      <div className="bg-[#111118] border border-[#2A2A38] rounded-md overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#1C1C27] text-[10px] uppercase tracking-wider text-[#525260]">
            <tr>
              <th className="text-left px-4 py-3">#</th>
              <th className="text-left px-4 py-3">Subject</th>
              <th className="text-left px-4 py-3">Customer</th>
              <th className="text-left px-4 py-3">Category</th>
              <th className="text-left px-4 py-3">Priority</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [1, 2, 3, 4].map((i) => (
                <tr key={i} className="border-t border-[#2A2A38]">
                  <td colSpan={7} className="px-4 py-4">
                    <div className="h-6 bg-[#1C1C27] animate-pulse rounded" />
                  </td>
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-16 text-center">
                  <p className="font-display text-3xl text-[#525260]">No tickets found.</p>
                  <p className="text-sm text-[#8A8A9A] mt-2">Try adjusting your filters.</p>
                </td>
              </tr>
            ) : (
              filtered.map((t) => (
                <tr key={t.id} className="border-t border-[#2A2A38] hover:bg-[#1C1C27]/60">
                  <td className="px-4 py-3 font-mono text-[#E8B84B]">
                    <Link to="/dashboard/tickets/$id" params={{ id: t.id }}>
                      {shortId(t.id)}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link to="/dashboard/tickets/$id" params={{ id: t.id }} className="text-[#F0EFE9] font-medium">
                      {t.subject}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-[#F0EFE9]">{t.customer_name}</p>
                    <p className="text-[11px] text-[#525260]">{t.customer_email}</p>
                  </td>
                  <td className="px-4 py-3"><CategoryChip category={t.category} /></td>
                  <td className="px-4 py-3"><PriorityDot priority={t.priority} /></td>
                  <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                  <td className="px-4 py-3 font-mono text-xs text-[#525260]">{relativeTime(t.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}