<h1 align="center">Giappone 2026</h1>

<p align="center">
  <strong>Una guida di viaggio di 14 giorni tra Osaka, Kyoto e Tokyo</strong><br>
  Itinerario scritto a mano, guida pratica e forum — come sito statico.
</p>

<p align="center">
  <a href="README.md">🇬🇧 English</a> · 🇮🇹 Italiano
</p>

<p align="center">
  <img src="docs/screenshots/home.png" alt="Home page della guida Giappone 2026" width="100%">
</p>

---

## Cos'è

Una guida scritta per il mio viaggio in Giappone di maggio 2026, poi trasformata in un
sito perché fosse utile anche a chi sta pianificando lo stesso percorso.

Non è un itinerario generato. Ogni giornata è costruita intorno a orari di apertura,
flussi di turisti e distanze a piedi — Fushimi Inari prima dell'alba, Kinkaku-ji
all'apertura, la foresta di bambù alle 6:30, l'Umeda Sky Building al tramonto invece che
dopo pranzo. Il ragionamento è scritto, non solo le mete.

È tutto **HTML statico**: nessun framework, nessuna build per le pagine, nessun server.
Lo cloni, apri un file, funziona.

|  |  |
|---|---|
| **Percorso** | Osaka → Nara → Kyoto → Tokyo (+ gita a Nikko) |
| **Durata** | 14 giorni |
| **Pagine** | 10 pagine HTML + un PDF scaricabile di 58 pagine |
| **Lingue dell'interfaccia** | 10 (vedi [Internazionalizzazione](#internazionalizzazione)) |
| **Dipendenze** | Tailwind CSS (solo in build) + Firebase (solo per il forum) |

---

## Screenshot

| Itinerario giorno per giorno | Frasario giapponese |
|---|---|
| <img src="docs/screenshots/itinerary.png" alt="Timeline dell'itinerario" width="100%"> | <img src="docs/screenshots/phrasebook.png" alt="Frasario con pronuncia" width="100%"> |
| Una timeline verticale, una card per giorno, espandibile in un programma ora per ora. | Giapponese, rōmaji e traduzione — ogni riga si ascolta tramite Web Speech API. |

| Budget | Forum |
|---|---|
| <img src="docs/screenshots/budget.png" alt="Pagina budget con barre animate" width="100%"> | <img src="docs/screenshots/forum.png" alt="Post del forum" width="100%"> |
| Fasce di costo realistiche per categoria, con barre che si riempiono allo scroll. | Post, categorie, like e caricamento immagini, su Firebase. |

<details>
<summary><strong>Tema scuro</strong> — tutto il sito segue una preferenza chiaro/scuro persistita</summary>
<br>
<img src="docs/screenshots/home-dark.png" alt="Home page in tema scuro" width="100%">
</details>

---

## Le pagine

| Pagina | Contenuto |
|---|---|
| `index.html` | Home: il percorso, i numeri, l'accesso a tutte le sezioni |
| `itinerario.html` | I 14 giorni, espandibili in programmi ora per ora |
| `preparazione.html` | Checklist pre-partenza: documenti, cosa prenotare subito, app, zaino |
| `esperienze.html` | Esperienze da prenotare e cose da non perdere |
| `pratica.html` | Guida pratica: trasporti, contanti, connettività, etichetta |
| `budget.html` | Stima dei costi per categoria, con totale realistico |
| `frasario.html` | Frasario giapponese con pronuncia parlata |
| `faq.html` | Domande frequenti |
| `setup-video.html` | Setup di ripresa con DJI Osmo Pocket 3 |
| `forum.html` | Forum della community (Firebase) |

---

## Stack tecnico

- **HTML puro** — dieci pagine scritte a mano, senza framework, bundler o hydration
- **Tailwind CSS v4** via `@tailwindcss/cli` — l'unico passaggio di build: sorgente in
  `assets/tailwind.src.css`, compilato in `assets/tailwind.css`
- **JavaScript vanilla** (`assets/script.js`, 127 righe) — barra di avanzamento scroll con
  `requestAnimationFrame`, toggle tema persistito, menu mobile, reveal-on-scroll con
  `IntersectionObserver`, contatori animati, sintesi vocale giapponese via Web Speech API,
  barre del budget animate all'ingresso in viewport
- **Un piccolo runtime i18n** (`assets/i18n.js`) — una tabella piatta `chiave → stringa`
  per lingua, applicata agli attributi `data-i18n` a runtime, scelta salvata in `localStorage`
- **Firebase** (`assets/forum.js`) — Firestore per i post, Storage per le immagini,
  autenticazione anonima, con le security rules versionate in questo repository

Tutto degrada con grazia: senza `IntersectionObserver` i contenuti vengono semplicemente
mostrati, senza Web Speech API i pulsanti di pronuncia si nascondono, e
`prefers-reduced-motion` disattiva del tutto le animazioni.

---

## Struttura del repository

```
.
├── sito_web/               il sito
│   ├── assets/             style.css · tailwind.css · script.js · i18n.js · forum.js
│   ├── img/                13 fotografie delle località
│   ├── firestore.rules     security rules di Firestore
│   ├── storage.rules       security rules di Storage
│   └── SETUP_FIREBASE.md   come collegare il proprio progetto Firebase
├── guida-pubblica/         la guida lunga: HTML a pagina singola + PDF di 58 pagine
└── docs/                   screenshot e registro di avanzamento
```

---

## Esecuzione in locale

```bash
git clone https://github.com/GabrieleBottai01/Giappone-2026.git
cd Giappone-2026/sito_web

# serve un server HTTP: i moduli ES e Firebase non funzionano da file://
python3 -m http.server 8000
# → http://localhost:8000
```

Il sito è pienamente utilizzabile senza Firebase: solo il forum ne ha bisogno.

Per lavorare sugli stili:

```bash
npm install
npx @tailwindcss/cli -i assets/tailwind.src.css -o assets/tailwind.css --watch
```

---

## Firebase

Il forum richiede un progetto Firebase. Istruzioni complete in
[`sito_web/SETUP_FIREBASE.md`](sito_web/SETUP_FIREBASE.md).

L'`apiKey` in `assets/firebase-config.js` è committata di proposito: per le web app
Firebase è **pubblica per design**, e la sicurezza viene dalle security rules, non dalla
segretezza della chiave — vedi la
[documentazione ufficiale](https://firebase.google.com/docs/projects/api-keys).

Le regole sono in questo repository e sono volutamente strette:

- **`firestore.rules`** — la lettura richiede autenticazione; la creazione valida ogni
  campo e la sua lunghezza; gli update possono toccare solo `likedBy`, e solo per
  aggiungere o togliere il proprio uid; la cancellazione è riservata all'autore del post
- **`storage.rules`** — upload solo nella propria cartella, massimo 5 MB, solo `image/*`

Le immagini vengono inoltre ridimensionate lato client a 1400px prima del caricamento,
così una foto scattata col telefono non costa megabyte di storage.

---

## Internazionalizzazione

L'**interfaccia** — navigazione, titoli, etichette, pulsanti, campi dei form, il forum —
è tradotta in 10 lingue:

🇮🇹 Italiano · 🇬🇧 Inglese · 🇪🇸 Spagnolo · 🇫🇷 Francese · 🇩🇪 Tedesco · 🇵🇹 Portoghese ·
🇷🇺 Russo · 🇨🇳 Cinese · 🇸🇦 Arabo · 🇮🇳 Hindi

I **contenuti editoriali lunghi** — le descrizioni giorno per giorno, le risposte delle
FAQ, i consigli pratici — sono al momento **solo in italiano**: restano da tradurre circa
380 frammenti di testo. Passando all'inglese si ottiene un'interfaccia interamente
inglese con contenuti italiani nel corpo di alcune pagine. Tradurre i contenuti è il
punto principale della roadmap qui sotto.

Il PDF scaricabile è in italiano.

---

## Roadmap

- [ ] Tradurre i contenuti editoriali, partendo dall'inglese
- [ ] Pubblicare il sito (GitHub Pages o qualsiasi hosting statico — non serve altro)
- [ ] Rigenerare il PDF dalla guida aggiornata
- [ ] Offrire la guida anche in PDF inglese

---

## Cosa *non* c'è

Questo repository è pubblico e non contiene di proposito materiale di viaggio personale:
nessuna conferma di prenotazione, nessun numero di volo, nessun prezzo realmente pagato,
nessun itinerario privato. La guida qui pubblicata è la versione sanificata — il percorso
e il ragionamento, senza le prenotazioni.

---

## Crediti

Scritta, fotografata e sviluppata da **Gabriele Bottai**.

Nessuna licenza esplicita: tutti i diritti riservati. Testi e fotografie della guida sono
opera dell'autore. Il codice si può leggere e da lì si possono prendere idee — per
riutilizzare i contenuti, chiedete pure.
