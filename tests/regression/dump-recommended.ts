import { TEMPLATE_RECOMMENDED, TEMPLATE_VALUES } from "../../src/lib/appearance";

/** The recommended layout choices of every template, for tests/regression/suite.py (it sets them before loading each template). */
const out: Record<string, unknown> = {};
for (const template of TEMPLATE_VALUES) out[template] = TEMPLATE_RECOMMENDED[template];
console.log(JSON.stringify(out));
