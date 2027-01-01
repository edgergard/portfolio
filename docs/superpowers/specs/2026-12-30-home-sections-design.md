# Home page sections: design (short)

Date: 2026-12-30 · Status: structure decided by the owner, look proposed

## Intent

The home page was long: a recruiter scrolled through About, the whole stack and both jobs before the
projects. Now the work comes right after the first screen, and everything about the person is one
section of cards. A card shows the main facts; its page has the rest.

## Decided by the owner

- Order: hero, projects, a section with cards, contact.
- The cards: about, core stack, experience, education, certifications, CV. Each opens a separate page
  with that section.

## Designer's calls (the owner can override)

- **Name:** the section is "Profile" (`section_profile`).
- **Cards (`src/components/Profile/`):** a grid of narrow and wide glass cards, three columns on a
  desktop, two on a tablet, one on a phone. The previews are real data, not teasers, because the jobs
  are now one click away: companies, roles and dates are readable without opening anything.
- **Pages:** `/about`, `/core-stack`, `/experience`, `/education`, `/certifications` share
  `SectionPage`: a wine band with the way back (Home / Profile / ...) and the title, the content, and a
  link to the next section. The CV keeps its pages and gets the same way back.
- **Menu:** the same five links. Experience and About now open pages, and the open page is marked.
- **Old links** (`/#experience`, `/#about`, `/#certifications`) land on the cards.

## Approaches considered

- **A page per section (chosen):** each has an address to send, a title for search, and works with the
  back button.
- **A window over the home page:** keeps the place in the scroll, but the owner asked for pages.
- **One dynamic route `/[section]`:** fewer files, but any unknown address would reach it, and the
  site's 404 page depends on such addresses matching no route.
