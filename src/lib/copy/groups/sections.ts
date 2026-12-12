import type { CopyGroup } from "@/lib/copy/types";

/** The numbers band between the hero and the About section. */
export const STATS_GROUP = {
  id: "stats",
  label: "Numbers band",
  description: "The four captions of the numbers band. The numbers themselves are counted from your published content.",
  fields: [
    { key: "stats.projects", label: "Projects caption", default: "Published projects", kind: "line", max: 40 },
    { key: "stats.skills", label: "Skills caption", default: "Skills in the toolkit", kind: "line", max: 40 },
    { key: "stats.categories", label: "Categories caption", default: "Skill categories", kind: "line", max: 40 },
    { key: "stats.testimonials", label: "Testimonials caption", default: "Client testimonials", kind: "line", max: 40 },
  ],
} as const satisfies CopyGroup;

export const ABOUT_GROUP = {
  id: "about",
  label: "About",
  description:
    "The About section: heading, short description, the story and the four figures beside it. A figure with a blank caption is hidden.",
  fields: [
    { key: "about.eyebrow", label: "Small label", default: "About", kind: "line", max: 40, optional: true },
    { key: "about.title", label: "Heading", default: "Engineering with a designer's eye.", kind: "line", max: 120 },
    { key: "about.highlight", label: "Highlighted words", hint: "Must appear in the heading exactly as written. Blank for no highlight.", default: "designer's eye", kind: "line", max: 120, optional: true, within: "about.title" },
    { key: "about.description", label: "Description", default: "I work across the stack, but I care most about the moment where good engineering and good design meet, where a fast, well-structured product also feels considered.", kind: "text", max: 400, optional: true },
    {
      key: "about.body",
      label: "Story",
      hint: "Separate paragraphs with a blank line. Your brand name is set in bold wherever it appears.",
      default:
        "I started out tinkering with embedded systems and instrumentation, which taught me to respect constraints: memory, timing, power. That same discipline now shows up in how I build for the web: lean bundles, deliberate rendering, and interfaces that stay fast under real conditions.\n\nUnder the name {brand}, I take on independent design and engineering work, building brand systems, websites and internal tools for people who want the finished product to feel considered, not templated.\n\nOutside of client work, I spend time exploring IoT, automation, and the kind of small personal projects that end up teaching the most.",
      kind: "paragraphs",
      max: 3000,
      tokens: ["brand"],
      optional: true,
    },
    { key: "about.stat1Value", label: "Figure 1: number", hint: "Counts up when it scrolls into view, for example 3+ or 120.", default: "3+", kind: "line", max: 12 },
    { key: "about.stat1Label", label: "Figure 1: caption", default: "Years building software", kind: "line", max: 60, optional: true },
    { key: "about.stat2Value", label: "Figure 2: number", default: "15+", kind: "line", max: 12 },
    { key: "about.stat2Label", label: "Figure 2: caption", default: "Shipped projects", kind: "line", max: 60, optional: true },
    { key: "about.stat3Value", label: "Figure 3: number", default: "20+", kind: "line", max: 12 },
    { key: "about.stat3Label", label: "Figure 3: caption", default: "Technologies used in production", kind: "line", max: 60, optional: true },
    { key: "about.stat4Value", label: "Figure 4: number", default: "40+", kind: "line", max: 12 },
    { key: "about.stat4Label", label: "Figure 4: caption", default: "Client & personal repos", kind: "line", max: 60, optional: true },
  ],
} as const satisfies CopyGroup;

export const SKILLS_GROUP = {
  id: "skills",
  label: "Skills",
  description: "The Skills section. The categories and skills themselves are managed on the Skills page.",
  fields: [
    { key: "skills.eyebrow", label: "Small label", default: "Skills", kind: "line", max: 40, optional: true },
    { key: "skills.title", label: "Heading", default: "Tools I reach for.", kind: "line", max: 120 },
    { key: "skills.highlight", label: "Highlighted words", hint: "Must appear in the heading exactly as written. Blank for no highlight.", default: "Tools", kind: "line", max: 120, optional: true, within: "skills.title" },
    { key: "skills.description", label: "Description", default: "A working toolkit spanning frontend, backend, embedded systems and visual design, organized by where each one earns its place.", kind: "text", max: 400, optional: true },
    { key: "skills.legend", label: "Tag legend", hint: "Shown under the tag layout only. {core} and {strong} become the percentage limits. Blank hides it.", default: "Solid tags are core tools ({core}% and up), tinted tags are strong ({strong}% and up), plain tags are working knowledge.", kind: "text", max: 240, tokens: ["core", "strong"], optional: true },
    { key: "skills.countMany", label: "Skill count (several)", hint: "On the deck cards. {count} becomes the number of skills.", default: "{count} skills", kind: "line", max: 30, tokens: ["count"] },
    { key: "skills.countOne", label: "Skill count (one)", default: "{count} skill", kind: "line", max: 30, tokens: ["count"] },
    { key: "skills.empty", label: "Message when nothing is published", hint: "Visitors see this only while no skill category is published.", default: "Skills are being added. Please check back soon.", kind: "text", max: 160 },
  ],
} as const satisfies CopyGroup;

export const EXPERIENCE_GROUP = {
  id: "experience",
  label: "Experience and education",
  description: "The headings of the timeline. The entries themselves are managed on the Experience page.",
  fields: [
    { key: "experience.eyebrow", label: "Small label", default: "Experience", kind: "line", max: 40, optional: true },
    { key: "experience.title", label: "Heading", default: "Where I've worked and studied.", kind: "line", max: 120 },
    { key: "experience.highlight", label: "Highlighted words", hint: "Must appear in the heading exactly as written. Blank for no highlight.", default: "worked", kind: "line", max: 120, optional: true, within: "experience.title" },
    { key: "experience.description", label: "Description", default: "A timeline of the roles and coursework that shaped how I build today.", kind: "text", max: 400, optional: true },
    { key: "experience.experienceHeading", label: "Experience column title", default: "Experience", kind: "line", max: 40 },
    { key: "experience.educationHeading", label: "Education column title", default: "Education", kind: "line", max: 40 },
  ],
} as const satisfies CopyGroup;

export const PROJECTS_GROUP = {
  id: "projects",
  label: "Projects",
  description: "The Projects section and the labels on each project card. The projects themselves are managed on the Projects page.",
  fields: [
    { key: "projects.eyebrow", label: "Small label", default: "Projects", kind: "line", max: 40, optional: true },
    { key: "projects.title", label: "Heading", default: "Selected work.", kind: "line", max: 120 },
    { key: "projects.highlight", label: "Highlighted words", hint: "Must appear in the heading exactly as written. Blank for no highlight.", default: "work", kind: "line", max: 120, optional: true, within: "projects.title" },
    { key: "projects.description", label: "Description", default: "A mix of client, personal and freelance projects, spanning frontend interfaces, backend services and embedded systems.", kind: "text", max: 400, optional: true },
    { key: "projects.featured", label: "Featured tag", default: "Featured", kind: "line", max: 24 },
    { key: "projects.live", label: "Live link label", default: "Live preview", kind: "line", max: 30 },
    { key: "projects.source", label: "Source link label", default: "Source", kind: "line", max: 30 },
    { key: "projects.empty", label: "Message when nothing is published", hint: "Visitors see this only while no project is published.", default: "Projects are being added. Please check back soon.", kind: "text", max: 160 },
  ],
} as const satisfies CopyGroup;

export const GALLERY_GROUP = {
  id: "gallery",
  label: "Project gallery",
  description: "The optional gallery of draggable project cards.",
  fields: [
    { key: "gallery.eyebrow", label: "Small label", default: "Gallery", kind: "line", max: 40, optional: true },
    { key: "gallery.title", label: "Heading", default: "A closer look.", kind: "line", max: 120 },
    { key: "gallery.highlight", label: "Highlighted words", hint: "Must appear in the heading exactly as written. Blank for no highlight.", default: "closer", kind: "line", max: 120, optional: true, within: "gallery.title" },
    { key: "gallery.description", label: "Description", default: "Thumbnails from the projects above, laid out loose. Pick one up and move it, or just click to open the project.", kind: "text", max: 400, optional: true },
    { key: "gallery.hint", label: "Drag hint", hint: "Shown under the gallery on a wide screen with a mouse.", default: "Drag the cards around. Click one to open the project.", kind: "text", max: 160, optional: true },
    { key: "gallery.reset", label: "Reset button", default: "Reset", kind: "line", max: 24 },
  ],
} as const satisfies CopyGroup;

export const TESTIMONIALS_GROUP = {
  id: "testimonials",
  label: "Testimonials",
  description: "The Testimonials section. The quotes themselves are managed on the Testimonials page.",
  fields: [
    { key: "testimonials.eyebrow", label: "Small label", default: "Testimonials", kind: "line", max: 40, optional: true },
    { key: "testimonials.title", label: "Heading", default: "What people say after working together.", kind: "line", max: 120 },
    { key: "testimonials.highlight", label: "Highlighted words", hint: "Must appear in the heading exactly as written. Blank for no highlight.", default: "working together", kind: "line", max: 120, optional: true, within: "testimonials.title" },
    { key: "testimonials.description", label: "Description", default: "Feedback from people I've built with, not curated marketing copy.", kind: "text", max: 400, optional: true },
  ],
} as const satisfies CopyGroup;

export const CONTACT_GROUP = {
  id: "contact",
  label: "Contact section and form",
  description: "The Contact section, the labels of the message form and the messages it shows.",
  fields: [
    { key: "contact.eyebrow", label: "Small label", default: "Contact", kind: "line", max: 40, optional: true },
    { key: "contact.title", label: "Heading", default: "Let's build something.", kind: "line", max: 120 },
    { key: "contact.highlight", label: "Highlighted words", hint: "Must appear in the heading exactly as written. Blank for no highlight.", default: "build", kind: "line", max: 120, optional: true, within: "contact.title" },
    { key: "contact.description", label: "Description", default: "Available for select freelance projects right now. Have one in mind, or just want to say hello? Reach out directly or send a message below.", kind: "text", max: 400, optional: true },
    { key: "contact.whatsappLabel", label: "WhatsApp row title", default: "WhatsApp", kind: "line", max: 30 },
    { key: "contact.emailLabel", label: "E-mail row title", default: "Email", kind: "line", max: 30 },
    { key: "contact.reactionPrompt", label: "Reaction question", hint: "Above the emoji reactions. Blank hides the question.", default: "Found this page useful?", kind: "line", max: 80, optional: true },
    { key: "form.name", label: "Form: name label", default: "Name", kind: "line", max: 30 },
    { key: "form.email", label: "Form: e-mail label", default: "Email", kind: "line", max: 30 },
    { key: "form.message", label: "Form: message label", default: "Message", kind: "line", max: 30 },
    { key: "form.send", label: "Form: send button", default: "Send message", kind: "line", max: 40 },
    { key: "form.sending", label: "Form: send button while sending", default: "Sending", kind: "line", max: 40 },
    { key: "form.errorName", label: "Form: name error", default: "Enter your full name.", kind: "line", max: 100 },
    { key: "form.errorEmail", label: "Form: e-mail error", default: "Enter a valid email address.", kind: "line", max: 100 },
    { key: "form.errorMessage", label: "Form: message error", default: "Message should be at least 10 characters.", kind: "line", max: 100 },
    { key: "form.successTitle", label: "Form: success title", default: "Message sent", kind: "line", max: 60 },
    { key: "form.successBody", label: "Form: success text", default: "Thanks for reaching out. I'll reply within 1 to 2 business days.", kind: "text", max: 200 },
    { key: "form.another", label: "Form: send another button", default: "Send another message", kind: "line", max: 40 },
  ],
} as const satisfies CopyGroup;

export const CTA_GROUP = {
  id: "cta",
  label: "Call to action band",
  description: "The closing band above the footer (switch it on under Templates).",
  fields: [
    { key: "cta.title", label: "Heading", default: "Have a project in mind?", kind: "line", max: 120 },
    { key: "cta.lead", label: "Line before the typing words", hint: "The typing words are your skill categories. Blank hides the whole line.", default: "I can help with", kind: "line", max: 60, optional: true },
    { key: "cta.whatsapp", label: "WhatsApp button", default: "Chat on WhatsApp", kind: "line", max: 40 },
    { key: "cta.email", label: "E-mail button", default: "Send an email", kind: "line", max: 40 },
  ],
} as const satisfies CopyGroup;

export const SERVICES_GROUP = {
  id: "services",
  label: "Services",
  description: "The Services section of the templates that have one. The services themselves are managed on the Services page.",
  fields: [
    { key: "services.eyebrow", label: "Small label", default: "Services", kind: "line", max: 40, optional: true },
    { key: "services.title", label: "Heading", default: "What I can build with you.", kind: "line", max: 120 },
    { key: "services.highlight", label: "Highlighted words", hint: "Must appear in the heading exactly as written. Blank for no highlight.", default: "build", kind: "line", max: 120, optional: true, within: "services.title" },
    { key: "services.description", label: "Description", default: "Design and engineering, scoped to what your product needs. Pick one or combine them.", kind: "text", max: 400, optional: true },
    { key: "services.pointsLabel", label: "Included list name", hint: "Read aloud by screen readers before the list of what a service includes. Not shown on screen.", default: "Included", kind: "line", max: 40 },
  ],
} as const satisfies CopyGroup;

export const PRICING_GROUP = {
  id: "pricing",
  label: "Pricing",
  description: "The Pricing section of the templates that have one. The plans themselves are managed on the Pricing page.",
  fields: [
    { key: "pricing.eyebrow", label: "Small label", default: "Pricing", kind: "line", max: 40, optional: true },
    { key: "pricing.title", label: "Heading", default: "Clear plans, no surprises.", kind: "line", max: 120 },
    { key: "pricing.highlight", label: "Highlighted words", hint: "Must appear in the heading exactly as written. Blank for no highlight.", default: "no surprises", kind: "line", max: 120, optional: true, within: "pricing.title" },
    { key: "pricing.description", label: "Description", default: "Every project is scoped together first. These plans are starting points, not fixed boxes.", kind: "text", max: 400, optional: true },
    { key: "pricing.recommended", label: "Recommended mark", hint: "The word on the plan marked as recommended.", default: "Recommended", kind: "line", max: 30 },
    { key: "pricing.pointsLabel", label: "Included list name", hint: "Read aloud by screen readers before the list of what a plan includes. Not shown on screen.", default: "Included", kind: "line", max: 40 },
    { key: "pricing.note", label: "Note under the plans", hint: "For example what is not included, or how payment works. Blank hides it.", default: "", kind: "text", max: 300, optional: true },
  ],
} as const satisfies CopyGroup;

export const PROCESS_GROUP = {
  id: "process",
  label: "Process",
  description: "The Process section of the templates that have one. The steps themselves are managed on the Process page.",
  fields: [
    { key: "process.eyebrow", label: "Small label", default: "Process", kind: "line", max: 40, optional: true },
    { key: "process.title", label: "Heading", default: "How a project runs.", kind: "line", max: 120 },
    { key: "process.highlight", label: "Highlighted words", hint: "Must appear in the heading exactly as written. Blank for no highlight.", default: "runs", kind: "line", max: 120, optional: true, within: "process.title" },
    { key: "process.description", label: "Description", default: "A clear path from the first call to launch, so you always know what happens next.", kind: "text", max: 400, optional: true },
    { key: "process.stepLabel", label: "Step label", hint: "Before each step's number. {n} becomes the number.", default: "Step {n}", kind: "line", max: 30, tokens: ["n"] },
    { key: "process.deliverablesLabel", label: "Deliverables list name", hint: "Read aloud by screen readers before the deliverables of a step. Not shown on screen.", default: "Deliverables", kind: "line", max: 40 },
  ],
} as const satisfies CopyGroup;

export const FAQ_GROUP = {
  id: "faq",
  label: "FAQ",
  description: "The FAQ section of the templates that have one. The questions themselves are managed on the FAQ page.",
  fields: [
    { key: "faq.eyebrow", label: "Small label", default: "FAQ", kind: "line", max: 40, optional: true },
    { key: "faq.title", label: "Heading", default: "Questions, answered.", kind: "line", max: 120 },
    { key: "faq.highlight", label: "Highlighted words", hint: "Must appear in the heading exactly as written. Blank for no highlight.", default: "answered", kind: "line", max: 120, optional: true, within: "faq.title" },
    { key: "faq.description", label: "Description", default: "The things clients ask most before we start.", kind: "text", max: 400, optional: true },
  ],
} as const satisfies CopyGroup;
