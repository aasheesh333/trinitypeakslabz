# Trinity Peaks Peptides

Static marketing + catalogue site for **Trinity Peaks**, a Trinidad & Tobago research-peptide supplier.

**Live:** https://trinitypeakslabz.com

## Structure

```
index.html              home (hero, featured, why, story, how, FAQ, contact)
products.html           catalogue with search + category filters
product/<slug>.html     one page per compound (generated)
assets/css/styles.css   design system + all layout/responsive rules
assets/js/site.js       header, mobile menu, reveal, filtering, accordion
assets/img/products/    transparent vial photography (WebP)
data/products.json      single source of truth for the catalogue
src/*.html              page templates with {{TOKENS}}
build.mjs               generates product pages, catalogue grid, sitemap
preview.mjs             local server that mirrors Vercel cleanUrls
```

## Edit products

Change `data/products.json`, then rebuild:

```bash
node build.mjs
```

Adding an entry creates its product page, its catalogue card, and its sitemap URL. Give each new compound a matching photo at `assets/img/products/<slug>.webp` (transparent background, portrait).

## Preview locally

```bash
node preview.mjs 4321   # http://localhost:4321
```

## Deploy

The site runs on Coolify (Docker + Nginx) behind Cloudflare at **https://trinitypeakslabz.com**.

```bash
git push origin main
```

Then trigger **Redeploy** on the `trinity-peaks` application in Coolify. `Dockerfile` builds a static Nginx image and `nginx.conf` mirrors the clean URLs (`/products`, `/product/<slug>`), caching, and security headers.

## Design notes

- Palette follows the printed label artwork: near-black navy `#05080f`, emerald `#3ee08f`, lime `#b6ff5c`, cyan `#8be9ff`.
- Type: Sora (display), Inter (body), JetBrains Mono (labels/eyebrows).
- Product photography was generated with the `inferhub/grok/grok-imagine-image-quality` image model, then background-removed to transparent WebP so the vials sit directly on the UI.
- Every page carries the "research use only" disclaimer in the footer plus an announcement bar.

## Contact details in use

- Phone / WhatsApp: `+1 868 480 9988` (`wa.me/18684809988`)
- Location: Trinidad & Tobago
