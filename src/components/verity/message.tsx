import { formatTime } from "@/lib/format";
import { MarkdownMessage } from "@/components/verity/markdown-message";
import { SourcePanel } from "@/components/verity/source-panel";
import type { SourceItem } from "@/lib/api";

export type MessageRow = {
  id: string;
  sender_type: "customer" | "bot" | "agent" | "assistant";
  sender_name: string;
  content: string;
  created_at: string;
  sources?: SourceItem[];
};

export function MessageItem({ m }: { m: MessageRow }) {
  if (m.sender_type === "bot" || (m.sender_type as string) === "assistant") {
    return (
      <div className="max-w-[85%] pl-4 border-l-2 border-warning animate-slide-up">
        <div className="text-xs uppercase tracking-wider text-warning mb-1 font-medium">
          {m.sender_name}
        </div>
        <div className="text-[15px] leading-relaxed">
          <MarkdownMessage content={m.content} />
        </div>
        {m.sources && m.sources.length > 0 && (
          <SourcePanel sources={m.sources} />
        )}
        <div className="text-[11px] font-mono text-muted mt-1">
          {formatTime(m.created_at)}
        </div>
      </div>
    );
  }
  if (m.sender_type === "customer") {
    return (
      <div className="max-w-[85%] ml-auto text-right animate-slide-up">
        <div className="text-xs text-muted-foreground mb-1">{m.sender_name}</div>
        <div className="inline-block bg-surface border border-border rounded-md px-4 py-2.5 text-[15px] text-foreground text-left whitespace-pre-wrap">
          {m.content}
        </div>
        <div className="text-[11px] font-mono text-muted mt-1">
          {formatTime(m.created_at)}
        </div>
      </div>
    );
  }
  // agent
  return (
    <div className="max-w-[85%] pl-4 animate-slide-up">
      <div className="text-xs text-muted-foreground mb-1">
        {m.sender_name} <span className="text-muted">· agent</span>
      </div>
      <div className="inline-block bg-surface border border-border rounded-md px-4 py-2.5 text-[15px] text-foreground leading-relaxed">
        <MarkdownMessage content={m.content} />
      </div>
      <div className="text-[11px] font-mono text-muted mt-1">
        {formatTime(m.created_at)}
      </div>
    </div>
  );
}

export function TicketCreatedCard({ ticketId }: { ticketId: string }) {
  return (
    <div className="border-l-2 border-warning bg-surface/60 px-4 py-3 flex items-center gap-3 text-sm animate-slide-up">
      <span className="h-2 w-2 bg-warning block" />
      <span className="text-foreground">
        Ticket <span className="font-mono text-warning">{ticketId}</span> created — we'll follow up at your email.
      </span>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="pl-4 border-l-2 border-warning/40">
      <span className="typing-dot" />
      <span className="typing-dot" />
      <span className="typing-dot" />
    </div>
  );
}
