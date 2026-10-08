import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Logo } from "@/components/verity/logo";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#09090E] text-[#F0EFE9]">
      {/* Navbar */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
          scrolled
            ? "bg-[#111118]/95 backdrop-blur border-b border-[#2A2A38]"
            : "bg-transparent"
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm text-[#E8B84B] hover:text-[#F0C660] px-3 py-1.5 transition-colors"
            >
              Agent Login
            </Link>
            <Link
              to="/chat"
              className="text-sm bg-[#E8B84B] hover:bg-[#F0C660] text-[#09090E] font-medium px-4 py-2 rounded-md transition-colors"
            >
              Open Support Chat
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="min-h-screen flex flex-col items-center justify-center px-6 relative">
        <div className="max-w-4xl text-center">
          <h1 className="font-display text-6xl md:text-7xl leading-[1.05] tracking-tight">
            Support that
            <br />
            actually <span className="text-[#E8B84B] italic">knows</span>.
          </h1>
          <p className="mt-8 text-lg text-[#8A8A9A] max-w-2xl mx-auto leading-relaxed">
            AI-powered customer support grounded in your knowledge base.
            <br />
            Human escalation when it matters most.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/select-company"
              className="bg-[#E8B84B] hover:bg-[#F0C660] text-[#09090E] font-medium px-5 py-2.5 rounded-md transition-colors"
            >
              Start a Conversation →
            </Link>
            <a
              href="#how"
              className="border border-[#2A2A38] hover:border-[#E8B84B] text-[#F0EFE9] px-5 py-2.5 rounded-md transition-colors"
            >
              See how it works
            </a>
          </div>
          <div className="mt-14 flex flex-wrap items-center justify-center gap-3">
            {[
              "Knowledge-grounded support",
              "Automatic escalation",
              "Human-in-the-loop ticketing",
            ].map((s) => (
              <span
                key={s}
                className="inline-flex items-center gap-2 text-xs text-[#8A8A9A] px-3 py-1.5 rounded-full bg-[#111118] border border-[#2A2A38]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#E8B84B]" />
                {s}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Why Verity */}
      <section className="max-w-6xl mx-auto px-6 py-24">
        <p className="text-xs uppercase tracking-[0.2em] text-[#E8B84B] mb-10">
          Why Verity
        </p>
        <div className="grid md:grid-cols-3 gap-10">
          {[
            {
              n: "01",
              t: "Grounded answers",
              d: "Every response is retrieved from your knowledge base before generation. No hallucinations.",
            },
            {
              n: "02",
              t: "Automatic escalation",
              d: "When confidence drops below threshold, Verity opens a structured ticket without the customer asking.",
            },
            {
              n: "03",
              t: "Agent command center",
              d: "A full ticket dashboard with conversation history, status controls, and team analytics.",
            },
          ].map((f) => (
            <div key={f.n} className="pt-6 border-t border-[#E8B84B]/40">
              <div className="font-display text-4xl text-[#525260] mb-4">{f.n}</div>
              <h3 className="font-display text-2xl mb-3">{f.t}</h3>
              <p className="text-[#8A8A9A] leading-relaxed">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="max-w-3xl mx-auto px-6 py-24">
        <h2 className="font-display text-5xl mb-16">From question to resolution</h2>
        <ol className="relative">
          {[
            { t: "Customer types", d: "A question arrives via chat, email, or embed." },
            { t: "RAG retrieves", d: "Verity fetches the most relevant knowledge snippets." },
            { t: "LLM generates", d: "A grounded response is composed with citations." },
            { t: "Answer delivered", d: "The customer gets an accurate answer in under 3 seconds." },
            { t: "Or ticket created", d: "If confidence is low, a ticket is opened automatically." },
            { t: "Agent resolves", d: "Your team steps in with full context in one place." },
          ].map((step, i, arr) => (
            <li key={i} className="relative pl-16 pb-12 last:pb-0">
              {i < arr.length - 1 && (
                <span className="absolute left-[22px] top-14 bottom-0 border-l border-dashed border-[#E8B84B]/40" />
              )}
              <span className="absolute left-0 top-0 font-display text-4xl text-[#E8B84B] w-12 text-right">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="text-lg font-medium mb-1">{step.t}</h3>
              <p className="text-[#8A8A9A]">{step.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#2A2A38] py-10 mt-16">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-[#525260]">
          <p>© 2026 Verity. Built for Quantumard Summer Internship.</p>
          <div className="flex gap-6">
            <Link to="/chat" className="hover:text-[#E8B84B]">Chat</Link>
            <Link to="/login" className="hover:text-[#E8B84B]">Login</Link>
            <a href="#" className="hover:text-[#E8B84B]">GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
