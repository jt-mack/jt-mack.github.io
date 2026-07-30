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

// ============================================================
// Theme toggle
// ============================================================
(function initTheme() {
  const root = document.documentElement;
  const btn = $("themeBtn");
  const icon = $("themeIcon");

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

  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  links.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => links.classList.remove("open"))
  );

  const progress = $("scrollProgress");
  const sections = [...document.querySelectorAll("section[id]")];
  const navLinks = [...document.querySelectorAll(".nav-link")];

  window.addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = `${(window.scrollY / Math.max(max, 1)) * 100}%`;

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
// Typewriter
// ============================================================
(function initTypewriter() {
  const el = $("typewriter");
  const phrases = [
    "Software Engineer",
    "AI Platform Builder",
    "RAG & Agent Architect",
    "Full-Stack Developer",
    "Observability Enthusiast",
    "Georgia Tech Certified",
    "UGA Football Fanatic",
    "Husband & Dad of Two",
  ];
  if (reducedMotion) { el.textContent = phrases[0]; return; }

  let pi = 0, ci = 0, deleting = false;

  function step() {
    const phrase = phrases[pi];
    ci += deleting ? -1 : 1;
    el.textContent = phrase.slice(0, ci);

    let delay = deleting ? 40 : 75;
    if (!deleting && ci === phrase.length) { delay = 1800; deleting = true; }
    else if (deleting && ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; delay = 350; }
    setTimeout(step, delay);
  }
  step();
})();

// ============================================================
// Scroll reveal
// ============================================================
(function initReveal() {
  const observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add("visible");
        observer.unobserve(e.target);
      }
    }
  }, { threshold: 0.12 });

  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

  // Re-observe elements added later (featured/projects/github render async)
  window.__observeReveal = (el) => { el.classList.add("reveal"); observer.observe(el); };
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
// Skills marquee
// ============================================================
(function initMarquee() {
  const items = [
    "Python", "TypeScript", "JavaScript", "React", "Node.js", "Express",
    "Agentic AI", "RAG", "Haystack", "Vector DBs", "LLM Evals", "DuckDB",
    "SQL", "REST APIs", "Observability", "CI/CD", "Git",
  ];
  const half = items.map((t) => `<span>${escapeHtml(t)} <span class="sep">◆</span></span>`).join("");
  $("marqueeTrack").innerHTML = half + half; // duplicated for seamless loop
})();

// ============================================================
// Terminal
// ============================================================
(function initTerminal() {
  const output = $("terminalOutput");
  const input = $("terminalInput");
  const body = $("terminalBody");
  const history = [];
  let historyIdx = -1;

  const COMMANDS = {
    help: () => [
      ["accent", "Available commands:"],
      ["out", "  about      – who is this guy?"],
      ["out", "  skills     – tech I work with"],
      ["out", "  projects   – jump to my work"],
      ["out", "  cfb        – 🏈 my one true weakness"],
      ["out", "  hobbies    – life outside the editor"],
      ["out", "  contact    – ways to reach me"],
      ["out", "  theme      – flip dark/light mode"],
      ["out", "  whoami     – identity check"],
      ["out", "  clear      – wipe the screen"],
    ],
    about: () => [
      ["out", "Josh McCormick — software engineer at Tarkenton, based in"],
      ["out", "Roswell, GA (metro Atlanta)."],
      ["out", "I build AI-powered enterprise platforms (agentic architectures,"],
      ["out", "RAG pipelines, LLM evals) and full-stack web apps."],
      ["out", "Certified in Software Engineering by Georgia Tech."],
      ["out", "Philosophy: clean UX, boring infrastructure, actionable dashboards."],
    ],
    hobbies: () => [
      ["accent", "$ ls ~/life"],
      ["out", "  ⛳ golf/        – chasing pars"],
      ["out", "  🏀 basketball/ – pickup games"],
      ["out", "  💪 gym/        – daily reset"],
      ["out", "  👨‍👩‍👧‍👦 family/     – wife + 2 kids, the real home team"],
      ["out", "  🏈 uga/        – see `cfb`"],
    ],
    skills: () => [
      ["accent", "$ cat skills.json"],
      ["out", '{ "ai": ["Agentic AI", "RAG", "Haystack", "Vector DBs", "LLM Evals"],'],
      ["out", '  "web": ["TypeScript", "React", "Node", "Python", "Express"],'],
      ["out", '  "data": ["DuckDB", "SQL", "Dashboards", "Observability"] }'],
    ],
    projects: () => {
      document.querySelector("#projects").scrollIntoView({ behavior: "smooth" });
      return [["accent", "Navigating to ./projects …"]];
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
      $("themeBtn").click();
      return [["accent", "Theme flipped. Easy on the eyes?"]];
    },
    whoami: () => [["out", "visitor — but you can change that. Try `contact`."]],
    sudo: () => [["warn", "visitor is not in the sudoers file. This incident will be reported. 🚨"]],
    clear: () => { output.innerHTML = ""; return []; },
    ls: () => [["out", "about.md  skills.json  projects/  featured/  life/  secrets/  🏈"]],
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
    else print([["warn", `command not found: ${cmd} — try \`help\``]]);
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

  print([
    ["accent", "Welcome to Josh's portfolio shell v2.0.26"],
    ["out", "Type `help` to see what I can do."],
    ["out", ""],
  ]);
})();

// ============================================================
// Featured / Projects rendering (data-driven from JSON)
// ============================================================
function renderFeatured(items) {
  const grid = $("featuredGrid");
  grid.innerHTML = "";

  if (!Array.isArray(items) || items.length === 0) {
    $("featuredEmpty").style.display = "block";
    return;
  }
  $("featuredEmpty").style.display = "none";

  for (const f of items) {
    const title = escapeHtml(f.title || "Featured");
    const description = escapeHtml(f.description || "");
    const type = (f.type || "link").toLowerCase();
    const url = (f.url || "").trim();
    const embed = youTubeEmbedUrl(f.youtube || "");
    const image = (f.image || "").trim();

    let media = "";
    if (embed) {
      media = `<div class="media-frame"><iframe src="${embed}" title="${title}" loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`;
    } else if (image) {
      media = `<div class="media-frame"><img src="${escapeHtml(image)}" alt="${title}" loading="lazy" /></div>`;
    }

    const links = url
      ? `<a class="icon-link" href="${escapeHtml(url)}" target="_blank" rel="noreferrer" aria-label="Open link">
           <i class="bi ${type === "youtube" ? "bi-youtube" : "bi-box-arrow-up-right"}"></i></a>`
      : "";

    const card = document.createElement("article");
    card.className = "featured-card";
    card.innerHTML = `
      <div class="featured-head">
        <h3>${title}</h3>
        <span class="type-badge">${escapeHtml(embed ? "video" : type)}</span>
      </div>
      ${description ? `<p>${description}</p>` : ""}
      ${media}
      <div class="card-links">${links}</div>
    `;
    attachSpotlight(card);
    window.__observeReveal(card);
    grid.appendChild(card);
  }
}

function renderProjects(items) {
  const grid = $("projectsGrid");
  grid.innerHTML = "";

  if (!Array.isArray(items) || items.length === 0) {
    $("projectsEmpty").style.display = "block";
    return;
  }
  $("projectsEmpty").style.display = "none";

  for (const p of items) {
    const title = escapeHtml(p.title || "Untitled project");
    const description = escapeHtml(p.description || "");
    const href = (p.url || "").trim();
    const repo = (p.repo || "").trim();
    const tags = (Array.isArray(p.tags) ? p.tags : []).slice(0, 8);

    const chips = tags.map((t) => `<span class="chip">${escapeHtml(String(t))}</span>`).join("");
    const links = [
      href ? `<a class="icon-link" href="${escapeHtml(href)}" target="_blank" rel="noreferrer" aria-label="Live site"><i class="bi bi-box-arrow-up-right"></i></a>` : "",
      repo ? `<a class="icon-link" href="${escapeHtml(repo)}" target="_blank" rel="noreferrer" aria-label="Repository"><i class="bi bi-github"></i></a>` : "",
    ].filter(Boolean).join("");

    const card = document.createElement("article");
    card.className = "project-card";
    card.innerHTML = `
      <div class="project-top">
        <i class="bi bi-folder2-open folder-icon"></i>
        <div class="card-links">${links || `<span class="empty-note">No links yet</span>`}</div>
      </div>
      <h3>${title}</h3>
      <p>${description}</p>
      ${chips ? `<div class="chip-row">${chips}</div>` : ""}
    `;
    attachSpotlight(card);
    attachTilt(card);
    window.__observeReveal(card);
    grid.appendChild(card);
  }
}

// ============================================================
// Live GitHub stats
// ============================================================
async function loadGitHub() {
  const USER = "jt-mack";
  try {
    const [user, repos] = await Promise.all([
      fetch(`https://api.github.com/users/${USER}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      fetch(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=100`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    ]);

    const langs = new Set(repos.map((r) => r.language).filter(Boolean));
    const years = new Date().getFullYear() - new Date(user.created_at).getFullYear();
    const lastPush = repos.length
      ? new Date(Math.max(...repos.map((r) => +new Date(r.pushed_at))))
      : null;
    const daysAgo = lastPush ? Math.round((Date.now() - lastPush) / 86400000) : null;

    const set = (k, v) => { document.querySelector(`[data-stat="${k}"]`).textContent = v; };
    set("repos", user.public_repos);
    set("langs", langs.size);
    set("years", `${years}+`);
    set("latest", daysAgo === null ? "–" : daysAgo === 0 ? "today" : `${daysAgo}d ago`);

    const LANG_COLORS = {
      Python: "#3572A5", TypeScript: "#3178c6", JavaScript: "#f1e05a",
      CSS: "#663399", HTML: "#e34c26", Go: "#00ADD8", Rust: "#dea584",
    };

    const wrap = $("ghRepos");
    wrap.innerHTML = "";
    for (const r of repos.filter((r) => !r.fork).slice(0, 6)) {
      const a = document.createElement("a");
      a.className = "gh-repo";
      a.href = r.html_url;
      a.target = "_blank";
      a.rel = "noreferrer";
      a.innerHTML = `
        <span class="gh-repo-name"><i class="bi bi-git"></i> ${escapeHtml(r.name)}</span>
        <span class="gh-repo-desc">${escapeHtml(r.description || "No description (yet).")}</span>
        <span class="gh-repo-meta">
          ${r.language ? `<span><span class="lang-dot" style="background:${LANG_COLORS[r.language] || "var(--accent)"}"></span>${escapeHtml(r.language)}</span>` : ""}
          <span><i class="bi bi-star"></i> ${r.stargazers_count}</span>
          <span><i class="bi bi-clock-history"></i> ${new Date(r.pushed_at).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</span>
        </span>
      `;
      window.__observeReveal(a);
      wrap.appendChild(a);
    }
  } catch (e) {
    console.warn("GitHub API unavailable:", e);
    $("ghStats").innerHTML = `<div class="empty-note" style="grid-column: 1 / -1;">
      GitHub stats unavailable right now — <a href="https://github.com/${USER}" target="_blank" rel="noreferrer">see the real thing</a>.
    </div>`;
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
  }
})();

// ============================================================
// Spotlight on static skill cards
// ============================================================
document.querySelectorAll(".skill-card").forEach(attachSpotlight);

// ============================================================
// Footer year + boot
// ============================================================
$("year").textContent = new Date().getFullYear();

(async function boot() {
  try {
    renderFeatured(await loadJson("./assets/js/data/featured.json"));
  } catch (e) {
    console.warn(e);
    $("featuredEmpty").style.display = "block";
  }

  try {
    renderProjects(await loadJson("./assets/js/data/projects.json"));
  } catch (e) {
    console.warn(e);
    $("projectsEmpty").style.display = "block";
  }

  loadGitHub();
})();
