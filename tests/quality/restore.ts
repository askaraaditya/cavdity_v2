import globalTeardown from "./global-teardown";

/** Puts the site settings back from the snapshot an interrupted gate run left behind (npm run quality-gate -- --restore). */
await globalTeardown();
