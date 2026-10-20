import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { getTickets } from "@/lib/api";
import { StatusBadge, CategoryChip, PriorityDot } from "@/components/verity/status-badge";
import { shortId, relativeTime } from "@/lib/format";
import { AlertCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/tickets/")({
  head: () => ({ meta: [{ title: "Tickets — Verity" }] }),
  component: TicketsList,
});

const STATUSES = ["all", "open", "in_progress", "resolved", "closed"] as const;

function TicketsList() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [status, setStatus] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");
  const [priority, setPriority] = useState<string>("all");
  const [q, setQ] = useState("");

  useEffect(() => {
    setLoading(true);
    setError(null);
    getTickets()
      .then((data) => { setTickets(data); setLoading(false); })
      .catch((e) => { setError(e.message ?? "Failed to load tickets"); setLoading(false); });
  }, [retryCount]);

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
        <button className="bg-warning hover:bg-warning/90 text-background font-medium px-4 py-2 rounded-md text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          New Ticket +
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex gap-1 border-b border-border">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`text-sm px-3 py-2 -mb-px border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                status === s
                  ? "border-warning text-warning"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {s === "all" ? "All" : s === "in_progress" ? "In Progress" : s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-surface border border-border rounded-md px-2 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
          className="bg-surface border border-border rounded-md px-2 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
          className="flex-1 min-w-[200px] bg-surface border border-border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-warning focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
      </div>

      <div className="bg-sidebar border border-border rounded-md overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-surface text-[10px] uppercase tracking-wider text-muted">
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
                <tr key={i} className="border-t border-border">
                  <td colSpan={7} className="px-4 py-4">
                    <div className="h-6 bg-surface animate-pulse rounded" />
                  </td>
                </tr>
              ))
            ) : error ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <AlertCircle className="h-6 w-6 text-destructive" />
                    <p className="text-sm">{error}</p>
                    <button
                      onClick={() => setRetryCount((c) => c + 1)}
                      className="text-xs text-primary hover:text-primary/80 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      Retry
                    </button>
                  </div>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-16 text-center">
                  <p className="font-display text-3xl text-muted">No tickets found.</p>
                  <p className="text-sm text-muted-foreground mt-2">Try adjusting your filters.</p>
                </td>
              </tr>
            ) : (
              filtered.map((t) => (
                <tr key={t.id} className="border-t border-border hover:bg-surface/60">
                  <td className="px-4 py-3 font-mono text-warning">
                    <Link to="/dashboard/tickets/$id" params={{ id: t.id }}>
                      {shortId(t.id)}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link to="/dashboard/tickets/$id" params={{ id: t.id }} className="text-foreground font-medium">
                      {t.subject}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-foreground">{t.customer_name}</p>
                    <p className="text-[11px] text-muted">{t.customer_email}</p>
                  </td>
                  <td className="px-4 py-3"><CategoryChip category={t.category} /></td>
                  <td className="px-4 py-3"><PriorityDot priority={t.priority} /></td>
                  <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                  <td className="px-4 py-3 font-mono text-xs text-muted">{relativeTime(t.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
