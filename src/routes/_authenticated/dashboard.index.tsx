import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth-hooks";
import { StatusBadge, CategoryChip, PriorityDot } from "@/components/verity/status-badge";
import { shortId, relativeTime, todayDateStr } from "@/lib/format";
import {
  getAnalytics,
  getKnowledgeArticles,
  type Analytics,
  type KnowledgeArticle,
} from "@/lib/api";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Ticket,
  BookOpen,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Sparkles,
  BarChart3,
  ExternalLink,
  Inbox,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({ meta: [{ title: "Overview — Verity Dashboard" }] }),
  component: Overview,
});

function CountUp({ value }: { value: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const dur = 600;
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

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
  subtext?: string;
}

function StatCard({ label, value, icon: Icon, accentColor, subtext }: StatCardProps) {
  return (
    <div className="bg-surface border border-border rounded-lg p-5 transition-all hover:border-primary/40 hover:shadow-lg relative overflow-hidden group">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">{label}</p>
        <div
          className={`h-8 w-8 rounded-md flex items-center justify-center ${accentColor} transition-transform group-hover:scale-105`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="flex items-baseline gap-2">
        <p className="font-display text-3xl lg:text-4xl text-foreground">
          <CountUp value={value} />
        </p>
      </div>
      {subtext && <p className="text-xs text-muted-foreground mt-1.5">{subtext}</p>}
    </div>
  );
}

function Overview() {
  const { profile } = useSession();
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const [statsData, articlesData] = await Promise.all([
          getAnalytics().catch(() => null),
          getKnowledgeArticles().catch(() => []),
        ]);
        if (isMounted) {
          setAnalytics(statsData);
          setArticles(articlesData || []);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const greet =
    new Date().getHours() < 12
      ? "morning"
      : new Date().getHours() < 18
      ? "afternoon"
      : "evening";

  const recent = analytics?.recent_tickets || [];
  const chartData = (analytics?.tickets_over_time || []).map((d) => ({
    date: d.date,
    total: d.total,
    resolved: d.resolved,
  }));

  const indexedArticlesCount = articles.filter((a) => a.status === "indexed").length;

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-border">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-mono bg-primary/15 text-primary border border-primary/30 mb-2">
            <Sparkles className="h-3 w-3" />
            <span>Support Operations Command</span>
          </div>
          <h2 className="font-display text-3xl lg:text-4xl text-foreground">
            Good {greet}, {profile?.full_name?.split(" ")[0] || "Agent"}.
          </h2>
          <p className="text-xs font-mono text-muted-foreground mt-1">{todayDateStr()}</p>
        </div>

        {/* Quick action triggers */}
        <div className="flex items-center gap-2">
          <Link
            to="/dashboard/tickets"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-surface text-foreground border border-border hover:bg-surface-elevated hover:border-primary/40 transition-colors"
          >
            <Ticket className="h-3.5 w-3.5 text-primary" />
            <span>View All Tickets</span>
          </Link>
          <Link
            to="/dashboard/knowledge"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-[0_0_12px_rgba(139,92,246,0.4)]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Add Knowledge</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-surface border border-border rounded-lg p-5 h-28 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Open Tickets"
            value={analytics?.open_tickets ?? 0}
            icon={Inbox}
            accentColor="bg-sky-500/10 text-sky-400 border border-sky-500/30"
            subtext="Awaiting response or triage"
          />
          <StatCard
            label="In Progress"
            value={analytics?.in_progress ?? 0}
            icon={Clock}
            accentColor="bg-amber-500/10 text-amber-400 border border-amber-500/30"
            subtext="Assigned or undergoing review"
          />
          <StatCard
            label="Resolved Today"
            value={analytics?.resolved_today ?? 0}
            icon={CheckCircle2}
            accentColor="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
            subtext="Successfully closed today"
          />
          <StatCard
            label="Knowledge Articles"
            value={indexedArticlesCount}
            icon={BookOpen}
            accentColor="bg-violet-500/10 text-violet-400 border border-violet-500/30"
            subtext={`${articles.length} total indexed documents`}
          />
        </div>
      )}

      {/* Real Ticket Volume Chart & Quick Links */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Real Daily Ticket Trend */}
        <div className="lg:col-span-2 bg-surface border border-border rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" />
                <span>Ticket Volume (Last 30 Days)</span>
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Aggregated creation and resolution activity from persisted records
              </p>
            </div>
            <Link
              to="/dashboard/analytics"
              className="text-xs text-primary hover:text-accent inline-flex items-center gap-1 transition-colors"
            >
              <span>Detailed view</span>
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="h-56 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#273249" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#101626",
                      borderColor: "#273249",
                      borderRadius: "6px",
                      fontSize: "12px",
                      color: "#F1F5F9",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Created"
                    stroke="#8B5CF6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#totalGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke="#10B981"
                    strokeWidth={1.5}
                    fillOpacity={1}
                    fill="url(#resolvedGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-border rounded-md">
                <BarChart3 className="h-8 w-8 text-muted mb-2" />
                <p className="text-xs text-muted-foreground">No ticket trend records available yet.</p>
                <p className="text-[11px] text-muted mt-0.5">
                  Tickets logged over time will populate this graph automatically.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions & Workspace Hub */}
        <div className="bg-surface border border-border rounded-lg p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-1">Workspace Hub</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Direct access to essential platform tools and AI configuration.
            </p>

            <div className="space-y-2.5">
              <Link
                to="/dashboard/tickets"
                className="flex items-center justify-between p-3 rounded-md bg-sidebar border border-border hover:border-primary/50 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="h-7 w-7 rounded bg-sky-500/10 text-sky-400 flex items-center justify-center">
                    <Ticket className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-foreground">Ticket Triage</p>
                    <p className="text-[10px] text-muted-foreground">Filter by status and priority</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-foreground transition-colors" />
              </Link>

              <Link
                to="/dashboard/knowledge"
                className="flex items-center justify-between p-3 rounded-md bg-sidebar border border-border hover:border-primary/50 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="h-7 w-7 rounded bg-violet-500/10 text-violet-400 flex items-center justify-center">
                    <BookOpen className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-foreground">Knowledge Base</p>
                    <p className="text-[10px] text-muted-foreground">Upload PDFs and sync embeddings</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-foreground transition-colors" />
              </Link>

              <Link
                to="/chat"
                className="flex items-center justify-between p-3 rounded-md bg-sidebar border border-border hover:border-accent/50 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="h-7 w-7 rounded bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                    <ExternalLink className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-foreground">Customer AI Chat</p>
                    <p className="text-[10px] text-muted-foreground">Preview live customer assistant</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-foreground transition-colors" />
              </Link>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-border/80 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>System Status: Operational</span>
            <span className="flex items-center gap-1.5 text-success font-mono">
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
              RAG Active
            </span>
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <section className="bg-surface border border-border rounded-lg p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Recent Tickets</h3>
            <p className="text-xs text-muted-foreground">
              Latest support requests routed to your company workspace
            </p>
          </div>
          <Link
            to="/dashboard/tickets"
            className="text-xs text-primary hover:text-accent inline-flex items-center gap-1 transition-colors"
          >
            <span>View all ({analytics?.total_tickets ?? recent.length})</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-border rounded-md">
            <Inbox className="h-8 w-8 text-muted mx-auto mb-2" />
            <p className="text-xs font-medium text-muted-foreground">No tickets recorded yet</p>
            <p className="text-[11px] text-muted mt-1">
              Customer escalations and manual tickets will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="border border-border rounded-md overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-sidebar text-[10px] uppercase font-mono tracking-wider text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-3">ID</th>
                  <th className="text-left px-4 py-3">Subject</th>
                  <th className="text-left px-4 py-3">Customer</th>
                  <th className="text-left px-4 py-3">Priority</th>
                  <th className="text-left px-4 py-3">Category</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recent.map((t) => (
                  <tr
                    key={t.id}
                    className="hover:bg-surface-elevated/60 transition-colors cursor-pointer group"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-primary">
                      <Link to="/dashboard/tickets/$id" params={{ id: t.id }}>
                        {shortId(t.id)}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-foreground max-w-xs truncate font-medium">
                      <Link
                        to="/dashboard/tickets/$id"
                        params={{ id: t.id }}
                        className="hover:text-primary transition-colors"
                      >
                        {t.subject}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">
                      {t.customer_name || t.customer_email || "Customer"}
                    </td>
                    <td className="px-4 py-3">
                      <PriorityDot priority={t.priority || "medium"} />
                    </td>
                    <td className="px-4 py-3">
                      <CategoryChip category={t.category || "general"} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.status || "open"} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted">
                      {relativeTime(t.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}