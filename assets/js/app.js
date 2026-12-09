// ============================================================
// Helpers
// ============================================================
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

function hideSection(id) {
  const section = document.getElementById(id);
  if (section) section.hidden = true;
  const link = document.querySelector(`.nav-link[href="#${id}"]`);
  if (link) link.hidden = true;
}

// ============================================================
// Theme toggle
// ============================================================
(function initTheme() {
  const root = document.documentElement;
  const btn = $("themeBtn");
  const icon = $("themeIcon");
  if (!btn || !icon) return;

  root.setAttribute("data-theme", localStorage.getItem("theme") || "dark");

  function sync() {
    const isLight = root.getAttribute("data-theme") === "light";
    icon.className = isLight ? "bi bi-brightness-high" : "bi bi-moon-stars";
  }
  sync();

  btn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
    sync();
  });
})();

// ============================================================
// Nav: mobile toggle, scroll progress, active link
// ============================================================
(function initNav() {
  const toggle = $("navToggle");
  const links = $("navLinks");
  if (!toggle || !links) return;

  function setOpen(open) {
    links.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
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
  const sections = [...document.querySelectorAll("section[id]")];
  const navLinks = [...document.querySelectorAll(".nav-link")];

  window.addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = `${(window.scrollY / Math.max(max, 1)) * 100}%`;

    let current = "";
    for (const s of sections) {
      if (window.scrollY >= s.offsetTop - 120) current = s.id;
    }
    navLinks.forEach((a) =>
      a.classList.toggle("active", a.getAttribute("href") === `#${current}`)
    );
  }, { passive: true });
})();

// ============================================================
// Particle constellation background
// ============================================================
(function initParticles() {
  const canvas = $("bgCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (reducedMotion) { canvas.remove(); return; }

  let w, h, particles;
  const mouse = { x: null, y: null };
  const DENSITY = 22000; // px^2 per particle

  function accent() {
    return document.documentElement.getAttribute("data-theme") === "light"
      ? "14, 159, 110"
      : "52, 211, 153";
  }

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    const count = Math.min(Math.floor((w * h) / DENSITY), 110);
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.6 + 0.6,
    }));
  }

  window.addEventListener("resize", resize);
  window.addEventListener("mousemove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  window.addEventListener("mouseout", () => { mouse.x = null; mouse.y = null; });
  resize();

  function tick() {
    ctx.clearRect(0, 0, w, h);
    const rgb = accent();

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;

      // gentle pull toward cursor
      if (mouse.x !== null) {
        const dx = mouse.x - p.x, dy = mouse.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 180 && dist > 0.001) {
          p.x += (dx / dist) * 0.25;
          p.y += (dy / dist) * 0.25;
        }
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, 0.5)`;
      ctx.fill();
    }

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < 120) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(${rgb}, ${0.14 * (1 - dist / 120)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(tick);
  }
  tick();
})();

// ============================================================
// Scroll reveal
// Content stays visible unless this observer actually starts.
// ============================================================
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
  }, { threshold: 0.12 });

  window.__observeReveal = (el) => {
    el.classList.add("reveal");
    observer.observe(el);
  };

  document.documentElement.classList.add("js-reveal");
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
})();

// ============================================================
// Spotlight + 3D tilt cards
// ============================================================
function attachSpotlight(card) {
  card.classList.add("spotlight-card");
  card.addEventListener("mousemove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  });
}

function attachTilt(card) {
  if (reducedMotion) return;
  const MAX = 7;
  card.addEventListener("mousemove", (e) => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `rotateY(${px * MAX}deg) rotateX(${-py * MAX}deg) translateY(-4px)`;
  });
  card.addEventListener("mouseleave", () => { card.style.transform = ""; });
}

// ============================================================
// Terminal
// ============================================================
(function initTerminal() {
  const output = $("terminalOutput");
  const input = $("terminalInput");
  const body = $("terminalBody");
  if (!output || !input || !body) return;
  const history = [];
  let historyIdx = -1;

  const COMMANDS = {
    help: () => [
      ["accent", "Available commands:"],
      ["out", "  about      who I am"],
      ["out", "  approach   how I take on a problem"],
      ["out", "  skills     tools I use"],
      ["out", "  projects   jump to selected work"],
      ["out", "  cfb        college football"],
      ["out", "  hobbies    off the clock"],
      ["out", "  contact    how to reach me"],
      ["out", "  theme      flip dark/light mode"],
      ["out", "  whoami     identity check"],
      ["out", "  clear      wipe the screen"],
    ],
    about: () => [
      ["out", "Josh McCormick. Solutions engineer at Tarkenton, based in Georgia."],
      ["out", "Background in software engineering, consulting, and entrepreneurship."],
      ["out", "Software engineering bootcamp at Georgia Tech."],
      ["out", "I like staying with a problem from the first conversation through implementation."],
    ],
    approach: () => [
      ["out", "Understand the problem and the people dealing with it."],
      ["out", "Look at the options, including ones that aren't custom software."],
      ["out", "Follow through from planning into implementation and later improvement."],
    ],
    hobbies: () => [
      ["accent", "$ ls ~/life"],
      ["out", "  family/    husband and dad, first"],
      ["out", "  golf/      improvement disguised as relaxation"],
      ["out", "  hoops/     pickup basketball"],
      ["out", "  lifting/   weights"],
      ["out", "  running/   a work in progress"],
      ["out", "  uga/       see `cfb`"],
    ],
    skills: () => [
      ["accent", "$ cat skills.txt"],
      ["out", "  Software engineering             TypeScript, React, Node.js, Python"],
      ["out", "  APIs and integrations"],
      ["out", "  Data and analytics               SQL"],
      ["out", "  AI and retrieval systems         RAG"],
      ["out", "  Infrastructure and observability Azure"],
    ],
    projects: () => {
      document.querySelector("#projects")?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
      });
      return [["accent", "Opening selected work."]];
    },
    cfb: () => [
      ["accent", "  ▄▄▄▄▄▄▄▄▄"],
      ["accent", " █  ─┼─┼─  █    GO DAWGS. SIC 'EM. WOOF WOOF WOOF. 🐶"],
      ["accent", "  ▀▀▀▀▀▀▀▀▀"],
      ["out", "Die-hard UGA fan. Fall Saturdays are non-negotiable."],
      ["out", "I built cfb-stats.onrender.com because checking three different"],
      ["out", "sites for team stats on a Saturday was unacceptable."],
      ["warn", "Fun fact: the Konami code works on this site. ↑↑↓↓←→←→BA"],
    ],
    dawgs: () => COMMANDS.cfb(),
    uga: () => COMMANDS.cfb(),
    contact: () => [
      ["out", "email    → josh.mccormick81@gmail.com"],
      ["out", "github   → github.com/jt-mack"],
      ["out", "linkedin → linkedin.com/in/jmccormick18"],
    ],
    theme: () => {
      $("themeBtn")?.click();
      return [["accent", "Theme flipped. Easy on the eyes?"]];
    },
    whoami: () => [["out", "visitor — but you can change that. Try `contact`."]],
    sudo: () => [["warn", "visitor is not in the sudoers file. This incident will be reported. 🚨"]],
    clear: () => { output.innerHTML = ""; return []; },
    ls: () => [["out", "about.md  approach.txt  skills.txt  projects/  featured/  life/  secrets/  🏈"]],
    "cat secrets": () => [["warn", "nice try."]],
  };

  function print(lines) {
    for (const [cls, text] of lines) {
      const div = document.createElement("div");
      div.className = `line ${cls}`;
      div.textContent = text;
      output.appendChild(div);
    }
    body.scrollTop = body.scrollHeight;
  }

  function run(raw) {
    const cmd = raw.trim().toLowerCase();
    const echo = document.createElement("div");
    echo.className = "line";
    echo.innerHTML = `<span class="prompt">josh@jt-mack:~$</span> ${escapeHtml(raw)}`;
    output.appendChild(echo);

    if (!cmd) { body.scrollTop = body.scrollHeight; return; }

    if (COMMANDS[cmd]) print(COMMANDS[cmd]());
    else print([["warn", `command not found: ${cmd}. Try \`help\`.`]]);
  }

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const val = input.value;
      if (val.trim()) { history.unshift(val); historyIdx = -1; }
      run(val);
      input.value = "";
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (historyIdx < history.length - 1) input.value = history[++historyIdx] || "";
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIdx > 0) input.value = history[--historyIdx];
      else { historyIdx = -1; input.value = ""; }
    }
  });

  body.addEventListener("click", () => input.focus());

  document.querySelectorAll(".terminal-shortcuts button").forEach((btn) => {
    btn.addEventListener("click", () => run(btn.dataset.cmd || ""));
  });

  print([
    ["accent", "Josh McCormick, solutions engineer."],
    ["out", "Type `help`, or use a shortcut below."],
    ["out", ""],
  ]);
})();

// ============================================================
// Featured / Projects rendering (data-driven from JSON)
// ============================================================
function renderFeatured(items) {
  const grid = $("featuredGrid");
  if (!grid) return;
  grid.innerHTML = "";

  if (!Array.isArray(items) || items.length === 0) {
    hideSection("featured");
    return;
  }
  const empty = $("featuredEmpty");
  if (empty) empty.hidden = true;

  for (const f of items) {
    const title = escapeHtml(f.title || "Featured");
    const description = escapeHtml(f.description || "");
    const type = (f.type || "link").toLowerCase();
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
      media = `<div class="media-frame"><img src="${escapeHtml(image)}" alt="${title}" loading="lazy" /></div>`;
    }

    const links = [
      youtube ? `<a class="text-link" href="${escapeHtml(youtube)}" target="_blank" rel="noreferrer">Watch</a>` : "",
      url && url !== youtube ? `<a class="text-link" href="${escapeHtml(url)}" target="_blank" rel="noreferrer">View</a>` : "",
    ].filter(Boolean).join("");

    const card = document.createElement("article");
    card.className = "featured-card";
    card.innerHTML = `
      <div class="featured-head">
        <h3>${title}</h3>
        <span class="type-badge">${escapeHtml(embed ? "video" : type)}</span>
      </div>
      ${description ? `<p>${description}</p>` : ""}
      ${media}
      ${links ? `<div class="card-links">${links}</div>` : ""}
    `;
    card.querySelector("img")?.addEventListener("error", (e) => {
      e.currentTarget.closest(".media-frame")?.remove();
    });
    attachSpotlight(card);
    window.__observeReveal(card);
    grid.appendChild(card);
  }
}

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
    hideSection("projects");
    return;
  }
  const empty = $("projectsEmpty");
  if (empty) empty.hidden = true;

  for (const p of items) {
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

    const chips = tags.map((t) => `<span class="chip">${escapeHtml(String(t))}</span>`).join("");
    const links = [
      href ? `<a class="text-link" href="${escapeHtml(href)}" target="_blank" rel="noreferrer">View project</a>` : "",
      repo ? `<a class="text-link" href="${escapeHtml(repo)}" target="_blank" rel="noreferrer">View source</a>` : "",
    ].filter(Boolean).join("");

    const card = document.createElement("article");
    card.className = "project-card";
    card.innerHTML = `
      <h3>${title}</h3>
      ${description ? `<p class="project-summary">${description}</p>` : ""}
      ${fields ? `<dl class="project-fields">${fields}</dl>` : ""}
      ${chips ? `<div class="chip-row">${chips}</div>` : ""}
      ${links ? `<div class="card-links">${links}</div>` : ""}
    `;
    attachSpotlight(card);
    attachTilt(card);
    window.__observeReveal(card);
    grid.appendChild(card);
  }
}

// ============================================================
// Konami code → football rain
// ============================================================
(function initKonami() {
  const SEQ = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let pos = 0;

  window.addEventListener("keydown", (e) => {
    // Don't hijack terminal typing except for arrows
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = key === SEQ[pos] ? pos + 1 : key === SEQ[0] ? 1 : 0;
    if (pos !== SEQ.length) return;
    pos = 0;
    footballRain();
  });

  // UGA colors: red, black, white
  const UGA_COLORS = ["#ba0c2f", "#000000", "#ffffff"];

  function footballRain() {
    const banner = document.createElement("div");
    banner.className = "football";
    banner.textContent = "GO DAWGS! 🐾";
    Object.assign(banner.style, {
      left: "50%", top: "40%", transform: "translateX(-50%)", fontSize: "3rem",
      fontFamily: "var(--font-mono)", fontWeight: "700", color: "#ba0c2f",
      animation: "none",
      textShadow: "0 2px 0 #000, 0 4px 30px rgba(0,0,0,.6), 0 0 2px #fff",
    });
    document.body.appendChild(banner);
    setTimeout(() => banner.remove(), 2600);
    if (reducedMotion) return;
    for (let i = 0; i < 30; i++) {
      const ball = document.createElement("div");
      ball.className = "football";
      ball.textContent = "🏈";
      ball.style.left = `${Math.random() * 100}vw`;
      ball.style.animationDuration = `${2 + Math.random() * 2.5}s`;
      ball.style.animationDelay = `${Math.random() * 1.2}s`;
      ball.style.fontSize = `${1.4 + Math.random() * 1.6}rem`;
      document.body.appendChild(ball);
      setTimeout(() => ball.remove(), 6000);
    }
    for (let i = 0; i < 50; i++) {
      const confetti = document.createElement("div");
      confetti.className = "football";
      const size = 6 + Math.random() * 8;
      Object.assign(confetti.style, {
        left: `${Math.random() * 100}vw`,
        width: `${size}px`,
        height: `${size * 1.6}px`,
        background: UGA_COLORS[i % UGA_COLORS.length],
        borderRadius: "2px",
        boxShadow: "0 0 4px rgba(0,0,0,.3)",
        animationDuration: `${2 + Math.random() * 2.5}s`,
        animationDelay: `${Math.random() * 1.2}s`,
      });
      document.body.appendChild(confetti);
      setTimeout(() => confetti.remove(), 6000);
    }
  }
})();

// ============================================================
// Spotlight on static skill cards
// ============================================================
document.querySelectorAll(".skill-card").forEach(attachSpotlight);

// ============================================================
// Footer year + boot
// ============================================================
const yearEl = $("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

(async function boot() {
  try {
    renderFeatured(await loadJson("./assets/js/data/featured.json"));
  } catch (e) {
    console.warn(e);
    showSectionError("featured");
  }

  try {
    renderProjects(await loadJson("./assets/js/data/projects.json"));
  } catch (e) {
    console.warn(e);
    showSectionError("projects");
  }
})();
