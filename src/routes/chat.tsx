import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { createSupportTicket, lookupCustomerTickets } from "@/lib/support.functions";
import { Logo } from "@/components/verity/logo";
import { PulseDot } from "@/components/verity/pulse-dot";
import { MessageItem, TicketCreatedCard, TypingIndicator, type MessageRow } from "@/components/verity/message";
import { StatusBadge } from "@/components/verity/status-badge";
import { SUGGESTIONS } from "@/lib/mock-bot";
import { sendChatMessage } from "@/lib/api";
import { shortId } from "@/lib/format";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "Chat — Verity" },
      { name: "description", content: "Ask Verity anything about our product. RAG-powered support with instant answers." },
    ],
  }),
  component: ChatPage,
});

type LocalMsg =
  | { kind: "msg"; m: MessageRow }
  | { kind: "typing" }
  | { kind: "ticket"; ticketId: string };

function ChatPage() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<LocalMsg[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [pendingTicket, setPendingTicket] = useState<{ subject: string; content: string } | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [emailQuery, setEmailQuery] = useState("");
  const [pastTickets, setPastTickets] = useState<any[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Company context — set by /select-company
  const companyId = sessionStorage.getItem("verity_company_id") || undefined;
  const companyName = sessionStorage.getItem("verity_company_name") || "Support";

  useEffect(() => {
    if (!sessionStorage.getItem("verity_company_id")) {
      navigate({ to: "/select-company" });
    }
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (text: string) => {
    if (!text.trim() || pending) return;
    const userMsg: LocalMsg = {
      kind: "msg",
      m: {
        id: crypto.randomUUID(),
        sender_type: "customer",
        sender_name: "You",
        content: text,
        created_at: new Date().toISOString(),
      },
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setPending(true);

    await new Promise((r) => setTimeout(r, 800));
    setMessages((prev) => [...prev, { kind: "typing" }]);
    await new Promise((r) => setTimeout(r, 1200));

    try {
      const history = messages
        .filter((p) => p.kind === "msg")
        .map((p) => {
          const row = (p as any).m;
          return {
            role: row.sender_type === "customer" ? "user" : "assistant",
            content: row.content,
          };
        });

      const res = await sendChatMessage({
        message: text,
        customer_name: customerName || "Test User",
        customer_email: customerEmail || emailQuery || undefined,
        company_id: companyId,
        conversation_history: history,
      });

      setMessages((prev) => {
        const clean = prev.filter((p) => p.kind !== "typing");
        return [
          ...clean,
          {
            kind: "msg",
            m: {
              id: crypto.randomUUID(),
              sender_type: "bot",
              sender_name: "Verity AI",
              content: res.answer,
              created_at: new Date().toISOString(),
            },
          },
        ];
      });

      if (res.needs_escalation) {
        setPendingTicket({
          subject: text.length > 60 ? text.slice(0, 60) + '...' : text,
          content: text
        });
      } else if (res.ticket_created && res.ticket_id) {
        setMessages((prev) => [
          ...prev,
          { kind: "ticket", ticketId: res.ticket_id! }
        ]);
      }
    } catch (e) {
      setMessages((prev) => {
        const clean = prev.filter((p) => p.kind !== "typing");
        return [
          ...clean,
          {
            kind: "msg",
            m: {
              id: crypto.randomUUID(),
              sender_type: "bot",
              sender_name: "Verity AI",
              content: "Sorry, I'm having trouble connecting. Please try again.",
              created_at: new Date().toISOString(),
            },
          },
        ];
      });
    }

    setPending(false);
  };

  const createTicket = async () => {
    if (!pendingTicket || !customerName.trim() || !customerEmail.trim()) {
      toast.error("Please enter your name and email.");
      return;
    }
    let created: { id: string };
    console.log("[chat] Calling createSupportTicket...", {
      customer_name: !!customerName.trim(),
      customer_email: !!customerEmail.trim(),
      subjectLength: pendingTicket.subject.length,
      contentLength: pendingTicket.content.length,
    });
    
    try {
      created = await createSupportTicket({
        data: {
          customer_name: customerName.trim(),
          customer_email: customerEmail.trim(),
          subject: pendingTicket.subject,
          content: pendingTicket.content,
          category: 'technical',
        },
      });
      console.log("[chat] createSupportTicket successful!", created);
    } catch (error) {
      console.error("[chat] createSupportTicket failed:", error);
      toast.error("Failed to create ticket.");
      return;
    }
    setMessages((prev) => [...prev, { kind: "ticket", ticketId: shortId(created.id) }]);
    setPendingTicket(null);
    toast.success(`Ticket ${shortId(created.id)} created.`);
  };

  const loadPast = async () => {
    if (!emailQuery.trim()) return;
    try {
      const data = await lookupCustomerTickets({ data: { email: emailQuery.trim() } });
      setPastTickets(data ?? []);
    } catch {
      setPastTickets([]);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#09090E]">
      {/* Left panel */}
      <aside className="hidden md:flex md:w-[30%] max-w-[360px] flex-col bg-[#111118] border-r border-[#2A2A38] p-6">
        <Logo />
        <div className="mt-6 border-t border-[#2A2A38] pt-6">
          <p className="text-xs uppercase tracking-wider text-[#525260] mb-2">This session</p>
          <p className="text-sm text-[#8A8A9A]">
            {messages.length === 0
              ? "No messages yet."
              : `${messages.filter((m) => m.kind === "msg").length} messages exchanged.`}
          </p>
        </div>
        <div className="mt-8 border-t border-[#2A2A38] pt-6 flex-1 min-h-0 flex flex-col">
          <p className="text-xs uppercase tracking-wider text-[#525260] mb-3">Your tickets</p>
          <div className="flex gap-2">
            <input
              value={emailQuery}
              onChange={(e) => setEmailQuery(e.target.value)}
              placeholder="your@email.com"
              className="flex-1 bg-[#1C1C27] border border-[#2A2A38] rounded-md px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#E8B84B]"
            />
            <button
              onClick={loadPast}
              className="text-xs text-[#E8B84B] hover:text-[#F0C660]"
            >
              Load
            </button>
          </div>
          <div className="mt-4 space-y-2 overflow-y-auto">
            {pastTickets.map((t) => (
              <Link
                key={t.id}
                to="/track"
                className="block bg-[#1C1C27] border border-[#2A2A38] hover:border-[#E8B84B] rounded-md p-3 transition-colors"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-xs text-[#E8B84B]">{shortId(t.id)}</span>
                  <StatusBadge status={t.status} />
                </div>
                <p className="text-sm text-[#F0EFE9] truncate">{t.subject}</p>
              </Link>
            ))}
            {pastTickets.length === 0 && emailQuery && (
              <p className="text-xs text-[#525260] italic">No tickets found.</p>
            )}
          </div>
        </div>
        <div className="pt-6 mt-auto">
          <PulseDot label="Powered by Verity AI · Mistral · Knowledge-grounded support" />
        </div>
      </aside>

      {/* Right panel */}
      <main className="flex-1 flex flex-col min-w-0">
        <div className="border-b border-[#2A2A38] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg">Verity AI</span>
            <PulseDot label="Live" />
          </div>
          <button
            onClick={() => {
              setMessages([]);
              setPendingTicket(null);
            }}
            className="text-xs text-[#8A8A9A] hover:text-[#E8B84B]"
          >
            New conversation
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-8">
          {messages.length === 0 ? (
            <div className="max-w-2xl mx-auto pt-16">
              <h1 className="font-display text-4xl md:text-5xl mb-8">
                How can I help you today?
              </h1>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="text-sm border border-[#2A2A38] hover:border-[#E8B84B] text-[#8A8A9A] hover:text-[#F0EFE9] rounded-full px-4 py-2 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.map((entry, i) => {
                if (entry.kind === "typing") return <TypingIndicator key={`t-${i}`} />;
                if (entry.kind === "ticket")
                  return <TicketCreatedCard key={`tk-${i}`} ticketId={entry.ticketId} />;
                return <MessageItem key={entry.m.id} m={entry.m} />;
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="border-t border-[#2A2A38] px-6 py-4">
          <div className="max-w-3xl mx-auto">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything about our product..."
                className="flex-1 bg-[#1C1C27] border border-[#2A2A38] rounded-md px-4 py-3 text-[15px] focus:outline-none focus:border-[#E8B84B] transition-colors"
              />
              <button
                type="submit"
                disabled={pending || !input.trim()}
                className="bg-[#E8B84B] hover:bg-[#F0C660] disabled:opacity-40 text-[#09090E] px-4 rounded-md transition-colors"
                aria-label="Send"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </form>
            <p className="text-[11px] text-[#525260] mt-2">
              Verity uses your knowledge base to answer. Sensitive data is never stored in AI context.
            </p>
          </div>
        </div>
      </main>

      {/* Ticket creation modal */}
      {pendingTicket && (
        <div className="fixed inset-0 bg-black/60 flex items-end md:items-center justify-center z-50 animate-fade-in">
          <div className="bg-[#1C1C27] border border-[#2A2A38] rounded-md p-6 w-full md:max-w-md m-4 animate-slide-up">
            <h3 className="font-display text-2xl mb-2">Create your ticket</h3>
            <p className="text-sm text-[#8A8A9A] mb-5">
              We'll follow up at your email once an agent takes it.
            </p>
            <div className="space-y-3">
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full name"
                className="w-full bg-[#111118] border border-[#2A2A38] rounded-md px-3 py-2.5 text-sm focus:outline-none focus:border-[#E8B84B]"
              />
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-[#111118] border border-[#2A2A38] rounded-md px-3 py-2.5 text-sm focus:outline-none focus:border-[#E8B84B]"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setPendingTicket(null)}
                className="text-sm text-[#8A8A9A] hover:text-[#F0EFE9] px-4 py-2"
              >
                Cancel
              </button>
              <button
                onClick={createTicket}
                className="text-sm bg-[#E8B84B] hover:bg-[#F0C660] text-[#09090E] font-medium px-4 py-2 rounded-md"
              >
                Create ticket
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}