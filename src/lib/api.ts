import { supabase } from "@/integrations/supabase/client"

export interface Company {
  id: string
  name: string
  slug: string
  description?: string
}

export interface Ticket {
  id: string
  customer_name: string
  customer_email: string
  subject: string
  category: string
  status: string
  priority: string
  assigned_to: string | null
  company_id?: string | null
  created_at: string
  updated_at: string
}

export interface Message {
  id: string
  ticket_id: string
  sender_type: string
  sender_name: string
  content: string
  created_at: string
}

export interface TicketWithMessages extends Ticket {
  messages: Message[]
}

export interface KnowledgeArticle {
  id: string
  title: string
  content: string
  source_type: string
  status: string
  created_at: string
}

export interface Analytics {
  total_tickets: number
  open_tickets: number
  resolved_today: number
  in_progress: number
  tickets_by_category: Record<string, number>
  tickets_by_status: Record<string, number>
  tickets_by_priority: Record<string, number>
  recent_tickets: Ticket[]
  tickets_over_time: { date: string; total: number; resolved: number }[]
}

export interface SourceItem {
  title: string
  source_type: string
  excerpt: string
}

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'

export async function getAuthHeaders(): Promise<Record<string, string>> {
  try {
    const { data } = await supabase.auth.getSession()
    const token = data?.session?.access_token
    return token ? { Authorization: `Bearer ${token}` } : {}
  } catch {
    return {}
  }
}

// --- Chat ---
export async function sendChatMessage(payload: {
  message: string
  customer_name: string
  customer_email?: string
  company_id?: string
  conversation_history: Array<{
    role: string
    content: string
  }>
}): Promise<{
  answer: string
  ticket_created: boolean
  ticket_id: string | null
  sources_used: number
  confidence: number
  needs_escalation: boolean
  sources: SourceItem[]
}> {
  const res = await fetch(`${BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  const data = await res.json()
  return {
    ...data,
    sources: data.sources ?? [], // defensive: backend may not yet include field
  }
}

export async function sendFeedback(data: {
  message: string
  response: string
  helpful: boolean
  customer_email: string
}): Promise<void> {
  const res = await fetch(`${BASE_URL}/api/chat/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
}

// --- Tickets ---
export async function getTickets(filters?: {
  status?: string
  category?: string
  priority?: string
}): Promise<Ticket[]> {
  const params = new URLSearchParams()
  if (filters) {
    if (filters.status) params.append('status', filters.status)
    if (filters.category) params.append('category', filters.category)
    if (filters.priority) params.append('priority', filters.priority)
  }
  const query = params.toString() ? `?${params.toString()}` : ''
  const res = await fetch(`${BASE_URL}/api/tickets${query}`, {
    headers: await getAuthHeaders(),
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}

export async function getTicket(id: string): Promise<TicketWithMessages> {
  const res = await fetch(`${BASE_URL}/api/tickets/${id}`, {
    headers: await getAuthHeaders(),
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}

export async function createTicket(data: {
  customer_name: string
  customer_email: string
  subject: string
  category?: string
  priority?: string
  initial_message?: string
  company_id?: string
}): Promise<Ticket> {
  const authHeaders = await getAuthHeaders()
  const res = await fetch(`${BASE_URL}/api/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}

export async function updateTicket(
  id: string, 
  data: {
    status?: string
    priority?: string
    assigned_to?: string
  }
): Promise<Ticket> {
  const authHeaders = await getAuthHeaders()
  const res = await fetch(`${BASE_URL}/api/tickets/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}

export async function addMessage(
  ticketId: string,
  data: {
    sender_type: string
    sender_name: string
    content: string
  }
): Promise<Message> {
  const authHeaders = await getAuthHeaders()
  const res = await fetch(`${BASE_URL}/api/tickets/${ticketId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({ ticket_id: ticketId, ...data })
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}

// --- Knowledge ---
export async function getKnowledgeArticles(): Promise<KnowledgeArticle[]> {
  const res = await fetch(`${BASE_URL}/api/knowledge`, {
    headers: await getAuthHeaders(),
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}

export async function uploadKnowledge(data: {
  title: string
  content: string
  source_type: string
}): Promise<KnowledgeArticle> {
  const authHeaders = await getAuthHeaders()
  const res = await fetch(`${BASE_URL}/api/knowledge/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}

export async function uploadKnowledgeFile(data: {
  file: File
  title: string
  source_type: string
}): Promise<KnowledgeArticle> {
  const formData = new FormData()
  formData.append("file", data.file)
  formData.append("title", data.title)
  formData.append("source_type", data.source_type)

  const authHeaders = await getAuthHeaders()
  const res = await fetch(`${BASE_URL}/api/knowledge/upload-file`, {
    method: "POST",
    headers: authHeaders,
    body: formData,
  })

  if (!res.ok) {
    let message = `API error: ${res.statusText}`

    try {
      const error = await res.json()
      if (error.detail) message = error.detail
    } catch {}

    throw new Error(message)
  }

  return res.json()
}

export async function deleteKnowledge(id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/api/knowledge/${id}`, {
    method: 'DELETE',
    headers: await getAuthHeaders(),
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
}

// --- Analytics ---
export async function getAnalytics(days?: number): Promise<Analytics> {
  const url = days !== undefined
    ? `${BASE_URL}/api/analytics?days=${days}`
    : `${BASE_URL}/api/analytics`
  const res = await fetch(url, {
    headers: await getAuthHeaders(),
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}

// --- Companies ---
export async function getCompanies(): Promise<Company[]> {
  const res = await fetch(`${BASE_URL}/api/companies`)
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}
