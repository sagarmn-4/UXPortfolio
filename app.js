// Tiny JSON-driven renderer. Reads content.json and builds each page
// based on <body data-page="..."> (and ?slug= for study pages).
// Paths are base-relative so the site works at any URL (root or a
// GitHub Pages project subpath). <body data-base="../"> on nested pages.

const PAGE_TITLE = "Portfolio";
const BASE = document.body.dataset.base || "";

// Prefix a site-relative path with BASE; leave anchors/absolute/external URLs alone.
const url = (p) => (!p || /^(https?:|\/\/|\/|#|mailto:|tel:)/.test(p)) ? (p || "#") : BASE + p;

const esc = (s) => String(s ?? "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Presentation-only data for the visuals grid (not content).
const VIS_PALETTES = [
  ["#dbeafe","#bfdbfe"],["#fce7f3","#fbcfe8"],["#d1fae5","#a7f3d0"],
  ["#fef3c7","#fde68a"],["#ede9fe","#ddd6fe"],["#fee2e2","#fecaca"],
  ["#e0f2fe","#bae6fd"],["#f0fdf4","#bbf7d0"],["#fdf4ff","#f5d0fe"],
  ["#fff7ed","#fed7aa"],["#f8fafc","#e2e8f0"],["#ecfdf5","#6ee7b7"],
  ["#fafaf9","#d6d3d1"],["#f0f9ff","#7dd3fc"],["#fef9c3","#fef08a"],
  ["#eff6ff","#93c5fd"],["#fdf2f8","#f9a8d4"],["#f7fee7","#bef264"],
];
const VIS_HEIGHTS = [220, 300, 180, 260, 320, 200, 280, 240, 190, 350, 210, 270];
// Your own visuals if listed in content.json, otherwise placeholder tiles.
const visualList = (c) => c.visuals.images?.length
  ? c.visuals.images
  : Array.from({ length: c.visuals.count }, (_, i) => ({
      src: `images/mockup-${(i % 6) + 1}.svg`,
      alt: `Visual ${String(i + 1).padStart(2, "0")}`,
    }));

const THEME_ICONS = `
  <svg class="icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>
  <svg class="icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19"/></svg>`;
const themeLabel = () => `Switch to ${document.documentElement.dataset.theme === "dark" ? "light" : "dark"} theme`;

// The header is re-rendered by the pages, so the click is handled on the document.
// The choice is remembered and applies to every page.
document.addEventListener("click", (e) => {
  const button = e.target.closest(".theme-toggle");
  if (!button) return;
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("theme", theme); } catch (err) { /* private mode: not remembered */ }
  button.setAttribute("aria-label", themeLabel());
  button.title = themeLabel();
});

// say what the visitor will get
const resumeLabel = (c) => /\.pdf$/i.test(c.owner.resumeUrl) ? "Resume (PDF)" : "Resume";

function navHtml(c) {
  return `
  <nav><div class="nav-inner">
    <a href="${url("index.html")}" class="nav-logo">${esc(c.owner.logo)}</a>
    <ul class="nav-links">
      <li><a href="${url(c.owner.resumeUrl)}" class="resume-link" target="_blank" rel="noopener">${resumeLabel(c)}</a></li>
      <li><a href="${url("about.html")}">About</a></li>
      <li><button type="button" class="theme-toggle" aria-label="${themeLabel()}" title="${themeLabel()}">${THEME_ICONS}</button></li>
    </ul>
  </div></nav>`;
}

// outline marks from Tabler Icons (MIT); a platform not listed here gets no icon
const PLATFORM_ICONS = {
  figma: `<circle cx="15" cy="12" r="3"/><rect x="6" y="3" width="12" height="6" rx="3"/><path d="M9 9a3 3 0 0 0 0 6h3m-3 0a3 3 0 1 0 3 3V3"/>`,
  github: `<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>`,
};
const platformIcon = (name) => {
  const shape = PLATFORM_ICONS[String(name).trim().toLowerCase()];
  return shape ? `<svg class="footer-icon" viewBox="0 0 24 24" aria-hidden="true">${shape}</svg>` : "";
};

function footerHtml(c, withTop) {
  const column = (title, items, cls) => items.length
    ? `<div class="${cls}"><h2 class="footer-title">${title}</h2><ul class="footer-links">${items.join("")}</ul></div>` : "";
  const work = (c.projects || []).map(p =>
    `<li><a href="${url(p.url)}">${platformIcon(p.platform)}<span class="footer-name">${esc(p.label)}</span> · ${esc(p.platform)} ↗</a></li>`);
  const connect = c.social.map(s => `<li><a href="${url(s.url)}">${esc(s.label)}</a></li>`)
    .concat(`<li><a href="${url(c.owner.resumeUrl)}" target="_blank" rel="noopener">${resumeLabel(c)} ↗</a></li>`);
  // "#top" needs no target: browsers scroll to the start of the page
  const top = withTop ? `<ul class="footer-links"><li><a href="#top">Go to top ↑</a></li></ul>` : "";
  return `
  <footer><div class="footer-inner">
    <div class="footer-cols">${column("Published work", work, "footer-work")}${column("Connect", connect, "footer-connect")}</div>
    <div class="footer-base"><span class="footer-copy">© ${esc(c.owner.copyrightYear)} ${esc(c.owner.name)}</span>${top}</div>
  </div></footer>`;
}

function heroHtml(c) {
  return `
  <section class="hero">
    <h1 class="hero-name">${esc(c.owner.name)}</h1>
    <p class="hero-desc">${esc(c.owner.tagline)}${c.owner.employer ? ` Currently designing at <a href="${url(c.owner.employerUrl)}">${esc(c.owner.employer)}</a>.` : ""}</p>
  </section>`;
}

function tabsHtml(c, active) {
  const btns = c.tabs.map(t =>
    `<a href="${url(t.href)}" class="filter-btn${t.key === active ? " active" : ""}" role="tab">${esc(t.label)}</a>`
  ).join("");
  return `<div class="filter-bar" role="tablist" aria-label="Content filter">${btns}</div>`;
}

/* ─── Pages ─────────────────────────────────────────────────── */

function renderIndex(c) {
  const cards = c.studies.map(s => `
    <a href="${url(`studies/study.html?slug=${encodeURIComponent(s.slug)}`)}" class="card ${esc(s.theme)}">
      <img class="card-thumb" src="${url(s.thumb)}" alt="${esc(s.cardTitle)} preview" loading="lazy" />
      <div class="card-body">
        <div class="card-meta">
          ${s.tags.map(t => `<span class="card-tag">${esc(t)}</span>`).join("")}
          <span class="card-year">${esc(s.year)}</span>
        </div>
        <h2 class="card-title">${esc(s.cardTitle)}</h2>
        <p class="card-desc">${esc(s.cardDesc)}</p>
      </div>
    </a>`).join("");
  return `${navHtml(c)}<main>${heroHtml(c)}${tabsHtml(c, "studies")}<div class="grid">${cards}</div></main>${footerHtml(c)}`;
}

function renderVisuals(c) {
  document.title = `Visuals — ${PAGE_TITLE}`;
  const html = `${navHtml(c)}<main>${heroHtml(c)}${tabsHtml(c, "visuals")}
    <div class="vis-grid" id="visGrid"></div></main>${footerHtml(c)}
    <div class="lightbox" id="lightbox"><span class="lightbox-close" id="lbClose">×</span><div class="lightbox-img" id="lbContent"></div></div>`;
  document.getElementById("app").innerHTML = html;

  const grid = document.getElementById("visGrid");
  visualList(c).forEach((v, i) => {
    const p = VIS_PALETTES[i % VIS_PALETTES.length];
    const h = VIS_HEIGHTS[i % VIS_HEIGHTS.length];
    const item = document.createElement("div");
    item.className = "vis-item";
    item.style.cssText = `background:linear-gradient(135deg,${p[0]},${p[1]});height:${h}px;`;
    item.style.backgroundImage = `url(${JSON.stringify(url(v.src))})`;
    item.style.backgroundSize = "cover";
    item.style.backgroundPosition = "center";
    item.setAttribute("title", v.alt);
    item.addEventListener("click", () => openLb(v));
    grid.appendChild(item);
  });

  const lb = document.getElementById("lightbox");
  const lbContent = document.getElementById("lbContent");
  document.getElementById("lbClose").addEventListener("click", () => lb.classList.remove("open"));
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.classList.remove("open"); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") lb.classList.remove("open"); });
  function openLb(v) {
    lbContent.style.cssText = `width:720px;max-width:90vw;aspect-ratio:16/9;border-radius:12px;background:#fff url(${JSON.stringify(url(v.src))}) center/contain no-repeat;`;
    lbContent.setAttribute("aria-label", v.alt);
    lb.classList.add("open");
  }
  return null; // already injected
}

function renderAbout(c) {
  document.title = `About — ${PAGE_TITLE}`;
  const a = c.about;
  const bio = a.bio.map(p => `<p>${p}</p>`).join("");
  const list = (items) => `<ul class="about-list">${items}</ul>`;
  const tools = list(a.tools.map(t => `<li><span class="list-name">${esc(t.name)}</span><span class="list-meta">${esc(t.meta)}</span></li>`).join(""));
  const principles = list(a.principles.map(p => `<li><span class="list-name">${esc(p)}</span></li>`).join(""));
  const exp = list(a.experience.map(e => `<li><div><div class="exp-role">${esc(e.role)}</div><div class="exp-company">${esc(e.company)}</div></div><span class="list-meta">${esc(e.dates)}</span></li>`).join(""));
  const edu = list((a.education || []).map(e => `<li><span class="list-name">${esc(e.name)}</span><span class="list-meta">${esc(e.meta)}</span></li>`).join(""));
  return `${navHtml(c)}<main>
    <section class="hero"><h1 class="hero-name">About</h1></section>
    <div class="about-body">
      <div class="about-bio about-section">${bio}</div>
      ${a.experience.length ? `<div class="about-section"><p class="section-label">Experience</p>${exp}</div>` : ""}
      <div class="about-section"><p class="section-label">Tools</p>${tools}</div>
      <div class="about-section"><p class="section-label">Principles</p>${principles}</div>
      ${(a.education || []).length ? `<div class="about-section"><p class="section-label">Education and certifications</p>${edu}</div>` : ""}
    </div></main>${footerHtml(c)}`;
}

// Breadcrumb, title, subtitle and meta row at the top of a study.
function studyHeadHtml(s, withCta) {
  const meta = s.meta.map(m => `<div class="meta-item"><span class="meta-label">${esc(m.label)}</span><span class="meta-val">${esc(m.value)}</span></div>`).join("");
  return `
    <div class="article-hero">
      <p class="article-eyebrow"><a href="${url("index.html")}">Studies</a><span>/</span>${esc(s.title)}</p>
      <h1 class="article-title">${esc(s.title)}</h1>
      <p class="article-subtitle">${esc(s.subtitle)}</p>
      ${withCta ? `<a href="${url(s.cta.url)}" class="article-cta">${esc(s.cta.label)}</a>` : ""}
    </div>
    <div class="article-meta">${meta}</div>`;
}

function renderStudy(c) {
  const slug = new URLSearchParams(location.search).get("slug");
  const s = c.studies.find(x => x.slug === slug) || c.studies[0];
  document.title = `${s.title} — ${PAGE_TITLE}`;

  const blocks = s.blocks.map(b => {
    if (b.t === "h2") return `<h2>${esc(b.text)}</h2>`;
    if (b.t === "p") return `<p>${b.html}</p>`;
    if (b.t === "img") return `<div class="article-img"><img class="article-thumb" src="${url(b.src)}" alt="${esc(b.alt)}" loading="lazy" /></div>`;
    return "";
  }).join("");

  return `${navHtml(c)}<main>
    ${studyHeadHtml(s, true)}
    <div class="article-img"><img class="article-thumb" src="${url(s.heroImage.src)}" alt="${esc(s.heroImage.alt)}" loading="lazy" /></div>
    <article class="article">${blocks}</article>
  </main>${footerHtml(c)}`;
}

// A study with "full" set has a hand-built body (studies/full/) in place of the
// blocks. Header, title block and footer stay the same as the rest of the site.
// Returns false to fall back to the block layout.
async function renderFullStudy(c) {
  const slug = new URLSearchParams(location.search).get("slug");
  const s = c.studies.find(x => x.slug === slug) || c.studies[0];
  if (!s.full) return false;
  let body;
  try {
    const res = await fetch(url(s.full), { cache: "no-cache" });
    if (!res.ok) return false;
    body = await res.text();
  } catch (e) { return false; }
  document.title = `${s.title} — ${PAGE_TITLE}`;
  document.getElementById("app").innerHTML =
    `<a class="skip" href="#main">Skip to content</a>${navHtml(c)}<main class="cs" id="main" tabindex="-1">${studyHeadHtml(s)}${body}</main>${footerHtml(c, true)}`;
  enableZoom();
  return true;
}

// Hide the header while reading downwards; bring it back on any scroll up.
function autoHideNav() {
  let last = window.scrollY;
  window.addEventListener("scroll", () => {
    const y = Math.max(window.scrollY, 0);
    if (Math.abs(y - last) < 6) return; // ignore jitter
    document.querySelector("nav")?.classList.toggle("nav-hidden", y > last && y > 64);
    last = y;
  }, { passive: true });
}

// Screenshots open full size in a dialog (Escape or Close returns to the page).
function enableZoom() {
  const dialog = document.createElement("dialog");
  dialog.className = "zoom";
  dialog.setAttribute("aria-label", "Enlarged image");
  dialog.innerHTML = `<form method="dialog"><button>Close</button></form><img alt="">`;
  document.body.appendChild(dialog);
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  const big = dialog.querySelector("img");
  document.querySelectorAll('main.cs img[alt]:not([alt=""])').forEach(img => {
    if (img.getAttribute("src").endsWith(".svg")) return;
    const open = () => { big.src = img.src; big.alt = img.alt; dialog.showModal(); };
    img.classList.add("zoomable");
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", `${img.alt} (enlarge)`);
    img.addEventListener("click", open);
    img.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
  });
}

const RENDERERS = { index: renderIndex, visuals: renderVisuals, about: renderAbout, study: renderStudy };

async function main() {
  const page = document.body.dataset.page || "index";
  let content;
  try {
    const res = await fetch(url("content.json"), { cache: "no-cache" });
    content = await res.json();
  } catch (e) {
    document.getElementById("app").innerHTML =
      `<main><section class="hero"><h1 class="hero-name">Can't load content</h1>
       <p class="hero-desc">content.json failed to load. Serve the site over http (not file://).</p></section></main>`;
    return;
  }
  if (page === "study") autoHideNav();
  if (page === "study" && await renderFullStudy(content)) return;
  const render = RENDERERS[page] || renderIndex;
  const html = render(content);
  if (html !== null) document.getElementById("app").innerHTML = html;
}

// The admin page loads this file only to reuse the renderers for its preview.
if (!("admin" in document.body.dataset)) main();
