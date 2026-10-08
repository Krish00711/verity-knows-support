import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getCompanies } from "@/lib/api";

export const Route = createFileRoute("/select-company")({
  head: () => ({ meta: [{ title: "Select Company — Verity" }] }),
  component: SelectCompany,
});

function SelectCompany() {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<{ id: string; name: string; slug: string; description?: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCompanies()
      .then(setCompanies)
      .catch(() => setCompanies([]))
      .finally(() => setLoading(false));
  }, []);

  const select = (company: { id: string; name: string; slug: string }) => {
    sessionStorage.setItem("verity_company_id", company.id);
    sessionStorage.setItem("verity_company_name", company.name);
    navigate({ to: "/chat" });
  };

  return (
    <div className="min-h-screen bg-[#09090E] flex flex-col items-center justify-center px-4">
      <div className="mb-10 text-center">
        <p className="text-xs uppercase tracking-widest text-[#E8B84B] mb-3 font-mono">Verity AI</p>
        <h1 className="text-3xl font-semibold text-[#F0EFE9]">Who are you looking for support from?</h1>
        <p className="mt-3 text-[#8A8A9A] text-sm">Select your company to get started.</p>
      </div>

      {loading ? (
        <p className="text-[#8A8A9A] text-sm animate-pulse">Loading companies…</p>
      ) : companies.length === 0 ? (
        <p className="text-[#8A8A9A] text-sm">No companies available. Please contact support.</p>
      ) : (
        <div className="grid gap-4 w-full max-w-md">
          {companies.map((c) => (
            <button
              key={c.id}
              onClick={() => select(c)}
              className="group w-full text-left border border-[#2A2A38] hover:border-[#E8B84B] bg-[#111118] hover:bg-[#1C1C27] rounded-xl px-6 py-5 transition-all duration-200"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[#F0EFE9] font-semibold text-base group-hover:text-[#E8B84B] transition-colors">
                    {c.name}
                  </p>
                  {c.description && (
                    <p className="text-[#8A8A9A] text-xs mt-1">{c.description}</p>
                  )}
                </div>
                <span className="text-[#E8B84B] opacity-0 group-hover:opacity-100 transition-opacity text-lg">→</span>
              </div>
            </button>
          ))}
        </div>
      )}

      <button
        onClick={() => navigate({ to: "/" })}
        className="mt-10 text-xs text-[#525260] hover:text-[#8A8A9A] transition-colors"
      >
        ← Back to home
      </button>
    </div>
  );
}
