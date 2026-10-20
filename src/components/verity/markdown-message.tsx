import React, { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import { BookOpen } from "lucide-react";
import { isValidUrl, normalizeMarkdownResponse } from "@/lib/format-markdown";

interface MarkdownMessageProps {
  content: string;
  className?: string;
}

export function MarkdownMessage({ content, className = "" }: MarkdownMessageProps) {
  const normalized = useMemo(() => normalizeMarkdownResponse(content), [content]);

  return (
    <div className={`markdown-content ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={{
          p: ({ children }) => (
            <p className="mb-3 last:mb-0 leading-relaxed text-[#F0EFE9]">{children}</p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-white">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-[#E8B84B]/90">{children}</em>
          ),
          h1: ({ children }) => (
            <h1 className="text-xl font-display font-semibold text-white mt-4 mb-2 first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-lg font-display font-semibold text-white mt-3 mb-2 first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-base font-display font-medium text-white mt-2 mb-1 first:mt-0">
              {children}
            </h3>
          ),
          ul: ({ children }) => (
            <ul className="list-disc list-outside pl-5 mb-3 space-y-1.5 text-[#F0EFE9]">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal list-outside pl-5 mb-3 space-y-1.5 text-[#F0EFE9]">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="leading-relaxed pl-1">{children}</li>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-[#E8B84B]/60 pl-3 italic text-[#8A8A9A] my-2">
              {children}
            </blockquote>
          ),
          pre: ({ children }) => (
            <pre className="bg-[#14141E] border border-[#2A2A38] rounded-md p-3 overflow-x-auto my-3 text-xs font-mono text-[#F0EFE9]">
              {children}
            </pre>
          ),
          code: ({ className: codeClassName, children, ...props }) => {
            const isInline = !codeClassName && typeof children === "string" && !children.includes("\n");
            if (isInline) {
              return (
                <code
                  className="px-1.5 py-0.5 rounded text-xs font-mono bg-[#1C1C27] text-[#E8B84B] border border-[#2A2A38]"
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <code className={codeClassName} {...props}>
                {children}
              </code>
            );
          },
          a: ({ href, children }) => {
            if (isValidUrl(href)) {
              return (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#E8B84B] underline underline-offset-2 hover:text-[#F0C660] transition-colors"
                >
                  {children}
                </a>
              );
            }

            // Document metadata or non-URL citation label:
            // Render as a clean, non-clickable source badge without fabricating links.
            const labelText = typeof children === "string" ? children : "";
            const showExtraHref = href && href !== labelText && !href.startsWith("source:");

            return (
              <span
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono bg-[#1C1C27] text-[#E8B84B] border border-[#2A2A38] my-0.5 mx-0.5 align-baseline font-normal"
                title={href || undefined}
              >
                <BookOpen className="w-3 h-3 text-[#E8B84B]/70 shrink-0" />
                <span>{children}</span>
                {showExtraHref && (
                  <span className="text-[#8A8A9A] text-[10px]">({href})</span>
                )}
              </span>
            );
          },
        }}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
