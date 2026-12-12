/** Escapes "<" so editable text can never close the script tag it is embedded in. */
export function safeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export interface FaqEntry {
  question: string;
  answer: string;
}

/**
 * The FAQPage description of the published questions, for search engines. The
 * answers are the same text a visitor reads; nothing is added that the page
 * does not show.
 */
export function faqPageSchema(entries: readonly FaqEntry[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: { "@type": "Answer", text: entry.answer },
    })),
  };
}
