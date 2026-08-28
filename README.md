# Giappone 2026 — Guida di viaggio

Sito statico e guida completa per un viaggio di 14 giorni tra **Osaka, Kyoto e Tokyo**.
Itinerario giorno per giorno, preparazione, esperienze, budget, frasario, FAQ e setup video —
in 10 lingue, con un forum di viaggio basato su Firebase.

A cura di **Gabriele Bottai**.

---

## Cosa c'è dentro

| Cartella | Contenuto |
|---|---|
| `sito_web/` | Il sito vero e proprio: 10 pagine HTML statiche + assets |
| `guida-pubblica/` | La guida lunga in versione HTML a pagina singola + PDF scaricabile |
| `docs/` | Registro di avanzamento del progetto |

### Pagine del sito

| Pagina | Descrizione |
|---|---|
| `index.html` | Home: hero, panoramica delle tappe, accesso alle sezioni |
| `itinerario.html` | Itinerario dettagliato dei 14 giorni |
| `preparazione.html` | Checklist pre-partenza: documenti, prenotazioni urgenti, app, zaino |
| `esperienze.html` | Esperienze da prenotare e cose da non perdere |
| `pratica.html` | Guida pratica: trasporti, contanti, connettività, etichetta |
| `budget.html` | Stima dei costi con barre animate per categoria |
| `frasario.html` | Frasario giapponese con pronuncia audio (Web Speech API) |
| `faq.html` | Domande frequenti |
| `setup-video.html` | Setup di ripresa con DJI Osmo Pocket 3 |
| `forum.html` | Forum: post, like, immagini — Firebase Firestore + Storage |

---

## Stack

- **HTML statico** — nessun framework, nessun build step per le pagine
- **Tailwind CSS v4** (`@tailwindcss/cli`) — sorgente in `assets/tailwind.src.css`, output compilato in `assets/tailwind.css`
- **JavaScript vanilla** (`assets/script.js`) — scroll progress, tema chiaro/scuro persistito, menu mobile, reveal-on-scroll con `IntersectionObserver`, contatori animati, TTS giapponese via Web Speech API
- **i18n custom** (`assets/i18n.js`) — 10 lingue: 🇮🇹 🇬🇧 🇪🇸 🇫🇷 🇩🇪 🇵🇹 🇷🇺 🇨🇳 🇸🇦 🇮🇳, switch runtime via attributi `data-i18n`
- **Firebase** (`assets/forum.js`) — Firestore per i post, Storage per le immagini, autenticazione anonima

---

## Sviluppo locale

```bash
cd sito_web
npm install

# ricompila il CSS ad ogni modifica
npx @tailwindcss/cli -i assets/tailwind.src.css -o assets/tailwind.css --watch

# servi il sito (serve un server HTTP: i moduli ES e Firebase non funzionano da file://)
python3 -m http.server 8000
# → http://localhost:8000
```

---

## Firebase

Il forum richiede un progetto Firebase. Istruzioni complete in **[`sito_web/SETUP_FIREBASE.md`](sito_web/SETUP_FIREBASE.md)**.

La configurazione in `assets/firebase-config.js` contiene una `apiKey` **pubblica per design**:
in Firebase la sicurezza non si basa sulla segretezza di quella chiave ma sulle Security Rules
([documentazione ufficiale](https://firebase.google.com/docs/projects/api-keys)).

Le regole sono versionate e vanno incollate nella console Firebase:

- `sito_web/firestore.rules` — lettura solo autenticati; creazione con validazione di tutti i campi e limiti di lunghezza; update limitato al solo campo `likedBy` (un utente può aggiungere/togliere solo il proprio uid); delete solo dall'autore
- `sito_web/storage.rules` — upload solo nella cartella del proprio uid, max 5 MB, solo `image/*`

---

## Materiale personale escluso

Questo repository è pubblico e **non contiene** il materiale di viaggio personale:
screenshot delle prenotazioni, numeri di volo, itinerario privato e la versione
personale della guida (cartella `guida/`). Questi file restano solo in locale e
sono elencati in `.gitignore`.

La guida pubblicata (`guida-pubblica/`) è la versione sanificata, senza prenotazioni né prezzi reali.

---

## Licenza

Nessuna licenza esplicita: tutti i diritti riservati.
I contenuti testuali e fotografici della guida sono opera dell'autore.
