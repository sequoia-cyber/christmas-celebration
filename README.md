# NOËL · Christmas Celebration

[![CI](https://github.com/sequoia-cyber/christmas-celebration/actions/workflows/ci.yml/badge.svg)](https://github.com/sequoia-cyber/christmas-celebration/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/sequoia-cyber/christmas-celebration/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/sequoia-cyber/christmas-celebration/actions/workflows/deploy-pages.yml)

A cinematic, zero-dependency Christmas celebration single-page website. It includes a snow night scene, animated Christmas tree, interactive lights, a local wish wall, gift reveal modal, checklist, confetti and a synthesized music box.

Live site: <https://sequoia-cyber.github.io/christmas-celebration/>

## Features

- Responsive desktop, tablet and mobile layouts
- Canvas snowfall and confetti effects with capped device pixel ratio
- Scroll reveal, pointer feedback and lightweight micro-interactions
- Wish wall saved locally in `localStorage`
- Christmas checklist with persistent progress
- Gift modal with focus trap, Escape close and focus restoration
- Keyboard-accessible controls, visible focus states and reduced-motion support
- Semantic HTML, Open Graph/Twitter metadata, JSON-LD, sitemap and robots file
- External CSS/JS assets for better caching and CI validation
- Service worker for repeat-visit offline caching
- GitHub Actions CI and GitHub Pages deployment workflow
- No build step and no runtime JavaScript framework dependencies

## Run locally

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

The service worker requires HTTP(S); opening `index.html` directly still works, but offline caching will not register on `file://`.

## Checks

```bash
python3 scripts/check_site.py
```

The check validates required files, basic HTML structure, metadata markers, JavaScript syntax, `sw.js` syntax and the web manifest JSON.

## Deploy to GitHub Pages

The repository includes `.github/workflows/deploy-pages.yml`. Pushing to `main` should configure GitHub Pages and deploy the repository root as a static site.

If automatic enablement is unavailable in repository settings:

1. Open **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Run the **Deploy to GitHub Pages** workflow manually if needed.

## Project structure

```text
.
├── .github/workflows/
│   ├── ci.yml
│   └── deploy-pages.yml
├── assets/
│   ├── app.js
│   ├── icon.svg
│   ├── og.svg
│   └── styles.css
├── scripts/
│   └── check_site.py
├── .nojekyll
├── _headers
├── index.html
├── manifest.webmanifest
├── robots.txt
├── sitemap.xml
├── sw.js
└── README.md
```

## Notes

- Wishes and checklist data stay in the visitor's browser.
- The music box is synthesized with the Web Audio API and starts only after a user gesture.
- `assets/og.svg` is a lightweight social preview. For maximum compatibility with platforms that require raster images, replace it with a 1200×630 PNG and update the `og:image` and `twitter:image` paths.

## License

This project is provided as a static celebration site. Add your preferred license if you plan to reuse it publicly.
