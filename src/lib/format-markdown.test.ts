import { describe, it, expect } from "vitest";
import {
  normalizeMarkdownResponse,
  decodeHtmlEntities,
  isValidUrl,
} from "./format-markdown";

describe("format-markdown", () => {
  describe("literal escaped bold text & formatting characters", () => {
    it("normalizes literal escaped bold asterisks", () => {
      const input = "Viscova is an \\*\\*AI-Assisted Development\\*\\* platform.";
      const expected = "Viscova is an **AI-Assisted Development** platform.";
      expect(normalizeMarkdownResponse(input)).toBe(expected);
    });

    it("normalizes live observed doubled-escaped bold strings", () => {
      const input = "Click \\\\*\\\\*Forgot Password\\\\*\\\\* on the login page.";
      expect(normalizeMarkdownResponse(input)).toBe("Click **Forgot Password** on the login page.");

      const input2 = "Viscova is a \\*\\*security-first AI-driven platform\\*\\*.";
      expect(normalizeMarkdownResponse(input2)).toBe("Viscova is a **security-first AI-driven platform**.");
    });

    it("normalizes live headings and prevents paragraph collapse", () => {
      const input = "Overview of the platform.\\n### \\*\\*Main Security Capabilities:\\*\\*\\n1. Harness design\\n2. Deterministic execution";
      const normalized = normalizeMarkdownResponse(input);
      expect(normalized).toContain("### **Main Security Capabilities:**");
      expect(normalized).toContain("1. Harness design");
      expect(normalized).toContain("2. Deterministic execution");
      // Check that there is a blank line before the heading so CommonMark recognizes it as an ATX heading
      expect(normalized).toMatch(/Overview of the platform\.\n\n### \*\*Main Security Capabilities:\*\*\n\n1\. Harness design/);
    });

    it("normalizes escaped underscores and headings", () => {
      const input = "\\# Overview\\nThis is \\_important\\_ text.";
      const expected = "# Overview\n\nThis is _important_ text.";
      expect(normalizeMarkdownResponse(input)).toBe(expected);
    });

    it("preserves valid file paths and escape sequences in text", () => {
      const input = "Path: C:\\Users\\Administrator\\data and regex \\d+";
      expect(normalizeMarkdownResponse(input)).toBe(input);
    });
  });

  describe("HTML entity decoding", () => {
    it("decodes hex entity &#x20; to space", () => {
      const input = "Viscova&#x20;AI&#x20;Platform";
      expect(decodeHtmlEntities(input)).toBe("Viscova AI Platform");
      expect(normalizeMarkdownResponse(input)).toBe("Viscova AI Platform");
    });

    it("decodes common HTML entities (&nbsp;, &amp;, &quot;, &apos;)", () => {
      const input = "Rock&nbsp;&amp;&nbsp;Roll &quot;Quotes&quot; &apos;Single&apos;";
      expect(decodeHtmlEntities(input)).toBe("Rock & Roll \"Quotes\" 'Single'");
    });
  });

  describe("paragraphs and line breaks", () => {
    it("normalizes literal \\n strings to real newlines", () => {
      const input = "First paragraph.\\n\\nSecond paragraph.";
      const expected = "First paragraph.\n\nSecond paragraph.";
      expect(normalizeMarkdownResponse(input)).toBe(expected);
    });

    it("preserves already well-formed newlines", () => {
      const input = "First paragraph.\n\nSecond paragraph.";
      expect(normalizeMarkdownResponse(input)).toBe(input);
    });
  });

  describe("numbered and bullet lists", () => {
    it("handles standard numbered lists", () => {
      const input = "Steps:\n1. First step\n2. Second step\n3. Third step";
      expect(normalizeMarkdownResponse(input)).toBe(input);
    });

    it("splits collapsed inline numbered lists into separate items", () => {
      const input = "Steps: 1. Understanding the idea 2. Generating the app";
      const normalized = normalizeMarkdownResponse(input);
      expect(normalized).toContain("1. Understanding the idea");
      expect(normalized).toContain("2. Generating the app");
      expect(normalized).toMatch(/1\. Understanding the idea\n\n2\. Generating the app/);
    });
  });

  describe("citations and links", () => {
    it("normalizes escaped parens in citations", () => {
      const input = "As detailed in [Viscova the Journey]\\(viscova / 04 the engine).";
      const expected = "As detailed in [Viscova the Journey](viscova / 04 the engine).";
      expect(normalizeMarkdownResponse(input)).toBe(expected);
    });

    it("correctly identifies valid external URLs", () => {
      expect(isValidUrl("https://viscova.com/docs")).toBe(true);
      expect(isValidUrl("http://localhost:8000")).toBe(true);
      expect(isValidUrl("mailto:support@viscova.com")).toBe(true);
    });

    it("correctly identifies valid internal routes", () => {
      expect(isValidUrl("/track")).toBe(true);
      expect(isValidUrl("/chat")).toBe(true);
      expect(isValidUrl("#faq")).toBe(true);
    });

    it("rejects document metadata paths and internal citations from being valid URLs", () => {
      expect(isValidUrl("viscova / 04 the engine")).toBe(false);
      expect(isValidUrl("viscova / 03 the answer")).toBe(false);
      expect(isValidUrl("Password Reset Guide")).toBe(false);
      expect(isValidUrl(null)).toBe(false);
      expect(isValidUrl("")).toBe(false);
    });
  });

  describe("code block preservation", () => {
    it("does not mutate content inside fenced code blocks", () => {
      const input = "Here is code:\n```js\nconst str = \"\\*\\*literal\\*\\*\";\nconsole.log(str);\n```\nDone.";
      expect(normalizeMarkdownResponse(input)).toBe(input);
    });

    it("does not mutate content inside inline code", () => {
      const input = "Use `\\*\\*bold\\*\\*` in your syntax.";
      expect(normalizeMarkdownResponse(input)).toBe(input);
    });
  });
});

import fc from "fast-check";

describe("normalizeMarkdownResponse idempotence", () => {
  it("applying twice produces same result as once (Property 2)", () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const once = normalizeMarkdownResponse(s);
        const twice = normalizeMarkdownResponse(once);
        return once === twice;
      }),
      { numRuns: 100 }
    );
  });
});
