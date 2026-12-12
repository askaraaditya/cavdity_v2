const TEMPLATE_COUNT = 12;
const SAVED_MESSAGE = "Saved. Visitors now see this template.";

/** Picks a template card (the radio is visually hidden, so the label is what a person clicks). */
function chooseTemplate(value: string) {
  cy.get(`label:has(input[name=template][value=${value}])`).click();
}

function saveTemplate() {
  cy.contains("button", "Save template").click();
  cy.contains(SAVED_MESSAGE, { timeout: 15000 }).should("be.visible");
}

describe("Website templates: public site", () => {
  it("never shows an admin link or a style switcher to visitors", () => {
    cy.visit("/");
    cy.get("a[href*='/admin']").should("not.exist");
    cy.get("input[type=radio], select").should("not.exist");
  });

  it("sends anonymous requests for the Templates page to the login form", () => {
    cy.visit("/admin/templates");
    cy.location("pathname").should("eq", "/admin/login");
  });
});

describe("Website templates: admin", () => {
  beforeEach(() => {
    cy.loginAsAdmin();
  });

  after(() => {
    // Leave the site on the original look.
    cy.loginAsAdmin();
    cy.visit("/admin/templates");
    chooseTemplate("classic");
    saveTemplate();
  });

  it("lists every template", () => {
    cy.visit("/admin/templates");
    cy.get("input[name=template]").should("have.length", TEMPLATE_COUNT);
  });

  it("saves a template and the public page switches to it", () => {
    cy.visit("/admin/templates");
    chooseTemplate("cobalt");
    saveTemplate();

    cy.clearAllCookies();
    cy.visit("/");
    cy.get("html").should("have.attr", "data-template", "cobalt");
  });

  it("returns to the original look when Classic is saved", () => {
    cy.visit("/admin/templates");
    chooseTemplate("classic");
    saveTemplate();

    cy.clearAllCookies();
    cy.visit("/");
    cy.get("html").should("not.have.attr", "data-template");
  });

  it("previews a template for the admin without changing what visitors see", () => {
    cy.visit("/admin/templates");
    chooseTemplate("cape");
    cy.contains("button", "Preview on site").click();
    cy.location("pathname").should("eq", "/");
    cy.get("html").should("have.attr", "data-template", "cape");
    cy.get("[aria-label='Appearance preview']").should("be.visible");

    cy.clearAllCookies();
    cy.visit("/");
    cy.get("html").should("not.have.attr", "data-template", "cape");
  });

  it("refuses a tampered template value", () => {
    cy.visit("/admin/templates");
    cy.get("input[name=template]:checked").invoke("val", "x' OR 1=1--");
    cy.contains("button", "Save template").click();
    cy.get("p[role=alert]").should("contain.text", "not valid");
  });
});
