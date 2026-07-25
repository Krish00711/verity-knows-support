export type BotOutcome =
  | { type: "answer"; content: string }
  | { type: "escalate"; content: string };

const RESPONSES: { keywords: string[]; content: string }[] = [
  {
    keywords: ["password", "reset", "forgot", "login", "log in"],
    content:
      "To reset your password: click 'Sign in' → 'Forgot password' → enter your email. The reset link is valid for 30 minutes. If it doesn't arrive, check spam or let me know your email.",
  },
  {
    keywords: ["billing", "invoice", "charge", "refund", "payment", "subscription"],
    content:
      "We process refunds within 30 days of purchase. You can view all invoices at Settings → Billing → Invoices. For duplicate charges, I can escalate to our billing team.",
  },
  {
    keywords: ["order", "shipping", "delivery", "status", "tracking"],
    content:
      "Your order status is visible at Account → Orders. Digital deliveries arrive within 5 minutes; physical items ship within 2 business days.",
  },
  {
    keywords: ["api", "webhook", "integration", "timeout", "500", "error"],
    content:
      "Our API has rate limits: 100 req/min on Standard, 1000/min on Pro. Webhook retries happen 3 times with exponential backoff. If you're seeing 500s, our status page shows current incidents.",
  },
  {
    keywords: ["trial", "free", "pricing", "plan", "seat"],
    content:
      "Verity offers a 14-day free trial — no credit card required. Team plans start at 5 seats and additional seats are $12/month each. Enterprise pricing is custom.",
  },
  {
    keywords: ["sso", "saml", "okta", "azure"],
    content:
      "SSO is available on our Team plan and above. We support SAML with Okta, Azure AD, and Google Workspace. Full setup guide is in our docs.",
  },
  {
    keywords: ["export", "download", "data", "gdpr"],
    content:
      "You can export your full account data at Settings → Data → Export. It generates a CSV bundle within a few minutes.",
  },
];

export function generateReply(input: string): BotOutcome {
  const q = input.toLowerCase();
  for (const r of RESPONSES) {
    if (r.keywords.some((k) => q.includes(k))) {
      return { type: "answer", content: r.content };
    }
  }
  return {
    type: "escalate",
    content:
      "I'm not fully certain about this one. Let me create a support ticket so our team can help.",
  };
}

export function categorize(input: string): "technical" | "billing" | "account" | "general" {
  const q = input.toLowerCase();
  if (/api|webhook|error|500|integration|bug|crash/.test(q)) return "technical";
  if (/bill|invoice|charge|refund|payment|subscribe/.test(q)) return "billing";
  if (/password|login|account|2fa|auth/.test(q)) return "account";
  return "general";
}

export const SUGGESTIONS = [
  "Reset my password",
  "Check order status",
  "Billing question",
  "Technical issue",
];