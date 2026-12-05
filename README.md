# Cheap.com (Travel Pocket)

Mobile travel planner. Static HTML/CSS/classic JavaScript; no runtime packages or build step.

| File | Responsibility |
| --- | --- |
| `index.html` | Metadata, app shell, SVG symbols, ordered asset references |
| `assets/css/app.css` | Original stylesheet, including cascade layers and overrides, in original order |
| `assets/js/home-screen.js` | Early iOS Home Screen detection, before app markup |
| `assets/js/app.js` | Existing application state, rendering, handlers, storage, APIs, themes and countdown |
| `assets/js/outline-frames.js` | Existing SVG outline observer and rendering |
| `sw.js` | Network-first HTML and versioned offline shell resources |
| `DEVELOPMENT_PROGRESS.md` | Development history; latest section takes precedence |
| `tests/` | Refactor equivalence, browser and offline regression checks |
| `scripts/update-asset-versions.cjs` | Synchronizes content versions in HTML and worker |

Keep the three scripts as ordered, parser-blocking classic scripts. Do not add
`async`, `defer`, module scope or wrappers without reviewing initialization and
inline handler dependencies. CSS rules and layers deliberately retain their order.
Generated HTML, inline presentation attributes and SVG symbols remain where they
were; this refactor does not redesign components or migrate data.

For development, serve this folder over HTTP (for example `python3 -m http.server`).
After changing an asset, run `npm run assets:version` and commit the asset,
`index.html` and `sw.js` together. Deploy the entire directory, not index.html alone.
Asset versions are SHA-256 prefixes. The worker installs the five shell files
atomically, keeps previous shell caches, and never clears application storage.
External maps/APIs remain outside its cache. A successful online installation is
required before offline use, as before.

## Regression checks

```
npm ci
npx playwright install --with-deps chromium firefox webkit
npm test
```

Optional `BROWSERS=chromium` selects one engine; `CHROMIUM_EXECUTABLE_PATH` selects
a local Chromium binary. No production API keys are used. Test profiles contain
synthetic fixtures only. Linux WebKit uses temporary persistent profiles to enable
IndexedDB Blob storage. Its offline tests use server connection failures because
Playwright offline emulation also blocks the original baseline's SW navigation.

The byte-equivalence test is specific to this refactor and compares against
`969cbb5808cb460870a978aa6b9a2a97928929b8`; intentional future feature changes will
require reviewing that test and its baseline. Tests do not certify iPhone hardware,
real API availability, HEIC decoding or all possible user data. See the latest
progress entry for actual coverage and limits.

## Rollback

The original commit is preserved on `backup/before-file-split-969cbb5`.
Revert the refactor commit with `git revert <refactor-commit>` and redeploy the
whole result, including `sw.js`. Do not force-reset shared history or clear browser
site data. After online worker update, reopen the app and check offline loading.
The old and new code use the same localStorage/IndexedDB keys and schemas.
A code rollback does not undo user edits or serve as a backup of personal data.
