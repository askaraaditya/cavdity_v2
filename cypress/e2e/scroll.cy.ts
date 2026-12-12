/** The ring's button label comes from the editable copy (footer.backToTop). */
const BACK_TO_TOP = "Back to top";

/** Nodes <Reveal> still holds back that are inside the viewport right now. The answer must always be none. */
function hiddenWhileOnScreen(win: Cypress.AUTWindow): number {
  return Array.from(win.document.querySelectorAll("[data-reveal='pending']")).filter((node) => {
    const rect = node.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < win.innerHeight;
  }).length;
}

describe("Scroll behaviour: public site", () => {
  it("ships fully visible HTML and tells the stylesheet which effect to play", () => {
    cy.request("/").then((response) => {
      expect(response.status).to.eq(200);
      const html = String(response.body);
      expect(html).not.to.contain("data-reveal");
      expect(html).to.match(/data-scroll-effect="[a-z]+"/);
      expect(html).to.match(/data-scroll-depth="(on|off)"/);
    });
  });

  it("hides below-the-fold content only after the page runs, and shows all of it once scrolled", () => {
    cy.visit("/");
    cy.get("[data-reveal]").should("have.length.greaterThan", 0);
    cy.scrollTo("bottom", { duration: 1500 });
    cy.get("[data-reveal='pending']", { timeout: 8000 }).should("not.exist");
  });

  it("never leaves content hidden on screen after a jump, and reveals what the jump skipped once it is reached", () => {
    cy.visit("/");
    cy.get("[data-reveal]").should("have.length.greaterThan", 0);
    // One instant jump to the bottom, as the End key or a link to the last section does: the nodes in between are skipped by the observers.
    cy.window().then((win) => {
      win.scrollTo({ top: win.document.documentElement.scrollHeight, behavior: "instant" });
    });
    cy.window().should((win) => {
      expect(hiddenWhileOnScreen(win), "nodes hidden while on screen after the jump").to.eq(0);
    });
    // Back up the way a visitor scrolls: every node the jump skipped comes into place when it is reached.
    cy.scrollTo("top", { duration: 3000 });
    cy.get("[data-reveal='pending']", { timeout: 8000 }).should("not.exist");
  });

  it("gives visitors no control over the scroll behaviour", () => {
    cy.visit("/");
    cy.get("input[name='scrollEffect'], a[href*='/admin']").should("not.exist");
  });
});

describe("Scroll behaviour: admin", () => {
  beforeEach(() => {
    cy.loginAsAdmin();
  });

  it("offers every effect and progress style on the Motion tab", () => {
    cy.visit("/admin/appearance");
    cy.get("#tab-motion").click();
    cy.get("input[name='scrollEffect']").should("have.length", 13);
    cy.get("input[name='scrollIndicator']").should("have.length", 4);
    cy.get("input[name='scrollEffect'][value='auto']").should("be.checked");
  });

  it("previews a chosen effect on the real page without saving it", () => {
    cy.visit("/admin/appearance");
    cy.get("#tab-motion").click();
    cy.get("label:has(input[name='scrollEffect'][value='wipe'])").click();
    cy.get("label:has(input[name='scrollIndicator'][value='ring'])").click();
    cy.contains("button", "Preview on site").click();
    cy.location("pathname").should("eq", "/");
    cy.get("html").should("have.attr", "data-scroll-effect", "wipe");
    cy.get("[data-scroll-indicator='ring']").should("have.attr", "aria-label", BACK_TO_TOP);
    cy.contains("button", "Exit preview").click();
  });
});
