# Registro di avanzamento — Giappone 2026

> Da leggere **all'inizio di ogni sessione, prima di agire**.
> Da aggiornare **ad ogni step**: decisioni prese, file creati/modificati, problemi noti e come sono stati risolti.

---

## Stato attuale

| | |
|---|---|
| **Ultimo aggiornamento** | 28 agosto 2026 |
| **Repository pubblico** | `GabrieleBottai01/Giappone-2026` — **pubblico**, remote `origin` |
| **Archivio privato** | Repository privato separato (remote `archivio`), conservato solo come backup della history originale. **Non va mai reso pubblico.** |
| **Branch** | `main` |
| **Stato** | Sito completo, pubblicato su git con history pulita. Nessun dato personale nel repo pubblico. |

---

## Struttura del progetto

```
Giappone 2026/
├── README.md               ← panoramica pubblica del progetto
├── docs/AVANZAMENTO.md     ← questo file
├── sito_web/               ← il sito (10 pagine HTML statiche)
│   ├── assets/             ← style.css, tailwind.css, script.js, i18n.js, forum.js, firebase-config.js
│   ├── img/                ← 13 foto delle località
│   ├── firestore.rules / storage.rules
│   └── SETUP_FIREBASE.md
├── guida-pubblica/         ← guida lunga sanificata (HTML + PDF) — VERSIONE PUBBLICABILE
│
└── [SOLO LOCALE, in .gitignore]
    ├── guida/                    ← versione PERSONALE della guida (voli, hotel, prezzi reali)
    ├── Itinerario parziale.rtf   ← itinerario privato
    └── Screenshot *.png          ← screenshot prenotazioni Booking.com
```

---

## Decisioni prese

### D1 — Doppia guida: `guida/` privata, `guida-pubblica/` pubblica
La guida esiste in due versioni. `guida/guida.html` contiene i dati reali del viaggio
(numeri di volo, i tre hotel con date e prezzi, orari di checkout, spedizione bagagli). `guida-pubblica/guida.html` è la stessa guida **sanificata**,
senza prenotazioni né prezzi personali, ed è quella distribuita come PDF sul sito.
→ Solo `guida-pubblica/` è versionata su git.

### D2 — Il PDF servito dal sito è quello pubblico
`sito_web/guida-giappone.pdf` è byte-identico a `guida-pubblica/Guida Giappone - Gabriele Bottai.pdf`
(md5 `f514dab0397e314f17dbb5bd413baa00`). **Verificato.**
Il PDF personale (`guida/Guida Giappone 2026.pdf`) è un file diverso e non è mai stato servito dal sito.
⚠️ Se in futuro si rigenera il PDF, rigenerarlo **da `guida-pubblica/guida.html`**, mai da `guida/guida.html`.

### D3 — La `apiKey` Firebase resta nel repository
È pubblica per design: in Firebase la sicurezza è data dalle Security Rules, non dalla segretezza
della chiave. Le regole (`firestore.rules`, `storage.rules`) sono state riviste e sono strette:
validazione campi, update limitato a `likedBy`, delete solo dall'autore, upload max 5 MB solo `image/*`.
→ Nessuna azione necessaria prima di pubblicare.

### D4 — Materiale personale fuori dal repository pubblico
Screenshot prenotazioni, itinerario RTF e cartella `guida/` sono stati rimossi **dalla history**,
non solo dal working tree: un semplice `git rm` avrebbe lasciato i dati recuperabili dal commit iniziale.
I file restano intatti sul disco locale.

---

## Cronologia

### Sessione 23 aprile 2026 — costruzione del sito e della guida
- Guida lunga scritta in HTML a pagina singola + export PDF; creata la variante pubblica sanificata.
- Sito `sito_web/` con 10 pagine: `index`, `itinerario`, `preparazione`, `esperienze`, `pratica`,
  `budget`, `frasario`, `faq`, `setup-video`, `forum`.
- **Tailwind CSS v4** via `@tailwindcss/cli`: sorgente `assets/tailwind.src.css` → build `assets/tailwind.css`.
- **`assets/script.js`** (116 righe): scroll progress con `requestAnimationFrame`, toggle tema persistito,
  menu mobile, reveal-on-scroll con `IntersectionObserver`, contatori animati,
  TTS giapponese via Web Speech API (con fallback: i pulsanti si nascondono se l'API manca),
  barre del budget animate all'ingresso in viewport.
- **`assets/i18n.js`** (2216 righe): 10 lingue (it, en, es, fr, de, pt, ru, zh, ar, hi),
  switch a runtime tramite attributi `data-i18n`.
- **`assets/forum.js`** (469 righe): Firestore + Storage + auth anonima (UID stabile per browser),
  immagini ridimensionate client-side prima dell'upload, like, delete solo per l'autore,
  seed post di fallback quando il forum è vuoto, ri-render al cambio lingua.
- SEO: `robots.txt`, `sitemap.xml`, meta OG/Twitter, `og-preview.png` 1200×630.

### Sessione 11 maggio 2026 — primo commit
- `git init`, commit iniziale, push su `GabrieleBottai01/Giappone-2026` (repo **privato**).
- ⚠️ Il commit includeva per errore screenshot delle prenotazioni, itinerario RTF e la guida personale.

### Sessione 28 agosto 2026 — pulizia privacy e pubblicazione
**Obiettivo:** allineare, deployare e rendere pubblico il repository.

Situazione trovata: working tree pulito, già in sync con `origin/main`, 1 solo commit.
Nulla da deployare — ma il commit conteneva materiale personale.

Problemi individuati e risolti:

| Problema | Risoluzione |
|---|---|
| 3 screenshot Booking.com con prenotazioni confermate, prezzi, date e URL di sessione | Rimossi dalla history + aggiunti a `.gitignore` |
| `Itinerario parziale.rtf` — itinerario personale giorno per giorno | Idem |
| `guida/` — versione personale con voli, hotel, prezzi | Idem (la variante pubblica resta versionata) |
| Cancellare i file con un commit nuovo non basta: restano nel commit iniziale | `git commit --amend` sul commit unico + force-push → history riscritta |
| Residuo in `guida-pubblica/guida.html` riga 1072: "Check-in China Eastern" | Genericizzato in "Check-in della tua compagnia aerea" |
| Assenza di README e di registro di avanzamento | Creati `README.md` e `docs/AVANZAMENTO.md` |
| **Il force-push non basta**: dopo aver reso pubblico il repo, il commit orfano risultava ancora scaricabile in anonimo tramite SHA completo — GitHub non elimina gli oggetti irraggiungibili | Repo riportato **subito privato**, poi archiviato sotto altro nome (privato) e creato un repository **nuovo** `Giappone-2026` pubblico, su cui è stata pushata solo la history pulita (il push trasferisce i soli oggetti raggiungibili) |

### ⚠️ Lezione da non ripetere
`git commit --amend` / `git rebase` + force-push **non rimuovono i dati da GitHub**: il commit vecchio
resta raggiungibile da chiunque conosca lo SHA completo, e diventa pubblico nel momento in cui il repo
lo diventa. L'unico modo affidabile per pubblicare un repo che ha avuto dati sensibili è
**pubblicare un repository nuovo** (o farne purgare la cache da GitHub Support).

Verifiche eseguite prima di pubblicare:
- `git ls-tree -r HEAD` → **0** file personali in history
- grep su `guida-pubblica/guida.html` per hotel/voli/prezzi → **0** occorrenze
- grep su tutto il repo per `secret|password|private_key|token` → nessun segreto
- md5 dei PDF → il sito serve quello pubblico
- backup `git bundle --all` della history precedente prima del force-push
- nessun riferimento rotto dopo la rimozione di `guida/`: tutti gli `href`/`src` verso `assets/` e `img/`
  risolvono, il PDF linkato (`guida-giappone.pdf`) è presente
- sul repo pubblico nuovo, in anonimo: il vecchio commit → **HTTP 422** (inesistente),
  contenuto radice = solo `.gitignore`, `README.md`, `docs`, `guida-pubblica`, `sito_web`

---

## Problemi noti / da valutare

1. **PDF pubblico non rigenerato.** Il PDF in `guida-pubblica/` (e la copia servita dal sito) contiene
   ancora la frase "Check-in China Eastern", corretta solo nell'HTML. Non è un dato sensibile
   (nessun numero di volo o prenotazione), ma alla prossima rigenerazione del PDF la frase si allinea.
2. **Archivio privato da eliminare quando non serve più.** Il repository di archivio conserva la
   history originale ed è privato: va lasciato tale. Quando non serve più, eliminarlo dalle impostazioni
   GitHub (serve lo scope `delete_repo` oppure la UI web). Esiste anche un backup locale `git bundle`.
3. **Finestra di esposizione già avvenuta.** Il repo è stato pubblico per circa 3 minuti con il commit
   orfano ancora raggiungibile; nessun fork o stella risultava presente. Rischio residuo considerato
   trascurabile ma non nullo. Le prenotazioni sono cancellabili/modificabili su Booking in caso di dubbi.
4. **`node_modules/` non versionato** (corretto): dopo un clone serve `npm install` in `sito_web/`.
5. **Nessuna licenza esplicita** nel repository: contenuti "tutti i diritti riservati".
   Da decidere se aggiungere una licenza sui contenuti.
6. **GitHub Pages non attivo.** Il sito è statico e potrebbe essere pubblicato direttamente da
   `sito_web/`; richiede però di spostare i file in `/docs` o in un branch `gh-pages`, oppure una
   GitHub Action. Non ancora fatto.

---

## Metodo di lavoro (concordato)

1. **Subagent** — monitorare sempre l'output: verificare cosa hanno prodotto, controllare la coerenza
   con build/typecheck/screenshot, riportare in sintesi. Correggere prima di proseguire.
2. **Context** — avvisare in modo proattivo intorno all'**80%** del context, assicurandosi che tutti i
   progressi siano già salvati in questo file.
3. **Registro** — aggiornare questo file ad ogni step. Leggerlo a inizio sessione.
4. Procedere per fasi, **verificando prima di dichiarare "fatto"**.
