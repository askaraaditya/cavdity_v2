"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, CheckCircle2, Eye, Moon, RotateCcw, Save, Sun } from "lucide-react";
import {
  ACCENT_OPTIONS,
  APPEARANCE_FIELDS,
  APPEARANCE_PRESETS,
  COLOR_MODE_OPTIONS,
  COMPONENT_OPTIONS,
  HERO_LAYOUT_OPTIONS,
  MOTION_OPTIONS,
  NAV_STYLE_OPTIONS,
  PROJECTS_LAYOUT_OPTIONS,
  SKILLS_LAYOUT_OPTIONS,
  THEME_OPTIONS,
  type Appearance,
} from "@/lib/appearance";
import { SCROLL_EFFECT_OPTIONS, SCROLL_INDICATOR_OPTIONS } from "@/lib/scroll";
import {
  saveAppearance,
  startAppearancePreview,
  type AppearanceActionState,
} from "@/lib/actions/appearance";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { AppearanceSample } from "@/components/admin/AppearanceSample";
import { LayoutThumb, type LayoutThumbProps } from "@/components/admin/LayoutThumb";
import { OptionGroup, SwitchField } from "@/components/admin/FormControls";

const initialActionState: AppearanceActionState = {};

type SampleMode = "light" | "dark";

const TABS = [
  { id: "look", label: "Look" },
  { id: "components", label: "Components" },
  { id: "layout", label: "Layout" },
  { id: "motion", label: "Motion and extras" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function isSame(a: Appearance, b: Appearance): boolean {
  return APPEARANCE_FIELDS.every((field) => a[field] === b[field]);
}

interface AppearanceFormProps {
  /** What the form starts with: the open preview if there is one, otherwise the saved look. */
  initial: Appearance;
  /** What visitors currently see. The "unsaved changes" state is measured against this. */
  saved: Appearance;
  /** True when `initial` came from an unsaved preview rather than the saved settings. */
  resumedPreview: boolean;
}

export function AppearanceForm({ initial, saved, resumedPreview }: AppearanceFormProps) {
  const router = useRouter();
  const [values, setValues] = React.useState<Appearance>(initial);
  const [sampleMode, setSampleMode] = React.useState<SampleMode>(initial.colorMode === "dark" ? "dark" : "light");
  const [tab, setTab] = React.useState<TabId>("look");

  const [saveState, saveAction, savePending] = useActionState(saveAppearance, initialActionState);
  const [previewState, previewAction, previewPending] = useActionState(startAppearancePreview, initialActionState);
  const busy = savePending || previewPending;

  const set = <K extends keyof Appearance>(key: K, value: Appearance[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  // A finished save: pull the new saved values in. A started preview: show the site with it applied.
  React.useEffect(() => {
    if (saveState.success) router.refresh();
  }, [saveState, router]);
  React.useEffect(() => {
    if (previewState.success) router.push("/");
  }, [previewState, router]);

  const dirty = !isSame(values, saved);
  const error = saveState.error ?? previewState.error;

  return (
    <form action={saveAction} className="space-y-6">
      {resumedPreview && (
        <p role="status" className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-primary/10 px-4 py-3 text-sm">
          <Eye className="mt-0.5 h-4 w-4 shrink-0 text-link" aria-hidden="true" />
          You are editing an unsaved preview. Visitors still see the saved look until you save.
        </p>
      )}

      {/* Presets */}
      <section aria-labelledby="presets-heading">
        <h2 id="presets-heading" className="text-sm font-semibold">
          Start from a preset
        </h2>
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">
          One click fills every option below. You can still change anything afterwards.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {APPEARANCE_PRESETS.map((preset) => {
            const active = isSame(values, preset.appearance);
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => setValues(preset.appearance)}
                className={cn(
                  "glass relative rounded-[var(--radius-lg)] p-3 text-left transition-[box-shadow,border-color,translate] duration-[var(--duration-base)]",
                  "hover:-translate-y-0.5",
                  active && "ring-2 ring-primary",
                )}
              >
                <span
                  aria-hidden="true"
                  data-scope="preview"
                  data-theme={preset.appearance.theme}
                  data-components={preset.appearance.components}
                  data-accent={preset.appearance.accent}
                  data-mode={preset.appearance.colorMode === "dark" ? "dark" : "light"}
                  className="theme-scope flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] p-3"
                >
                  <span className="font-display text-2xl leading-none">Aa</span>
                  <span className="flex flex-col items-end gap-1.5">
                    <span className="flex gap-1">
                      <span className="h-3 w-3 rounded-full bg-primary" />
                      <span className="h-3 w-3 rounded-full bg-accent" />
                      <span className="h-3 w-3 rounded-full bg-[var(--color-text)]" />
                    </span>
                    <span className="block h-3 w-10 rounded-[var(--radius-full)] bg-primary" />
                  </span>
                </span>
                <span className="mt-2 flex items-center gap-1.5 text-sm font-semibold">
                  {preset.label}
                  {active && <Check className="h-4 w-4 text-link" aria-label="Selected" />}
                </span>
                <span className="mt-0.5 block text-xs text-[var(--color-text-muted)]">{preset.description}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        {/* Controls */}
        <GlassCard className="min-w-0 space-y-6">
          <Tabs tab={tab} onChange={setTab} />

          <div role="tabpanel" id="panel-look" aria-labelledby="tab-look" hidden={tab !== "look"} className="space-y-8">
            <OptionGroup
              legend="Theme"
              hint="Palette, fonts and page background."
              name="theme"
              options={THEME_OPTIONS}
              value={values.theme}
              onChange={(value) => set("theme", value)}
              columns="grid-cols-1 sm:grid-cols-2"
              thumb={(option) => (
                <span
                  aria-hidden="true"
                  data-scope="preview"
                  data-theme={option.value}
                  data-mode={sampleMode}
                  className="theme-scope flex h-16 items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] px-3"
                >
                  <span className="font-display text-2xl leading-none">Aa</span>
                  <span className="flex gap-1">
                    <span className="h-3 w-3 rounded-full bg-primary" />
                    <span className="h-3 w-3 rounded-full bg-accent" />
                    <span className="h-3 w-3 rounded-full bg-[var(--color-text)]" />
                  </span>
                </span>
              )}
            />
            <OptionGroup
              legend="Accent colour"
              hint="Buttons, links and highlights."
              name="accent"
              options={ACCENT_OPTIONS}
              value={values.accent}
              onChange={(value) => set("accent", value)}
              columns="grid-cols-2 sm:grid-cols-3"
              compact
              thumb={(option) => (
                <span
                  aria-hidden="true"
                  data-scope="preview"
                  data-theme="default"
                  data-accent={option.value}
                  data-mode={sampleMode}
                  className="theme-scope flex h-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)]"
                >
                  <span className="h-4 w-12 rounded-full bg-primary" />
                </span>
              )}
            />
            <OptionGroup
              legend="Colour mode"
              hint="Which mode new visitors start in."
              name="colorMode"
              options={COLOR_MODE_OPTIONS}
              value={values.colorMode}
              onChange={(value) => {
                set("colorMode", value);
                if (value !== "system") setSampleMode(value);
              }}
              columns="grid-cols-3"
              compact
            />
          </div>

          <div
            role="tabpanel"
            id="panel-components"
            aria-labelledby="tab-components"
            hidden={tab !== "components"}
            className="space-y-8"
          >
            <OptionGroup
              legend="Component style"
              hint="The shape of cards, buttons and tags across the whole site."
              name="components"
              options={COMPONENT_OPTIONS}
              value={values.components}
              onChange={(value) => set("components", value)}
              columns="grid-cols-1 sm:grid-cols-2"
              thumb={(option) => (
                <span
                  aria-hidden="true"
                  data-scope="preview"
                  data-theme={values.theme}
                  data-components={option.value}
                  data-accent={values.accent}
                  data-mode={sampleMode}
                  className="theme-scope flex h-16 items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3"
                >
                  <span className="glass block h-9 flex-1 rounded-[var(--radius-lg)]" />
                  <span className="ui-btn-primary block h-6 w-14 rounded-[var(--radius-full)]" />
                </span>
              )}
            />
          </div>

          <div role="tabpanel" id="panel-layout" aria-labelledby="tab-layout" hidden={tab !== "layout"} className="space-y-8">
            <OptionGroup
              legend="Hero"
              hint="The first screen of the homepage."
              name="heroLayout"
              options={HERO_LAYOUT_OPTIONS}
              value={values.heroLayout}
              onChange={(value) => set("heroLayout", value)}
              columns="grid-cols-2 sm:grid-cols-3"
              thumb={(option) => <LayoutThumb {...({ kind: "hero", value: option.value } satisfies LayoutThumbProps)} />}
            />
            <OptionGroup
              legend="Projects"
              hint="How the project cards are arranged."
              name="projectsLayout"
              options={PROJECTS_LAYOUT_OPTIONS}
              value={values.projectsLayout}
              onChange={(value) => set("projectsLayout", value)}
              columns="grid-cols-2 sm:grid-cols-3"
              thumb={(option) => <LayoutThumb {...({ kind: "projects", value: option.value } satisfies LayoutThumbProps)} />}
            />
            <OptionGroup
              legend="Skills"
              hint="Level bars or compact tags."
              name="skillsLayout"
              options={SKILLS_LAYOUT_OPTIONS}
              value={values.skillsLayout}
              onChange={(value) => set("skillsLayout", value)}
              columns="grid-cols-2"
              thumb={(option) => <LayoutThumb {...({ kind: "skills", value: option.value } satisfies LayoutThumbProps)} />}
            />
            <OptionGroup
              legend="Navigation"
              hint="The menu at the top of every page."
              name="navStyle"
              options={NAV_STYLE_OPTIONS}
              value={values.navStyle}
              onChange={(value) => set("navStyle", value)}
              columns="grid-cols-2"
              thumb={(option) => <LayoutThumb {...({ kind: "nav", value: option.value } satisfies LayoutThumbProps)} />}
            />
          </div>

          <div role="tabpanel" id="panel-motion" aria-labelledby="tab-motion" hidden={tab !== "motion"} className="space-y-8">
            <OptionGroup
              legend="Animation"
              hint="Each theme has its own entrance style. Visitors who ask their device to reduce motion never see it."
              name="motion"
              options={MOTION_OPTIONS}
              value={values.motion}
              onChange={(value) => set("motion", value)}
              columns="grid-cols-1 sm:grid-cols-3"
              compact
            />
            <OptionGroup
              legend="Scroll effect"
              hint="How content arrives as it scrolls into view. Each template has its own, so leave this on the template's own unless you want one effect everywhere. Use Preview to watch it on the real page."
              name="scrollEffect"
              options={SCROLL_EFFECT_OPTIONS}
              value={values.scrollEffect}
              onChange={(value) => set("scrollEffect", value)}
              columns="grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
            />
            <OptionGroup
              legend="Scroll progress style"
              hint="Used when the reading progress switch below is on."
              name="scrollIndicator"
              options={SCROLL_INDICATOR_OPTIONS}
              value={values.scrollIndicator}
              onChange={(value) => set("scrollIndicator", value)}
              columns="grid-cols-1 sm:grid-cols-2"
            />
            <div className="space-y-3">
              <SwitchField
                id="switch-depth"
                label="Depth while scrolling"
                description="Photos drift inside their frames, and on screens about 1400px wide and up a line draws itself down the margins. Needs Animation set to Full."
                checked={values.scrollDepth}
                onChange={(checked) => set("scrollDepth", checked)}
              />
              <SwitchField
                id="switch-marquee"
                label="Skills ticker"
                description="A slow scrolling strip of your published skills under the hero."
                checked={values.showMarquee}
                onChange={(checked) => set("showMarquee", checked)}
              />
              <SwitchField
                id="switch-progress"
                label="Reading progress"
                description="Shows how far down the page a visitor is, in the style chosen above."
                checked={values.showScrollProgress}
                onChange={(checked) => set("showScrollProgress", checked)}
              />
              <SwitchField
                id="switch-mode-toggle"
                label="Light and dark switch for visitors"
                description="Turn off to give every visitor exactly the colour mode chosen on the Look tab."
                checked={values.showModeToggle}
                onChange={(checked) => set("showModeToggle", checked)}
              />
            </div>
          </div>

          {/* Radios submit themselves (they share the field name). Switches submit through these. */}
          <input type="hidden" name="showMarquee" value={String(values.showMarquee)} />
          <input type="hidden" name="showScrollProgress" value={String(values.showScrollProgress)} />
          <input type="hidden" name="scrollDepth" value={String(values.scrollDepth)} />
          <input type="hidden" name="showModeToggle" value={String(values.showModeToggle)} />
        </GlassCard>

        {/* Live sample */}
        <div className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Live sample</h2>
            <div role="group" aria-label="Sample colour mode" className="flex rounded-[var(--radius-full)] border border-[var(--color-border)] p-0.5">
              {(["light", "dark"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={sampleMode === mode}
                  onClick={() => setSampleMode(mode)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-[var(--radius-full)] px-3 py-1.5 text-xs font-medium transition-colors",
                    sampleMode === mode ? "bg-primary text-on-primary" : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]",
                  )}
                >
                  {mode === "light" ? <Sun className="h-3.5 w-3.5" aria-hidden="true" /> : <Moon className="h-3.5 w-3.5" aria-hidden="true" />}
                  {mode === "light" ? "Light" : "Dark"}
                </button>
              ))}
            </div>
          </div>
          <AppearanceSample appearance={values} mode={sampleMode} />
          <p className="mt-2 text-xs text-[var(--color-text-subtle)]">
            A rough miniature. Use Preview on site to see the real page, with your real content.
          </p>
        </div>
      </div>

      {/* Status and actions */}
      <div className="space-y-3">
        {error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
        {saveState.success && !dirty && (
          <p role="status" className="flex items-center gap-2 text-sm text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Saved. Visitors now see this appearance.
          </p>
        )}
        {dirty && (
          <p role="status" className="text-sm text-[var(--color-text-muted)]">
            You have changes that are not saved yet.
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Button type="submit" loading={savePending} disabled={busy} className="w-full sm:w-auto">
            <Save className="h-4 w-4" aria-hidden="true" />
            Save appearance
          </Button>
          <Button
            type="submit"
            variant="secondary"
            formAction={previewAction}
            loading={previewPending}
            disabled={busy}
            className="w-full sm:w-auto"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            Preview on site
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={busy || isSame(values, saved)}
            onClick={() => setValues(saved)}
            className="w-full sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset to saved
          </Button>
        </div>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */

interface TabsProps {
  tab: TabId;
  onChange: (tab: TabId) => void;
}

/** Accessible tab list: arrow keys, Home and End move between tabs; only the active tab is in the tab order. */
function Tabs({ tab, onChange }: TabsProps) {
  const refs = React.useRef<Record<TabId, HTMLButtonElement | null>>({
    look: null,
    components: null,
    layout: null,
    motion: null,
  });

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const index = TABS.findIndex((item) => item.id === tab);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = TABS.length - 1;
    else return;
    event.preventDefault();
    const target = TABS[next].id;
    onChange(target);
    refs.current[target]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label="Appearance settings"
      onKeyDown={handleKeyDown}
      className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1"
    >
      {TABS.map((item) => {
        const selected = tab === item.id;
        return (
          <button
            key={item.id}
            ref={(node) => {
              refs.current[item.id] = node;
            }}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={selected}
            aria-controls={`panel-${item.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            className={cn(
              "shrink-0 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-medium transition-colors",
              selected ? "bg-primary text-on-primary" : "text-[var(--color-text-muted)] hover:bg-[var(--color-border)] hover:text-[var(--color-text)]",
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
