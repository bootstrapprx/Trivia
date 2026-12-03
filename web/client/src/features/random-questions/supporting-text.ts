const EMBEDDED_SUPPORT_RE =
  /<div\s+class=["'][^"']*trivia-supporting-passage[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*(?:<hr\s*\/?>)?\s*/i;

export function normalizeSupportingText(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|blockquote|h[1-6])>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/^Texto de apoio\s*/i, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function resolveQuestionContent(item: {
  prompt: string;
  supportingText?: string | null;
}): { supportingText: string | null; prompt: string } {
  const explicit = normalizeSupportingText(item.supportingText);
  if (explicit) {
    return {
      supportingText: explicit,
      prompt: item.prompt.replace(EMBEDDED_SUPPORT_RE, "").trim() || item.prompt,
    };
  }

  const embeddedMatch = item.prompt.match(EMBEDDED_SUPPORT_RE);
  if (embeddedMatch) {
    const extracted = normalizeSupportingText(embeddedMatch[1]);
    const cleanedPrompt = item.prompt.replace(EMBEDDED_SUPPORT_RE, "").trim();
    return {
      supportingText: extracted || null,
      prompt: cleanedPrompt || item.prompt,
    };
  }

  return {
    supportingText: null,
    prompt: item.prompt,
  };
}

export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map(part => part.trim())
    .filter(Boolean);
}
