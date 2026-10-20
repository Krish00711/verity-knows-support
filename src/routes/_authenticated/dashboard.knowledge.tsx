import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { relativeTime } from "@/lib/format";
import { getKnowledgeArticles, uploadKnowledgeFile, deleteKnowledge, type KnowledgeArticle } from "@/lib/api";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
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

export const Route = createFileRoute("/_authenticated/dashboard/knowledge")({
  head: () => ({ meta: [{ title: "Knowledge Base — Verity" }] }),
  component: KnowledgePage,
});

const ALLOWED_EXTENSIONS = [".pdf", ".txt", ".md"];

function KnowledgePage() {
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("faq");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const load = async () => {
    try {
      const data = await getKnowledgeArticles();
      setArticles(data);
    } catch {
      toast.error("Failed to load knowledge articles.");
      setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Summary counters always from full unfiltered list
  const indexed = articles.filter((a) => a.status === "indexed").length;
  const processing = articles.filter((a) => a.status === "processing").length;

  // Client-side search filter
  const filteredArticles = articles.filter((a) =>
    a.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const validateAndSetFile = (f: File | null) => {
    if (!f) return;
    const ext = "." + (f.name.split(".").pop() ?? "").toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setUploadError("Only .pdf, .txt, and .md files are supported.");
      return;
    }
    setUploadError(null);
    setFile(f);
  };

  const upload = async () => {
    if (!file) return setUploadError("Please select a file.");
    if (!title.trim()) return setUploadError("Please enter a title.");

    setUploading(true);
    setUploadError(null);
    try {
      await uploadKnowledgeFile({ file, title: title.trim(), source_type: type });
      toast.success("Document indexed successfully.");
      setTitle("");
      setFile(null);
      setUploadOpen(false);
      setLoading(true);
      load();
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Failed to upload.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-display text-foreground">Knowledge Base</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Documents indexed for RAG retrieval</p>
        </div>
        <button
          onClick={() => { setUploadOpen(true); setUploadError(null); setFile(null); setTitle(""); }}
          className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium px-4 py-2 rounded-md text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Upload Document +
        </button>
      </div>

      {/* Summary counters */}
      <div className="grid grid-cols-3 gap-4">
        <Stat label="Total Articles" value={articles.length} />
        <Stat label="Indexed" value={indexed} />
        <Stat label="Processing" value={processing} />
      </div>

      {/* Search */}
      <input
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search by title..."
        className="w-full max-w-sm bg-surface border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />

      {/* Table */}
      <div className="bg-sidebar border border-border rounded-md overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface text-[10px] uppercase tracking-wider text-muted">
            <tr>
              <th className="text-left px-4 py-3">Title</th>
              <th className="text-left px-4 py-3">Type</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Uploaded</th>
              <th className="text-left px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="px-4 py-3"><Skeleton className="h-4 w-48" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-20" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>
                </tr>
              ))
            ) : filteredArticles.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center">
                  <p className="text-muted-foreground text-sm">
                    {searchQuery ? "No articles match your search." : "No documents yet. Upload one to get started."}
                  </p>
                </td>
              </tr>
            ) : (
              filteredArticles.map((a) => (
                <tr key={a.id} className="border-t border-border hover:bg-surface/60">
                  <td className="px-4 py-3 font-medium text-foreground">{a.title}</td>
                  <td className="px-4 py-3">
                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground border border-border px-2 py-0.5 rounded-sm">
                      {a.source_type}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {a.status === "indexed" ? (
                      <span className="flex items-center gap-2 text-sm">
                        <span className="h-2 w-2 bg-success rounded-full" />
                        <span className="text-foreground">Indexed</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 text-sm">
                        <span className="h-2 w-2 bg-warning rounded-full animate-pulse-dot" />
                        <span className="text-foreground">Processing…</span>
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted">{relativeTime(a.created_at)}</td>
                  <td className="px-4 py-3 space-x-3 text-xs">
                    <button
                      aria-label={`Delete article: ${a.title}`}
                      className="text-muted-foreground hover:text-destructive transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      onClick={() => setDeleteTarget(a.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Upload modal */}
      {uploadOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-surface border border-border rounded-md p-6 w-full max-w-md m-4 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-2xl text-foreground">Add to Knowledge Base</h3>
              <button
                onClick={() => setUploadOpen(false)}
                aria-label="Close upload modal"
                className="text-muted-foreground hover:text-foreground text-xl leading-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                ×
              </button>
            </div>

            {/* Drop zone */}
            <label
              className={`border-2 border-dashed rounded-md py-8 text-center text-sm mb-4 block cursor-pointer transition-colors ${
                isDragOver
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border text-muted-foreground hover:border-primary"
              }`}
              onDragEnter={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                const dropped = e.dataTransfer.files[0];
                if (dropped) validateAndSetFile(dropped);
              }}
            >
              {file ? (
                <>
                  <div className="text-foreground font-medium">{file.name}</div>
                  <p className="text-xs text-muted-foreground mt-1">File selected — click to change</p>
                </>
              ) : (
                <>
                  Drop PDF, TXT, or MD here
                  <p className="text-xs text-muted-foreground mt-1">or click to browse</p>
                </>
              )}
              <input
                type="file"
                accept=".pdf,.txt,.md"
                className="hidden"
                onChange={(e) => validateAndSetFile(e.target.files?.[0] ?? null)}
              />
            </label>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              className="w-full bg-sidebar border border-border rounded-md px-3 py-2 text-sm mb-3 text-foreground focus:outline-none focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full bg-sidebar border border-border rounded-md px-3 py-2 text-sm mb-2 text-foreground focus:outline-none focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <option value="faq">FAQ</option>
              <option value="manual">Manual</option>
              <option value="transcript">Transcript</option>
            </select>

            {uploadError && (
              <p className="text-xs text-destructive mb-3">{uploadError}</p>
            )}

            <div className="flex justify-end gap-2 mt-3">
              <button
                onClick={() => setUploadOpen(false)}
                className="text-sm text-muted-foreground hover:text-foreground px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Cancel
              </button>
              <button
                onClick={upload}
                disabled={uploading}
                className="text-sm bg-primary hover:bg-primary/90 disabled:opacity-50 text-primary-foreground font-medium px-4 py-2 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {uploading ? "Uploading…" : "Upload & Index"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete document?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the document from the knowledge base and the RAG index. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              onClick={async () => {
                if (!deleteTarget) return;
                try {
                  await deleteKnowledge(deleteTarget);
                  toast.success("Document deleted.");
                  setDeleteTarget(null);
                  setLoading(true);
                  load();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Failed to delete.");
                  setDeleteTarget(null);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-sidebar border border-border rounded-md p-5">
      <p className="text-[10px] uppercase tracking-[0.2em] text-muted mb-2">{label}</p>
      <p className="font-display text-3xl text-foreground">{value}</p>
    </div>
  );
}
