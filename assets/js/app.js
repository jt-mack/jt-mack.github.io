const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function youTubeEmbedUrl(input) {
  const s = (input || "").trim();
  if (!s) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return `https://www.youtube.com/embed/${s}`;
  try {
    const u = new URL(s);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      if (/^[a-zA-Z0-9_-]{11}$/.test(id)) return `https://www.youtube.com/embed/${id}`;
    }
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/embed/")) return s;
      const id = u.searchParams.get("v");
      if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return `https://www.youtube.com/embed/${id}`;
    }
  } catch { /* not a URL */ }
  return null;
}

async function loadJson(path) {
  const res = await fetch(path, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`);
  return res.json();
}

function showSectionError(id) {
  const empty = $(`${id}Empty`);
  if (!empty) return;
  empty.hidden = false;
  empty.textContent = "This section didn't load. The rest of the page is still here.";
}

function hideBlock(id) {
  const el = $(id);
  if (el) el.hidden = true;
}

(function initNav() {
  const toggle = $("navToggle");
  const links = $("navLinks");
  const nav = $("siteNav");
  if (!toggle || !links) return;

  function setOpen(open) {
    links.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Close" : "Menu";
    document.body.style.overflow = open ? "hidden" : "";
  }

  toggle.addEventListener("click", () => {
    setOpen(!links.classList.contains("open"));
  });
  links.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => setOpen(false))
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });

  const progress = $("scrollProgress");
  const sections = [...document.querySelectorAll("section[id], footer[id]")];
  const navLinks = [...document.querySelectorAll(".nav-link")];

  function onScroll() {
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 8);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = `${(window.scrollY / Math.max(max, 1)) * 100}%`;

    let current = "";
    for (const s of sections) {
      if (window.scrollY >= s.offsetTop - 140) current = s.id;
    }
    navLinks.forEach((a) =>
      a.classList.toggle("active", a.getAttribute("href") === `#${current}`)
    );
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();

(function initReveal() {
  window.__observeReveal = (el) => el.classList.add("reveal");
  if (reducedMotion || typeof IntersectionObserver === "undefined") return;

  const observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add("visible");
        observer.unobserve(e.target);
      }
    }
  }, { threshold: 0.01, rootMargin: "0px 0px 18% 0px" });

  window.__observeReveal = (el) => {
    el.classList.add("reveal");
    observer.observe(el);
  };

  document.documentElement.classList.add("js-reveal");
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
})();

function projectField(label, value) {
  const text = String(value || "").trim();
  if (!text) return "";
  return `<div><dt>${label}</dt><dd>${escapeHtml(text)}</dd></div>`;
}

function renderProjects(items) {
  const grid = $("projectsGrid");
  if (!grid) return;
  grid.innerHTML = "";

  if (!Array.isArray(items) || items.length === 0) {
    hideBlock("projectsGrid");
    return;
  }
  const empty = $("projectsEmpty");
  if (empty) empty.hidden = true;

  items.forEach((p, index) => {
    const title = escapeHtml(p.title || "Untitled project");
    const description = escapeHtml(p.description || "");
    const href = (p.url || "").trim();
    const repo = (p.repo || "").trim();
    const tags = (Array.isArray(p.tags) ? p.tags : []).slice(0, 8);
    const fields = [
      projectField("Challenge", p.challenge),
      projectField("Contribution", p.contribution),
      projectField("Takeaway", p.takeaway),
    ].join("");
    const tagLine = tags.map((t) => escapeHtml(String(t))).join(" · ");
    const links = [
      href ? `<a href="${escapeHtml(href)}" target="_blank" rel="noreferrer">View project</a>` : "",
      repo ? `<a href="${escapeHtml(repo)}" target="_blank" rel="noreferrer">View source</a>` : "",
    ].filter(Boolean).join("");

    const article = document.createElement("article");
    article.className = index === 0 ? "project project--lead" : "project project--secondary";
    article.innerHTML = `
      <div class="project-main">
        <h3>${title}</h3>
        ${description ? `<p class="project-summary">${description}</p>` : ""}
        ${tagLine ? `<p class="project-tags">${tagLine}</p>` : ""}
        ${links ? `<div class="project-links">${links}</div>` : ""}
      </div>
      ${fields ? `<dl class="project-fields">${fields}</dl>` : ""}
    `;
    window.__observeReveal(article);
    grid.appendChild(article);
  });
}

function renderFeatured(items) {
  const grid = $("featuredGrid");
  if (!grid) return;
  grid.innerHTML = "";

  if (!Array.isArray(items) || items.length === 0) {
    hideBlock("featuredGrid");
    const head = document.querySelector(".notes-head");
    if (head) head.hidden = true;
    return;
  }
  const empty = $("featuredEmpty");
  if (empty) empty.hidden = true;

  for (const f of items) {
    const title = escapeHtml(f.title || "Featured");
    const description = escapeHtml(f.description || "");
    const url = (f.url || "").trim();
    const youtube = (f.youtube || "").trim();
    const embed = youTubeEmbedUrl(youtube);
    const image = (f.image || "").trim();

    let media = "";
    if (embed) {
      media = `<div class="media-frame"><iframe src="${escapeHtml(embed)}" title="${title}" loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`;
    } else if (image) {
      media = `<div class="media-frame"><img src="${escapeHtml(image)}" alt="" loading="lazy" /></div>`;
    }

    const links = [
      youtube ? `<a href="${escapeHtml(youtube)}" target="_blank" rel="noreferrer">Watch</a>` : "",
      url && url !== youtube ? `<a href="${escapeHtml(url)}" target="_blank" rel="noreferrer">${embed ? "Read more" : "View"}</a>` : "",
    ].filter(Boolean).join("");

    const card = document.createElement("article");
    card.className = "note";
    card.innerHTML = `
      ${media}
      <h3>${title}</h3>
      ${description ? `<p>${description}</p>` : ""}
      ${links ? `<div class="note-links">${links}</div>` : ""}
    `;
    card.querySelector("img")?.addEventListener("error", (e) => {
      e.currentTarget.closest(".media-frame")?.remove();
    });
    window.__observeReveal(card);
    grid.appendChild(card);
  }
}

const yearEl = $("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

(async function boot() {
  try {
    renderProjects(await loadJson("./assets/js/data/projects.json"));
  } catch (e) {
    console.warn(e);
    showSectionError("projects");
  }

  try {
    renderFeatured(await loadJson("./assets/js/data/featured.json"));
  } catch (e) {
    console.warn(e);
    showSectionError("featured");
  }
})();
