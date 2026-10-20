import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getAnalytics, type Analytics } from "@/lib/api";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, CartesianGrid,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, BarChart2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/analytics")({
  head: () => ({ meta: [{ title: "Analytics — Verity" }] }),
  component: AnalyticsPage,
});

const CHART_COLORS = ["#8B5CF6", "#22D3EE", "#10B981", "#F59E0B", "#EC4899"];

function AnalyticsPage() {
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [data, setData] = useState<Analytics | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getAnalytics(range)
      .then(setData)
      .catch((e) => setError(e.message ?? "Failed to load analytics"))
      .finally(() => setLoading(false));
  }, [range, retryCount]);

  const dailyData = (data?.tickets_over_time || []).map((dt) => ({
    day: dt.date,
    total: dt.total,
    resolved: dt.resolved,
  }));

  const catData = data
    ? Object.entries(data.tickets_by_category).map(([name, value], i) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
        color: CHART_COLORS[i % CHART_COLORS.length],
      }))
    : [];

  return (
    <div className="space-y-8">
      {/* Range selector */}
      <div className="flex justify-end">
        <div className="flex bg-sidebar border border-border rounded-md overflow-hidden">
          {([7, 30, 90] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                range === r
                  ? "bg-surface text-warning font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Last {r} days
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-lg" />
          <Skeleton className="h-48 rounded-lg" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <p className="text-sm">{error}</p>
          <button
            onClick={() => setRetryCount((c) => c + 1)}
            className="text-xs text-primary hover:text-primary/80 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KPI label="Total Tickets" value={String(data?.total_tickets ?? 0)} />
            <KPI label="Open / Unresolved" value={String(data?.open_tickets ?? 0)} />
            <KPI label="In Progress" value={String(data?.in_progress ?? 0)} />
            <KPI label="Resolved Today" value={String(data?.resolved_today ?? 0)} subtitle="UTC-based count" />
          </div>

          {/* Charts row */}
          <div className="grid lg:grid-cols-5 gap-4">
            {/* Volume chart */}
            <div className="lg:col-span-3 bg-sidebar border border-border rounded-md p-6">
              <h3 className="text-sm font-medium text-foreground mb-4">Daily Ticket Volume</h3>
              <div className="h-64">
                {dailyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailyData}>
                      <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
                      <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                      <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          background: "var(--surface)",
                          borderColor: "var(--border)",
                          borderRadius: "6px",
                          fontSize: 12,
                          color: "var(--foreground)",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="total"
                        stroke="#8B5CF6"
                        strokeWidth={2}
                        dot={false}
                        name="Created"
                      />
                      <Line
                        type="monotone"
                        dataKey="resolved"
                        stroke="#10B981"
                        strokeWidth={1.5}
                        dot={false}
                        name="Resolved"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart message="No ticket volume data for this period." />
                )}
              </div>
            </div>

            {/* Category donut */}
            <div className="lg:col-span-2 bg-sidebar border border-border rounded-md p-6">
              <h3 className="text-sm font-medium text-foreground mb-4">Tickets by Category</h3>
              {catData.length > 0 ? (
                <>
                  <div className="h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={catData} innerRadius={40} outerRadius={70} dataKey="value" paddingAngle={2}>
                          {catData.map((c) => (
                            <Cell key={c.name} fill={c.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="mt-4 space-y-1 text-xs">
                    {catData.map((c) => {
                      const total = catData.reduce((s, x) => s + x.value, 0);
                      return (
                        <li key={c.name} className="flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                            <span className="text-foreground">{c.name}</span>
                          </span>
                          <span className="text-muted-foreground">
                            {total > 0 ? Math.round((c.value / total) * 100) : 0}%
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : (
                <EmptyChart message="No category data for this period." />
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function KPI({ label, value, subtitle }: { label: string; value: string; subtitle?: string }) {
  return (
    <div className="bg-sidebar border border-border rounded-md p-5">
      <p className="text-[10px] uppercase tracking-[0.2em] text-muted mb-2">{label}</p>
      <p className="font-display text-4xl text-foreground">{value}</p>
      {subtitle && <p className="text-[10px] text-muted mt-1">{subtitle}</p>}
    </div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="h-full flex flex-col items-center justify-center gap-2 text-muted-foreground border border-dashed border-border rounded-md">
      <BarChart2 className="h-7 w-7 opacity-30" />
      <p className="text-xs text-center px-4">{message}</p>
    </div>
  );
}
