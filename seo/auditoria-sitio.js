// Auditoría SEO de tomcatstorehn.com con las mismas reglas que open-seo
// (github.com/every-app/open-seo: src/server/lib/audit/issues/page-reporters.ts).
//
// Uso:
//   curl -sS https://tomcatstorehn.com/sitemap.xml -o /tmp/sitemap.xml
//   npm i --no-save htmlparser2@9
//   node seo/auditoria-sitio.js /tmp/sitemap.xml /tmp/crawl.json
//
// Rastrea el sitio desde la portada, analiza cada página (título, meta
// descripción, H1, encabezados, imágenes, enlaces, canonical, JSON-LD) y
// guarda el resultado en JSON. Las páginas del sitemap que el rastreo no
// alcanza se marcan como huérfanas.
const { Parser } = require("htmlparser2");
const fs = require("fs");
const START = "https://tomcatstorehn.com/";
const ORIGIN = new URL(START).origin;
const MAX_PAGES = 400;

function norm(u) {
  const x = new URL(u);
  x.hash = "";
  return x.toString();
}

function analyze(html, url) {
  let title = null, inTitle = false, metaDesc = null, canonical = null, robots = null;
  let og = {}, jsonld = [], inJsonld = false, jsonBuf = "", lang = null, viewport = null;
  const h1s = [], headingOrder = [], images = [], links = new Map();
  let skip = 0, text = [], curH1 = null, anchor = null, h = null, hBuf = [], headings = [];
  const p = new Parser({
    onopentag(n, a) {
      if (n === "html") lang = a.lang || null;
      if (["script", "style", "noscript", "svg"].includes(n)) {
        skip++;
        if (n === "script" && a.type === "application/ld+json") { inJsonld = true; jsonBuf = ""; }
      }
      if (n === "title" && title === null) { inTitle = true; title = ""; }
      if (n === "meta") {
        const nm = (a.name || "").toLowerCase(), pr = (a.property || "").toLowerCase();
        if (nm === "description") metaDesc = a.content || "";
        if (nm === "robots") robots = a.content || "";
        if (nm === "viewport") viewport = a.content || "";
        if (pr.startsWith("og:")) og[pr] = a.content || "";
      }
      if (n === "link" && (a.rel || "").toLowerCase() === "canonical") canonical = a.href;
      if (/^h[1-6]$/.test(n)) { headingOrder.push(+n[1]); h = +n[1]; hBuf = []; }
      if (n === "h1") curH1 = [];
      if (n === "img") images.push({ src: a.src || a["data-src"] || null, alt: a.alt ?? null, loading: a.loading || null, w: a.width, hgt: a.height });
      if (n === "a" && a.href && !/^(javascript:|mailto:|tel:|#)/.test(a.href)) {
        try { anchor = { href: norm(new URL(a.href, url)), rel: a.rel || "", text: [] }; } catch {}
      }
      if (/^(p|div|li|br|h[1-6]|td|section|article)$/.test(n)) text.push(" ");
    },
    ontext(t) {
      if (inJsonld) jsonBuf += t;
      if (skip) return;
      if (inTitle) title += t;
      text.push(t);
      if (curH1) curH1.push(t);
      if (h) hBuf.push(t);
      if (anchor) anchor.text.push(t);
    },
    onclosetag(n) {
      if (["script", "style", "noscript", "svg"].includes(n)) {
        skip--;
        if (inJsonld && n === "script") { inJsonld = false; try { const j = JSON.parse(jsonBuf); jsonld.push(...[].concat(j)); } catch { jsonld.push({ "@type": "INVALID_JSON" }); } }
      }
      if (n === "title") inTitle = false;
      if (n === "h1" && curH1) { h1s.push(curH1.join("").trim()); curH1 = null; }
      if (/^h[1-6]$/.test(n) && h) { headings.push(`H${h}: ${hBuf.join("").replace(/\s+/g, " ").trim()}`); h = null; }
      if (n === "a" && anchor) { const k = anchor.href; if (!links.has(k)) links.set(k, { ...anchor, text: anchor.text.join("").trim() }); anchor = null; }
    },
  }, { decodeEntities: true, lowerCaseTags: true });
  p.write(html); p.end();
  const words = text.join("").split(/\s+/).filter(Boolean).length;
  return {
    title: title && title.replace(/\s+/g, " ").trim(), metaDesc: metaDesc && metaDesc.trim(), canonical, robots, og, jsonld,
    lang, viewport, h1s, headingOrder, headings, images, links: [...links.values()], words,
  };
}

async function fetchPage(url) {
  const t0 = Date.now();
  try {
    const r = await fetch(url, { redirect: "manual", headers: { "user-agent": "Mozilla/5.0 (compatible; SEO-audit)" } });
    const ms = Date.now() - t0;
    const ct = r.headers.get("content-type") || "";
    const body = ct.includes("html") ? await r.text() : (await r.arrayBuffer(), null);
    return { status: r.status, ms, ct, location: r.headers.get("location"), body, xrobots: r.headers.get("x-robots-tag"), size: body ? body.length : +r.headers.get("content-length") || 0 };
  } catch (e) { return { status: 0, ms: Date.now() - t0, error: String(e) }; }
}

(async () => {
  const sitemap = fs.readFileSync(process.argv[2], "utf8").match(/<loc>([^<]+)<\/loc>/g).map((s) => norm(s.slice(5, -6)));
  const queue = [[norm(START), 0]], seen = new Map([[norm(START), 0]]), pages = [], inlinks = new Map();
  while (queue.length && pages.length < MAX_PAGES) {
    const batch = queue.splice(0, 6);
    const res = await Promise.all(batch.map(async ([u, d]) => ({ u, d, f: await fetchPage(u) })));
    for (const { u, d, f } of res) {
      const page = { url: u, depth: d, ...f, body: undefined };
      if (f.status >= 300 && f.status < 400 && f.location) {
        const to = norm(new URL(f.location, u));
        page.redirectTo = to;
        if (to.startsWith(ORIGIN) && !seen.has(to)) { seen.set(to, d); queue.push([to, d]); }
      }
      if (f.body && f.status === 200) {
        page.a = analyze(f.body, u);
        for (const l of page.a.links) {
          if (!l.href.startsWith(ORIGIN)) continue;
          if (!inlinks.has(l.href)) inlinks.set(l.href, new Set());
          inlinks.get(l.href).add(u);
          if (!seen.has(l.href) && !/\.(jpg|jpeg|png|webp|gif|pdf|svg|mp4)$/i.test(new URL(l.href).pathname)) { seen.set(l.href, d + 1); queue.push([l.href, d + 1]); }
        }
      }
      pages.push(page);
    }
  }
  // Fetch sitemap URLs not reached by crawl (orphans)
  for (const s of sitemap) if (!seen.has(s)) { const f = await fetchPage(s); const page = { url: s, depth: null, orphan: true, ...f, body: undefined }; if (f.body && f.status === 200) page.a = analyze(f.body, s); pages.push(page); seen.set(s, null); }
  // Check images & external links status (HEAD) — sample
  const imgSet = new Set();
  for (const p of pages) for (const i of p.a?.images || []) if (i.src) try { imgSet.add(norm(new URL(i.src, p.url))); } catch {}
  const imgStatus = {};
  const imgs = [...imgSet].filter((x) => x.startsWith(ORIGIN));
  for (let i = 0; i < imgs.length; i += 8) {
    await Promise.all(imgs.slice(i, i + 8).map(async (u) => { try { const r = await fetch(u, { method: "HEAD" }); imgStatus[u] = { s: r.status, size: +r.headers.get("content-length") || 0, ct: r.headers.get("content-type") }; } catch (e) { imgStatus[u] = { s: 0 }; } }));
  }
  fs.writeFileSync(process.argv[3], JSON.stringify({ sitemap, pages, inlinks: Object.fromEntries([...inlinks].map(([k, v]) => [k, [...v]])), imgStatus }, null, 1));
  console.log("pages", pages.length, "images", imgs.length);
})();
