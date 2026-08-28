<h1 align="center">Japan 2026</h1>

<p align="center">
  <strong>A 14-day travel guide through Osaka, Kyoto and Tokyo</strong><br>
  Hand-written itinerary, practical guide and community forum — as a static website.
</p>

<p align="center">
  🇬🇧 English · <a href="README.it.md">🇮🇹 Italiano</a>
</p>

<p align="center">
  <img src="docs/screenshots/home.png" alt="Home page of the Japan 2026 travel guide" width="100%">
</p>

---

## What this is

A travel guide I wrote for my own trip to Japan in May 2026, then turned into a website
so it would be useful to anyone else planning the same route.

It is not a generated itinerary. Every day is planned around opening times, crowd
patterns and walking distances — Fushimi Inari before dawn, Kinkaku-ji at opening, the
bamboo forest at 6:30am, Umeda Sky Building at sunset instead of after lunch. The
reasoning is written down, not just the destinations.

The whole thing is **static HTML** — no framework, no build step for the pages, no
server. Clone it, open a file, it works.

|  |  |
|---|---|
| **Route** | Osaka → Nara → Kyoto → Tokyo (+ Nikko day trip) |
| **Length** | 14 days |
| **Pages** | 10 HTML pages + a 58-page downloadable PDF |
| **Interface languages** | 10 (see [Internationalisation](#internationalisation)) |
| **Dependencies** | Tailwind CSS (build-time only) + Firebase (forum only) |

---

## Screenshots

| Day-by-day itinerary | Japanese phrasebook |
|---|---|
| <img src="docs/screenshots/itinerary.png" alt="Itinerary timeline" width="100%"> | <img src="docs/screenshots/phrasebook.png" alt="Phrasebook with pronunciation" width="100%"> |
| A vertical timeline, one card per day, expandable into an hour-by-hour schedule. | Japanese, rōmaji and translation — each row is spoken aloud through the Web Speech API. |

| Budget breakdown | Community forum |
|---|---|
| <img src="docs/screenshots/budget.png" alt="Budget page with animated bars" width="100%"> | <img src="docs/screenshots/forum.png" alt="Forum posts" width="100%"> |
| Realistic per-category ranges with bars that fill as you scroll. | Posts, categories, likes and image upload, backed by Firebase. |

<details>
<summary><strong>Dark mode</strong> — the whole site follows a persisted light/dark preference</summary>
<br>
<img src="docs/screenshots/home-dark.png" alt="Home page in dark mode" width="100%">
</details>

---

## The pages

| Page | What's on it |
|---|---|
| `index.html` | Home: the route, the numbers, entry points into every section |
| `itinerario.html` | The 14 days, expandable into hour-by-hour schedules |
| `preparazione.html` | Pre-departure checklist: documents, what to book early, apps, daypack |
| `esperienze.html` | Experiences worth booking and things not to miss |
| `pratica.html` | Practical guide: transport, cash, connectivity, etiquette |
| `budget.html` | Cost estimate per category, with a realistic total |
| `frasario.html` | Japanese phrasebook with spoken pronunciation |
| `faq.html` | Frequently asked questions |
| `setup-video.html` | Filming setup for a DJI Osmo Pocket 3 |
| `forum.html` | Community forum (Firebase) |

---

## Tech stack

- **Plain HTML** — ten hand-written pages, no framework, no bundler, no hydration
- **Tailwind CSS v4** via `@tailwindcss/cli` — the only build step, source in
  `assets/tailwind.src.css`, compiled to `assets/tailwind.css`
- **Vanilla JavaScript** (`assets/script.js`, 127 lines) — scroll progress bar throttled
  with `requestAnimationFrame`, persisted theme toggle, mobile menu, reveal-on-scroll via
  `IntersectionObserver`, animated counters, Japanese text-to-speech through the
  Web Speech API, budget bars that animate on entering the viewport
- **A small i18n runtime** (`assets/i18n.js`) — a flat `key → string` table per language,
  applied to `data-i18n` attributes at runtime, choice persisted in `localStorage`
- **Firebase** (`assets/forum.js`) — Firestore for posts, Storage for images,
  anonymous authentication, with security rules versioned in this repository

Everything degrades gracefully: no `IntersectionObserver` means content is simply shown,
no Web Speech API means the pronunciation buttons hide themselves, and
`prefers-reduced-motion` disables the animations entirely.

---

## Repository layout

```
.
├── sito_web/               the website
│   ├── assets/             style.css · tailwind.css · script.js · i18n.js · forum.js
│   ├── img/                13 location photographs
│   ├── firestore.rules     Firestore security rules
│   ├── storage.rules       Storage security rules
│   └── SETUP_FIREBASE.md   how to wire up your own Firebase project
├── guida-pubblica/         the long-form guide: single-page HTML + 58-page PDF
└── docs/                   screenshots and the project log
```

---

## Running it locally

```bash
git clone https://github.com/GabrieleBottai01/Giappone-2026.git
cd Giappone-2026/sito_web

# a plain HTTP server is required: ES modules and Firebase do not work over file://
python3 -m http.server 8000
# → http://localhost:8000
```

The site is fully usable without Firebase — only the forum needs it.

To work on the styles:

```bash
npm install
npx @tailwindcss/cli -i assets/tailwind.src.css -o assets/tailwind.css --watch
```

---

## Firebase

The forum needs a Firebase project. Full instructions are in
[`sito_web/SETUP_FIREBASE.md`](sito_web/SETUP_FIREBASE.md).

The `apiKey` in `assets/firebase-config.js` is committed on purpose: for Firebase web
apps it is **public by design**, and security comes from the security rules rather than
from keeping the key secret — see the
[official documentation](https://firebase.google.com/docs/projects/api-keys).

The rules are in this repository and are deliberately tight:

- **`firestore.rules`** — reading requires authentication; creating validates every field
  and its length; updates may only touch `likedBy`, and only to add or remove the caller's
  own uid; deleting is restricted to the post's author
- **`storage.rules`** — uploads only into the caller's own folder, 5 MB maximum,
  `image/*` only

Images are additionally resized client-side to 1400px before upload, so a photo taken on
a phone does not cost megabytes of storage.

---

## Internationalisation

The **interface** — navigation, headings, labels, buttons, form fields, the forum — is
translated into 10 languages:

🇮🇹 Italian · 🇬🇧 English · 🇪🇸 Spanish · 🇫🇷 French · 🇩🇪 German · 🇵🇹 Portuguese ·
🇷🇺 Russian · 🇨🇳 Chinese · 🇸🇦 Arabic · 🇮🇳 Hindi

The **long-form editorial content** — the day-by-day itinerary descriptions, the FAQ
answers, the practical tips — is currently **Italian only**. Roughly 380 text fragments
across the site still need translating. Switching to English gets you a fully English
interface with Italian content in the body of some pages. Translating the content is the
main open item on the roadmap below.

The downloadable PDF guide is in Italian.

---

## Roadmap

- [ ] Translate the editorial content, starting with English
- [ ] Publish the site (GitHub Pages or any static host — it needs nothing else)
- [ ] Regenerate the PDF from the current guide
- [ ] Offer the guide as an English PDF

---

## A note on what's *not* here

This repository is public, and deliberately contains no personal travel material: no
booking confirmations, no flight numbers, no prices actually paid, no private itinerary.
The guide published here is a sanitised version — the route and the reasoning, without
the reservations.

---

## Credits

Written, photographed and built by **Gabriele Bottai**.

No explicit licence is granted: all rights reserved. The text and photographs of the
guide are the author's own work. Feel free to read the code and borrow ideas from it —
if you want to reuse the content, please ask.
