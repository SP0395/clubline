// Strict allowlist sanitizer. Customer-supplied HTML is never rendered raw:
// only these tags survive, and only http(s)/mailto/relative links are kept.

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "a",
  "code",
  "pre",
]);

const VOID_TAGS = new Set(["br"]);

function escapeText(text: string): string {
  return text.replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function safeHref(value: string): string | null {
  const url = value.trim();
  if (/^(https?:|mailto:|\/|#)/i.test(url) && !/javascript:/i.test(url)) return url.replace(/"/g, "%22");
  return null;
}

export function sanitizeHtml(input: string | null | undefined): string {
  if (!input) return "";
  const tokens = String(input).split(/(<[^>]*>)/g);
  const stack: string[] = [];
  let out = "";

  for (const token of tokens) {
    if (!token) continue;
    if (!token.startsWith("<")) {
      out += escapeText(token);
      continue;
    }
    // Tag names must start with a letter, so prose such as "5 < 6 and 7 > 6"
    // is preserved as escaped text instead of being mistaken for a tag.
    const match = token.match(/^<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9]*)([^>]*?)(\/?)\s*>$/);
    if (!match) {
      out += escapeText(token);
      continue;
    }
    const [, closing, rawName, attrs, selfClose] = match;
    const name = rawName.toLowerCase();
    if (!ALLOWED_TAGS.has(name)) continue;

    if (closing) {
      if (VOID_TAGS.has(name)) continue;
      const index = stack.lastIndexOf(name);
      if (index === -1) continue;
      while (stack.length > index) {
        out += `</${stack.pop()}>`;
      }
      continue;
    }

    let safeAttrs = "";
    if (name === "a") {
      const href = attrs.match(/href\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const url = href ? safeHref(href[2] ?? href[3] ?? href[4] ?? "") : null;
      if (url) safeAttrs = ` href="${url}" rel="noopener noreferrer"`;
    }

    out += `<${name}${safeAttrs}>`;
    if (!VOID_TAGS.has(name) && !selfClose) stack.push(name);
  }

  while (stack.length) out += `</${stack.pop()}>`;
  return out;
}

export function plainText(input: string | null | undefined): string {
  return String(input ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function safeImageUrl(url: string): string {
  const value = String(url ?? "").trim();
  if (!value) return "";
  if (/^\/[^/]/.test(value)) return value;
  if (/^https:\/\/[^\s"'<>]+$/i.test(value)) return value;
  return "";
}
