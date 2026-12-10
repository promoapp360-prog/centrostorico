import type { TagKey } from "../shared/schema";

type Item = { name: string; price: number | null; tags?: TagKey[]; description?: string };
type Cat = { name: string; note?: string; visible?: boolean; items: Item[] };

// Prezzi in centesimi, trascritti dal listino cartaceo. I drink non hanno ancora
// il prezzo: vengono creati nascosti e il titolare li pubblica dopo averli compilati.
export const MENU: Cat[] = [
  {
    name: "Caffetteria classica",
    items: [
      { name: "Caffè espresso (normale, ristretto, lungo)", price: 120 },
      { name: "Caffè macchiato (caldo o freddo)", price: 120 },
      { name: "Caffè doppio", price: 220 },
      { name: "Caffè decaffeinato", price: 150 },
      { name: "Caffè decaffeinato macchiato", price: 150 },
      { name: "Caffè d'orzo (tazza piccola)", price: 150 },
      { name: "Caffè d'orzo (tazza grande)", price: 180 },
      { name: "Caffè al ginseng (tazza piccola)", price: 160 },
      { name: "Caffè al ginseng (tazza grande)", price: 200 },
      { name: "Caffè americano", price: 200 },
      { name: "Caffè corretto (con liquore/distillato)", price: 200, tags: ["alcolico"] },
      { name: "Caffè marocchino", price: 160 },
      { name: "Caffè nocciola", price: 200 },
      { name: "Caffè brasiliano (al Baileys)", price: 250, tags: ["alcolico"] },
    ],
  },
  {
    name: "Cappuccini e latte",
    items: [
      { name: "Cappuccino classico", price: 250 },
      { name: "Cappuccino decaffeinato", price: 300 },
      { name: "Cappuccino d'orzo", price: 250 },
      { name: "Cappuccino al ginseng", price: 280 },
      { name: "Cappuccino senza lattosio / soia / avena / mandorla", price: 250, tags: ["senza_lattosio"] },
      { name: "Latte macchiato", price: 300 },
      { name: "Latte macchiato senza lattosio / vegetale", price: 250, tags: ["senza_lattosio"] },
      { name: "Latte bianco (caldo o freddo)", price: 200 },
    ],
  },
  {
    name: "Caffetteria fredda",
    items: [
      { name: "Caffè freddo / in ghiaccio", price: 200 },
      { name: "Caffè schiuma fredda", price: 200 },
      { name: "Caffè leccese", price: 220 },
      { name: "Caffè shakerato", price: 220 },
      { name: "Caffè shakerato corretto", price: 180, tags: ["alcolico"] },
      { name: "Crema caffè (grande)", price: 200 },
    ],
  },
  {
    name: "Cioccolata e infusi",
    items: [
      { name: "Cioccolata calda foodnes", price: 300 },
      { name: "Cioccolata calda con panna", price: 350 },
      { name: "Tè e tisane foodnes", price: 300 },
    ],
  },
  {
    name: "Aperitivi e spritz",
    items: [
      "Aperol Spritz", "Campari Spritz", "Hugo Spritz", "Limoncello Spritz (Amalfitano)", "Americano",
      "Negroni", "Negroni Sbagliato", "Analcolico Corretto", "Old Fashioned", "Dry Martini", "Manhattan",
      "Boulevardier", "Margarita", "Daiquiri", "Whiskey Sour", "Espresso Martini",
    ].map((name) => ({ name, price: null, tags: (name === "Analcolico Corretto" ? [] : ["alcolico"]) as TagKey[] })),
  },
  {
    name: "Long drink",
    note: "I classici",
    items: [
      "Gin Tonic", "Gin Lemon", "Vodka Tonic / Vodka Lemon", "Cuba Libre", "Screwdriver (Vodka Orange)",
      "Mojito", "Moscow Mule", "Tequila Sunrise",
    ].map((name) => ({ name, price: null, tags: ["alcolico"] as TagKey[] })),
  },
];

