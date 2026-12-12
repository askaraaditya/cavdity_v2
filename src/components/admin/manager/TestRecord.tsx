import type { Template } from "@/lib/appearance";
import { TEST_RESULTS } from "@/lib/template-registry";

/** The last recorded test run of one template, exactly as the test script wrote it. Nothing here is computed or assumed. */
export function TestRecord({ template }: { template: Template }) {
  const record = TEST_RESULTS.templates[template];
  if (!record) {
    return (
      <p className="text-sm text-[var(--color-text-muted)]">
        No test run is recorded for this template. Until one is, its status stays IMPLEMENTED.
      </p>
    );
  }
  return (
    <div className="space-y-3 text-sm">
      <p className="text-[var(--color-text)]">
        <strong className="font-semibold">{record.passed}</strong> passed, <strong className="font-semibold">{record.failed}</strong> failed.
      </p>
      <p className="text-xs text-[var(--color-text-subtle)]">
        {TEST_RESULTS.generatedAt ? `Run ${TEST_RESULTS.generatedAt}` : "Run time not recorded"}
        {TEST_RESULTS.runner ? ` with ${TEST_RESULTS.runner}` : ""}
        {TEST_RESULTS.environment ? `. ${TEST_RESULTS.environment}` : ""}
      </p>
      {record.covered.length > 0 && (
        <div>
          <p className="font-medium text-[var(--color-text)]">What the run covered</p>
          <ul className="mt-1 list-disc space-y-0.5 ps-5 text-[var(--color-text-muted)]">
            {record.covered.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
      {record.failures.length > 0 && (
        <div>
          <p className="font-medium text-[var(--color-text)]">Failed checks</p>
          <ul className="mt-1 list-disc space-y-0.5 ps-5 text-danger">
            {record.failures.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
