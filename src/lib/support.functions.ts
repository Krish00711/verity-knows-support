import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().email().max(254);

const createSchema = z.object({
  customer_name: z.string().trim().min(1).max(120),
  customer_email: emailSchema,
  subject: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(5000),
  category: z.string().trim().min(1).max(50),
});

const TICKET_COLUMNS = "id, subject, status, priority, category, created_at, updated_at";

/** Creates a support ticket + its first messages on behalf of an anonymous customer. */
export const createSupportTicket = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => createSchema.parse(data))
  .handler(async ({ data }) => {
    const backendUrl =
      process.env.VITE_BACKEND_URL || "http://backend:8000";

    const response = await fetch(`${backendUrl}/api/tickets`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        customer_name: data.customer_name,
        customer_email: data.customer_email,
        subject: data.subject,
        category: data.category,
        initial_message: data.content,
      }),
    });

    if (!response.ok) {
      throw new Error(`Unable to create ticket: ${response.status}`);
    }

    const ticket = await response.json();

    return { id: ticket.id as string };
  });

/** Lists tickets belonging to one customer email. Never returns other customers' data. */
export const lookupCustomerTickets = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ email: emailSchema }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: tickets, error } = await supabaseAdmin
      .from("tickets")
      .select(TICKET_COLUMNS)
      .eq("customer_email", data.email)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error("Unable to load tickets");
    return tickets ?? [];
  });

/** Returns the conversation for a ticket only when the requester knows the ticket's email. */
export const lookupTicketMessages = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ ticketId: z.string().uuid(), email: emailSchema }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ticket } = await supabaseAdmin
      .from("tickets")
      .select("id")
      .eq("id", data.ticketId)
      .eq("customer_email", data.email)
      .maybeSingle();
    if (!ticket) throw new Error("Ticket not found");

    const { data: messages, error } = await supabaseAdmin
      .from("messages")
      .select("id, sender_type, sender_name, content, created_at")
      .eq("ticket_id", data.ticketId)
      .order("created_at", { ascending: true })
      .limit(500);
    if (error) throw new Error("Unable to load messages");
    return messages ?? [];
  });
