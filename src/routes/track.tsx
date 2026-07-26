import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { lookupCustomerTickets, lookupTicketMessages } from "@/lib/support.functions";
import { Logo } from "@/components/verity/logo";
import { StatusBadge, CategoryChip } from "@/components/verity/status-badge";
import { MessageItem, type MessageRow } from "@/components/verity/message";
import { shortId, relativeTime } from "@/lib/format";
import { ChevronDown, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/track")({
  head: () => ({
    meta: [
      { title: "Track Ticket — Verity" },
      { name: "description", content: "Track your support tickets with Verity." },
    ],
  }),
  component: TrackPage,
});

function TrackPage() {
  const [email, setEmail] = useState("");
  const [tickets, setTickets] = useState<any[] | null>(null);
  const [expanded, setExpanded] = useState<Record<string, MessageRow[] | null>>({});
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const data = await lookupCustomerTickets({ data: { email: email.trim() } });
      setTickets(data ?? []);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  const toggle = async (id: string) => {
    if (expanded[id]) {
      setExpanded((s) => ({ ...s, [id]: null }));
      return;
    }
    try {
      const data = await lookupTicketMessages({ data: { ticketId: id, email: email.trim() } });
      setExpanded((s) => ({ ...s, [id]: (data ?? []) as MessageRow[] }));
    } catch {
      setExpanded((s) => ({ ...s, [id]: [] }));
    }
  };

  return (
    <div className="min-h-screen bg-[#09090E] py-16 px-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-10">
          <Logo />
          <Link to="/chat" className="text-sm text-[#8A8A9A] hover:text-[#E8B84B]">
            ← Back to chat
          </Link>
        </div>

        <div className="bg-[#111118] border border-[#2A2A38] rounded-md p-8">
          <h1 className="font-display text-3xl mb-2">Track your support tickets</h1>
          <p className="text-[#8A8A9A] mb-6">Enter the email you used when chatting.</p>
          <form onSubmit={submit} className="flex gap-2">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="flex-1 bg-[#1C1C27] border border-[#2A2A38] rounded-md px-3 py-2.5 focus:outline-none focus:border-[#E8B84B]"
            />
            <button
              type="submit"
              className="bg-[#E8B84B] hover:bg-[#F0C660] text-[#09090E] font-medium px-5 py-2.5 rounded-md"
            >
              {loading ? "..." : "Find tickets"}
            </button>
          </form>
        </div>

        {tickets !== null && (
          <div className="mt-6 space-y-2">
            {tickets.length === 0 ? (
              <p className="font-display text-2xl text-[#525260] text-center py-12">
                No tickets found for that email.
              </p>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="bg-[#111118] border border-[#2A2A38] rounded-md">
                  <button
                    onClick={() => toggle(t.id)}
                    className="w-full flex items-center gap-4 p-4 text-left hover:bg-[#1C1C27]/60 transition-colors"
                  >
                    <span className="font-mono text-sm text-[#E8B84B]">{shortId(t.id)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[#F0EFE9] truncate">{t.subject}</p>
                      <p className="text-xs font-mono text-[#525260] mt-0.5">
                        {relativeTime(t.created_at)}
                      </p>
                    </div>
                    <StatusBadge status={t.status} />
                    <CategoryChip category={t.category} />
                    {expanded[t.id] ? (
                      <ChevronDown className="h-4 w-4 text-[#8A8A9A]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-[#8A8A9A]" />
                    )}
                  </button>
                  {expanded[t.id] && (
                    <div className="border-t border-[#2A2A38] p-6 space-y-5 animate-slide-up">
                      {expanded[t.id]!.map((m) => (
                        <MessageItem key={m.id} m={m} />
                      ))}
                      <div className="pt-4 border-t border-[#2A2A38]">
                        <Link to="/chat" className="text-sm text-[#E8B84B] hover:text-[#F0C660]">
                          Still need help? Open chat →
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}