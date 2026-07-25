import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth-hooks";
import { StatusBadge, CategoryChip } from "@/components/verity/status-badge";
import { MessageItem, type MessageRow } from "@/components/verity/message";
import { shortId, relativeTime } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/tickets/$id")({
  head: () => ({ meta: [{ title: "Ticket — Verity" }] }),
  component: TicketDetail,
});

function TicketDetail() {
  const { id } = useParams({ from: "/_authenticated/dashboard/tickets/$id" });
  const { profile } = useSession();
  const [ticket, setTicket] = useState<any | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const load = async () => {
    const [{ data: t }, { data: m }] = await Promise.all([
      supabase.from("tickets").select("*").eq("id", id).maybeSingle(),
      supabase.from("messages").select("*").eq("ticket_id", id).order("created_at", { ascending: true }),
    ]);
    setTicket(t);
    setMessages((m as MessageRow[]) ?? []);
  };

  useEffect(() => {
    load();
  }, [id]);

  const updateField = async (field: "status" | "priority" | "assigned_to", value: string) => {
    const patch: Record<string, string> = { [field]: value };
    const { error } = await supabase.from("tickets").update(patch as any).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`${field.replace("_", " ")} updated.`);
    load();
  };

  const sendReply = async () => {
    if (!reply.trim() || !profile) return;
    setSending(true);
    const { error } = await supabase.from("messages").insert({
      ticket_id: id,
      sender_type: "agent",
      sender_name: profile.full_name || profile.email || "Agent",
      content: reply.trim(),
    });
    setSending(false);
    if (error) return toast.error(error.message);
    setReply("");
    toast.success("Reply sent.");
    load();
  };

  const assignToMe = async () => {
    if (!profile) return;
    await updateField("assigned_to", profile.id);
  };

  if (!ticket)
    return <p className="text-[#525260]">Loading…</p>;

  return (
    <div className="space-y-6">
      <Link to="/dashboard/tickets" className="text-sm text-[#8A8A9A] hover:text-[#E8B84B]">
        ← Back to tickets
      </Link>

      <div className="grid lg:grid-cols-5 gap-6">
        <aside className="lg:col-span-2 bg-[#111118] border border-[#2A2A38] rounded-md p-6 space-y-5 h-fit">
          <div>
            <p className="font-mono text-2xl text-[#E8B84B]">{shortId(ticket.id)}</p>
            <h2 className="text-lg font-medium mt-1">{ticket.subject}</h2>
          </div>
          <div className="border-t border-[#2A2A38] pt-4 space-y-3 text-sm">
            <Row label="Status">
              <select
                value={ticket.status}
                onChange={(e) => updateField("status", e.target.value)}
                className="bg-[#1C1C27] border border-[#2A2A38] rounded px-2 py-1 text-xs"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </Row>
            <Row label="Priority">
              <select
                value={ticket.priority}
                onChange={(e) => updateField("priority", e.target.value)}
                className="bg-[#1C1C27] border border-[#2A2A38] rounded px-2 py-1 text-xs"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </Row>
            <Row label="Category"><CategoryChip category={ticket.category} /></Row>
            <Row label="Customer">
              <div className="text-right">
                <p>{ticket.customer_name}</p>
                <p className="text-xs text-[#525260]">{ticket.customer_email}</p>
              </div>
            </Row>
            <Row label="Created">
              <span className="font-mono text-xs">{new Date(ticket.created_at).toLocaleString()}</span>
            </Row>
            <Row label="Updated">
              <span className="font-mono text-xs">{relativeTime(ticket.updated_at)}</span>
            </Row>
          </div>
          <div className="border-t border-[#2A2A38] pt-4 space-y-2">
            <button
              onClick={assignToMe}
              className="w-full text-left text-sm border border-[#2A2A38] hover:border-[#E8B84B] px-3 py-2 rounded-md"
            >
              Assign to Me
            </button>
            <button
              onClick={() => updateField("status", "closed")}
              className="w-full text-left text-sm border border-[#2A2A38] hover:border-[#EF4444] hover:text-[#EF4444] px-3 py-2 rounded-md"
            >
              Close Ticket
            </button>
          </div>
          <div className="border-t border-[#2A2A38] pt-4">
            <p className="text-[10px] uppercase tracking-wider text-[#525260] mb-2">History</p>
            <ul className="space-y-1 font-mono text-xs text-[#8A8A9A]">
              <li>{relativeTime(ticket.created_at)} — Ticket created by Verity AI</li>
              <li>{relativeTime(ticket.updated_at)} — Last update</li>
            </ul>
          </div>
        </aside>

        <section className="lg:col-span-3 flex flex-col">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#525260] mb-4">Conversation</p>
          <div className="flex-1 space-y-5 bg-[#111118] border border-[#2A2A38] rounded-md p-6 min-h-[400px]">
            {messages.map((m) => <MessageItem key={m.id} m={m} />)}
            {messages.length === 0 && (
              <p className="text-sm text-[#525260]">No messages yet.</p>
            )}
          </div>
          <div className="mt-4 bg-[#111118] border border-[#2A2A38] rounded-md p-4">
            <p className="text-xs text-[#8A8A9A] mb-2">
              Reply as {profile?.full_name || profile?.email || "agent"}
            </p>
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={3}
              placeholder="Type your reply..."
              className="w-full bg-[#1C1C27] border border-[#2A2A38] rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#E8B84B]"
            />
            <div className="flex justify-end mt-3">
              <button
                onClick={sendReply}
                disabled={sending || !reply.trim()}
                className="bg-[#E8B84B] hover:bg-[#F0C660] disabled:opacity-40 text-[#09090E] font-medium text-sm px-4 py-2 rounded-md"
              >
                Send Reply
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-[#2A2A38]/60 pb-2 last:border-0 last:pb-0">
      <span className="text-xs uppercase tracking-wider text-[#525260]">{label}</span>
      <div className="text-[#F0EFE9]">{children}</div>
    </div>
  );
}