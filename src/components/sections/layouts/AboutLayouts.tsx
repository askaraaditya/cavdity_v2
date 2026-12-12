import type { PublicProfile } from "@/lib/queries/profile";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Emphasis } from "@/components/ui/Emphasis";
import { GlassCard } from "@/components/ui/GlassCard";
import { Reveal } from "@/components/ui/Reveal";
import { CountUp } from "@/components/ui/CountUp";
import { ProfilePhoto } from "@/components/ProfilePhoto";

/**
 * The three arrangements of the About section besides the standard one. All
 * of them show the same words from the editable copy (heading, paragraphs and
 * figures); only the composition differs. A figure without a caption is never
 * passed in, so a blank caption removes it everywhere.
 */

export interface AboutStat {
  value: string;
  label: string;
}

export interface AboutData {
  eyebrow: string;
  title: string;
  highlight: string;
  description: string;
  brandName: string;
  paragraphs: string[];
  stats: AboutStat[];
}

const BODY_TEXT = "text-base leading-relaxed text-[var(--color-text-muted)] sm:text-lg";

function Paragraph({ text, brandName }: { text: string; brandName: string }) {
  return (
    <p className="whitespace-pre-line [overflow-wrap:anywhere]">
      <Emphasis text={text} phrase={brandName} className="font-medium text-[var(--color-text)]" />
    </p>
  );
}

function Heading({ data }: { data: AboutData }) {
  return <SectionHeading eyebrow={data.eyebrow} title={data.title} highlight={data.highlight} description={data.description} />;
}

/** Sticky heading on the left; a lead paragraph, the rest of the story and figures between thin rules on the right. */
export function AboutEditorial({ data }: { data: AboutData }) {
  const [lead, ...rest] = data.paragraphs;
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-20">
      <Reveal className="lg:sticky lg:top-28 lg:self-start">
        <Heading data={data} />
      </Reveal>
      <div>
        {lead && (
          <Reveal>
            <p className="font-sans text-xl font-medium leading-snug text-[var(--color-text)] sm:text-2xl [overflow-wrap:anywhere]">
              <Emphasis text={lead} phrase={data.brandName} className="font-semibold" />
            </p>
          </Reveal>
        )}
        {rest.length > 0 && (
          <Reveal delay={0.05} className={`mt-8 space-y-5 ${BODY_TEXT}`}>
            {rest.map((paragraph) => (
              <Paragraph key={paragraph} text={paragraph} brandName={data.brandName} />
            ))}
          </Reveal>
        )}
        {data.stats.length > 0 && (
          <Reveal delay={0.1}>
            <dl className="mt-12 grid grid-cols-2 gap-x-8 gap-y-8 border-t border-[var(--color-border-strong)] pt-8 sm:grid-cols-4">
              {data.stats.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse gap-1">
                  <dt className="text-sm text-[var(--color-text-muted)]">{stat.label}</dt>
                  <dd className="font-display text-4xl font-semibold tracking-tight text-[var(--color-text)]">
                    <CountUp value={stat.value} />
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        )}
      </div>
    </div>
  );
}

/** A portrait card with the figures as facts, beside the heading and the story. */
export function AboutProfile({ data, profile }: { data: AboutData; profile: PublicProfile }) {
  return (
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
      <Reveal>
        <GlassCard className="text-center sm:text-left">
          <div className="mx-auto max-w-xs">
            <ProfilePhoto name={profile.name} avatarUrl={profile.avatarUrl} alt={profile.avatarAlt} />
          </div>
          <p className="mt-6 font-display text-xl font-semibold text-[var(--color-text)] [overflow-wrap:anywhere]">{profile.name}</p>
          <p className="mt-1 text-sm text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{profile.role}</p>
          {data.stats.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--color-border)] pt-6 text-left">
              {data.stats.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse gap-0.5">
                  <dt className="text-xs text-[var(--color-text-subtle)]">{stat.label}</dt>
                  <dd className="font-display text-2xl font-semibold text-link">
                    <CountUp value={stat.value} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </GlassCard>
      </Reveal>
      <div>
        <Reveal>
          <Heading data={data} />
        </Reveal>
        {data.paragraphs.length > 0 && (
          <Reveal delay={0.05} className={`mt-8 max-w-3xl space-y-5 ${BODY_TEXT}`}>
            {data.paragraphs.map((paragraph) => (
              <Paragraph key={paragraph} text={paragraph} brandName={data.brandName} />
            ))}
          </Reveal>
        )}
      </div>
    </div>
  );
}

/** One oversized paragraph, the rest in two columns, and the figures in a single ruled row. */
export function AboutStatement({ data }: { data: AboutData }) {
  const [lead, ...rest] = data.paragraphs;
  return (
    <div>
      <Reveal>
        <Heading data={data} />
      </Reveal>
      {lead && (
        <Reveal delay={0.05}>
          {/* The body face, not the display face: a paragraph this long is unreadable in wide or all-capital display type. */}
          <p className="mt-12 max-w-5xl font-sans text-2xl font-semibold leading-snug tracking-tight text-[var(--color-text)] sm:text-4xl [overflow-wrap:anywhere]">
            <Emphasis text={lead} phrase={data.brandName} className="text-link" />
          </p>
        </Reveal>
      )}
      {rest.length > 0 && (
        <Reveal delay={0.1} className={`mt-10 max-w-5xl gap-10 md:columns-2 ${BODY_TEXT}`}>
          {rest.map((paragraph) => (
            <div key={paragraph} className="mb-5 break-inside-avoid">
              <Paragraph text={paragraph} brandName={data.brandName} />
            </div>
          ))}
        </Reveal>
      )}
      {data.stats.length > 0 && (
        <Reveal delay={0.15}>
          <dl className="mt-12 flex flex-wrap gap-x-14 gap-y-6 border-y border-[var(--color-border-strong)] py-6">
            {data.stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse gap-0.5">
                <dt className="text-sm text-[var(--color-text-muted)]">{stat.label}</dt>
                <dd className="font-display text-3xl font-semibold text-[var(--color-text)]">
                  <CountUp value={stat.value} />
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------
   The five arrangements that belong to the third batch of templates. They
   read the same data as the ones above; the template tokens paint them.
   -------------------------------------------------------------------------- */

/** Arcade's collectible tiles and Lineup's pills cycle through their own palettes. Literal class names, so Tailwind and the stylesheet both see them. */
const ARCADE_TILES = ["arc-card-1", "arc-card-3", "arc-card-4", "arc-card-5"] as const;
const LINEUP_PILLS = ["lin-pill-1", "lin-pill-3", "lin-pill-4", "lin-pill-7"] as const;

function cycle<T>(items: readonly T[], index: number): T {
  return items[index % items.length] as T;
}

/** A dark player card: portrait, name and role on top, the figures as four gradient tiles. The story sits beside it. */
export function AboutPlayer({ data, profile }: { data: AboutData; profile: PublicProfile }) {
  const [lead, ...rest] = data.paragraphs;
  return (
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-14">
      <Reveal>
        <div className="band-panel p-5 sm:p-6">
          <div className="mx-auto max-w-[15rem]">
            <ProfilePhoto name={profile.name} avatarUrl={profile.avatarUrl} alt={profile.avatarAlt} />
          </div>
          <p className="mt-6 text-center font-display text-2xl font-[weight:var(--display-weight)] [overflow-wrap:anywhere]">{profile.name}</p>
          <p className="mt-1 text-center text-sm text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{profile.role}</p>
          {data.stats.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-3">
              {data.stats.map((stat, index) => (
                <div key={stat.label} className={`${cycle(ARCADE_TILES, index)} flex flex-col-reverse gap-1 rounded-[var(--radius-lg)] p-4`}>
                  <dt className="text-xs font-medium [overflow-wrap:anywhere]">{stat.label}</dt>
                  <dd className="font-display text-3xl font-[weight:var(--display-weight)] leading-none">
                    <CountUp value={stat.value} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </Reveal>
      <div>
        <Reveal>
          <Heading data={data} />
        </Reveal>
        {lead && (
          <Reveal delay={0.05}>
            <p className="mt-8 font-sans text-xl font-semibold leading-snug text-[var(--color-text)] sm:text-2xl [overflow-wrap:anywhere]">
              <Emphasis text={lead} phrase={data.brandName} className="text-link" />
            </p>
          </Reveal>
        )}
        {rest.length > 0 && (
          <Reveal delay={0.1} className={`mt-6 max-w-3xl space-y-5 ${BODY_TEXT}`}>
            {rest.map((paragraph) => (
              <Paragraph key={paragraph} text={paragraph} brandName={data.brandName} />
            ))}
          </Reveal>
        )}
      </div>
    </div>
  );
}

/** Each figure on its own large pastel pill, then the lead paragraph in a light weight and the rest in two columns. */
export function AboutGiant({ data }: { data: AboutData }) {
  const [lead, ...rest] = data.paragraphs;
  return (
    <div>
      <Reveal>
        <Heading data={data} />
      </Reveal>
      {data.stats.length > 0 && (
        // A list rather than a definition list: each pill sits in its own reveal wrapper, and a <dl> may only hold its terms and descriptions directly.
        <ul role="list" className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.stats.map((stat, index) => (
            <Reveal as="li" key={stat.label} delay={index * 0.06}>
              <div className={`${cycle(LINEUP_PILLS, index)} lin-ink flex h-full flex-col-reverse justify-between gap-6 rounded-[var(--radius-xl)] p-7 sm:p-8`}>
                <p className="text-base font-medium [overflow-wrap:anywhere]">{stat.label}</p>
                <p className="font-display text-6xl font-[weight:var(--display-weight)] leading-none tracking-tight sm:text-7xl">
                  <CountUp value={stat.value} />
                </p>
              </div>
            </Reveal>
          ))}
        </ul>
      )}
      {lead && (
        <Reveal delay={0.1}>
          <p className="mt-14 max-w-5xl font-sans text-2xl font-light leading-snug tracking-tight text-[var(--color-text)] sm:text-4xl [overflow-wrap:anywhere]">
            <Emphasis text={lead} phrase={data.brandName} className="font-medium text-link" />
          </p>
        </Reveal>
      )}
      {rest.length > 0 && (
        <Reveal delay={0.15} className={`mt-10 max-w-5xl gap-10 md:columns-2 ${BODY_TEXT}`}>
          {rest.map((paragraph) => (
            <div key={paragraph} className="mb-5 break-inside-avoid">
              <Paragraph text={paragraph} brandName={data.brandName} />
            </div>
          ))}
        </Reveal>
      )}
    </div>
  );
}

/** Two cards: the story on the left; the portrait on a sky tint, with the name in script and the figures, on the right. */
export function AboutDuo({ data, profile }: { data: AboutData; profile: PublicProfile }) {
  return (
    <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <Reveal className="h-full">
        <GlassCard className="h-full">
          <Heading data={data} />
          {data.paragraphs.length > 0 && (
            <div className={`mt-8 space-y-5 ${BODY_TEXT}`}>
              {data.paragraphs.map((paragraph) => (
                <Paragraph key={paragraph} text={paragraph} brandName={data.brandName} />
              ))}
            </div>
          )}
        </GlassCard>
      </Reveal>
      <Reveal delay={0.06} className="h-full">
        <GlassCard className="flex h-full flex-col">
          <div className="gla-sky rounded-[var(--radius-lg)] px-6 pt-8">
            <div className="mx-auto max-w-[14rem]">
              <ProfilePhoto name={profile.name} avatarUrl={profile.avatarUrl} alt={profile.avatarAlt} />
            </div>
          </div>
          <p className="mt-6 font-accent text-4xl leading-none text-link [overflow-wrap:anywhere]">{profile.name}</p>
          <p className="mt-2 text-sm text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{profile.role}</p>
          {data.stats.length > 0 && (
            <div className="mt-auto pt-6">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--color-border)] pt-6">
                {data.stats.map((stat) => (
                  <div key={stat.label} className="flex flex-col-reverse gap-0.5">
                    <dt className="text-sm text-[var(--color-text-muted)]">{stat.label}</dt>
                    <dd className="font-display text-3xl font-[weight:var(--display-weight)] tracking-tight text-[var(--color-text)]">
                      <CountUp value={stat.value} />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </GlassCard>
      </Reveal>
    </div>
  );
}

/** A narrow letter: the lead in italic serif, the rest as plain prose, signed with the name. The figures close it as footnotes. */
export function AboutLetter({ data, profile }: { data: AboutData; profile: PublicProfile }) {
  const [lead, ...rest] = data.paragraphs;
  return (
    <div className="mx-auto max-w-2xl">
      <Reveal>
        <Heading data={data} />
      </Reveal>
      {lead && (
        <Reveal delay={0.05}>
          <p className="mt-10 font-accent text-3xl italic leading-snug text-[var(--color-text)] sm:text-4xl [overflow-wrap:anywhere]">
            <Emphasis text={lead} phrase={data.brandName} className="text-link" />
          </p>
        </Reveal>
      )}
      {rest.length > 0 && (
        <Reveal delay={0.1} className={`mt-8 space-y-5 ${BODY_TEXT}`}>
          {rest.map((paragraph) => (
            <Paragraph key={paragraph} text={paragraph} brandName={data.brandName} />
          ))}
        </Reveal>
      )}
      <Reveal delay={0.15}>
        <p className="mt-10 font-accent text-4xl italic text-link [overflow-wrap:anywhere]">{profile.name}</p>
        <p className="mt-1 text-sm text-[var(--color-text-subtle)] [overflow-wrap:anywhere]">{profile.role}</p>
      </Reveal>
      {data.stats.length > 0 && (
        <Reveal delay={0.2}>
          <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-5 border-t border-dotted border-[var(--color-border-strong)] pt-6">
            {data.stats.map((stat) => (
              <div key={stat.label} className="flex items-baseline gap-2">
                <dd className="order-1 font-accent text-3xl italic text-[var(--color-text)]">
                  <CountUp value={stat.value} />
                </dd>
                <dt className="order-2 text-sm text-[var(--color-text-muted)]">{stat.label}</dt>
              </div>
            ))}
          </dl>
        </Reveal>
      )}
    </div>
  );
}

/** A boarding pass. Heading, story and portrait sit above the tear line; the figures run along the stub below it. */
export function AboutTicket({ data, profile }: { data: AboutData; profile: PublicProfile }) {
  return (
    <Reveal>
      <div className={`pass pass-plain ${data.stats.length === 0 ? "pass-single" : ""}`}>
        <div className="pass-top grid grid-cols-1 items-center gap-8 p-7 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,15rem)] lg:gap-12">
          <div>
            <Heading data={data} />
            {data.paragraphs.length > 0 && (
              <div className={`mt-8 max-w-2xl space-y-5 ${BODY_TEXT}`}>
                {data.paragraphs.map((paragraph) => (
                  <Paragraph key={paragraph} text={paragraph} brandName={data.brandName} />
                ))}
              </div>
            )}
          </div>
          <div className="mx-auto w-full max-w-[15rem] text-center">
            <ProfilePhoto name={profile.name} avatarUrl={profile.avatarUrl} alt={profile.avatarAlt} />
            <p className="mt-4 font-display text-lg font-[weight:var(--display-weight)] text-[var(--color-text)] [overflow-wrap:anywhere]">{profile.name}</p>
            <p className="text-sm text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{profile.role}</p>
          </div>
        </div>
        {data.stats.length > 0 && (
          <dl className="pass-bottom grid grid-cols-2 gap-y-6 p-7 sm:grid-cols-4 sm:p-10">
            {data.stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse gap-1 border-[var(--color-border)] px-2 sm:border-s sm:px-6 sm:first:border-s-0">
                <dt className="text-xs font-medium uppercase tracking-[0.1em] text-[var(--color-text-subtle)]">{stat.label}</dt>
                <dd className="font-display text-3xl font-[weight:var(--display-weight)] text-[var(--color-text)]">
                  <CountUp value={stat.value} />
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Reveal>
  );
}
