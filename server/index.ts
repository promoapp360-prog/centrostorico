import "dotenv/config";
import express, { type Request } from "express";
import compression from "compression";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { registerRoutes, errorHandler, publicUrl } from "./routes";

const here = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === "production";
const root = isProd ? path.resolve(here, "..") : path.resolve(here, "..");

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(compression());
app.use((_req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "SAMEORIGIN",
  });
  next();
});

registerRoutes(app);

const applyTemplate = (html: string, req: Request) => html.replaceAll("%PUBLIC_URL%", publicUrl(req));
const server = http.createServer(app);

async function start() {
  if (isProd) {
    const dist = path.join(root, "dist", "public");
    const indexHtml = fs.readFileSync(path.join(dist, "index.html"), "utf8");
    app.use("/assets", express.static(path.join(dist, "assets"), { maxAge: "1y", immutable: true }));
    app.use(express.static(dist, { index: false, maxAge: "1d" }));
    app.get("/robots.txt", (req, res) => {
      res.type("text/plain").send(`User-agent: *\nDisallow: /admin\nSitemap: ${publicUrl(req)}/sitemap.xml\n`);
    });
    app.get("/sitemap.xml", (req, res) => {
      res.type("application/xml").send(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${publicUrl(req)}/</loc></url></urlset>`,
      );
    });
    app.get("/{*splat}", (req, res) => {
      res.set("Cache-Control", "no-cache").type("html").send(applyTemplate(indexHtml, req));
    });
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({
      configFile: path.join(root, "vite.config.ts"),
      server: { middlewareMode: true, hmr: { server }, allowedHosts: true },
      appType: "custom",
    });
    app.use(vite.middlewares);
    app.get("/{*splat}", async (req, res, next) => {
      try {
        const tpl = fs.readFileSync(path.join(root, "client", "index.html"), "utf8");
        const html = await vite.transformIndexHtml(req.originalUrl, applyTemplate(tpl, req));
        res.type("html").send(html);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  }

  app.use(errorHandler);
  const port = Number(process.env.PORT) || 5000;
  server.listen(port, "0.0.0.0", () => {
    console.log(`Menu Centro Storico in ascolto sulla porta ${port}`);
  });
}

start().catch((e) => {
  console.error(e);
  process.exit(1);
});
