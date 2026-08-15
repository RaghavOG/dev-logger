"use client";

import React from "react";

interface MarkdownContentProps {
  content: string;
}

/**
 * Lightweight, zero-dependency Markdown renderer for LLM responses.
 * Formats headings, bullet lists, bold text, code blocks, and inline code.
 */
export function MarkdownContent({ content }: MarkdownContentProps) {
  if (!content) return null;

  // Split by code blocks first
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {parts.map((part, partIdx) => {
        if (part.startsWith("```") && part.endsWith("```")) {
          const lines = part.slice(3, -3).trim().split("\n");
          const firstLine = lines[0]?.trim() || "";
          const isLang = /^[a-zA-Z0-9_-]+$/.test(firstLine);
          const lang = isLang ? firstLine : "";
          const code = (isLang ? lines.slice(1) : lines).join("\n");

          return (
            <div key={partIdx} className="my-2 overflow-hidden rounded-lg border border-border-soft bg-surface-2/80 font-mono text-xs">
              {lang && (
                <div className="border-b border-border-soft/60 bg-surface-2 px-3 py-1 text-[10px] text-muted">
                  {lang}
                </div>
              )}
              <pre className="overflow-x-auto p-3 text-foreground">
                <code>{code}</code>
              </pre>
            </div>
          );
        }

        // Render standard Markdown paragraphs & lines
        const paragraphs = part.split(/\n\n+/);

        return (
          <React.Fragment key={partIdx}>
            {paragraphs.map((p, pIdx) => {
              const lines = p.split("\n");

              // Check if bullet list
              const isList = lines.every((l) => /^\s*[-*•]\s+/.test(l));
              if (isList) {
                return (
                  <ul key={pIdx} className="my-1.5 space-y-1 pl-4 list-disc marker:text-accent">
                    {lines.map((l, lIdx) => (
                      <li key={lIdx} className="leading-snug">
                        {renderInlineFormatting(l.replace(/^\s*[-*•]\s+/, ""))}
                      </li>
                    ))}
                  </ul>
                );
              }

              // Check if numbered list
              const isNumberedList = lines.every((l) => /^\s*\d+\.\s+/.test(l));
              if (isNumberedList) {
                return (
                  <ol key={pIdx} className="my-1.5 space-y-1 pl-4 list-decimal marker:text-accent">
                    {lines.map((l, lIdx) => (
                      <li key={lIdx} className="leading-snug">
                        {renderInlineFormatting(l.replace(/^\s*\d+\.\s+/, ""))}
                      </li>
                    ))}
                  </ol>
                );
              }

              return (
                <div key={pIdx} className="space-y-1">
                  {lines.map((line, lIdx) => {
                    if (line.startsWith("### ")) {
                      return (
                        <h4 key={lIdx} className="font-bold text-foreground mt-2 text-sm">
                          {renderInlineFormatting(line.slice(4))}
                        </h4>
                      );
                    }
                    if (line.startsWith("## ")) {
                      return (
                        <h3 key={lIdx} className="font-bold text-foreground mt-3 text-base">
                          {renderInlineFormatting(line.slice(3))}
                        </h3>
                      );
                    }
                    if (line.startsWith("# ")) {
                      return (
                        <h2 key={lIdx} className="font-bold text-foreground mt-4 text-lg">
                          {renderInlineFormatting(line.slice(2))}
                        </h2>
                      );
                    }
                    if (/^\s*[-*•]\s+/.test(line)) {
                      return (
                        <div key={lIdx} className="flex items-start gap-2 pl-2">
                          <span className="text-accent">•</span>
                          <span>{renderInlineFormatting(line.replace(/^\s*[-*•]\s+/, ""))}</span>
                        </div>
                      );
                    }
                    return (
                      <p key={lIdx} className="leading-relaxed">
                        {renderInlineFormatting(line)}
                      </p>
                    );
                  })}
                </div>
              );
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function renderInlineFormatting(text: string): React.ReactNode {
  if (!text) return null;

  // Split by inline code: `code`
  const codeParts = text.split(/(`[^`]+`)/g);

  return codeParts.map((cp, idx) => {
    if (cp.startsWith("`") && cp.endsWith("`") && cp.length > 1) {
      return (
        <code key={idx} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-sky-300">
          {cp.slice(1, -1)}
        </code>
      );
    }

    // Parse bold text: **bold**
    const boldParts = cp.split(/(\*\*[^*]+\*\*)/g);
    return boldParts.map((bp, bIdx) => {
      if (bp.startsWith("**") && bp.endsWith("**") && bp.length > 3) {
        return (
          <strong key={bIdx} className="font-semibold text-foreground">
            {bp.slice(2, -2)}
          </strong>
        );
      }
      return bp;
    });
  });
}
