import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth-hooks";
import { getTicket, updateTicket, addMessage, getAuthHeaders, type TicketWithMessages, type Message } from "@/lib/api";
import { StatusBadge, CategoryChip } from "@/components/verity/status-badge";
import { MessageItem, type MessageRow } from "@/components/verity/message";
import { shortId, relativeTime } from "@/lib/format";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/dashboard/tickets/$id")({
  head: () => ({ meta: [{ title: "Ticket — Verity" }] }),
  component: TicketDetail,
});

function TicketDetail() {
  const { id } = useParams({ from: "/_authenticated/dashboard/tickets/$id" });
  const { profile } = useSession();
  const [ticket, setTicket] = useState<TicketWithMessages | null>(null);
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [copilotData, setCopilotData] = useState<any | null>(null);
  const [loadingCopilot, setLoadingCopilot] = useState(false);

  const load = async () => {
    try {
      const data = await getTicket(id);
      setTicket(data);
    } catch (e) {
      toast.error("Failed to load ticket.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const updateField = async (field: "status" | "priority" | "assigned_to", value: string) => {
    if (!ticket) return;
    setUpdating(true);
    try {
      const updated = await updateTicket(ticket.id, { [field]: value });
      setTicket((prev) => prev ? { ...prev, ...updated } : prev);
      toast.success(`${field.replace("_", " ")} updated.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update ticket.");
    } finally {
      setUpdating(false);
    }
  };

  const handleReply = async () => {
    if (!reply.trim() || !profile) return;
    setSending(true);
    setSendError(null);
    try {
      const msg = await addMessage(id, {
        sender_type: "agent",
        sender_name: profile.full_name || profile.email || "Agent",
        content: reply.trim(),
      });
      setTicket((prev) =>
        prev ? { ...prev, messages: [...(prev.messages || []), msg as MessageRow] } : prev
      );
      setReply(""); // only clear on success
      toast.success("Reply sent.");
    } catch (e) {
      // Preserve reply content — do NOT clear reply state
      setSendError("Failed to send reply. Your message has been preserved.");
      toast.error(e instanceof Error ? e.message : "Failed to send reply.");
    } finally {
      setSending(false);
    }
  };

  const assignToMe = async () => {
    if (!profile) return;
    await updateField("assigned_to", profile.id);
  };

  const runCopilot = async () => {
    setLoadingCopilot(true);
    try {
      const BASE_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";
      const headers = await getAuthHeaders();
      const res = await fetch(`${BASE_URL}/api/tickets/${id}/copilot`, { headers });
      if (res.ok) {
        const data = await res.json();
        setCopilotData(data);
        if (data.suggested_response) setReply(data.suggested_response);
      } else {
        toast.error("Copilot analysis failed.");
      }
    } catch {
      toast.error("Network error reaching Copilot.");
    } finally {
      setLoadingCopilot(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-4 w-24 bg-surface rounded" />
        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 h-64 bg-surface rounded-md" />
          <div className="lg:col-span-3 h-64 bg-surface rounded-md" />
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <p className="text-sm">Ticket not found or access denied.</p>
        <Link to="/dashboard/tickets" className="text-xs text-primary hover:underline mt-2 block">
          ← Back to tickets
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/dashboard/tickets" className="text-sm text-muted-foreground hover:text-warning transition-colors">
        ← Back to tickets
      </Link>

      <div className="grid lg:grid-cols-5 gap-6">
        <aside className="lg:col-span-2 bg-sidebar border border-border rounded-md p-6 space-y-5 h-fit">
          <div>
            <p className="font-mono text-2xl text-warning">{shortId(ticket.id)}</p>
            <h2 className="text-lg font-medium mt-1 text-foreground">{ticket.subject}</h2>
          </div>
          <div className="border-t border-border pt-4 space-y-3 text-sm">
            <Row label="Status">
              <select
                value={ticket.status}
                onChange={(e) => updateField("status", e.target.value)}
                disabled={updating}
                className="bg-surface border border-border rounded px-2 py-1 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                disabled={updating}
                className="bg-surface border border-border rounded px-2 py-1 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </Row>
            <Row label="Category"><CategoryChip category={ticket.category} /></Row>
            <Row label="Customer">
              <div className="text-right">
                <p className="text-foreground">{ticket.customer_name}</p>
                <p className="text-xs text-muted">{ticket.customer_email}</p>
              </div>
            </Row>
            <Row label="Created">
              <span className="font-mono text-xs text-foreground">
                {new Date(ticket.created_at).toLocaleString()}
              </span>
            </Row>
            <Row label="Updated">
              <span className="font-mono text-xs text-foreground">{relativeTime(ticket.updated_at)}</span>
            </Row>
          </div>
          <div className="border-t border-border pt-4 space-y-2">
            <button
              onClick={assignToMe}
              className="w-full text-left text-sm border border-border hover:border-warning text-foreground px-3 py-2 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Assign to Me
            </button>
            <button
              onClick={() => setShowCloseConfirm(true)}
              className="w-full text-left text-sm border border-border hover:border-destructive hover:text-destructive text-foreground px-3 py-2 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Close Ticket
            </button>
          </div>
          <div className="border-t border-border pt-4">
            <p className="text-[10px] uppercase tracking-wider text-muted mb-2">History</p>
            <ul className="space-y-1 font-mono text-xs text-muted-foreground">
              <li>{relativeTime(ticket.created_at)} — Ticket created</li>
              <li>{relativeTime(ticket.updated_at)} — Last update</li>
            </ul>
          </div>
          <div className="border-t border-border pt-4">
            <button
              onClick={runCopilot}
              disabled={loadingCopilot}
              className="w-full bg-warning/10 hover:bg-warning/20 text-warning border border-warning/30 px-3 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {loadingCopilot ? "Analyzing…" : "✨ Run AI Copilot"}
            </button>
            {copilotData && (
              <div className="mt-3 space-y-3">
                <div className="p-3 bg-surface rounded text-xs border border-border">
                  <p className="text-[10px] uppercase text-warning mb-1">AI Summary</p>
                  <p className="text-foreground leading-relaxed">{copilotData.summary}</p>
                  {copilotData.intent && (
                    <p className="mt-1 text-muted-foreground italic">Intent: {copilotData.intent}</p>
                  )}
                </div>
                {copilotData.suggested_response && (
                  <div className="p-3 bg-surface rounded text-xs border border-border">
                    <p className="text-[10px] uppercase text-warning mb-1">
                      AI Draft — review before sending
                    </p>
                    <p className="text-muted-foreground mb-2 italic">
                      This is a draft. Edit and click Send Reply to send.
                    </p>
                    <button
                      onClick={() => setReply(copilotData.suggested_response)}
                      className="text-[10px] text-warning hover:text-warning/80 border border-warning/30 px-2 py-0.5 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      Use this draft ↓
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        <section className="lg:col-span-3 flex flex-col">
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted mb-4">Conversation</p>
          <div className="flex-1 space-y-5 bg-sidebar border border-border rounded-md p-6 min-h-[400px]">
            {(ticket.messages || []).map((m) => (
              <MessageItem key={m.id} m={m as MessageRow} />
            ))}
            {(!ticket.messages || ticket.messages.length === 0) && (
              <p className="text-sm text-muted">No messages yet.</p>
            )}
          </div>
          <div className="mt-4 bg-sidebar border border-border rounded-md p-4">
            <p className="text-xs text-muted-foreground mb-2">
              Reply as {profile?.full_name || profile?.email || "agent"}
            </p>
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={3}
              placeholder="Type your reply..."
              className="w-full bg-surface border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:border-warning focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring text-foreground"
            />
            {sendError && (
              <p className="text-xs text-destructive mt-1">{sendError}</p>
            )}
            <div className="flex justify-end mt-3">
              <button
                onClick={handleReply}
                disabled={sending || !reply.trim()}
                className="bg-warning hover:bg-warning/90 disabled:opacity-40 text-background font-medium text-sm px-4 py-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {sending ? "Sending…" : "Send Reply"}
              </button>
            </div>
          </div>
        </section>
      </div>

      <AlertDialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close ticket?</AlertDialogTitle>
            <AlertDialogDescription>
              This will mark the ticket as closed and remove it from the active queue.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              onClick={() => {
                updateField("status", "closed");
                setShowCloseConfirm(false);
              }}
            >
              Close Ticket
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 pb-2 last:border-0 last:pb-0">
      <span className="text-xs uppercase tracking-wider text-muted">{label}</span>
      <div className="text-foreground">{children}</div>
    </div>
  );
}
