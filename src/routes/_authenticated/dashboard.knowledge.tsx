import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { relativeTime } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/knowledge")({
  head: () => ({ meta: [{ title: "Knowledge Base — Verity" }] }),
  component: KnowledgePage,
});

function KnowledgePage() {
  const [articles, setArticles] = useState<any[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("faq");

  const load = async () => {
    const { data } = await supabase
      .from("knowledge_articles")
      .select("*")
      .order("created_at", { ascending: false });
    setArticles(data ?? []);
  };
  useEffect(() => { load(); }, []);

  const indexed = articles.filter((a) => a.status === "indexed").length;
  const processing = articles.filter((a) => a.status === "processing").length;

  const upload = async () => {
    if (!title.trim()) return toast.error("Please enter a title.");
    const { data, error } = await supabase
      .from("knowledge_articles")
      .insert({ title, source_type: type, status: "processing", content: "" })
      .select()
      .single();
    if (error || !data) return toast.error("Failed to upload.");
    toast.success("Uploaded. Indexing…");
    setTitle(""); setUploadOpen(false); load();
    setTimeout(async () => {
      await supabase.from("knowledge_articles").update({ status: "indexed" }).eq("id", data.id);
      load();
      toast.success(`"${data.title}" indexed.`);
    }, 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          onClick={() => setUploadOpen(true)}
          className="bg-[#E8B84B] hover:bg-[#F0C660] text-[#09090E] font-medium px-4 py-2 rounded-md text-sm"
        >
          Upload Document +
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Stat label="Total Articles" value={articles.length} />
        <Stat label="Indexed" value={indexed} />
        <Stat label="Processing" value={processing} />
      </div>

      <div className="bg-[#111118] border border-[#2A2A38] rounded-md overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#1C1C27] text-[10px] uppercase tracking-wider text-[#525260]">
            <tr>
              <th className="text-left px-4 py-3">Title</th>
              <th className="text-left px-4 py-3">Type</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Uploaded</th>
              <th className="text-left px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {articles.map((a) => (
              <tr key={a.id} className="border-t border-[#2A2A38] hover:bg-[#1C1C27]/60">
                <td className="px-4 py-3 font-medium text-[#F0EFE9]">{a.title}</td>
                <td className="px-4 py-3">
                  <span className="text-[11px] uppercase tracking-wider text-[#8A8A9A] border border-[#2A2A38] px-2 py-0.5 rounded-sm">
                    {a.source_type}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {a.status === "indexed" ? (
                    <span className="flex items-center gap-2 text-sm">
                      <span className="h-2 w-2 bg-[#3ECF8E] rounded-full" />
                      Indexed
                    </span>
                  ) : (
                    <span className="flex items-center gap-2 text-sm">
                      <span className="h-2 w-2 bg-[#E8B84B] rounded-full animate-pulse-dot" />
                      Processing...
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[#525260]">{relativeTime(a.created_at)}</td>
                <td className="px-4 py-3 space-x-3 text-xs">
                  <button className="text-[#E8B84B] hover:text-[#F0C660]">View</button>
                  <button
                    className="text-[#8A8A9A] hover:text-[#EF4444]"
                    onClick={async () => {
                      await supabase.from("knowledge_articles").delete().eq("id", a.id);
                      toast.success("Deleted.");
                      load();
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {uploadOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-[#1C1C27] border border-[#2A2A38] rounded-md p-6 w-full max-w-md m-4 animate-slide-up">
            <h3 className="font-display text-2xl mb-4">Add to Knowledge Base</h3>
            <div className="border-2 border-dashed border-[#2A2A38] rounded-md py-8 text-center text-sm text-[#8A8A9A] mb-4">
              Drop PDF, TXT, or MD files here
              <p className="text-xs text-[#525260]">or click to browse</p>
            </div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              className="w-full bg-[#111118] border border-[#2A2A38] rounded-md px-3 py-2 text-sm mb-3"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full bg-[#111118] border border-[#2A2A38] rounded-md px-3 py-2 text-sm mb-5"
            >
              <option value="faq">FAQ</option>
              <option value="manual">Manual</option>
              <option value="transcript">Transcript</option>
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setUploadOpen(false)} className="text-sm text-[#8A8A9A] px-4 py-2">Cancel</button>
              <button onClick={upload} className="text-sm bg-[#E8B84B] hover:bg-[#F0C660] text-[#09090E] font-medium px-4 py-2 rounded-md">
                Upload & Index
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-[#111118] border border-[#2A2A38] rounded-md p-6">
      <p className="text-[10px] uppercase tracking-[0.2em] text-[#525260] mb-2">{label}</p>
      <p className="font-display text-3xl">{value}</p>
    </div>
  );
}