import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getAnalytics, type Analytics } from "@/lib/api";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, CartesianGrid,
} from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard/analytics")({
  head: () => ({ meta: [{ title: "Analytics — Verity" }] }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const [range, setRange] = useState<"7" | "30" | "90">("7");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Analytics | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const stats = await getAnalytics();
        setData(stats);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const days = parseInt(range);
  const dailyData = Array.from({ length: days }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (days - 1 - i));
    const total = Math.round(8 + Math.sin(i / 2) * 5 + Math.random() * 4);
    return {
      day: d.toLocaleDateString(undefined, { weekday: "short" }),
      total,
      resolved: Math.round(total * (0.6 + Math.random() * 0.2)),
    };
  });

  const catData = data ? Object.entries(data.tickets_by_category).map(([name, value], i) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value, 
    color: ["#E8B84B", "#60A5FA", "#3ECF8E", "#A78BFA", "#F87171"][i % 5]
  })) : [];

  const topics = data ? Object.entries(data.tickets_by_status).map(([name, count]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1), 
    count 
  })) : [];

  const agents = [
    { name: "Priya S.", resolved: 47, close: "3.2h", rating: "4.9" },
    { name: "Marcus H.", resolved: 39, close: "4.1h", rating: "4.7" },
    { name: "Sana K.", resolved: 33, close: "3.7h", rating: "4.8" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex justify-end">
        <div className="flex bg-[#111118] border border-[#2A2A38] rounded-md">
          {(["7", "30", "90"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 text-xs ${
                range === r ? "bg-[#1C1C27] text-[#E8B84B]" : "text-[#8A8A9A]"
              }`}
            >
              Last {r} days
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-40 flex items-center justify-center text-[#8A8A9A]">Loading analytics...</div>
      ) : (
        <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPI label="Total Tickets" value={String(data?.total_tickets || 0)} />
        <KPI label="Open / Unresolved" value={String(data?.open_tickets || 0)} />
        <KPI label="In Progress" value={String(data?.in_progress || 0)} />
        <KPI label="Resolved Today" value={String(data?.resolved_today || 0)} />
      </div>

      <div className="grid lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 bg-[#111118] border border-[#2A2A38] rounded-md p-6">
          <h3 className="text-sm font-medium mb-4">Daily Ticket Volume</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <LineChart data={dailyData}>
                <CartesianGrid stroke="#2A2A38" strokeDasharray="2 4" vertical={false} />
                <XAxis dataKey="day" stroke="#525260" fontSize={11} />
                <YAxis stroke="#525260" fontSize={11} />
                <Tooltip contentStyle={{ background: "#1C1C27", border: "1px solid #2A2A38", fontSize: 12 }} />
                <Line type="monotone" dataKey="total" stroke="#E8B84B" strokeWidth={2} dot={false} name="Total" />
                <Line type="monotone" dataKey="resolved" stroke="#3ECF8E" strokeWidth={1.5} dot={false} name="AI resolved" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="lg:col-span-2 bg-[#111118] border border-[#2A2A38] rounded-md p-6">
          <h3 className="text-sm font-medium mb-4">Tickets by Category</h3>
          <div className="h-40">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={catData} innerRadius={40} outerRadius={70} dataKey="value">
                  {catData.map((c) => <Cell key={c.name} fill={c.color} />)}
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
                    <span className="h-2 w-2" style={{ background: c.color }} />
                    <span className="text-[#F0EFE9]">{c.name}</span>
                  </span>
                  <span className="text-[#8A8A9A]">{Math.round((c.value / total) * 100)}%</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-[#111118] border border-[#2A2A38] rounded-md p-6">
          <h3 className="text-sm font-medium mb-4">Top Query Topics</h3>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={topics} layout="vertical">
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" stroke="#8A8A9A" fontSize={12} width={110} />
                <Tooltip contentStyle={{ background: "#1C1C27", border: "1px solid #2A2A38", fontSize: 12 }} />
                <Bar dataKey="count" fill="#E8B84B" radius={[0, 3, 3, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-[#111118] border border-[#2A2A38] rounded-md p-6">
          <h3 className="text-sm font-medium mb-4">Agent Performance</h3>
          <table className="w-full text-sm">
            <thead className="text-[10px] uppercase tracking-wider text-[#525260]">
              <tr>
                <th className="text-left py-2">Agent</th>
                <th className="text-left py-2">Resolved</th>
                <th className="text-left py-2">Avg Close</th>
                <th className="text-left py-2">Rating</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((a) => (
                <tr key={a.name} className="border-t border-[#2A2A38]">
                  <td className="py-2.5 text-[#F0EFE9]">{a.name}</td>
                  <td className="py-2.5 text-[#8A8A9A]">{a.resolved}</td>
                  <td className="py-2.5 font-mono text-xs text-[#8A8A9A]">{a.close}</td>
                  <td className="py-2.5 text-[#E8B84B]">{a.rating}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </>
      )}
    </div>
  );
}

function KPI({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#111118] border border-[#2A2A38] rounded-md p-6">
      <p className="text-[10px] uppercase tracking-[0.2em] text-[#525260] mb-3">{label}</p>
      <p className="font-display text-4xl text-[#F0EFE9]">{value}</p>
    </div>
  );
}