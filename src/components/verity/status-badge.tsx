import { cn } from "@/lib/utils";

const MAP: Record<string, { label: string; color: string }> = {
  open: { label: "Open", color: "#60A5FA" },
  in_progress: { label: "In Progress", color: "#F59E0B" },
  resolved: { label: "Resolved", color: "#3ECF8E" },
  closed: { label: "Closed", color: "#525260" },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = MAP[status] ?? { label: status, color: "#8A8A9A" };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs bg-transparent border border-[#2A2A38]",
        className,
      )}
      style={{ borderLeft: `2px solid ${s.color}` }}
    >
      <span className="text-[#F0EFE9]">{s.label}</span>
    </span>
  );
}

export function PriorityDot({ priority }: { priority: string }) {
  const color =
    priority === "high" ? "#EF4444" : priority === "medium" ? "#F59E0B" : "#60A5FA";
  return (
    <span
      className="inline-block h-2 w-2 rounded-full"
      style={{ background: color }}
      title={priority}
    />
  );
}

export function CategoryChip({ category }: { category: string }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] uppercase tracking-wider border border-[#2A2A38] text-[#8A8A9A]">
      {category}
    </span>
  );
}