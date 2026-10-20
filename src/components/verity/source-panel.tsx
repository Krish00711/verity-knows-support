import { useState } from "react";
import { BookOpen, ChevronDown } from "lucide-react";
import { CategoryChip } from "@/components/verity/status-badge";
import type { SourceItem } from "@/lib/api";

interface SourcePanelProps {
  sources: SourceItem[];
}

export function SourcePanel({ sources }: SourcePanelProps) {
  const [open, setOpen] = useState(false);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-2">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {sources.length} {sources.length === 1 ? "source" : "sources"}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul className="mt-2 space-y-2 animate-fade-in" role="list">
          {sources.map((source, i) => (
            <li key={i} className="rounded-md border border-border bg-surface p-3">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-medium text-foreground truncate">{source.title}</span>
                <CategoryChip category={source.source_type} />
              </div>
              <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                {source.excerpt}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
