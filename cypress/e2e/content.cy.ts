const EDITED_BUTTON = "See my work";
const DEFAULT_BUTTON = "View projects";
const BUTTON_FIELD = "hero.primaryCta";

/** Every editable text is an input named after its key, so a spec never depends on the layout of the form. */
function textField(key: string) {
  return cy.get(`form [name="${key}"]`).first();
}

function saveTexts() {
  cy.contains("button", "Save texts").click();
  cy.contains("[role=status]", /Saved \d+ text/, { timeout: 15000 }).should("be.visible");
}

describe("Editable words: public site", () => {
  it("sends anonymous requests for the Content and Experience pages to the login form", () => {
    cy.visit("/admin/content");
    cy.location("pathname").should("eq", "/admin/login");
    cy.visit("/admin/experience");
    cy.location("pathname").should("eq", "/admin/login");
  });

  it("shows a visitor no way to edit the words", () => {
    cy.visit("/");
    cy.get("a[href*='/admin']").should("not.exist");
    cy.get("textarea").should("not.exist");
  });
});

describe("Editable words: admin", () => {
  beforeEach(() => {
    cy.loginAsAdmin();
  });

  after(() => {
    // Put the site back on its default words.
    cy.loginAsAdmin();
    cy.visit("/admin/content");
    cy.get("body").then(($body) => {
      if ($body.find("button:contains('Reset all texts')").length > 0) {
        cy.contains("button", "Reset all texts").click();
        cy.contains("button", "Yes, reset everything").click();
        cy.contains("Every text is back to its default.", { timeout: 15000 }).should("be.visible");
      }
    });
  });

  it("lists every editable text and keeps Save disabled until something changes", () => {
    cy.visit("/admin/content");
    cy.get('form [name*="."]').should("have.length.greaterThan", 100);
    cy.contains("button", "Save texts").should("be.disabled");
  });

  it("explains a mistake while typing and blocks saving", () => {
    cy.visit("/admin/content");
    textField("social.github").clear().type("http://not-secure.example");
    cy.contains("Enter a full link that starts with https://").should("be.visible");
    cy.contains("button", "Save texts").should("be.disabled");

    textField("hero.primaryCta").clear().type("Hello {unknown}");
    cy.contains("is not a placeholder this text understands", { matchCase: false }).should("be.visible");

    cy.contains("button", "Discard changes").click();
    textField(BUTTON_FIELD).should("have.value", DEFAULT_BUTTON);
  });

  it("saves a text and the public page shows it", () => {
    cy.visit("/admin/content");
    textField(BUTTON_FIELD).clear().type(EDITED_BUTTON);
    saveTexts();

    cy.clearAllCookies();
    cy.visit("/");
    cy.contains("a[href='#projects']", EDITED_BUTTON).should("exist");
  });

  it("puts a single text back to its default", () => {
    cy.visit("/admin/content");
    textField(BUTTON_FIELD).should("have.value", EDITED_BUTTON);
    cy.get(`button[aria-label^='Reset Main button']`).click();
    textField(BUTTON_FIELD).should("have.value", DEFAULT_BUTTON);
    saveTexts();

    cy.clearAllCookies();
    cy.visit("/");
    cy.contains("a[href='#projects']", DEFAULT_BUTTON).should("exist");
  });

  it("shows markup typed into a text as plain words", () => {
    cy.visit("/admin/content");
    textField("hero.primaryCta").clear().type("<b>bold</b>");
    saveTexts();

    cy.clearAllCookies();
    cy.visit("/");
    cy.contains("a[href='#projects']", "<b>bold</b>").should("exist");
    cy.get("a[href='#projects'] b").should("not.exist");
  });

  it("lists the Experience entries and refuses an unknown entry id", () => {
    cy.visit("/admin/experience");
    cy.contains("h2", "Experience").should("be.visible");
    cy.contains("h2", "Education").should("be.visible");
    cy.visit("/admin/experience/not-a-real-id", { failOnStatusCode: false });
    cy.contains("404").should("be.visible");
  });
});
