export interface Ticket {
  id: string
  customer_name: string
  customer_email: string
  subject: string
  category: string
  status: string
  priority: string
  assigned_to: string | null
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
}

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'

// --- Chat ---
export async function sendChatMessage(payload: {
  message: string
  customer_name: string
  customer_email: string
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
}> {
  const res = await fetch(`${BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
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
  const res = await fetch(`${BASE_URL}/api/tickets${query}`)
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}

export async function getTicket(id: string): Promise<TicketWithMessages> {
  const res = await fetch(`${BASE_URL}/api/tickets/${id}`)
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
}): Promise<Ticket> {
  const res = await fetch(`${BASE_URL}/api/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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
  const res = await fetch(`${BASE_URL}/api/tickets/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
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
  const res = await fetch(`${BASE_URL}/api/tickets/${ticketId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}

// --- Knowledge ---
export async function getKnowledgeArticles(): Promise<KnowledgeArticle[]> {
  const res = await fetch(`${BASE_URL}/api/knowledge`)
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}

export async function uploadKnowledge(data: {
  title: string
  content: string
  source_type: string
}): Promise<KnowledgeArticle> {
  const res = await fetch(`${BASE_URL}/api/knowledge/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}

export async function deleteKnowledge(id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/api/knowledge/${id}`, {
    method: 'DELETE'
  })
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
}

// --- Analytics ---
export async function getAnalytics(): Promise<Analytics> {
  const res = await fetch(`${BASE_URL}/api/analytics`)
  if (!res.ok) throw new Error(`API error: ${res.statusText}`)
  return res.json()
}
