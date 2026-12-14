# Portfolio project objects and session storage

The assignment requires at least three project objects with title, brief summary,
image URL, and repository link; an array; JSON.stringify/sessionStorage.setItem;
load-time retrieval with JSON.parse; DOM-created cards; and a README covering
languages, libraries, dependencies, and running the page.

Use the existing three projects and local SVG assets. Preserve their card styling,
technology labels, links, and all existing portfolio features. Keep the small
implementation in the existing inline script, before the project-count logic.
A separate module would add loading/test plumbing without benefiting this page.
No framework or runtime dependency is needed.

Define three named objects and a default array. Read the key `portfolio-projects`:
seed it on first load, parse and use valid existing data on subsequent loads.
Accept an array of objects with the required strings and HTTP(S) repository/image
URLs (relative image paths are resolved against the page). Optional alt/technology
text preserves the existing cards. Empty arrays remain valid so the existing
conditional resources work for zero projects. Replace malformed/unsafe data with
defaults; if storage is blocked, render defaults in memory without breaking the
page. Use textContent for text, never interpolate stored values into HTML.

Select the project section and create each article, link, image, title, summary,
and optional technology label with DOM APIs. Count the resulting cards afterward.
The page remains a static GitHub Pages site. README documents session behavior,
local serving, no runtime dependencies, and reproducible development tests.

The user authorized committing these assignment changes to the named GitHub
repository. Publish only after automated checks, browser verification, and
independent Standards and Spec review. Base: 83f4a036e8c63899fc708b3016a0591478dddce6.
