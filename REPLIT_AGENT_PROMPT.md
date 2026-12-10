Importa questo repository così com'è. **Non riscrivere, non rifattorizzare e non cambiare il codice o lo stile**: l'app è già completa e funzionante. Esegui solo questi passaggi:

1. Installa le dipendenze: `npm install`.
2. Attiva il database PostgreSQL di Replit (variabile `DATABASE_URL`).
3. Chiedimi di impostare questi Secrets e aspetta che li inserisca io: `SESSION_SECRET` (stringa casuale di almeno 32 caratteri) e `ADMIN_PASSWORD` (almeno 5 caratteri; l'accesso all'area di gestione è solo con password, non serve nessuna email). Facoltativo: `PUBLIC_URL` (se vuoto vale `https://centrostorico.promoapp.it`).
4. Esegui `npm run db:push` e poi `npm run seed`.
5. Avvia con `npm run dev` e verifica che `/api/health` risponda `{"ok":true}`.
6. Per la pubblicazione usa **Autoscale**: build `npm run build`, run `npm run start`.

Non aggiungere funzioni, non modificare lo schema in `shared/schema.ts` e non toccare il file `.replit`.
