# مدافع · Human Rights Defender

Bilingual website (Persian first, English second) for **Modafe / Human Rights Defender**, a monthly journal on human rights in Iran and the role of independent lawyers. Domain: **hrdefender.org**.

- Persian pages are at the site root (`/`), English pages are at `/en/`. Each page links to its counterpart.
- No frameworks or trackers. All fonts are hosted on the site itself (SIL Open Font License), so it still loads where Google services are blocked.

## Design spec (from the editor)

| | |
|---|---|
| Background | warm white `#FAF8F3` |
| Text | charcoal `#242424` |
| Identity colour | deep crimson `#8B2933` for buttons, accent rules and topic labels |
| Dividers | light grey `#E8E4DD` |
| Persian type | Vazirmatn for menus and text, Noto Naskh Arabic for the logo and selected headlines |
| English type | Source Sans 3 for menus and text, Source Serif 4 for headlines |
| Article text | Persian 19px, English 18px, open line spacing, one narrow column |
| Images | real portraits of guests, documentary photos and documents related to each topic |
- Accessible: skip link, keyboard focus styles, reduced-motion support, correct `lang`/`dir`/`hreflang`.

## Edit content

| What | Where |
|---|---|
| Page text (Persian) | `src/fa/*.html` |
| Page text (English) | `src/en/*.html` |
| Menu, footer, newsletter labels, email address, domain | `CONFIG` and `T` at the top of `build.mjs` |
| Colours, fonts, layout | `assets/css/site.css` |
| Images | `assets/img/` (`hero.jpg` is a placeholder taken from the design mockup; replace it with the full-resolution original) |

Articles and interviews: copy `src/_templates/article-fa.html` (topic label, Naskh title, standfirst, byline with portrait, interview questions, pull quote, wide documentary photo, document figure). Run `PREVIEW=1 node build.mjs --serve` and open `/article-preview.html` to see it.

Each page file starts with a one-line `<!--meta {...} -->` header (title, description, active menu item). `{{subscribe}}` inserts the newsletter band, and `{{email}}` inserts the contact address.

## Run locally

```bash
node build.mjs --serve     # builds into ./dist and serves http://localhost:8080
```

Requires Node 18 or newer. There are no runtime dependencies (the dev dependencies only supplied the font files).

## Newsletter

By default the sign-up form opens an email draft to `info@hrdefender.org`. To collect sign-ups automatically, create a form at a service such as Formspree, Buttondown or Brevo and paste its endpoint URL into `CONFIG.newsletterEndpoint` in `build.mjs`.

## Deploy

Every push to `main` runs `.github/workflows/pages.yml`, which builds the site and publishes it to GitHub Pages. See **DOMAIN.md** for connecting hrdefender.org.
