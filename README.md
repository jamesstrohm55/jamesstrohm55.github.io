# James Dumar Strohm — Software Engineering Portfolio

A responsive portfolio featuring selected GitHub projects, software-development
skills, and a contact form that prepares an email draft. The page includes a welcome
dialog, a saved dark-mode preference, conditional featured resources, and project
cards built dynamically from JavaScript objects.

- **Live page:** https://jamesstrohm55.github.io/
- **Repository:** https://github.com/jamesstrohm55/jamesstrohm55.github.io

## Languages and libraries

- **HTML5:** semantic page sections, labeled form fields, and a native dialog.
- **CSS3:** responsive grids, light/dark theme variables, and keyboard focus styles.
- **JavaScript:** custom project objects, arrays, DOM creation, JSON serialization,
  session storage, local storage, events, and timed contact feedback.
- **SVG:** the three local project-cover images in `assets/`.

There are **no third-party libraries or build tools required to run the page**.
It uses browser APIs and system fonts. Playwright is a development-only dependency
for automated browser tests; its exact version is recorded in `package.json` and
`package-lock.json`.

## Run locally

Use a current browser with JavaScript enabled. Serve the repository through HTTP
for predictable storage behavior. For example, with Python 3 installed:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ and close the welcome dialog to explore the page.
No installation, API key, backend service, or build step is needed. GitHub Pages
serves `index.html` directly from the repository's `main` branch.

## Project objects and session storage

The inline script in `index.html` defines `alfredProject`, `chessProject`, and
`portfolioProject`, then collects them in `defaultProjects`. Each object has:

| Property | Purpose |
| --- | --- |
| `title` | Project title |
| `summary` | Brief project description |
| `imageUrl` | Local or HTTP(S) image URL |
| `repositoryUrl` | Absolute HTTP(S) repository URL |
| `technologies` | Optional technology label |

On page load, `loadProjects()` reads the `portfolio-projects` session-storage key.
If the key is absent, it stores the array with `JSON.stringify()` and
`sessionStorage.setItem()`. If valid data is already present, it retrieves and
parses that JSON with `JSON.parse()` and uses it without overwriting it.
`renderProjects()` selects the project section and loops through the array to
create each card's image, title, summary, and repository link using DOM methods.
The existing resource-visibility logic runs after the cards are rendered.

Session data survives reloads in the same tab. Closing the tab normally ends that
session; browser session-restore features may restore it. New tabs opened from an
existing tab can start with a copy of that tab's session storage. This is separate
from the dark-mode preference, which uses local storage.

Malformed JSON, invalid project fields, or unsafe URL schemes fall back to the
three default projects. If storage is blocked or full, the default cards still
render. Stored title/summary text uses `textContent` so it is displayed literally.

To inspect or reset the project data in Developer Tools → Console:

```js
JSON.parse(sessionStorage.getItem('portfolio-projects'))
// Remove only this page's project data, then reload to restore the defaults:
sessionStorage.removeItem('portfolio-projects')
location.reload()
```

When editing the default objects, remove that key and reload to see the new values
in a tab that already has saved projects.

## Development tests

Install a current Node.js LTS release with npm, then run:

```sh
npm ci
npx playwright install chromium
npm test
```

The tests start their own temporary local HTTP server and use headless Chromium.
They cover the initial JSON save, stored-project reloads, rendered images/links,
malformed/unsafe data, blocked storage, fresh sessions, and resource visibility
with zero, two, three, or four projects. Existing tests also cover the welcome
dialog, saved themes, tooltip, skills, contact feedback, and mobile layouts.

`CHROME_PATH` can optionally point to an existing Chromium/Chrome executable.
`PORTFOLIO_URL` can optionally point the tests at another served copy of this page.

## Contact form and project files

The contact form validates input and prepares a `mailto:` draft after a 2.5-second
confirmation. It does not send email itself; the visitor reviews and sends the
draft in an email app.

- `index.html`: page markup, styling, project data, and JavaScript behavior.
- `assets/`: project-cover SVG files.
- `tests/`: browser regression tests and their local HTTP helper.
- `docs/superpowers/`: design and implementation plan for the project-storage update.
