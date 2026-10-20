import { cn } from "@/lib/utils";

const MAP: Record<string, { label: string; text: string; bg: string; dot: string }> = {
  open: { label: "Open", text: "text-sky-400", bg: "bg-sky-500/10 border-sky-500/30", dot: "bg-sky-400" },
  in_progress: { label: "In Progress", text: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/30", dot: "bg-amber-400" },
  resolved: { label: "Resolved", text: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/30", dot: "bg-emerald-400" },
  closed: { label: "Closed", text: "text-slate-400", bg: "bg-slate-500/10 border-slate-500/30", dot: "bg-slate-400" },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = MAP[status] ?? {
    label: status.replace("_", " "),
    text: "text-slate-300",
    bg: "bg-slate-500/10 border-slate-500/20",
    dot: "bg-slate-400",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors",
        s.bg,
        s.text,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
      <span>{s.label}</span>
    </span>
  );
}

export function PriorityDot({ priority }: { priority: string }) {
  const p = priority.toLowerCase();
  const config =
    p === "urgent" || p === "critical"
      ? { color: "bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.6)]", label: "Urgent" }
      : p === "high"
      ? { color: "bg-red-400 shadow-[0_0_6px_rgba(239,68,68,0.5)]", label: "High" }
      : p === "medium"
      ? { color: "bg-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.4)]", label: "Medium" }
      : { color: "bg-cyan-400", label: "Low" };

  return (
    <span className="inline-flex items-center gap-1.5" title={config.label}>
      <span className={cn("inline-block h-2 w-2 rounded-full", config.color)} />
      <span className="text-xs text-slate-300 capitalize">{config.label}</span>
    </span>
  );
}

export function CategoryChip({ category }: { category: string }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono tracking-wide border border-[#273249] bg-[#151D30] text-[#94A3B8]">
      {category}
    </span>
  );
}