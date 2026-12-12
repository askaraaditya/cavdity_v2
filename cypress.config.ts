import { defineConfig } from "cypress";

/**
 * Cypress end-to-end tests. They run against a running site (`npm run build && npm start`,
 * or `npm run dev`) and a database that has the admin account from `npm run db:seed`.
 *
 *   CYPRESS_BASE_URL         where the site is (default http://localhost:3000)
 *   CYPRESS_ADMIN_EMAIL      the seeded admin e-mail
 *   CYPRESS_ADMIN_PASSWORD   its password
 *
 * Credentials come from the environment only; nothing secret is committed.
 */
export default defineConfig({
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL ?? "http://localhost:3000",
    specPattern: "cypress/e2e/**/*.cy.ts",
    supportFile: "cypress/support/e2e.ts",
    video: false,
    viewportWidth: 1440,
    viewportHeight: 900,
  },
});
