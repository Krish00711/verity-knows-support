import { formatTime } from "@/lib/format";

export type MessageRow = {
  id: string;
  sender_type: "customer" | "bot" | "agent";
  sender_name: string;
  content: string;
  created_at: string;
};

export function MessageItem({ m }: { m: MessageRow }) {
  if (m.sender_type === "bot") {
    return (
      <div className="max-w-[85%] pl-4 border-l-2 border-[#E8B84B] animate-slide-up">
        <div className="text-xs uppercase tracking-wider text-[#E8B84B] mb-1 font-medium">
          {m.sender_name}
        </div>
        <div className="text-[15px] text-[#F0EFE9] leading-relaxed whitespace-pre-wrap">
          {m.content}
        </div>
        <div className="text-[11px] font-mono text-[#525260] mt-1">
          {formatTime(m.created_at)}
        </div>
      </div>
    );
  }
  if (m.sender_type === "customer") {
    return (
      <div className="max-w-[85%] ml-auto text-right animate-slide-up">
        <div className="text-xs text-[#8A8A9A] mb-1">{m.sender_name}</div>
        <div className="inline-block bg-[#1C1C27] border border-[#2A2A38] rounded-md px-4 py-2.5 text-[15px] text-[#F0EFE9] text-left whitespace-pre-wrap">
          {m.content}
        </div>
        <div className="text-[11px] font-mono text-[#525260] mt-1">
          {formatTime(m.created_at)}
        </div>
      </div>
    );
  }
  // agent
  return (
    <div className="max-w-[85%] pl-4 animate-slide-up">
      <div className="text-xs text-[#8A8A9A] mb-1">
        {m.sender_name} <span className="text-[#525260]">· agent</span>
      </div>
      <div className="inline-block bg-[#1C1C27] border border-[#2A2A38] rounded-md px-4 py-2.5 text-[15px] text-[#F0EFE9] whitespace-pre-wrap">
        {m.content}
      </div>
      <div className="text-[11px] font-mono text-[#525260] mt-1">
        {formatTime(m.created_at)}
      </div>
    </div>
  );
}

export function TicketCreatedCard({ ticketId }: { ticketId: string }) {
  return (
    <div className="border-l-2 border-[#E8B84B] bg-[#1C1C27]/60 px-4 py-3 flex items-center gap-3 text-sm animate-slide-up">
      <span className="h-2 w-2 bg-[#E8B84B] block" />
      <span className="text-[#F0EFE9]">
        Ticket <span className="font-mono text-[#E8B84B]">{ticketId}</span> created — we'll follow up at your email.
      </span>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="pl-4 border-l-2 border-[#E8B84B]/40">
      <span className="typing-dot" />
      <span className="typing-dot" />
      <span className="typing-dot" />
    </div>
  );
}