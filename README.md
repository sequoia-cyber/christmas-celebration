# NOËL · Christmas Celebration

A cinematic, zero-dependency Christmas celebration single-page website. It includes a snow night scene, animated Christmas tree, interactive lights, a local wish wall, a front-end Christmas card studio with PNG export and shareable URL parameters, lightweight interactive fireworks, gift reveal modal, checklist, confetti and a synthesized music box.

Live site: https://sequoia-cyber.github.io/christmas-celebration/

## Features

- Responsive desktop, tablet and mobile layouts.
- Canvas snowfall and confetti effects with capped device pixel ratio.
- Christmas card generator with three templates, live preview, copy text, shareable URL parameters and 1200×1500 PNG export.
- Interactive sky fireworks with particle caps, mobile/low-power degradation, hidden-tab pause and reduced-motion support.
- Wish wall and checklist data stored locally in the browser.
- Gift modal with focus trap, Escape close and focus restoration.
- Keyboard-accessible controls, visible focus states and reduced-motion support.
- Semantic HTML, Open Graph/Twitter metadata, JSON-LD, sitemap and robots file.
- Service worker for repeat-visit offline caching.
- GitHub Actions CI and GitHub Pages deployment.

## Use the new features

Open the card section at #card to create a Christmas card. Fill in the recipient, sender and message, choose one of three templates, then copy the blessing, copy a shareable URL, or download a high-resolution PNG. Card content is encoded only in URL parameters and processed in the browser.

Click or tap the first-screen night sky, or use the 放一朵烟花 button, to launch fireworks. On mobile and low-power devices, particle counts and pixel ratio are reduced; animations pause when the tab is hidden and are disabled under prefers-reduced-motion.

## Run locally

Use a static server such as python3 -m http.server 8000, then open http://localhost:8000. The service worker requires HTTP(S); opening index.html directly still works, but offline caching will not register on file://.

## Checks

Run python3 scripts/check_site.py. The check validates required files, basic HTML structure, metadata markers, external JavaScript syntax, sw.js syntax and the web manifest JSON.

## Deploy to GitHub Pages

The repository includes .github/workflows/deploy-pages.yml. Pushing to main deploys the static site to GitHub Pages. If automatic enablement is unavailable, open Settings → Pages, set Source to GitHub Actions, and run the deployment workflow manually if needed.

## Project structure

The main entry point is index.html. Styles and behavior are split into assets/styles.css, assets/features.css, assets/app.js, assets/card.js and assets/fireworks.js. Static metadata and offline caching are in manifest.webmanifest, sw.js, robots.txt and sitemap.xml; the lightweight CI check is scripts/check_site.py.

## Notes

- Wishes, checklist progress and card drafts stay in the visitor's browser or URL parameters.
- The music box is synthesized with the Web Audio API and starts only after a user gesture.
- assets/og.svg is a lightweight social preview. For maximum platform compatibility, replace it with a 1200×630 PNG and update the social meta tags.

## License

This project is provided as a static celebration site. Add your preferred license if you plan to reuse it publicly.
