(() => {
const S = window.SITE || {};
const $ = (sel, root = document) => root.querySelector(sel)
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else n.setAttribute(k, v);
    }
    kids.flat().forEach((k) => k != null && n.append(k));
    return n;
  };


  /* ---------- Basic content ---------- */
  $$("[data-name]").forEach((n) => (n.textContent = S.name));
  $("[data-tagline]").textContent = S.tagline || "";
  $("[data-about]").textContent = S.about || "";
  $("[data-year]").textContent = new Date().getFullYear();
  document.title = `${S.name} · Portfolio`;
  $$("[data-github]").forEach((a) => (a.href = S.links.github));
  $$("[data-linkedin]").forEach((a) => (a.href = S.links.linkedin));
  if (S.photo) {
    const img = $("[data-photo]");
    img.src = S.photo;
    img.alt = `Photo of ${S.name}`;
    $("[data-portrait]").hidden = false;
  }
  if (S.links.email) {
    const m = $("[data-email]");
    m.href = `mailto:${S.links.email}`;
    m.hidden = false;
  }

    /* ---------- Mobile menu + active nav ---------- */
  const toggle = $(".menu-toggle");
  const nav = $("#nav");
    const setMenuOpen = (open) => {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
    };
    toggle.addEventListener("click", () => setMenuOpen(!nav.classList.contains("open")));
  $$("a", nav).forEach((a) =>
    a.addEventListener("click", () => {
        setMenuOpen(false);
    })
  );
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 980) setMenuOpen(false);
    });
  const spy = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        $$("a", nav).forEach((a) => a.classList.toggle("active", a.hash === `#${e.target.id}`));
      }),
    { rootMargin: "-45% 0px -50% 0px" }
  );
  $$("main section[id]").forEach((s) => spy.observe(s));

    /* ---------- Projects carousel ---------- */
  const projects = S.projects || [];
  const track = $("[data-track]");
  const dots = $("[data-dots]");
  const prev = $("[data-prev]");
  const next = $("[data-next]");
  const counter = $("[data-counter]");
  let index = 0;

  projects.forEach((p, i) => {
    const art = el("div", { class: "slide-art" });
    if (p.image) art.append(el("img", { src: p.image, alt: `Screenshot of ${p.title}`, loading: "lazy" }));
    else if (p.logo) art.append(el("img", { class: "logo", src: p.logo, alt: `${p.title} logo`, loading: "lazy" }));
    else art.append(el("span", { class: "mono", "aria-hidden": "true", text: p.title.trim()[0] || "•" }));

    const links = el("div", { class: "slide-links" });
    if (p.demo) links.append(el("a", { href: p.demo, target: "_blank", rel: "noopener", text: "View live" }));
    if (p.repo) links.append(el("a", { href: p.repo, target: "_blank", rel: "noopener", text: "View code" }));

    track.append(
      el("li", { class: "slide", role: "group", "aria-roledescription": "slide", "aria-label": `${i + 1} of ${projects.length}: ${p.title}` },
        art,
        el("div", { class: "slide-body" },
          p.status ? el("span", { class: "status", text: p.status }) : null,
          el("h3", { text: p.title }),
          el("p", { text: p.summary }),
          el("ul", { class: "tags" }, (p.tags || []).map((t) => el("li", { text: t }))),
          links
        )
      )
    );
    const d = el("button", { class: "dot", role: "tab", "aria-label": `Show ${p.title}` });
    d.addEventListener("click", () => go(i));
    dots.append(d);
  });

    function go(i) {
    index = Math.max(0, Math.min(projects.length - 1, i));
    track.style.transform = `translateX(-${index * 100}%)`;
    $$(".slide", track).forEach((s, j) => {
      s.setAttribute("aria-hidden", j !== index);
      $$("a", s).forEach((a) => (a.tabIndex = j === index ? 0 : -1));
    });
    $$(".dot", dots).forEach((d, j) => d.setAttribute("aria-selected", j === index));
    prev.disabled = index === 0;
    next.disabled = index === projects.length - 1;
    counter.textContent = `${index + 1} / ${projects.length}`;
  }
  prev.addEventListener("click", () => go(index - 1));
  next.addEventListener("click", () => go(index + 1));
  $(".carousel").addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") go(index - 1);
    if (e.key === "ArrowRight") go(index + 1);
  });
  // Swipe on touch screens
  let startX = null;
  track.addEventListener("pointerdown", (e) => (startX = e.clientX));
  track.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
    startX = null;
  });
  if (projects.length) go(0);

    /* ---------- Live GitHub repos ---------- */
  const repoList = $("[data-repos]");
  const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  const CACHE = "gh-repos-cache";
  const FRESH_FOR = 60 * 60 * 1000; // reuse GitHub's answer for an hour

  const repoCard = (name, url, description, meta) =>
    el("li", { class: "repo" },
      el("a", { href: url, target: "_blank", rel: "noopener", text: name }),
      el("p", { text: description || "No description yet." }),
      el("div", { class: "meta" }, meta)
    );

  function renderRepos(repos) {
    const list = repos.filter((r) => !r.fork).slice(0, 6);
    if (!list.length) return repoList.replaceChildren(el("li", { class: "repo note", text: "No public repositories yet. New ones will show up here automatically." }));
    repoList.replaceChildren(
      ...list.map((r) =>
        repoCard(r.name, r.html_url, r.description, [
          r.language ? el("span", { class: "lang", text: r.language }) : null,
          r.stargazers_count ? el("span", { text: `★ ${r.stargazers_count}` }) : null,
          el("span", { text: `Updated ${fmtDate(r.pushed_at || r.updated_at)}` }),
        ])
      )
    );
  }

  // When GitHub can't be reached, show the projects from content.js instead of an error.
  function renderFeatured() {
    const featured = (S.projects || []).filter((p) => p.repo && p.repo !== S.links.github);
    repoList.replaceChildren(
      el("li", { class: "repo note", text: "GitHub's live list isn't available right now, so here are my featured repositories." }),
      ...featured.map((p) => repoCard(p.repo.split("/").pop(), p.repo, p.summary, [(p.tags || [])[0] ? el("span", { class: "lang", text: p.tags[0] }) : null]))
    );
  }

  (async () => {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(CACHE) || "null"); } catch {}
    if (cached && Date.now() - cached.t < FRESH_FOR) return renderRepos(cached.data);
    try {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(S.links.githubUser)}/repos?sort=pushed&per_page=30`, {
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      try { localStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), data })); } catch {}
      renderRepos(data);
    } catch {
      // An old copy beats no copy; otherwise fall back to the featured projects.
      if (cached) renderRepos(cached.data);
      else renderFeatured();
    }
  })();

    /* ---------- Reading shelf ---------- */
  const spineColors = ["#39ff88", "#2a2e32", "#9aa3a9", "#1f9c55", "#4a5157"];
  const shelf = $("[data-books]");
  let books = [];

  function renderBooks() {
    if (!books.length) return shelf.replaceChildren(el("li", { class: "empty", text: "Nothing on the nightstand right now." }));
    shelf.replaceChildren(
      ...books.map((b, i) => {
        const pct = Math.max(0, Math.min(100, Number(b.progress) || 0));
        const c = spineColors[i % spineColors.length];
        const light = ["#39ff88", "#9aa3a9"].includes(c);
        return el("li", { class: "book" },
          el("div", { class: "spine", style: `--c:${c};color:${light ? "#141618" : "#e3e8e6"}`, "aria-hidden": "true", text: (b.title || "?")[0] }),
          el("div", {},
            el("h3", { text: b.title }),
            el("p", { class: "by", text: b.author }),
            el("div", { class: "progress", role: "progressbar", "aria-valuenow": pct, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": `Progress on ${b.title}` },
              el("span", { style: `width:${pct}%` })
            ),
            el("div", { class: "pct", text: pct >= 100 ? "Finished" : `${pct}% read` }),
            b.note ? el("p", { class: "note", text: b.note }) : null
          )
        );
      })
    );
  }

  (async () => {
    try {
      const res = await fetch(S.repo.booksPath, { cache: "no-store" });
      if (!res.ok) throw new Error(res.status);
      books = await res.json();
      renderBooks();
    } catch {
      shelf.replaceChildren(el("li", { class: "empty", text: "The bookshelf couldn't load. Open the site through a web server (like Live Server), not straight from the file." }));
    }
  })();
})();