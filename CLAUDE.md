# Centro Storico – Menu QR (cliente PromoApp)

Menu digitale QR + pannello admin per Bar Centro Storico, Via Santa Maria 47, Quarto (NA).

## Stack e struttura
- Node 20 + TypeScript, Express 5, React + Vite + Tailwind 3, Drizzle ORM su PostgreSQL (`DATABASE_URL`).
- `client/` frontend (public: `src/pages/Menu.tsx`; admin: `src/admin/*`), `server/` API (`routes.ts`), `shared/schema.ts` (tabelle + zod + tipi), `scripts/seed.ts` + `scripts/menu-data.ts` (listino iniziale).
- Porta `process.env.PORT || 5000` su `0.0.0.0`. Una sola porta: Vite gira come middleware in sviluppo.
- Foto nel DB (`product_images`, bytea): il browser le ridimensiona (WebP 900px + thumb 240px).

## Comandi
`npm run dev` · `npm run build` · `npm run start` · `npm run check` · `npm run db:push` · `npm run seed`

## Regole del cliente
- Interfaccia 100% italiana; prezzi `€ 1,20`; fuso `Europe/Rome`.
- Palette (presa dal locale): marmo #F4F2EC, grafite #2E2824, menta #8CA995 (parete), rovere #906750 / #6E4A36, rosa antico #B98F7E (sgabelli), rame #A15D3E (pendenti, prezzi e pulsante), verde foresta #2C3A30 (piè di pagina), ambra #EBC08A (luce LED). Font: Cormorant Garamond, Karla, Great Vibes.
- Mai emoji come icone: solo `lucide-react`/SVG.
- Footer pubblico: "Realizzato da PromoApp" → promoapp.it.
- Nei materiali per il cliente non compare il nome del titolare di PromoApp.
- I prodotti senza prezzo (drink) sono creati nascosti dal seed.

## Variabili `.env`
`DATABASE_URL`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `PUBLIC_URL` (vedi `.env.example`).

## Prima del push
`npm run check` e `npm run build` senza errori; nessun segreto nel codice; verifica a 375px.
