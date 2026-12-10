import "dotenv/config";
import bcrypt from "bcryptjs";
import { count, eq } from "drizzle-orm";
import { db, pool } from "../server/db";
import { categories, products, settings, users, DEFAULT_SETTINGS, SETTING_KEYS } from "../shared/schema";
import { MENU } from "./menu-data";

async function main() {
  // 1) Impostazioni di base (solo se mancanti)
  for (const key of SETTING_KEYS) {
    await db.insert(settings).values({ key, value: DEFAULT_SETTINGS[key] }).onConflictDoNothing();
  }

  // 2) Account admin (creato o aggiornato con i Secrets)
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.warn("ADMIN_EMAIL / ADMIN_PASSWORD non impostate: account admin non creato.");
  } else {
    if (password.length < 8) throw new Error("ADMIN_PASSWORD deve avere almeno 8 caratteri.");
    const passwordHash = await bcrypt.hash(password, 10);
    const [existing] = await db.select().from(users).where(eq(users.email, email));
    if (existing) {
      await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, existing.id));
      console.log(`Password aggiornata per ${email}`);
    } else {
      await db.insert(users).values({ email, passwordHash });
      console.log(`Account admin creato: ${email}`);
    }
  }

  // 3) Menu iniziale (solo se non esistono categorie)
  const [{ n }] = await db.select({ n: count() }).from(categories);
  if (n > 0) {
    console.log("Il menu contiene già delle categorie: importazione saltata.");
  } else {
    let cOrder = 10;
    for (const cat of MENU) {
      const [c] = await db
        .insert(categories)
        .values({ name: cat.name, note: cat.note ?? "", visible: cat.visible ?? true, sortOrder: cOrder })
        .returning();
      cOrder += 10;
      let pOrder = 10;
      for (const it of cat.items) {
        await db.insert(products).values({
          categoryId: c.id,
          name: it.name,
          description: it.description ?? "",
          priceCents: it.price,
          tags: it.tags ?? [],
          // senza prezzo = nascosto, finché il titolare non lo compila
          visible: it.price !== null,
          sortOrder: pOrder,
        });
        pOrder += 10;
      }
    }
    console.log(`Menu importato: ${MENU.length} categorie.`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
