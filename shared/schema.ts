import {
  pgTable, serial, text, integer, boolean, timestamp, customType, index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { z } from "zod";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

const stamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  ...stamps,
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  note: text("note").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  visible: boolean("visible").notNull().default(true),
  ...stamps,
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    categoryId: integer("category_id").notNull().references(() => categories.id),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    priceCents: integer("price_cents"),
    available: boolean("available").notNull().default(true),
    visible: boolean("visible").notNull().default(true),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    sortOrder: integer("sort_order").notNull().default(0),
    hasImage: boolean("has_image").notNull().default(false),
    imageVersion: integer("image_version").notNull().default(0),
    ...stamps,
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [index("products_category_idx").on(t.categoryId, t.sortOrder)],
);

export const productImages = pgTable("product_images", {
  productId: integer("product_id")
    .primaryKey()
    .references(() => products.id, { onDelete: "cascade" }),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
  thumb: bytea("thumb").notNull(),
  ...stamps,
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- Tipi e validazioni condivise ---------- */

export const TAGS = {
  senza_lattosio: "Senza lattosio",
  vegano: "Vegano",
  senza_glutine: "Senza glutine",
  novita: "Novità",
  specialita: "Specialità",
  alcolico: "Alcolico",
} as const;
export type TagKey = keyof typeof TAGS;
export const tagKeys = Object.keys(TAGS) as [TagKey, ...TagKey[]];

export const productInput = z.object({
  name: z.string().trim().min(1, "Inserisci il nome del prodotto").max(120),
  description: z.string().trim().max(400).default(""),
  priceCents: z.number().int().min(0).max(1_000_000).nullable(),
  categoryId: z.number().int().positive(),
  available: z.boolean().default(true),
  visible: z.boolean().default(true),
  tags: z.array(z.enum(tagKeys)).max(6).default([]),
});
export const productPatch = productInput.partial();

export const categoryInput = z.object({
  name: z.string().trim().min(1, "Inserisci il nome della categoria").max(80),
  note: z.string().trim().max(200).default(""),
  visible: z.boolean().default(true),
});
export const categoryPatch = categoryInput.partial();

export const SETTING_KEYS = [
  "name", "tagline", "address", "phone", "whatsapp", "instagram", "hours", "closed", "info", "notice",
] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];
export type SettingsMap = Record<SettingKey, string>;

export const DEFAULT_SETTINGS: SettingsMap = {
  name: "Centro Storico",
  tagline: "Il gusto delle piccole cose",
  address: "Via Santa Maria 47, Quarto (NA)",
  phone: "",
  whatsapp: "",
  instagram: "",
  hours: "",
  closed: "",
  info: "",
  notice: "",
};

export const settingsInput = z.object({
  name: z.string().trim().min(1, "Inserisci il nome del locale").max(80),
  tagline: z.string().trim().max(100),
  address: z.string().trim().max(160),
  phone: z.string().trim().max(30),
  whatsapp: z.string().trim().max(30),
  instagram: z.string().trim().max(100),
  hours: z.string().trim().max(400),
  closed: z.string().trim().max(300),
  info: z.string().trim().max(600),
  notice: z.string().trim().max(240),
});

/* ---------- Tipi delle risposte API ---------- */

export type PublicProduct = {
  id: number;
  name: string;
  description: string;
  priceCents: number | null;
  available: boolean;
  tags: TagKey[];
  imageUrl: string | null;
  thumbUrl: string | null;
};
export type PublicCategory = { id: number; name: string; note: string; products: PublicProduct[] };
export type PublicMenu = { settings: SettingsMap; categories: PublicCategory[] };

export type AdminProduct = {
  id: number;
  name: string;
  description: string;
  priceCents: number | null;
  categoryId: number;
  categoryName: string;
  available: boolean;
  visible: boolean;
  tags: TagKey[];
  hasImage: boolean;
  imageVersion: number;
};
export type AdminCategory = {
  id: number;
  name: string;
  note: string;
  visible: boolean;
  productCount: number;
};
