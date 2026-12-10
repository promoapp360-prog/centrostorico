import express, { type Express, type NextFunction, type Request, type Response } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import bcrypt from "bcryptjs";
import QRCode from "qrcode";
import { z, ZodError } from "zod";
import { and, asc, count, eq, gt, ilike, isNull, lt, max, sql } from "drizzle-orm";
import { db, pool } from "./db";
import {
  categories, products, productImages, settings, users,
  categoryInput, categoryPatch, productInput, productPatch, settingsInput,
  DEFAULT_SETTINGS, SETTING_KEYS,
  type SettingsMap, type TagKey, type PublicMenu, type PublicCategory,
} from "../shared/schema";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Handler = (req: Request, res: Response) => Promise<unknown>;
const h = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  fn(req, res).catch(next);
};

/** Indirizzo ufficiale del menu: è quello scritto nel QR, mai l'indirizzo tecnico dell'hosting. */
const DEFAULT_PUBLIC_URL = "https://centrostorico.promoapp.it";

export function publicUrl(_req?: Request) {
  return (process.env.PUBLIC_URL?.trim() || DEFAULT_PUBLIC_URL).replace(/\/+$/, "");
}

function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!req.session.userId) return next(new HttpError(401, "Accedi per continuare"));
  next();
}

const idParam = (req: Request) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "Identificativo non valido");
  return id;
};

async function getSettings(): Promise<SettingsMap> {
  const rows = await db.select().from(settings);
  const out = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    if ((SETTING_KEYS as readonly string[]).includes(r.key)) out[r.key as keyof SettingsMap] = r.value;
  }
  return out;
}

/* ---------- Immagini ---------- */

function parseDataUrl(value: unknown, maxBytes: number) {
  if (typeof value !== "string") throw new HttpError(400, "Immagine non valida");
  const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!m) throw new HttpError(400, "Formato immagine non valido");
  const buf = Buffer.from(m[2], "base64");
  if (buf.length === 0 || buf.length > maxBytes) throw new HttpError(413, "Immagine troppo pesante");
  const isWebp = buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf[0] === 0x89 && buf.subarray(1, 4).toString() === "PNG";
  if (!(isWebp || isJpeg || isPng)) throw new HttpError(400, "File immagine non valido");
  return { mime: m[1], buf };
}

/* ---------- Anti brute-force sul login ---------- */

const attempts = new Map<string, { n: number; first: number }>();
const WINDOW_MS = 15 * 60 * 1000;
function loginAllowed(ip: string) {
  const a = attempts.get(ip);
  if (!a || Date.now() - a.first > WINDOW_MS) return true;
  return a.n < 10;
}
function loginFailed(ip: string) {
  const a = attempts.get(ip);
  if (!a || Date.now() - a.first > WINDOW_MS) attempts.set(ip, { n: 1, first: Date.now() });
  else a.n++;
}

const csvCell = (v: string) => `"${v.replace(/"/g, '""')}"`;
const euro = (c: number | null) => (c == null ? "" : (c / 100).toFixed(2).replace(".", ","));

export function registerRoutes(app: Express) {
  const isProd = process.env.NODE_ENV === "production";
  if (isProd && !process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET mancante: impostala nei Secrets.");
  }

  const PgStore = connectPgSimple(session);
  app.use(
    session({
      store: new PgStore({ pool, createTableIfMissing: true }),
      name: "cs.sid",
      secret: process.env.SESSION_SECRET || "solo-sviluppo-locale-non-usare-in-produzione",
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: "auto", // dietro il proxy di hosting (HTTPS) il cookie è sempre sicuro
        maxAge: 30 * 24 * 60 * 60 * 1000,
      },
    }),
  );

  // Il corpo JSON è limitato, tranne per il caricamento foto.
  const smallJson = express.json({ limit: "100kb" });
  const bigJson = express.json({ limit: "1mb" });
  app.use("/api", (req, res, next) =>
    /^\/admin\/products\/\d+\/image$/.test(req.path) ? bigJson(req, res, next) : smallJson(req, res, next),
  );

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  /* ================= PUBBLICO ================= */

  app.get(
    "/api/menu",
    h(async (_req, res) => {
      const [cfg, cats, prods] = await Promise.all([
        getSettings(),
        db
          .select()
          .from(categories)
          .where(and(isNull(categories.deletedAt), eq(categories.visible, true)))
          .orderBy(asc(categories.sortOrder), asc(categories.id)),
        db
          .select()
          .from(products)
          .where(and(isNull(products.deletedAt), eq(products.visible, true)))
          .orderBy(asc(products.sortOrder), asc(products.id)),
      ]);
      const byCat = new Map<number, PublicCategory>();
      for (const c of cats) byCat.set(c.id, { id: c.id, name: c.name, note: c.note, products: [] });
      for (const p of prods) {
        byCat.get(p.categoryId)?.products.push({
          id: p.id,
          name: p.name,
          description: p.description,
          priceCents: p.priceCents,
          available: p.available,
          tags: p.tags as TagKey[],
          imageUrl: p.hasImage ? `/api/images/${p.id}?v=${p.imageVersion}` : null,
          thumbUrl: p.hasImage ? `/api/images/${p.id}?v=${p.imageVersion}&size=thumb` : null,
        });
      }
      const menu: PublicMenu = {
        settings: cfg,
        categories: [...byCat.values()].filter((c) => c.products.length > 0),
      };
      res.set("Cache-Control", "public, max-age=15, stale-while-revalidate=60");
      res.json(menu);
    }),
  );

  app.get(
    "/api/images/:id",
    h(async (req, res) => {
      const id = idParam(req);
      const [row] = await db
        .select({ mime: productImages.mime, data: productImages.data, thumb: productImages.thumb })
        .from(productImages)
        .where(eq(productImages.productId, id));
      if (!row) throw new HttpError(404, "Immagine non trovata");
      res.set("Cache-Control", "public, max-age=31536000, immutable");
      res.type(row.mime).send(req.query.size === "thumb" ? row.thumb : row.data);
    }),
  );

  /* ================= AUTENTICAZIONE ================= */

  app.post(
    "/api/auth/login",
    h(async (req, res) => {
      const ip = req.ip || "n/d";
      if (!loginAllowed(ip)) throw new HttpError(429, "Troppi tentativi. Riprova tra qualche minuto.");
      const body = z.object({ password: z.string().min(1).max(100) }).safeParse(req.body);
      if (!body.success) throw new HttpError(400, "Inserisci la password");
      // Accesso con sola password: esiste un unico account amministratore.
      const admins = await db.select().from(users);
      let user: (typeof admins)[number] | undefined;
      for (const u of admins) {
        if (await bcrypt.compare(body.data.password, u.passwordHash)) {
          user = u;
          break;
        }
      }
      if (!user) {
        loginFailed(ip);
        throw new HttpError(401, "Password non corretta");
      }
      attempts.delete(ip);
      await new Promise<void>((resolve, reject) =>
        req.session.regenerate((err) => (err ? reject(err) : resolve())),
      );
      req.session.userId = user.id;
      res.json({ email: user.email, publicUrl: publicUrl(req) });
    }),
  );

  app.post("/api/auth/logout", (req, res, next) => {
    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie("cs.sid");
      res.json({ ok: true });
    });
  });

  app.get(
    "/api/auth/me",
    requireAuth,
    h(async (req, res) => {
      const [user] = await db.select({ email: users.email }).from(users).where(eq(users.id, req.session.userId!));
      if (!user) throw new HttpError(401, "Accedi per continuare");
      res.json({ email: user.email, publicUrl: publicUrl(req) });
    }),
  );

  app.post(
    "/api/admin/password",
    requireAuth,
    h(async (req, res) => {
      const body = z
        .object({ current: z.string().min(1), next: z.string().min(5, "La nuova password deve avere almeno 5 caratteri").max(100) })
        .parse(req.body);
      const [user] = await db.select().from(users).where(eq(users.id, req.session.userId!));
      if (!user || !(await bcrypt.compare(body.current, user.passwordHash)))
        throw new HttpError(400, "La password attuale non è corretta");
      await db
        .update(users)
        .set({ passwordHash: await bcrypt.hash(body.next, 10), updatedAt: new Date() })
        .where(eq(users.id, user.id));
      res.json({ ok: true });
    }),
  );

  /* ================= ADMIN: CATEGORIE ================= */

  app.get(
    "/api/admin/categories",
    requireAuth,
    h(async (_req, res) => {
      const rows = await db
        .select({
          id: categories.id,
          name: categories.name,
          note: categories.note,
          visible: categories.visible,
          productCount: sql<number>`(select count(*)::int from "products" "p" where "p"."category_id" = "categories"."id" and "p"."deleted_at" is null)`,
        })
        .from(categories)
        .where(isNull(categories.deletedAt))
        .orderBy(asc(categories.sortOrder), asc(categories.id));
      res.json(rows);
    }),
  );

  app.post(
    "/api/admin/categories",
    requireAuth,
    h(async (req, res) => {
      const data = categoryInput.parse(req.body);
      const [m] = await db.select({ v: max(categories.sortOrder) }).from(categories).where(isNull(categories.deletedAt));
      const [row] = await db
        .insert(categories)
        .values({ ...data, sortOrder: (m?.v ?? 0) + 10 })
        .returning();
      res.status(201).json(row);
    }),
  );

  app.patch(
    "/api/admin/categories/:id",
    requireAuth,
    h(async (req, res) => {
      const id = idParam(req);
      const data = categoryPatch.parse(req.body);
      const [row] = await db
        .update(categories)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(categories.id, id), isNull(categories.deletedAt)))
        .returning();
      if (!row) throw new HttpError(404, "Categoria non trovata");
      res.json(row);
    }),
  );

  app.delete(
    "/api/admin/categories/:id",
    requireAuth,
    h(async (req, res) => {
      const id = idParam(req);
      const now = new Date();
      await db.transaction(async (tx) => {
        await tx.update(products).set({ deletedAt: now, updatedAt: now }).where(and(eq(products.categoryId, id), isNull(products.deletedAt)));
        await tx.update(categories).set({ deletedAt: now, updatedAt: now }).where(and(eq(categories.id, id), isNull(categories.deletedAt)));
      });
      res.json({ ok: true });
    }),
  );

  app.post(
    "/api/admin/categories/:id/move",
    requireAuth,
    h(async (req, res) => {
      const id = idParam(req);
      const { dir } = z.object({ dir: z.enum(["up", "down"]) }).parse(req.body);
      const [cur] = await db.select().from(categories).where(and(eq(categories.id, id), isNull(categories.deletedAt)));
      if (!cur) throw new HttpError(404, "Categoria non trovata");
      const up = dir === "up";
      const [nb] = await db
        .select()
        .from(categories)
        .where(and(isNull(categories.deletedAt), up ? lt(categories.sortOrder, cur.sortOrder) : gt(categories.sortOrder, cur.sortOrder)))
        .orderBy(up ? sql`${categories.sortOrder} desc` : asc(categories.sortOrder))
        .limit(1);
      if (nb) {
        await db.transaction(async (tx) => {
          await tx.update(categories).set({ sortOrder: nb.sortOrder }).where(eq(categories.id, cur.id));
          await tx.update(categories).set({ sortOrder: cur.sortOrder }).where(eq(categories.id, nb.id));
        });
      }
      res.json({ ok: true });
    }),
  );

  /* ================= ADMIN: PRODOTTI ================= */

  const productCols = {
    id: products.id,
    name: products.name,
    description: products.description,
    priceCents: products.priceCents,
    categoryId: products.categoryId,
    categoryName: categories.name,
    available: products.available,
    visible: products.visible,
    tags: products.tags,
    hasImage: products.hasImage,
    imageVersion: products.imageVersion,
  };

  async function oneProduct(id: number) {
    const [row] = await db
      .select(productCols)
      .from(products)
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(and(eq(products.id, id), isNull(products.deletedAt)));
    if (!row) throw new HttpError(404, "Prodotto non trovato");
    return row;
  }

  async function assertCategory(id: number) {
    const [c] = await db.select({ id: categories.id }).from(categories).where(and(eq(categories.id, id), isNull(categories.deletedAt)));
    if (!c) throw new HttpError(400, "Categoria non valida");
  }

  app.get(
    "/api/admin/products",
    requireAuth,
    h(async (req, res) => {
      const q = z
        .object({
          q: z.string().trim().max(80).optional(),
          categoryId: z.coerce.number().int().positive().optional(),
          limit: z.coerce.number().int().min(1).max(100).default(60),
          offset: z.coerce.number().int().min(0).default(0),
        })
        .parse(req.query);
      const conds = [isNull(products.deletedAt), isNull(categories.deletedAt)];
      if (q.categoryId) conds.push(eq(products.categoryId, q.categoryId));
      if (q.q) conds.push(ilike(products.name, `%${q.q.replace(/[\\%_]/g, "\\$&")}%`));
      const where = and(...conds);
      const [[tot], items] = await Promise.all([
        db.select({ total: count() }).from(products).innerJoin(categories, eq(categories.id, products.categoryId)).where(where),
        db
          .select(productCols)
          .from(products)
          .innerJoin(categories, eq(categories.id, products.categoryId))
          .where(where)
          .orderBy(asc(categories.sortOrder), asc(products.sortOrder), asc(products.id))
          .limit(q.limit)
          .offset(q.offset),
      ]);
      res.json({ items, total: tot.total });
    }),
  );

  app.post(
    "/api/admin/products",
    requireAuth,
    h(async (req, res) => {
      const data = productInput.parse(req.body);
      await assertCategory(data.categoryId);
      const [m] = await db
        .select({ v: max(products.sortOrder) })
        .from(products)
        .where(and(eq(products.categoryId, data.categoryId), isNull(products.deletedAt)));
      const [row] = await db
        .insert(products)
        .values({ ...data, sortOrder: (m?.v ?? 0) + 10 })
        .returning({ id: products.id });
      res.status(201).json(await oneProduct(row.id));
    }),
  );

  app.patch(
    "/api/admin/products/:id",
    requireAuth,
    h(async (req, res) => {
      const id = idParam(req);
      const data = productPatch.parse(req.body);
      if (data.categoryId) await assertCategory(data.categoryId);
      const extra: { sortOrder?: number } = {};
      if (data.categoryId) {
        const cur = await oneProduct(id);
        if (cur.categoryId !== data.categoryId) {
          const [m] = await db
            .select({ v: max(products.sortOrder) })
            .from(products)
            .where(and(eq(products.categoryId, data.categoryId), isNull(products.deletedAt)));
          extra.sortOrder = (m?.v ?? 0) + 10;
        }
      }
      const upd = await db
        .update(products)
        .set({ ...data, ...extra, updatedAt: new Date() })
        .where(and(eq(products.id, id), isNull(products.deletedAt)))
        .returning({ id: products.id });
      if (!upd.length) throw new HttpError(404, "Prodotto non trovato");
      res.json(await oneProduct(id));
    }),
  );

  app.delete(
    "/api/admin/products/:id",
    requireAuth,
    h(async (req, res) => {
      const id = idParam(req);
      await db.update(products).set({ deletedAt: new Date(), updatedAt: new Date() }).where(and(eq(products.id, id), isNull(products.deletedAt)));
      res.json({ ok: true });
    }),
  );

  app.post(
    "/api/admin/products/:id/move",
    requireAuth,
    h(async (req, res) => {
      const id = idParam(req);
      const { dir } = z.object({ dir: z.enum(["up", "down"]) }).parse(req.body);
      const [cur] = await db.select().from(products).where(and(eq(products.id, id), isNull(products.deletedAt)));
      if (!cur) throw new HttpError(404, "Prodotto non trovato");
      const up = dir === "up";
      const [nb] = await db
        .select()
        .from(products)
        .where(
          and(
            isNull(products.deletedAt),
            eq(products.categoryId, cur.categoryId),
            up ? lt(products.sortOrder, cur.sortOrder) : gt(products.sortOrder, cur.sortOrder),
          ),
        )
        .orderBy(up ? sql`${products.sortOrder} desc` : asc(products.sortOrder))
        .limit(1);
      if (nb) {
        await db.transaction(async (tx) => {
          await tx.update(products).set({ sortOrder: nb.sortOrder }).where(eq(products.id, cur.id));
          await tx.update(products).set({ sortOrder: cur.sortOrder }).where(eq(products.id, nb.id));
        });
      }
      res.json({ ok: true });
    }),
  );

  app.put(
    "/api/admin/products/:id/image",
    requireAuth,
    h(async (req, res) => {
      const id = idParam(req);
      await oneProduct(id);
      const full = parseDataUrl(req.body?.full, 450 * 1024);
      const thumb = parseDataUrl(req.body?.thumb, 80 * 1024);
      await db.transaction(async (tx) => {
        await tx
          .insert(productImages)
          .values({ productId: id, mime: full.mime, data: full.buf, thumb: thumb.buf })
          .onConflictDoUpdate({
            target: productImages.productId,
            set: { mime: full.mime, data: full.buf, thumb: thumb.buf, updatedAt: new Date() },
          });
        await tx
          .update(products)
          .set({ hasImage: true, imageVersion: sql`${products.imageVersion} + 1`, updatedAt: new Date() })
          .where(eq(products.id, id));
      });
      res.json(await oneProduct(id));
    }),
  );

  app.delete(
    "/api/admin/products/:id/image",
    requireAuth,
    h(async (req, res) => {
      const id = idParam(req);
      await db.transaction(async (tx) => {
        await tx.delete(productImages).where(eq(productImages.productId, id));
        await tx
          .update(products)
          .set({ hasImage: false, imageVersion: sql`${products.imageVersion} + 1`, updatedAt: new Date() })
          .where(eq(products.id, id));
      });
      res.json(await oneProduct(id));
    }),
  );

  /* ================= ADMIN: IMPOSTAZIONI, QR, EXPORT ================= */

  app.get(
    "/api/admin/settings",
    requireAuth,
    h(async (_req, res) => {
      res.json(await getSettings());
    }),
  );

  app.put(
    "/api/admin/settings",
    requireAuth,
    h(async (req, res) => {
      const data = settingsInput.parse(req.body);
      await db.transaction(async (tx) => {
        for (const key of SETTING_KEYS) {
          await tx
            .insert(settings)
            .values({ key, value: data[key] })
            .onConflictDoUpdate({ target: settings.key, set: { value: data[key], updatedAt: new Date() } });
        }
      });
      res.json(await getSettings());
    }),
  );

  app.get(
    "/api/admin/qr",
    requireAuth,
    h(async (req, res) => {
      const url = publicUrl(req) + "/";
      const download = req.query.download === "1";
      if (req.query.format === "svg") {
        const svg = await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#3b1f0e", light: "#ffffff" } });
        if (download) res.set("Content-Disposition", 'attachment; filename="qr-menu-centro-storico.svg"');
        return res.type("image/svg+xml").send(svg);
      }
      const png = await QRCode.toBuffer(url, { width: 1200, margin: 2, errorCorrectionLevel: "M", color: { dark: "#3b1f0e", light: "#ffffff" } });
      if (download) res.set("Content-Disposition", 'attachment; filename="qr-menu-centro-storico.png"');
      res.type("image/png").send(png);
    }),
  );

  app.get(
    "/api/admin/export.csv",
    requireAuth,
    h(async (_req, res) => {
      const rows = await db
        .select(productCols)
        .from(products)
        .innerJoin(categories, eq(categories.id, products.categoryId))
        .where(and(isNull(products.deletedAt), isNull(categories.deletedAt)))
        .orderBy(asc(categories.sortOrder), asc(products.sortOrder), asc(products.id));
      const lines = [["Categoria", "Prodotto", "Descrizione", "Prezzo (€)", "Disponibile", "Visibile nel menu"].map(csvCell).join(";")];
      for (const r of rows) {
        lines.push(
          [r.categoryName, r.name, r.description, euro(r.priceCents), r.available ? "Sì" : "Esaurito", r.visible ? "Sì" : "No"]
            .map(csvCell)
            .join(";"),
        );
      }
      res.set("Content-Disposition", 'attachment; filename="prodotti-centro-storico.csv"');
      res.type("text/csv; charset=utf-8").send("﻿" + lines.join("\r\n"));
    }),
  );

  app.use("/api", (_req, _res, next) => next(new HttpError(404, "Risorsa non trovata")));
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err instanceof ZodError) {
    return res.status(400).json({ error: err.issues[0]?.message || "Dati non validi" });
  }
  const anyErr = err as { type?: string; status?: number };
  if (anyErr?.type === "entity.too.large") return res.status(413).json({ error: "Contenuto troppo grande" });
  if (anyErr?.type === "entity.parse.failed") return res.status(400).json({ error: "Richiesta non valida" });
  console.error(err);
  res.status(500).json({ error: "Qualcosa è andato storto. Riprova tra poco." });
}
