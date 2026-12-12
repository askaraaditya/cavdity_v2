import { AdminField } from "@/components/admin/AdminField";
import { ASSET_LIMITS } from "@/lib/assets/limits";
import { ASSET_CATEGORIES, ASSET_CATEGORY_LABELS } from "@/lib/assets/meta";
import { cn } from "@/lib/utils";

export interface AssetDetailsDefaults {
  name: string;
  category: string;
  /** Comma separated, as typed. */
  tags: string;
  license: string;
  sourceNote: string;
  status: "DRAFT" | "PUBLISHED";
}

interface AssetDetailsFieldsProps {
  defaults: AssetDetailsDefaults;
  errors?: Readonly<Record<string, string>>;
}

const SELECT =
  "min-h-11 w-full rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] transition-colors focus:border-primary";

/** The fields every asset has besides its picture. Shared by the create form and the details form. */
export function AssetDetailsFields({ defaults, errors = {} }: AssetDetailsFieldsProps) {
  return (
    <div className="space-y-5">
      <AdminField
        label="Name"
        name="name"
        required
        defaultValue={defaults.name}
        error={errors.name}
        maxLength={ASSET_LIMITS.nameMax}
        hint="Shown in the library and the icon picker. The file's address is made from it and never changes afterwards."
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className="mb-2 block text-sm font-medium">
            Category
          </label>
          <select
            id="category"
            name="category"
            defaultValue={defaults.category}
            aria-invalid={errors.category ? true : undefined}
            className={cn(SELECT, errors.category ? "border-danger" : "border-[var(--color-border)]")}
          >
            {ASSET_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {ASSET_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
          {errors.category && <p className="mt-1.5 text-sm text-danger">{errors.category}</p>}
        </div>
        <div>
          <label htmlFor="status" className="mb-2 block text-sm font-medium">
            Status
          </label>
          <select
            id="status"
            name="status"
            defaultValue={defaults.status}
            aria-describedby="status-hint"
            className={cn(SELECT, "border-[var(--color-border)]")}
          >
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
          </select>
          <p id="status-hint" className="mt-1.5 text-xs text-[var(--color-text-subtle)]">
            A draft can be chosen in the admin, but visitors only see published files.
          </p>
        </div>
      </div>

      <AdminField
        label="Tags"
        name="tags"
        defaultValue={defaults.tags}
        error={errors.tags}
        hint={`Separate with commas, up to ${ASSET_LIMITS.tagsMax}. They help the search.`}
      />
      <AdminField
        label="Licence"
        name="license"
        defaultValue={defaults.license}
        error={errors.license}
        maxLength={ASSET_LIMITS.licenseMax}
        hint="For example: my own work, CC0, MIT. Keep it so the credit is never lost."
      />
      <AdminField
        label="Source"
        name="sourceNote"
        defaultValue={defaults.sourceNote}
        error={errors.sourceNote}
        multiline
        rows={2}
        maxLength={ASSET_LIMITS.noteMax}
        hint="Where the file came from and who made it."
      />
    </div>
  );
}
