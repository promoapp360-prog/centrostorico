# Centro Storico – Menu QR con pannello admin

Menu digitale per il **Bar Centro Storico** (Via Santa Maria 47, Quarto – NA).
I clienti aprono il menu dal QR; il titolare gestisce prodotti, prezzi, foto e disponibilità da telefono.

## Cosa c'è

- **Menu pubblico** (`/`): categorie in alto, prodotti con foto, prezzi in formato `€ 1,20`, badge *Esaurito* ed etichette (senza lattosio, vegano…).
- **Pannello admin** (`/admin`):
  - Prodotti: aggiungi, modifica, elimina, foto dal telefono, interruttore *Disponibile* (esaurito in 1 tocco), *Visibile nel menu*, riordino.
  - Categorie: crea, rinomina, riordina, nascondi.
  - QR: link, download PNG/SVG, cartoncino A5 pronto da stampare (o salvare in PDF).
  - Impostazioni: telefono, WhatsApp, Instagram, orari, avviso in evidenza, cambio password, export CSV/Excel dei prodotti.

## Stack

Node.js 20 · Express · React + Vite + Tailwind · PostgreSQL (Drizzle ORM) · sessioni su PostgreSQL.
Le foto vengono ridimensionate nel browser (WebP 900 px + miniatura 240 px) e salvate nel database: nessun file sul disco.

## Variabili d'ambiente (Secrets)

Vedi `.env.example`.

| Nome | A cosa serve |
| --- | --- |
| `DATABASE_URL` | Connessione PostgreSQL (la fornisce l'hosting) |
| `SESSION_SECRET` | Stringa casuale lunga (min. 32 caratteri) per le sessioni |
| `ADMIN_EMAIL` | Facoltativa: nome interno dell'account (default `admin`); l'accesso al pannello è con la sola password |
| `ADMIN_PASSWORD` | Password iniziale (min. 5 caratteri); il titolare può cambiarla dal pannello |
| `PUBLIC_URL` | Indirizzo pubblico del menu usato nel QR (es. `https://menu.centrostorico.it`). Se vuoto si ricava dalla richiesta |

## Comandi

```bash
npm install
npm run db:push     # crea/aggiorna le tabelle
npm run seed        # crea l'admin e importa il listino (solo se il menu è vuoto)
npm run dev         # sviluppo, porta 5000
npm run build       # build di produzione
npm run start       # avvio produzione
npm run check       # controllo TypeScript
```

`npm run seed` si può rilanciare senza rischi: non duplica il menu e, se `ADMIN_PASSWORD` è impostata, reimposta la password dell'admin.

## Listino iniziale

Importato dai due listini cartacei (caffetteria, cappuccini e latte, caffetteria fredda, cioccolata e infusi).
**Aperitivi e Long drink** hanno i nomi ma non i prezzi (il listino drink è senza cifre): sono creati *nascosti* e appaiono nel menu quando il titolare inserisce il prezzo e attiva *Visibile nel menu*.

## Deploy

Tipo consigliato: **Autoscale** (si spegne quando nessuno apre il menu, costo minimo). Build `npm run build`, avvio `npm run start`.
Endpoint di controllo: `GET /api/health`.

Dopo il primo deploy: aprire `/admin`, accedere, andare in **QR** e stampare il cartoncino. Il QR punta sempre alla pagina principale: aggiornare il menu non richiede di ristamparlo. Se il dominio cambia, va rigenerato.

## Sicurezza

- Login con password cifrata (bcrypt), sessione `httpOnly`, limite ai tentativi errati.
- Tutte le rotte `/api/admin/*` verificano la sessione lato server.
- Eliminazioni "morbide" (`deleted_at`): lo storico non si perde.
