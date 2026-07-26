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
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ticket, error } = await supabaseAdmin
      .from("tickets")
      .insert({
        customer_name: data.customer_name,
        customer_email: data.customer_email,
        subject: data.subject,
        category: data.category,
        status: "open",
        priority: "medium",
      })
      .select("id")
      .single();
    if (error || !ticket) throw new Error("Unable to create ticket");

    const { error: msgError } = await supabaseAdmin.from("messages").insert([
      {
        ticket_id: ticket.id,
        sender_type: "customer",
        sender_name: data.customer_name,
        content: data.content,
      },
      {
        ticket_id: ticket.id,
        sender_type: "bot",
        sender_name: "Verity AI",
        content: "Ticket created. An agent will follow up shortly.",
      },
    ]);
    if (msgError) throw new Error("Unable to create ticket");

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
