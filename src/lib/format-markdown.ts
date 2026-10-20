/**
 * Utility functions for normalizing and formatting Markdown responses
 * returned by the Verity backend / AI model.
 */

/**
 * Checks if a string is a valid external URL or internal application route.
 * Non-URLs (such as document metadata paths like "viscova / 04 the engine")
 * will return false so they can be rendered as source label badges instead of broken links.
 */
export function isValidUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();

  // Explicit external protocols
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) {
    try {
      new URL(trimmed);
      return true;
    } catch {
      return false;
    }
  }

  // Internal routes (e.g. /track, /chat, #anchor)
  if (/^(\/[a-zA-Z0-9_\-./]*|#[a-zA-Z0-9_\-]+)$/.test(trimmed)) {
    return true;
  }

  return false;
}

/**
 * Decodes numeric and common named HTML entities.
 */
export function decodeHtmlEntities(text: string): string {
  return text
    // Hex entities like &#x20; -> space
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      try {
        return String.fromCharCode(parseInt(hex, 16));
      } catch {
        return _;
      }
    })
    // Decimal entities like &#32; -> space
    .replace(/&#([0-9]+);/g, (_, dec) => {
      try {
        return String.fromCharCode(parseInt(dec, 10));
      } catch {
        return _;
      }
    })
    // Common named entities
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/**
 * Normalizes malformed Markdown escaping and layout issues while preserving
 * valid code blocks, file paths, and URLs.
 */
export function normalizeMarkdownResponse(content: string): string {
  if (!content) return "";

  // 1. Protect code blocks (fenced ```...``` and inline `...`)
  const codeBlocks: string[] = [];
  const placeholderPrefix = "___CODE_BLOCK_PLACEHOLDER_";

  let protectedContent = content.replace(/(```[\s\S]*?```|`[^`\n]+`)/g, (match) => {
    const placeholder = `${placeholderPrefix}${codeBlocks.length}___`;
    codeBlocks.push(match);
    return placeholder;
  });

  // 2. Decode HTML entities (such as &#x20;) outside code blocks
  protectedContent = decodeHtmlEntities(protectedContent);

  // 3. Normalize literal escaped newlines (e.g. literal "\\n" or "\\\\n" string outside code)
  protectedContent = protectedContent.replace(/\\+r\\+n/g, "\n").replace(/\\+n/g, "\n");

  // 4. Unescape malformed markdown formatting characters:
  // Strips single, double, or multi-backslashes before markdown characters:
  // e.g. \*\* or \\*\\* -> **, \_ or \\_ -> _, \# or \\# -> #, \~ -> ~, \[ -> [, \] -> ], \( -> (, \) -> )
  protectedContent = protectedContent.replace(/\\+([*_#~[\]()])/g, "$1");

  // 5. Ensure inline numbered lists collapsed onto a single line without newlines are split:
  // e.g. "by: 1. Understanding 2. Generating" -> splits before 2.
  protectedContent = protectedContent.replace(/([^\r\n])[^\S\r\n]+(\d+\.\s+)/g, "$1\n\n$2");

  // 6. CommonMark compliance: Ensure ATX headings have a blank line before and after them
  // so that CommonMark does not reject them as inline paragraph continuations
  // (which otherwise collapses headings like "### **Main Security Capabilities:**" into a single long paragraph)
  protectedContent = protectedContent.replace(/([^\n])\n(#{1,6}\s+)/g, "$1\n\n$2");
  protectedContent = protectedContent.replace(/(#{1,6}\s+[^\n]+)\n([^\n#])/g, "$1\n\n$2");

  // 7. Restore protected code blocks
  const restoredContent = protectedContent.replace(
    new RegExp(`${placeholderPrefix}(\\d+)___`, "g"),
    (_, index) => codeBlocks[Number(index)] ?? ""
  );

  return restoredContent;
}
