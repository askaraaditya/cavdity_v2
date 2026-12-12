"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, Moon, RotateCcw, Save, Sun } from "lucide-react";
import {
  NAV_STYLE_OPTIONS,
  PROJECTS_LAYOUT_OPTIONS,
  SKILLS_LAYOUT_OPTIONS,
  TEMPLATE_FIELDS,
  TEMPLATE_OPTIONS,
  TEMPLATE_RECOMMENDED,
  TEMPLATE_STYLE,
  TESTIMONIALS_LAYOUT_OPTIONS,
  type Appearance,
  type Option,
  type Template,
} from "@/lib/appearance";
import { saveTemplate, startTemplatePreview, type TemplateActionState } from "@/lib/actions/templates";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { LayoutThumb, type LayoutThumbProps } from "@/components/admin/LayoutThumb";
import { OptionGroup, SwitchField } from "@/components/admin/FormControls";
import { TemplateThumb } from "@/components/admin/TemplateThumb";

const initialActionState: TemplateActionState = {};

type SampleMode = "light" | "dark";

/** The fields this page owns: the template and the optional page blocks. */
type TemplateValues = Pick<Appearance, (typeof TEMPLATE_FIELDS)[number]>;

function templateValues(appearance: Appearance): TemplateValues {
  return {
    template: appearance.template,
    testimonialsLayout: appearance.testimonialsLayout,
    showStats: appearance.showStats,
    showCta: appearance.showCta,
    showGallery: appearance.showGallery,
  };
}

function isSame(a: TemplateValues, b: TemplateValues): boolean {
  return TEMPLATE_FIELDS.every((field) => a[field] === b[field]);
}

/** The page-block choices a template is designed around (the form shows them; the server holds the rest). */
function recommendedBlocks(template: Template): Pick<TemplateValues, "testimonialsLayout" | "showStats" | "showCta"> {
  const { testimonialsLayout, showStats, showCta } = TEMPLATE_RECOMMENDED[template];
  return { testimonialsLayout, showStats, showCta };
}

function labelOf<T extends string>(list: readonly Option<T>[], value: T): string {
  return list.find((option) => option.value === value)?.label ?? value;
}

interface TemplatesFormProps {
  /** What the form starts with: the open preview if there is one, otherwise the saved settings. */
  initial: Appearance;
  /** What visitors currently see. The "unsaved changes" state is measured against this. */
  saved: Appearance;
  /** True when `initial` came from an unsaved preview rather than the saved settings. */
  resumedPreview: boolean;
}

export function TemplatesForm({ initial, saved, resumedPreview }: TemplatesFormProps) {
  const router = useRouter();
  const [values, setValues] = React.useState<TemplateValues>(() => templateValues(initial));
  const [applyRecommended, setApplyRecommended] = React.useState(false);
  const [sampleMode, setSampleMode] = React.useState<SampleMode>(initial.colorMode === "dark" ? "dark" : "light");

  const [saveState, saveAction, savePending] = useActionState(saveTemplate, initialActionState);
  const [previewState, previewAction, previewPending] = useActionState(startTemplatePreview, initialActionState);
  const busy = savePending || previewPending;

  // "Use the recommended layout" is a one-off instruction, not a saved value: once the save that
  // carried it has gone through, the switch goes back off so the form no longer reads as changed.
  const [consumedSave, setConsumedSave] = React.useState<TemplateActionState | null>(null);
  if (saveState.success && consumedSave !== saveState) {
    setConsumedSave(saveState);
    setApplyRecommended(false);
  }

  const set = <K extends keyof TemplateValues>(key: K, value: TemplateValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  // A finished save: pull the new saved values in. A started preview: show the site with it applied.
  React.useEffect(() => {
    if (saveState.success) router.refresh();
  }, [saveState, router]);
  React.useEffect(() => {
    if (previewState.success) router.push("/");
  }, [previewState, router]);

  function chooseTemplate(template: Template) {
    setValues((current) => ({ ...current, template, ...(applyRecommended ? recommendedBlocks(template) : {}) }));
  }

  function toggleRecommended(checked: boolean) {
    setApplyRecommended(checked);
    if (checked) setValues((current) => ({ ...current, ...recommendedBlocks(current.template) }));
  }

  const savedValues = templateValues(saved);
  const dirty = !isSame(values, savedValues) || applyRecommended;
  const error = saveState.error ?? previewState.error;
  const selected = TEMPLATE_OPTIONS.find((option) => option.value === values.template) ?? TEMPLATE_OPTIONS[0];
  const recommended = TEMPLATE_RECOMMENDED[values.template];

  return (
    <form action={saveAction} className="space-y-6">
      {resumedPreview && (
        <p role="status" className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-primary/10 px-4 py-3 text-sm">
          <Eye className="mt-0.5 h-4 w-4 shrink-0 text-link" aria-hidden="true" />
          You are editing an unsaved preview. Visitors still see the saved template until you save.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <GlassCard className="min-w-0 space-y-8">
          <OptionGroup
            legend="Website template"
            hint="A complete design for the whole page: palette, fonts, buttons, cards, hero and footer. Visitors see the new design as soon as you save."
            name="template"
            options={TEMPLATE_OPTIONS}
            value={values.template}
            onChange={chooseTemplate}
            columns="grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
            thumb={(option) => <TemplateThumb template={option.value} mode={sampleMode} />}
          />

          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Layout</h2>
            <SwitchField
              id="switch-recommended"
              label="Use this template's recommended layout"
              description={`Sets navigation to ${labelOf(NAV_STYLE_OPTIONS, recommended.navStyle)}, projects to ${labelOf(
                PROJECTS_LAYOUT_OPTIONS,
                recommended.projectsLayout,
              )}, skills to ${labelOf(SKILLS_LAYOUT_OPTIONS, recommended.skillsLayout)}, the skills ticker ${
                recommended.showMarquee ? "on" : "off"
              }, and the page blocks below. You can still change any of them afterwards on the Appearance page.`}
              checked={applyRecommended}
              onChange={toggleRecommended}
            />
          </div>

          <OptionGroup
            legend="Testimonials"
            hint="How client quotes are laid out."
            name="testimonialsLayout"
            options={TESTIMONIALS_LAYOUT_OPTIONS}
            value={values.testimonialsLayout}
            onChange={(value) => set("testimonialsLayout", value)}
            columns="grid-cols-2"
            thumb={(option) => (
              <LayoutThumb {...({ kind: "testimonials", value: option.value } satisfies LayoutThumbProps)} />
            )}
          />

          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Extra sections</h2>
            <SwitchField
              id="switch-stats"
              label="Numbers band"
              description="Counts projects, skills and years of experience from your published content, between the intro and the projects."
              checked={values.showStats}
              onChange={(checked) => set("showStats", checked)}
            />
            <SwitchField
              id="switch-cta"
              label="Call to action"
              description="A closing band with a typed line and a button to the contact section, above the footer."
              checked={values.showCta}
              onChange={(checked) => set("showCta", checked)}
            />
            <SwitchField
              id="switch-gallery"
              label="Project gallery"
              description="Thumbnails of your published projects as loose cards after the projects. On a wide screen with a mouse they can be dragged; everyone else gets a plain grid. Needs at least two published projects with a thumbnail."
              checked={values.showGallery}
              onChange={(checked) => set("showGallery", checked)}
            />
          </div>

          {/* Radios submit themselves (they share the field name). Switches submit through these. */}
          <input type="hidden" name="showStats" value={String(values.showStats)} />
          <input type="hidden" name="showCta" value={String(values.showCta)} />
          <input type="hidden" name="showGallery" value={String(values.showGallery)} />
          <input type="hidden" name="applyRecommended" value={String(applyRecommended)} />
        </GlassCard>

        {/* Larger preview of the selected template */}
        <div className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Selected template</h2>
            <div role="group" aria-label="Preview colour mode" className="flex rounded-[var(--radius-full)] border border-[var(--color-border)] p-0.5">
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
          <TemplateThumb template={values.template} mode={sampleMode} size="large" />
          <p className="mt-3 text-sm font-semibold">{selected.label}</p>
          <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{TEMPLATE_STYLE[values.template]}</p>
          <p className="mt-2 text-xs text-[var(--color-text-subtle)]">
            {values.template === "classic"
              ? "Classic follows Theme, Components and Accent from the Appearance page."
              : "This template brings its own palette and component style, so Theme, Components and Accent on the Appearance page do not apply while it is active."}
          </p>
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
            Saved. Visitors now see this template.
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
            Save template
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
            disabled={busy || !dirty}
            onClick={() => {
              setValues(savedValues);
              setApplyRecommended(false);
            }}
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
