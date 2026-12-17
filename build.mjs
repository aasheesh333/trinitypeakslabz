import {
  readFileSync,
  writeFileSync,
  readdirSync,
  unlinkSync,
  existsSync,
  copyFileSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = dirname(fileURLToPath(import.meta.url));
const SITE = "https://trinitypeakslabz.com";
const PHONE_DISPLAY = "+1 (868) 258-2982";
const WA_NUMBER = "18682582982";
const TODAY = new Date().toISOString().slice(0, 10);
const YEAR = String(new Date().getFullYear());

/* ---------- asset fingerprinting & stale hash cleanup ---------- */
const hashOf = (p, len = 10) =>
  createHash("sha256").update(readFileSync(p)).digest("hex").slice(0, len);

const CSS_DIR = join(root, "assets/css");
const JS_DIR = join(root, "assets/js");
const CSS_SRC = join(CSS_DIR, "styles.css");
const JS_SRC = join(JS_DIR, "site.js");

const cssHash = hashOf(CSS_SRC);
const jsHash = hashOf(JS_SRC);
const CSS_FILE = `styles.${cssHash}.css`;
const JS_FILE = `site.${jsHash}.js`;
const CSS_URL = `/assets/css/${CSS_FILE}`;
const JS_URL = `/assets/js/${JS_FILE}`;

for (const f of readdirSync(CSS_DIR)) {
  if (/^styles\.[a-f0-9]+\.css$/.test(f) && f !== CSS_FILE) {
    unlinkSync(join(CSS_DIR, f));
  }
}
for (const f of readdirSync(JS_DIR)) {
  if (/^site\.[a-f0-9]+\.js$/.test(f) && f !== JS_FILE) {
    unlinkSync(join(JS_DIR, f));
  }
}

copyFileSync(CSS_SRC, join(CSS_DIR, CSS_FILE));
copyFileSync(JS_SRC, join(JS_DIR, JS_FILE));

const imgVersion = (relPath) => {
  const full = join(root, relPath.replace(/^\//, ""));
  return existsSync(full) ? `${relPath}?v=${hashOf(full, 8)}` : relPath;
};

const fingerprint = (html) =>
  html
    .replace(/\/assets\/css\/styles(\.[a-z0-9]+)?\.css/g, CSS_URL)
    .replace(/\/assets\/js\/site(\.[a-z0-9]+)?\.js/g, JS_URL);

/* ---------- brand logo emblem (cropped full-bleed mark) ---------- */
const brandSvg = () =>
  `<img class="brand__img" src="${imgVersion("/assets/img/logo.webp")}" alt="" width="40" height="40" decoding="async">`;

const products = JSON.parse(readFileSync(join(root, "data/products.json"), "utf8"));

const accent = {
  metabolic: "#5ee62e",
  recovery: "#35bcfe",
  growth: "#58d4ff",
  cellular: "#7ef54b",
  cognitive: "#56e6c8",
  skin: "#62b5ff",
  supplies: "#9ce0ff",
};

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const jsonLdTag = (obj) =>
  `<script type="application/ld+json">\n${JSON.stringify(obj, null, 2).replace(/<\//g, "<\\/")}\n</script>`;

/* Word-boundary meta description clamped cleanly <= 155 chars (no mid-word slice) */
function metaDesc(p) {
  const sizePart = p.sizes && p.sizes.length ? ` (${p.sizes.join(", ")})` : "";
  const full = `${p.name}${sizePart} — ${p.tagline} ${p.purity}. Local supply in Trinidad & Tobago.`;
  if (full.length <= 155) return full;
  const trimmed = full.slice(0, 152).replace(/\s+\S*$/, "").replace(/[.,;:\-–—]+$/, "");
  return `${trimmed}.`;
}

function waLink(text) {
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
}

function waProduct(product, size, ttdPrice) {
  const parts = [];
  if (size) parts.push(size);
  if (ttdPrice != null && ttdPrice !== "") {
    parts.push(`TT$${ttdPrice}`);
  } else if (!size && Array.isArray(product.variants) && product.variants.length) {
    parts.push(product.variants.map((v) => `${v.size} TT$${v.ttd}`).join(" / "));
  } else if (!size && product.price?.ttd != null && product.price.ttd !== "") {
    parts.push(`TT$${product.price.ttd}`);
  }
  const suffix = parts.length ? ` (${parts.join(" — ")})` : "";
  return waLink(
    `Hi Trinity Peaks, I'd like to order ${product.name}${suffix}. Could you confirm availability and delivery?`
  );
}

function heroPreload(slug) {
  const u640 = imgVersion(`/assets/img/scenes/${slug}-scene-card.webp`);
  const u800 = imgVersion(`/assets/img/scenes/${slug}-scene-hero-800.webp`);
  const u1080 = imgVersion(`/assets/img/scenes/${slug}-scene-hero.webp`);
  return `<link rel="preload" as="image" type="image/webp" imagesrcset="${u640} 640w, ${u800} 800w, ${u1080} 1080w" imagesizes="(max-width: 760px) 92vw, 520px" fetchpriority="high">`;
}

/* Responsive 1:1 WebP images with per-file cache-busting query (?v=hash).
   Priority follows modern-web-guidance: fetchpriority="high" ONLY on the
   single LCP hero/first card; eager default (no fetchpriority) for top-row
   visible cards; loading="lazy" alone for below-the-fold cards. */
function vialImage(slug, cls = "", alt = "", mode = "lazy", variant = "card") {
  if (variant === "hero") {
    const u640 = imgVersion(`/assets/img/scenes/${slug}-scene-card.webp`);
    const u800 = imgVersion(`/assets/img/scenes/${slug}-scene-hero-800.webp`);
    const u1080 = imgVersion(`/assets/img/scenes/${slug}-scene-hero.webp`);
    return `<img class="vial-img ${cls}" src="${u800}" srcset="${u640} 640w, ${u800} 800w, ${u1080} 1080w" sizes="(max-width: 760px) 92vw, 520px" alt="${esc(alt)}" width="800" height="800" fetchpriority="high" decoding="sync">`;
  }

  const u480 = imgVersion(`/assets/img/scenes/${slug}-scene-card-480.webp`);
  const u640 = imgVersion(`/assets/img/scenes/${slug}-scene-card.webp`);
  const has480 = existsSync(join(root, `assets/img/scenes/${slug}-scene-card-480.webp`));
  const srcset = has480 ? ` srcset="${u480} 480w, ${u640} 640w"` : "";

  let attrs = 'loading="lazy" decoding="async"';
  if (mode === "lcp") attrs = 'fetchpriority="high" decoding="sync"';
  else if (mode === "eager") attrs = 'decoding="async"';

  return `<img class="vial-img ${cls}" src="${u640}"${srcset} sizes="(max-width: 760px) 92vw, (max-width: 980px) 46vw, 380px" alt="${esc(alt)}" width="640" height="640" ${attrs}>`;
}

function priceMarkup(p) {
  const variants = Array.isArray(p.variants) ? p.variants.filter((v) => v.ttd != null) : [];
  if (variants.length > 1) {
    const min = Math.min(...variants.map((v) => Number(v.ttd)));
    const max = Math.max(...variants.map((v) => Number(v.ttd)));
    return `<span class="p-card__price">
      <span class="p-card__price-cur">TTD</span>
      <span class="p-card__price-val">TT$${esc(String(min))} – $${esc(String(max))}</span>
    </span>`;
  }
  const price = p.price || {};
  if (price.ttd != null && price.ttd !== "") {
    return `<span class="p-card__price">
      <span class="p-card__price-cur">TTD</span>
      <span class="p-card__price-val">TT$${esc(String(price.ttd))}</span>
    </span>`;
  }
  if (price.usd != null && price.usd !== "") {
    return `<span class="p-card__price">
      <span class="p-card__price-cur">USD</span>
      <span class="p-card__price-val">US$${esc(String(price.usd))}</span>
    </span>`;
  }
  return `<span class="p-card__price p-card__price--request">
    <span class="p-card__price-cur">TTD</span>
    <span class="p-card__price-val">Price on request</span>
  </span>`;
}

function priceLabel(p) {
  const variants = Array.isArray(p.variants) ? p.variants.filter((v) => v.ttd != null) : [];
  if (variants.length > 1) {
    return variants.map((v) => `TT$${esc(String(v.ttd))} (${esc(v.size)})`).join(" · ");
  }
  const price = p.price || {};
  if (price.ttd != null && price.ttd !== "") return `TT$${esc(String(price.ttd))} (TTD)`;
  if (price.usd != null && price.usd !== "") return `US$${esc(String(price.usd))} (USD)`;
  return "Price on request";
}

function productCard(p, imgMode = "lazy") {
  const sizes = Array.isArray(p.sizes) ? p.sizes : [];
  const sizeLabel = sizes.join(" · ");
  const sizeBadge = sizeLabel ? `\n    <span class="p-card__size-badge">${esc(sizeLabel)}</span>` : "";
  const coaBadge = p.coa
    ? `\n    <span class="p-card__coa-badge"><span class="p-card__coa-dot" aria-hidden="true"></span>COA</span>`
    : "";
  const ariaView = sizeLabel ? `View ${p.name} ${sizeLabel}` : `View ${p.name}`;
  const altText = sizes.length
    ? `Trinity Peaks ${p.name} ${sizes[sizes.length - 1]} research vial`
    : `Trinity Peaks ${p.name} research vial`;
  return `<article class="p-card" data-category="${esc(p.categorySlug)}" data-search="${esc(
    `${p.name} ${p.category} ${p.tagline} ${sizes.join(" ")}`.toLowerCase()
  )}" style="--accent:${accent[p.categorySlug] || "#35bcfe"}">
  <a class="p-card__media" href="/product/${p.slug}" aria-label="${esc(ariaView)}">${coaBadge}${sizeBadge}
    ${vialImage(p.slug, "", altText, imgMode)}
  </a>
  <div class="p-card__body">
    <p class="p-card__cat">${esc(p.category)}</p>
    <h3 class="p-card__title"><a href="/product/${p.slug}">${esc(p.name)}</a></h3>
    <p class="p-card__desc">${esc(p.tagline)}</p>
    <div class="p-card__foot">
      ${priceMarkup(p)}
      <a class="p-card__link" href="/product/${p.slug}" aria-label="View details for ${esc(p.name)}">Details
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
      </a>
    </div>
  </div>
</article>`;
}

function handlingItems(p) {
  const items =
    p.categorySlug === "supplies"
      ? [
          "Store unopened and opened vials at controlled room temperature (15–30°C).",
          "Keep protected from direct light and heat; do not freeze.",
          "Swab the rubber stopper with 70% isopropyl alcohol before every draw.",
          "Inspect vial clarity and seal before use. Discard if cloudy or compromised.",
        ]
      : [
          "Store lyophilized vials at 2–8°C, protected from light.",
          "Reconstitute with bacteriostatic water using sterile technique.",
          "Refrigerate after reconstitution; avoid repeated freeze–thaw cycles.",
          "Inspect the vial and tamper-evident seal before use. Do not use if damaged.",
        ];
  return items.map((li) => `<li>${esc(li)}</li>`).join("\n            ");
}

function visualChips(p) {
  if (p.slug === "acetic-acid-water") {
    return "<span>Sterile · USP grade</span><span>0.6% acetic acid</span>";
  }
  if (p.categorySlug === "supplies") {
    return "<span>Sterile · USP grade</span><span>0.9% benzyl alcohol</span>";
  }
  if (p.coa && p.coaMeta?.purity) {
    return `<span>${esc(p.coaMeta.purity)} HPLC</span><span>COA Attached</span>`;
  }
  return "<span>99%+ purity</span><span>HPLC verified</span>";
}

/* Native <dialog> 21+ Research Verification Gate — complies with modern-web-guidance:
   native showModal() top-layer + inert page + closedby="none" + no role/aria-modal,
   level-1 dialog title, custom appearance:none checkbox with SVG mask checkmark,
   and overscroll-behavior: contain on dialog & ::backdrop. */
const ageGateMarkup = () => `<dialog class="age-gate" id="ageGate" closedby="none" aria-labelledby="ageGateTitle">
  <div class="age-gate__card">
    <div class="age-gate__brand">
      <span class="brand__mark" aria-hidden="true">${brandSvg("gt")}</span>
      <span class="age-gate__brand-text">
        <span class="brand__name">TRINITY <em>PEAKS</em></span>
        <span class="age-gate__sub">RESEARCH CATALOGUE</span>
      </span>
    </div>
    <div class="age-gate__rule" aria-hidden="true"></div>
    <p class="age-gate__eyebrow">21+ ACCESS</p>
    <h1 class="age-gate__title" id="ageGateTitle">Welcome to<br>Trinity Peaks.</h1>
    <p class="age-gate__copy">Products are supplied strictly for laboratory and research use. Trinity Peaks Peptides does not provide medical advice or guidance for human or veterinary use.</p>
    <form class="age-gate__form" id="ageGateForm" method="dialog">
      <label class="age-gate__check" for="ageGateCheck">
        <input class="age-gate__box" id="ageGateCheck" type="checkbox" required autofocus>
        <span>I am 21+ and I understand the Research Use Terms.</span>
      </label>
      <button class="btn btn--primary btn--block age-gate__enter" id="ageGateEnter" type="submit" value="accept" disabled>
        <span>Enter Trinity Peaks</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>
      </button>
      <p class="age-gate__msg" id="ageGateMsg" role="status" aria-live="polite">Please confirm you are 21+ and accept the Research Use Terms to continue.</p>
    </form>
    <div class="age-gate__foot">
      <a class="age-gate__terms" href="/terms">Research Use Terms</a>
      <button class="age-gate__exit" id="ageGateExit" type="button">Exit</button>
    </div>
  </div>
</dialog>`;

function coaCopy(p) {
  if (p.coa && p.coaMeta) {
    return `<p>Verified Certificate of Analysis for the current batch is attached below for quality transparency.</p><p class="coa-meta"><span>Batch ${esc(p.coaMeta.batch)}</span><span aria-hidden="true">·</span><span>${esc(p.coaMeta.purity)} HPLC</span><span aria-hidden="true">·</span><span>${esc(p.coaMeta.doc)}</span></p>`;
  }
  return `<p>Certificate of analysis and batch details are available on request for every product we supply.</p>`;
}

function coaHeroBtn(p) {
  if (!p.coa) return "";
  return `\n            <a class="btn btn--wa" href="${esc(p.coa)}" target="_blank" rel="noopener noreferrer">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M9 15l2 2 4-4"/></svg>
              View COA (PDF)
            </a>`;
}

function coaActions(p) {
  const arrow = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
  const waReq = `<a class="link-arrow" href="${waLink(`Hi Trinity Peaks, could you share the COA for ${p.name}?`)}" target="_blank" rel="noopener noreferrer">Request a COA ${arrow}</a>`;
  if (p.coa) {
    return `<div class="coa-actions"><a class="btn btn--wa btn--sm" href="${esc(p.coa)}" target="_blank" rel="noopener noreferrer">View COA Report (PDF) ${arrow}</a>${waReq}</div>`;
  }
  return waReq;
}

function applyBrand(html) {
  return html
    .replaceAll("{{BRAND_SVG}}", brandSvg("hd"))
    .replaceAll("{{BRAND_SVG_FOOTER}}", brandSvg("ft"))
    .replaceAll("{{AGE_GATE}}", ageGateMarkup())
    .replaceAll("{{PHONE}}", PHONE_DISPLAY)
    .replaceAll("{{WA_NUMBER}}", WA_NUMBER)
    .replaceAll("{{PRODUCT_COUNT}}", String(products.length))
    .replaceAll("{{YEAR}}", YEAR);
}

const masterOgUrl = `${SITE}${imgVersion("/assets/img/og-cover.jpg")}`;
const logoUrl = `${SITE}/assets/img/favicon-192.png`;

/* ---------- product detail pages ---------- */
const productTpl = readFileSync(join(root, "src/product.html"), "utf8");

for (const p of products) {
  const related = [
    ...products.filter((x) => x.categorySlug === p.categorySlug && x.slug !== p.slug),
    ...products.filter((x) => x.featured && x.slug !== p.slug && x.categorySlug !== p.categorySlug),
  ].slice(0, 3);

  const canonical = `${SITE}/product/${p.slug}`;
  const ogRel = existsSync(join(root, `assets/img/og/${p.slug}.jpg`))
    ? `/assets/img/og/${p.slug}.jpg`
    : "/assets/img/og-cover.jpg";
  const ogUrl = `${SITE}${imgVersion(ogRel)}`;
  const heroImgAbs = `${SITE}${imgVersion(`/assets/img/scenes/${p.slug}-scene-hero.webp`)}`;
  const desc = metaDesc(p);

  const variants = Array.isArray(p.variants) ? p.variants.filter((v) => v.ttd != null) : [];
  let offer;
  if (variants.length > 1) {
    const prices = variants.map((v) => Number(v.ttd));
    offer = {
      "@type": "AggregateOffer",
      url: canonical,
      priceCurrency: "TTD",
      lowPrice: String(Math.min(...prices)),
      highPrice: String(Math.max(...prices)),
      offerCount: variants.length,
      offers: variants.map((v) => ({
        "@type": "Offer",
        name: `${p.name} ${v.size}`,
        url: canonical,
        availability: "https://schema.org/InStock",
        priceCurrency: "TTD",
        price: String(v.ttd),
        seller: { "@type": "Organization", name: "Trinity Peaks Peptides" },
      })),
    };
  } else {
    offer = {
      "@type": "Offer",
      url: canonical,
      availability: "https://schema.org/InStock",
      priceCurrency: p.price?.ttd != null ? "TTD" : "USD",
      seller: { "@type": "Organization", name: "Trinity Peaks Peptides" },
    };
    if (p.price?.ttd != null && p.price.ttd !== "") {
      offer.price = String(p.price.ttd);
    } else if (p.price?.usd != null && p.price.usd !== "") {
      offer.price = String(p.price.usd);
    }
  }

  const sizes = Array.isArray(p.sizes) ? p.sizes : [];
  const hasSizes = sizes.length > 0;
  const titleName =
    sizes.length === 1
      ? `${p.name} ${sizes[0]}`
      : hasSizes
        ? `${p.name} (${sizes.join(" / ")})`
        : p.name;
  const schemaName = hasSizes ? `${p.name} ${sizes.join(" / ")}` : p.name;
  const vialAlt =
    sizes.length === 1
      ? `Trinity Peaks ${p.name} ${sizes[0]} research vial`
      : `Trinity Peaks ${p.name} research vial`;

  const sizeBlock = hasSizes
    ? `<div class="size-block">\n            <span class="label">Available sizes</span>\n            <div class="pills">${
        variants.length > 1
          ? variants.map((v) => `<span class="pill">${esc(v.size)} <em>TT$${esc(String(v.ttd))}</em></span>`).join("")
          : sizes.map((s) => `<span class="pill">${esc(s)}</span>`).join("")
      }</div>\n          </div>`
    : "";

  const chooseSizeBlock = hasSizes
    ? `<h3 class="h3 mt-40">Choose your size</h3>\n        <div class="size-wa-grid">${
        variants.length > 1
          ? variants
              .map(
                (v) =>
                  `<a class="size-wa" href="${waProduct(p, v.size, v.ttd)}" target="_blank" rel="noopener noreferrer" aria-label="Order ${esc(p.name)} ${esc(v.size)} for TT$${esc(String(v.ttd))}"><span><strong>${esc(v.size)}</strong> · TT$${esc(String(v.ttd))}</span> <span class="size-wa__cta">Order</span></a>`
              )
              .join("")
          : sizes
              .map(
                (s) =>
                  `<a class="size-wa" href="${waProduct(p, s, p.price?.ttd)}" target="_blank" rel="noopener noreferrer" aria-label="Order ${esc(p.name)} ${esc(s)}"><span><strong>${esc(s)}</strong>${p.price?.ttd != null ? ` · TT$${esc(String(p.price.ttd))}` : ""}</span> <span class="size-wa__cta">Order</span></a>`
              )
              .join("")
      }</div>`
    : "";

  const productSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Catalogue", item: `${SITE}/products` },
          { "@type": "ListItem", position: 3, name: p.category, item: `${SITE}/products?category=${p.categorySlug}` },
          { "@type": "ListItem", position: 4, name: p.name, item: canonical },
        ],
      },
      {
        "@type": "Product",
        name: schemaName,
        description: p.description,
        sku: `TP-${p.slug.toUpperCase()}`,
        category: p.category,
        image: [heroImgAbs, ogUrl],
        brand: { "@type": "Brand", name: "Trinity Peaks Peptides" },
        additionalProperty: [
          { "@type": "PropertyValue", name: "Purity", value: p.purity },
          { "@type": "PropertyValue", name: "Form", value: p.form },
          { "@type": "PropertyValue", name: "Storage", value: p.storage },
          { "@type": "PropertyValue", name: "Intended Use", value: "Laboratory research only" },
        ],
        offers: offer,
      },
    ],
  };

  const html = applyBrand(productTpl)
    .replaceAll("{{TITLE}}", esc(`${titleName} — Trinity Peaks Peptides`))
    .replaceAll("{{META_DESC}}", esc(desc))
    .replaceAll("{{HERO_PRELOAD}}", heroPreload(p.slug))
    .replaceAll("{{OG_IMAGE}}", ogUrl)
    .replaceAll("{{JSON_LD}}", jsonLdTag(productSchema))
    .replaceAll("{{NAME}}", esc(p.name))
    .replaceAll("{{CATEGORY}}", esc(p.category))
    .replaceAll("{{CATEGORY_SLUG}}", esc(p.categorySlug))
    .replaceAll("{{TAGLINE}}", esc(p.tagline))
    .replaceAll("{{DESCRIPTION}}", esc(p.description))
    .replaceAll("{{NOTES}}", esc(p.notes))
    .replaceAll("{{PRICE}}", priceLabel(p))
    .replaceAll("{{FORM}}", esc(p.form))
    .replaceAll("{{PURITY}}", esc(p.purity))
    .replaceAll("{{STORAGE}}", esc(p.storage))
    .replaceAll("{{ACCENT}}", accent[p.categorySlug] || "#35bcfe")
    .replaceAll("{{VIAL}}", vialImage(p.slug, "vial--hero", vialAlt, "lcp", "hero"))
    .replaceAll("{{VISUAL_CHIPS}}", visualChips(p))
    .replaceAll("{{HANDLING_LIST}}", handlingItems(p))
    .replaceAll("{{SIZE_BLOCK}}", sizeBlock)
    .replaceAll("{{CHOOSE_SIZE_BLOCK}}", chooseSizeBlock)
    .replaceAll("{{WA}}", variants.length > 1 ? waProduct(p, "", null) : waProduct(p, hasSizes ? sizes[0] : "", p.price?.ttd))
    .replaceAll("{{COA_HERO_BTN}}", coaHeroBtn(p))
    .replaceAll("{{COA_COPY}}", coaCopy(p))
    .replaceAll("{{COA_ACTIONS}}", coaActions(p))
    .replaceAll("{{WA_ASK}}", waLink(`Hi Trinity Peaks, I'd like to check availability and delivery for ${p.name}.`))
    .replaceAll("{{CANONICAL}}", canonical)
    .replaceAll("{{RELATED}}", related.map((r) => productCard(r, "lazy")).join(""));

  writeFileSync(join(root, "product", `${p.slug}.html`), fingerprint(html));
}

/* ---------- catalogue page ---------- */
const catalogueTpl = readFileSync(join(root, "src/products.html"), "utf8");
const catalogueCards = products
  .map((p, i) => productCard(p, i === 0 ? "lcp" : i < 3 ? "eager" : "lazy"))
  .join("\n");

const catalogueSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Catalogue", item: `${SITE}/products` },
      ],
    },
    {
      "@type": "CollectionPage",
      name: "Trinity Peaks Peptides Catalogue",
      url: `${SITE}/products`,
      description: `Browse ${products.length} HPLC-verified research peptides and reconstitution supplies in Trinidad & Tobago.`,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: products.length,
        itemListElement: products.map((p, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          url: `${SITE}/product/${p.slug}`,
          name: p.sizes && p.sizes.length ? `${p.name} ${p.sizes[p.sizes.length - 1]}` : p.name,
        })),
      },
    },
  ],
};

const catOut = applyBrand(catalogueTpl)
  .replace(
    /<!-- PRODUCTS:START -->[\s\S]*?<!-- PRODUCTS:END -->/,
    `<!-- PRODUCTS:START -->\n${catalogueCards}\n<!-- PRODUCTS:END -->`
  )
  .replaceAll("{{CANONICAL}}", `${SITE}/products`)
  .replaceAll("{{OG_IMAGE}}", masterOgUrl)
  .replaceAll("{{JSON_LD}}", jsonLdTag(catalogueSchema));

writeFileSync(join(root, "products.html"), fingerprint(catOut));

/* ---------- homepage ---------- */
const homeTpl = readFileSync(join(root, "src/index.html"), "utf8");
const featuredCards = products
  .filter((p) => p.featured)
  .map((p) => productCard(p, "lazy"))
  .join("\n");

const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "Trinity Peaks Peptides",
      url: `${SITE}/`,
    },
    {
      "@type": "Store",
      name: "Trinity Peaks Peptides",
      url: `${SITE}/`,
      image: masterOgUrl,
      logo: logoUrl,
      description: "Supplier of HPLC-verified high-purity research peptides and reconstitution supplies in Trinidad and Tobago.",
      telephone: `+${WA_NUMBER}`,
      priceRange: "TT$45–TT$900",
      address: { "@type": "PostalAddress", addressCountry: "TT" },
      areaServed: { "@type": "Country", name: "Trinidad and Tobago" },
      slogan: "Purity at its peak.",
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "How do I place an order?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Browse the catalogue with transparent TTD pricing, then message us on WhatsApp with the compound and size you need. We'll confirm availability, payment details and delivery.",
          },
        },
        {
          "@type": "Question",
          name: "Do you provide certificates of analysis?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. The current batch Certificate of Analysis is published on each product page — open the compound and you'll find the batch number, HPLC purity and the COA document attached. If a document isn't listed for a batch yet, message us and we'll send it.",
          },
        },
        {
          "@type": "Question",
          name: "How should I store lyophilized peptides?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Store lyophilized vials at 2–8°C and protect them from light. Reconstitute with bacteriostatic water using sterile technique, then refrigerate and avoid repeated freeze–thaw cycles.",
          },
        },
        {
          "@type": "Question",
          name: "Do you supply bacteriostatic water?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes — we supply sterile Bacteriostatic Water (3ml and 10ml) as well as sterile Acetic Acid Water, so you can order your reconstitution supplies alongside your peptides.",
          },
        },
        {
          "@type": "Question",
          name: "Where do you deliver?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "We're based in Trinidad & Tobago and arrange delivery directly with you on WhatsApp. Message us with your location and we'll confirm the options.",
          },
        },
      ],
    },
  ],
};

const homeOut = applyBrand(homeTpl)
  .replace(
    /<!-- FEATURED:START -->[\s\S]*?<!-- FEATURED:END -->/,
    `<!-- FEATURED:START -->\n${featuredCards}\n<!-- FEATURED:END -->`
  )
  .replaceAll(
    "{{HERO_SCENE}}",
    vialImage(
      "retatrutide",
      "hero-scene__img",
      "Trinity Peaks Retatrutide 10mg vial on wet alpine rock beside a mountain waterfall",
      "lcp",
      "hero"
    )
  )
  .replaceAll("{{CANONICAL}}", `${SITE}/`)
  .replaceAll("{{HERO_PRELOAD}}", heroPreload("retatrutide"))
  .replaceAll("{{OG_IMAGE}}", masterOgUrl)
  .replaceAll("{{JSON_LD}}", jsonLdTag(homeSchema));

writeFileSync(join(root, "index.html"), fingerprint(homeOut));

/* ---------- research use terms page ---------- */
const termsTpl = readFileSync(join(root, "src/terms.html"), "utf8");
const termsSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Research Use Terms", item: `${SITE}/terms` },
      ],
    },
    {
      "@type": "WebPage",
      name: "Research Use Terms — Trinity Peaks Peptides",
      url: `${SITE}/terms`,
      description: "21+ access waiver and laboratory research-use-only terms for Trinity Peaks Peptides in Trinidad & Tobago.",
    },
  ],
};
writeFileSync(
  join(root, "terms.html"),
  fingerprint(
    applyBrand(termsTpl)
      .replaceAll("{{CANONICAL}}", `${SITE}/terms`)
      .replaceAll("{{OG_IMAGE}}", masterOgUrl)
      .replaceAll("{{JSON_LD}}", jsonLdTag(termsSchema))
  )
);

/* ---------- 404 page ---------- */
const errTpl = readFileSync(join(root, "src/404.html"), "utf8");
const popularSlugs = ["retatrutide", "tirzepatide", "ghk-cu"];
const popularCards = popularSlugs
  .map((s) => products.find((p) => p.slug === s))
  .filter(Boolean)
  .map((p) => productCard(p, "lazy"))
  .join("\n");
writeFileSync(
  join(root, "404.html"),
  fingerprint(applyBrand(errTpl).replaceAll("{{POPULAR}}", popularCards))
);

/* ---------- sitemap & robots ---------- */
const urls = ["", "products", "terms", ...products.map((p) => `product/${p.slug}`)];
writeFileSync(
  join(root, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(
      (u) =>
        `  <url><loc>${SITE}/${u}</loc><lastmod>${TODAY}</lastmod><changefreq>weekly</changefreq><priority>${
          u === "" ? "1.0" : u === "products" ? "0.9" : u === "terms" ? "0.5" : "0.8"
        }</priority></url>`
    )
    .join("\n")}\n</urlset>\n`
);
writeFileSync(
  join(root, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`
);

console.log(`Built ${products.length} product pages + catalogue + homepage + terms + 404.`);
console.log(`  css ${CSS_URL}`);
console.log(`  js  ${JS_URL}`);
