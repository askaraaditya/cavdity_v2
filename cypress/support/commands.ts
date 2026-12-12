declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- Cypress's documented way to add custom commands
  namespace Cypress {
    interface Chainable {
      /** Signs in through the real login form once per spec run and reuses the session afterwards. */
      loginAsAdmin(): Chainable<void>;
    }
  }
}

Cypress.Commands.add("loginAsAdmin", () => {
  // cy.env reads CYPRESS_ADMIN_EMAIL / CYPRESS_ADMIN_PASSWORD and keeps the values out of the command log.
  cy.env<{ ADMIN_EMAIL: string; ADMIN_PASSWORD: string }>(["ADMIN_EMAIL", "ADMIN_PASSWORD"]).then(
    ({ ADMIN_EMAIL: email, ADMIN_PASSWORD: password }) => {
      if (!email || !password) {
        throw new Error("Set CYPRESS_ADMIN_EMAIL and CYPRESS_ADMIN_PASSWORD to run the admin specs.");
      }

      cy.session(
        ["admin", email],
        () => {
          cy.visit("/admin/login");
          cy.get('input[name="email"]').type(email);
          cy.get('input[name="password"]').type(password, { log: false });
          cy.get('button[type="submit"]').click();
          cy.location("pathname").should("eq", "/admin");
        },
        { cacheAcrossSpecs: true },
      );
    },
  );
});

export {};
