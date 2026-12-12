import { ArrowUpRight } from "lucide-react";
import { getSiteCopy } from "@/lib/queries/copy";
import { emailLink, whatsappLink } from "@/lib/copy/links";
import type { SiteInsights } from "@/lib/queries/insights";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { TypewriterText } from "@/components/ui/TypewriterText";
import {
  BAND_PRIMARY,
  BAND_SECONDARY,
} from "@/components/templates/band-styles";

interface CtaBandProps {
  insights: SiteInsights;
}

/** The type of the lead line, which TypewriterText gives to every layer of the sentence. */
const LEAD_LINE_CLASS = "band-muted text-lg sm:text-xl";
const TYPED_WORD_CLASS = "font-semibold text-[var(--band-text)]";

/**
 * A full-width call to action before the footer, painted with the template's
 * band colours. The line under the heading types out the admin's own skill
 * category names, so it always describes work that is actually on the page;
 * with no categories the line is simply left out.
 */
export async function CtaBand({ insights }: CtaBandProps) {
  const copy = await getSiteCopy();
  const { cta } = copy;
  const whatsapp = whatsappLink(copy);

  return (
    <section
      aria-labelledby="cta-heading"
      className="band relative overflow-hidden px-6 py-20 sm:px-8 sm:py-24 lg:px-12"
    >
      <div className="mx-auto max-w-4xl text-center">
        <Reveal>
          <h2
            id="cta-heading"
            className="font-display text-balance text-4xl font-bold tracking-tight sm:text-5xl"
          >
            {cta.title}
          </h2>
          {cta.lead && insights.categoryTitles.length > 0 && (
            // The typed word changes how many lines this sentence wraps to, which moved
            // everything below it on narrow screens. TypewriterText lays out one layer of the
            // whole sentence per word in this grid cell, so the cell is always as tall as the
            // longest case, and keeps each word fully in the flow while it types, so nothing
            // wraps or moves while the word is typed or erased.
            <div className="mt-5 grid">
              <TypewriterText
                lead={cta.lead}
                words={insights.categoryTitles}
                lineClassName={LEAD_LINE_CLASS}
                className={TYPED_WORD_CLASS}
                suffix="."
              />
            </div>
          )}
          <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            {whatsapp && (
              <Button
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                size="lg"
                className={BAND_PRIMARY}
              >
                {cta.whatsapp}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
            <Button
              href={emailLink(copy)}
              variant="secondary"
              size="lg"
              className={BAND_SECONDARY}
            >
              {cta.email}
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
