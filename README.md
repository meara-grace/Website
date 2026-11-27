# Work with Candor website

Plain static site (HTML + one stylesheet), hosted on GitHub Pages from the `main` branch root.

- Pages: `index.html`, `services.html`, `team.html`, `testimonials.html`, `contact.html`
- Styles: `style.css`
- Images: `images/` (banners, team headshots, client logos)

## Candor Toolkit (`toolkit/`)

Free exercises, one page each, linked from `toolkit/index.html`. Shared styles in `toolkit/toolkit.css`; the step-by-step engine is `toolkit/toolkit.js` (see the comment at its top for the markup it expects). Answers are kept only in the visitor's browser (localStorage) and can be printed or saved as PDF. Nothing is collected or sent, so there is no backend to maintain.

To add an exercise, copy `toolkit/one-word.html`, change `data-tool` and the steps, then turn its card on the hub from "Coming soon" into a link.

The toolkit is installable as an app (phone home screen / desktop): `toolkit/manifest.webmanifest`, icons in `toolkit/icons/`, offline caching in `toolkit/sw.js`, and the "Get the app" button logic in `toolkit/app.js`. When you add a page, add it to `PRECACHE` in `sw.js` and bump `VERSION`. Installing needs HTTPS (keep "Enforce HTTPS" on in GitHub Pages). The main site links to the toolkit with a floating button at the bottom of each page (`.toolkit-fab`, styles in `style.css`).

**Preview status:** the toolkit is published but unlinked, and its pages carry a `noindex` robots tag so search engines skip it. To launch: add the `.toolkit-fab` link to the five main pages and remove the `<!-- PREVIEW -->` robots lines from the toolkit pages.

To edit text, change the HTML file for that page and commit to `main`; Pages republishes in about a minute.
