# Setup Firebase — ultimi passi da fare in console

Il codice è pronto. Restano **3 cose** da fare nella Firebase Console
([console.firebase.google.com](https://console.firebase.google.com/project/myfirstjapantrip)),
e poi il deploy.

---

## 1. Abilitare Anonymous Authentication

Serve perché ogni visitatore abbia un UID stabile (per distinguere chi può cancellare cosa).

1. Menu laterale → **Build → Authentication**
2. Se è la prima volta: click **"Get started"**
3. Scheda **Sign-in method**
4. Nella lista dei provider, trova **Anonymous** → click
5. Attiva il toggle **Enable** → **Save**

Fatto. Niente email/password, niente Google login — solo un UID casuale per browser.

---

## 2. Incollare le Security Rules di Firestore

Senza queste regole, chiunque potrebbe scrivere/cancellare qualsiasi cosa. Le regole già scritte
sono nel file `firestore.rules` del progetto.

1. Menu laterale → **Build → Firestore Database**
2. Tab **Rules** (in alto)
3. Cancella tutto il contenuto attuale
4. Incolla il contenuto di `firestore.rules` (aprilo, copia tutto)
5. Click **Publish**

Cosa impongono le regole:
- Solo utenti autenticati possono leggere/scrivere
- Un post non può essere creato con un `uid` diverso dall'utente
- Validazione dimensioni: nome ≤ 30 char, titolo ≤ 120, messaggio ≤ 2000, categoria tra 4 valide
- **Update** è permesso SOLO sul campo `likedBy`, e solo per aggiungere/rimuovere il proprio UID (niente brogli sui like)
- **Delete** solo se sei l'autore del post

---

## 3. Incollare le Security Rules di Storage

1. Menu laterale → **Build → Storage**
2. Se è la prima volta: click **"Get started"** → accetta impostazioni di default, region suggerita `europe-west3`
3. Tab **Rules**
4. Cancella tutto il contenuto attuale
5. Incolla il contenuto di `storage.rules`
6. Click **Publish**

Cosa impongono:
- Lettura immagini: **pubblica** (così tutti vedono le foto del forum)
- Scrittura: solo l'utente autenticato nella propria cartella `posts/{uid}/`
- Max 5 MB per file, solo immagini (`image/*`)

---

## 4. (Opzionale ma consigliato) Aggiungere il dominio Netlify agli "authorized domains"

Di default Firebase Auth accetta `localhost` e `myfirstjapantrip.firebaseapp.com`.
Appena deployi su Netlify aggiungi il dominio:

1. **Build → Authentication → Settings → Authorized domains**
2. **Add domain** → scrivi il dominio Netlify (es. `gabrielebottai.netlify.app` o il tuo custom domain)

Se salti questo passo, l'anonymous sign-in fallirà dal sito deployato.

---

## Testare localmente prima del deploy

Il forum usa ES modules (`import` / `export`), quindi **non funziona con `file://`**
(il browser blocca i moduli da filesystem per sicurezza CORS). Servi via HTTP:

```bash
cd "/Users/mac/Desktop/Giappone 2026/sito_web"
python3 -m http.server 8000
```

Poi apri **http://localhost:8000/forum.html**.

Se vedi il dot verde "Community online" e scrivi un post che compare subito (e tornando a
`http://localhost:8000` in un'altra browser/incognito lo vedi anche lì), è tutto OK.

---

## Deploy su Netlify (2 minuti)

### Metodo drag-and-drop (più veloce)

1. Vai su [app.netlify.com/drop](https://app.netlify.com/drop)
2. Login / signup col tuo Google (o email)
3. Trascina **solo il contenuto della cartella `sito_web/`**.
   **Escludi** (non ti servono online):
   - `node_modules/`
   - `package.json`, `package-lock.json`
   - I file `*.rules` e `.md` (hanno già fatto il loro lavoro, non rompono nulla ma non servono al sito)
4. In 20-30 secondi hai un URL `random-name.netlify.app`
5. **Importante**: aggiungi quel dominio agli Authorized domains di Firebase (passo 4 sopra)

### Metodo Git (meglio per aggiornamenti)

1. `cd "sito_web"` → `git init` → `git add . && git commit -m "initial"`
2. Crea repo GitHub (anche privato), push del codice
3. Su Netlify → **Add new site → Import from Git** → autorizzi GitHub → scegli il repo
4. Build settings: **lascia tutto vuoto** (non c'è build step, è già pronto)
5. Deploy. Ogni push aggiorna il sito.

### Custom domain (opzionale)

Netlify → Site settings → Domain management → Add custom domain.
Se ne hai uno, aggiungi anche quello agli Authorized domains Firebase.

---

## Costi

Firebase **free tier** copre:
- **Firestore**: 50k letture/giorno, 20k scritture/giorno, 1 GB storage
- **Storage**: 5 GB, 1 GB download/giorno
- **Auth**: 50k MAU (Monthly Active Users)

Per una community di viaggio piccola-media sei ampiamente dentro il free. Se per caso esplodi
(caso bello), Firebase ti notifica e puoi attivare il piano Blaze (pay-as-you-go) — quasi sempre
restano pochi centesimi al mese.

---

## Come moderare

Qualcuno posta spam o contenuti inappropriati. Hai 2 strade:

**Via Firebase Console (manuale, semplice)**
1. Firestore Database → collection `posts`
2. Trova il documento del post offensivo (vedi titolo/body)
3. Click → menu "…" → **Delete document**
4. Se c'è un'immagine: Storage → cartella `posts/{uid}/` → elimina il file

**Bloccare un utente ricorrente**
In Firestore crea una collection `banned_uids` con documenti che hanno come ID gli UID da bannare.
Poi aggiungi una rule:

```
allow create: if ... && !exists(/databases/$(database)/documents/banned_uids/$(request.auth.uid));
```

Lo scrivo io se serve — dimmi se/quando.

---

## Troubleshooting rapido

**"Community online" non diventa verde / resta su "Connessione…"**
→ Anonymous Auth non abilitato (step 1). O dominio non negli Authorized domains (step 4).

**Errore rosso "Connection failed"**
→ Controlla la console del browser (F12). Di solito è Firestore Rules che rifiutano:
errori come `Missing or insufficient permissions` significano che le rules non sono state pubblicate
o hanno un errore di sintassi.

**Le immagini non si caricano**
→ Storage Rules non pubblicate, o file > 5 MB. La console browser mostra `storage/unauthorized`.

**I post non sincronizzano in tempo reale tra dispositivi**
→ Controlla che `onSnapshot` si sottoscriva: guarda nella Network tab del browser,
dovrebbe esserci una WebSocket aperta su `firestore.googleapis.com`.

Per qualsiasi problema prendi uno screenshot della console errors (F12 → Console) e mandamelo.
