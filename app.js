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

    /* ---------- Owner tools (shared by every editor) ----------
     Anyone can open an editor, but only a GitHub token belonging to the repo
     owner can save. GitHub checks the token on every save, so the lock is
     enforced by GitHub, not by this page. */
  const R = S.repo;
  const TOKEN_KEY = "owner-token";
  const signinDlg = $("[data-signin-dialog]");
  const tokenInput = $("#gh-token");
  let afterUnlock = null; // what to open once you've signed in

  const getToken = () => sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
  const forgetToken = () => { sessionStorage.removeItem(TOKEN_KEY); localStorage.removeItem(TOKEN_KEY); };
  const say = (dlg, msg, kind = "") => {
    const status = $(".editor-status", dlg);
    status.textContent = msg;
    status.className = `editor-status ${kind}`;
  };
  const fail = (dlg, err) => say(dlg, err instanceof TypeError ? "Couldn't reach GitHub. Check your connection and try again." : err.message, "error");
  const gh = (path, opts = {}) =>
    fetch(`https://api.github.com${path}`, {
      ...opts,
      headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${getToken()}` },
    });

  // GitHub wants file contents in base64. These handle any text (emoji, accents) and binary files like PDFs.
  const bytesToBase64 = (bytes) => {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  const toBase64 = (text) => bytesToBase64(new TextEncoder().encode(text));

    const contentsUrl = (path) => `/repos/${R.owner}/${R.name}/contents/${path.split("/").map(encodeURIComponent).join("/")}`;
  const explain = (status) =>
    ({
      401: "GitHub says the token is no longer valid. Sign out and unlock again.",
      403: `This token can't write to ${R.owner}/${R.name}. Give it Contents: read and write on that repo.`,
      404: `This token can't write to ${R.owner}/${R.name}. Give it Contents: read and write on that repo.`,
      409: "This file changed somewhere else. Reload the page and try again.",
      422: "GitHub rejected the file. If it's a PDF, check it's under 20 MB.",
    })[status] || `GitHub didn't accept the save (error ${status}). Try again in a moment.`;

  // Create or update one file in the repo. GitHub needs the current version's sha
  // to update a file, which also stops two saves silently overwriting each other.
  async function putFile(path, base64, message) {
    const existing = await gh(`${contentsUrl(path)}?ref=${encodeURIComponent(R.branch)}`);
    const sha = existing.ok ? (await existing.json()).sha : undefined;
    const res = await gh(contentsUrl(path), {
      method: "PUT",
      body: JSON.stringify({ message, content: base64, branch: R.branch, sha }),
    });
    if (!res.ok) throw new Error(explain(res.status));
  }

  // Owner mode shows the edit buttons. It turns on at #edit, or once you've unlocked on this device.
  function applyOwnerMode() {
    const on = /^#edit(-shelf)?$/.test(location.hash) || Boolean(getToken());
    $$("[data-owner-only]").forEach((n) => (n.hidden = !on));
  }

  function requireOwner(next) {
    if (getToken()) return next();
    afterUnlock = next;
    say(signinDlg, "");
    signinDlg.showModal();
  }

  applyOwnerMode();
  window.addEventListener("hashchange", applyOwnerMode);

    $$("dialog [data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
  $("[data-signout]").addEventListener("click", () => {
    forgetToken();
    if (/^#edit/.test(location.hash)) location.hash = "top";
    applyOwnerMode();
  });

  $("[data-unlock]").addEventListener("click", async () => {
    const token = tokenInput.value.trim();
    if (!token) return say(signinDlg, "Paste your GitHub token first.", "error");
    ($("#gh-remember").checked ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
    say(signinDlg, "Checking with GitHub…");
    try {
      const res = await gh("/user");
      if (!res.ok) throw new Error("That token didn't work. Check it was copied fully and hasn't expired.");
      const me = await res.json();
      if (me.login.toLowerCase() !== R.owner.toLowerCase()) throw new Error("That token belongs to a different GitHub account, so it can't edit this site.");
      tokenInput.value = "";
      $("[data-owner-label]").textContent = `Editing as ${me.login}`;
      signinDlg.close();
      applyOwnerMode();
      if (afterUnlock) afterUnlock();
      afterUnlock = null;
    } catch (err) {
      forgetToken();
      fail(signinDlg, err);
    }
  });

    /* ---------- Shelf editor ---------- */
  const shelfDlg = $("[data-shelf-dialog]");
  const editList = $("[data-edit-list]");

  function field(label, input, cls = "") {
    const id = `f-${Math.random().toString(36).slice(2, 8)}`;
    input.id = id;
    return el("div", { class: `field ${cls}` }, el("label", { for: id, text: label }), input);
  }

  function addRow(b = { title: "", author: "", progress: 0, note: "" }) {
    const li = el("li", { class: "edit-book" },
      field("Title", el("input", { name: "title", value: b.title, maxlength: "120" })),
      field("Author", el("input", { name: "author", value: b.author, maxlength: "120" })),
      field("% read", el("input", { name: "progress", type: "number", min: "0", max: "100", step: "1", value: b.progress })),
      field("Note (optional)", el("input", { name: "note", value: b.note || "", maxlength: "200" }), "wide")
    );
    const remove = el("button", { class: "link-btn remove", type: "button", text: "Remove" });
    remove.addEventListener("click", () => li.remove());
    li.append(remove);
    editList.append(li);
    return li;
  }

  $("[data-edit-shelf]").addEventListener("click", () =>
    requireOwner(() => {
      say(shelfDlg, "");
      editList.replaceChildren();
      books.forEach((b) => addRow(b));
      shelfDlg.showModal();
    })
  );
  $("[data-add-book]").addEventListener("click", () => addRow().querySelector("input").focus());

  $("[data-save-shelf]").addEventListener("click", async () => {
    const next = $$(".edit-book", editList).map((li) => ({
      title: li.querySelector("[name=title]").value.trim(),
      author: li.querySelector("[name=author]").value.trim(),
      progress: Math.max(0, Math.min(100, Math.round(Number(li.querySelector("[name=progress]").value) || 0))),
      note: li.querySelector("[name=note]").value.trim(),
    }));
    if (next.some((b) => !b.title)) return say(shelfDlg, "Every book needs a title. Remove empty rows or fill them in.", "error");
    say(shelfDlg, "Saving to GitHub…");
    try {
      await putFile(R.booksPath, toBase64(JSON.stringify(next, null, 2) + "\n"), "Update bookshelf");
      books = next;
      renderBooks();
      say(shelfDlg, "Saved. The shelf is updated here now; everyone else sees it within a few minutes.", "ok");
    } catch (err) {
      fail(shelfDlg, err);
    }
  });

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

    /* ---------- Post editor ---------- */
  const postDlg = $("[data-post-dialog]");
  const pe = (id) => $(`#pe-${id}`);
  const preview = $("[data-body-preview]");
  const previewBtn = $("[data-toggle-preview]");
  const unpublishBtn = $("[data-unpublish]");
  let editing = null; // the post being edited, or null for a new one

  const slugify = (text) =>
    text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "post";
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  function showPreview(on) {
    previewBtn.setAttribute("aria-pressed", on);
    previewBtn.textContent = on ? "Keep writing" : "Preview";
    pe("body").hidden = on;
    preview.hidden = !on;
    if (on) preview.replaceChildren(renderMarkdown(pe("body").value));
  }
  previewBtn.addEventListener("click", () => showPreview(pe("body").hidden === false));

  async function openPostEditor(post) {
    editing = post || null;
    $("#post-editor-h").textContent = post ? "Edit post" : "New post";
    pe("title").value = post ? post.title : "";
    pe("type").value = post ? post.type : "thoughts";
    pe("date").value = post ? post.date : today();
    pe("tags").value = post ? (post.tags || []).join(", ") : "";
    pe("summary").value = post ? post.summary : "";
    pe("body").value = "";
    pe("pdf").value = "";
    $("[data-pdf-current]").textContent = post && post.pdf ? `Attached now: ${post.pdf}. Choose a file to replace it.` : "";
    unpublishBtn.hidden = !post;
    unpublishBtn.textContent = "Unpublish";
    showPreview(false);
    say(postDlg, "");
    postDlg.showModal();
    if (post) {
      try {
        pe("body").value = bodyCache[post.slug] ?? (await (await fetch(`posts/${post.slug}.md`, { cache: "no-store" })).text());
      } catch {
        say(postDlg, "Couldn't load this post's text. Close and try again.", "error");
      }
    }
    pe("title").focus();
  }

  $("[data-new-post]").addEventListener("click", () => requireOwner(() => openPostEditor(null)));
  $("[data-post-edit]").addEventListener("click", () => requireOwner(() => openPostEditor(current)));

    $("[data-publish]").addEventListener("click", async () => {
    const title = pe("title").value.trim();
    const body = pe("body").value.trim();
    const file = pe("pdf").files[0];
    if (!title) return say(postDlg, "Give the post a title.", "error");
    if (!body) return say(postDlg, "Write the post before publishing.", "error");
    if (file && file.size > 20 * 1024 * 1024) return say(postDlg, "That PDF is over 20 MB. Compress it or link to it instead.", "error");

    let slug = editing ? editing.slug : slugify(title);
    if (!editing) {
      const base = slug;
      for (let n = 2; posts.some((p) => p.slug === slug); n++) slug = `${base}-${n}`;
    }
    const entry = {
      slug,
      title,
      type: pe("type").value,
      date: pe("date").value || today(),
      tags: pe("tags").value.split(",").map((t) => t.trim()).filter(Boolean),
      summary: pe("summary").value.trim(),
      pdf: editing ? editing.pdf || "" : "",
    };
    try {
      if (file) {
        say(postDlg, "Uploading the PDF…");
        entry.pdf = `papers/${slug}.pdf`;
        await putFile(entry.pdf, bytesToBase64(new Uint8Array(await file.arrayBuffer())), `Add paper: ${title}`);
      }
      say(postDlg, "Saving the post…");
      await putFile(`posts/${slug}.md`, toBase64(body + "\n"), `${editing ? "Update" : "Publish"} post: ${title}`);
      const next = [entry, ...posts.filter((p) => p.slug !== slug)].sort((a, b) => b.date.localeCompare(a.date));
      await putFile(POSTS, toBase64(JSON.stringify(next, null, 2) + "\n"), `Update post list: ${title}`);
      posts = next;
      bodyCache[slug] = body;
      renderPostList();
      say(postDlg, "Published. It's live here now; everyone else sees it within a few minutes.", "ok");
      setTimeout(() => {
        postDlg.close();
        if (location.hash === `#post-${slug}`) openPost(slug);
        else location.hash = `post-${slug}`;
      }, 1200);
    } catch (err) {
      fail(postDlg, err);
    }
  });

  // Unpublishing takes the post off the site but keeps its file in the repo, in case you want it back.
  let confirmTimer = null;
  unpublishBtn.addEventListener("click", async () => {
    if (!confirmTimer) {
      unpublishBtn.textContent = "Click again to unpublish";
      confirmTimer = setTimeout(() => { unpublishBtn.textContent = "Unpublish"; confirmTimer = null; }, 4000);
      return;
    }
    clearTimeout(confirmTimer);
    confirmTimer = null;
    say(postDlg, "Unpublishing…");
    try {
      const next = posts.filter((p) => p.slug !== editing.slug);
      await putFile(POSTS, toBase64(JSON.stringify(next, null, 2) + "\n"), `Unpublish post: ${editing.title}`);
      posts = next;
      renderPostList();
      postDlg.close();
      location.hash = "writing";
    } catch (err) {
      fail(postDlg, err);
    }
  });

    /* ---------- Writing (blog) ---------- */
  const TYPES = { research: "Research paper", thoughts: "Thoughts on AI" };
  const POSTS = "posts/index.json";
  const listView = $("[data-post-list-view]");
  const postView = $("[data-post-view]");
  const postList = $("[data-post-list]");
  const search = $("[data-post-search]");
  const bodyCache = {}; // post text you've just saved, shown before GitHub Pages catches up
  let posts = [];
  let filter = "all";
  let current = null;

  // Dates like "2026-12-20" are read as midnight UTC, which is the previous day in
  // the Americas. Adding midday keeps the date the same everywhere.
  const fmtDay = (d) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });

  if (S.learning && S.learning.length) {
    const learning = $("[data-learning]");
    learning.append(el("span", { text: "Currently learning" }), ...S.learning.map((t) => el("span", { class: "learning-topic", text: t })));
    learning.hidden = false;
  }

  function renderPostList() {
    const q = search.value.trim().toLowerCase();
    const shown = posts
      .filter((p) => filter === "all" || p.type === filter)
      .filter((p) => !q || [p.title, p.summary, ...(p.tags || [])].join(" ").toLowerCase().includes(q));
    if (!posts.length) return postList.replaceChildren(el("li", { class: "empty", text: "No posts yet. The first one is on its way." }));
    if (!shown.length) return postList.replaceChildren(el("li", { class: "empty", text: "No posts match. Try another word or filter." }));
    postList.replaceChildren(
      ...shown.map((p) =>
        el("li", { class: `post-card ${p.type}` },
          el("a", { href: `#post-${p.slug}` },
            el("p", { class: "post-meta" }, el("span", { class: "type", text: TYPES[p.type] || p.type }), el("time", { datetime: p.date, text: fmtDay(p.date) })),
            el("h3", { text: p.title }),
            el("p", { class: "summary", text: p.summary }),
            el("ul", { class: "tags" }, (p.tags || []).map((t) => el("li", { text: t })))
          )
        )
      )
    );
  }

  $$("[data-filter]").forEach((chip) =>
    chip.addEventListener("click", () => {
      filter = chip.dataset.filter;
      $$("[data-filter]").forEach((c) => c.setAttribute("aria-pressed", c === chip));
      renderPostList();
    })

  );
  search.addEventListener("input", renderPostList);

    async function openPost(slug) {
    const p = posts.find((x) => x.slug === slug);
    if (!p) return;
    current = p;
    listView.hidden = true;
    postView.hidden = false;
    $("[data-post-title]").textContent = p.title;
    $("[data-post-tags]").replaceChildren(...(p.tags || []).map((t) => el("li", { text: t })));
    const pdf = $("[data-post-pdf]");
    pdf.hidden = !p.pdf;
    if (p.pdf) pdf.href = p.pdf;
    const meta = $("[data-post-meta]");
    meta.replaceChildren(el("span", { class: "type", text: TYPES[p.type] || p.type }), el("time", { datetime: p.date, text: fmtDay(p.date) }));
    document.title = `${p.title} · ${S.name}`;
    $("#writing").scrollIntoView();
    $("[data-post-title]").focus({ preventScroll: true });

    const body = $("[data-post-body]");
    body.replaceChildren(el("p", { class: "hint", text: "Loading…" }));
    try {
      let text = bodyCache[slug];
      if (text == null) {
        const res = await fetch(`posts/${slug}.md`, { cache: "no-store" });
        if (!res.ok) throw new Error(res.status);
        text = await res.text();
      }
      if (current !== p) return; // the reader moved on while this loaded
      body.replaceChildren(renderMarkdown(text));
      const minutes = Math.max(1, Math.round(text.split(/\s+/).length / 220));
      meta.append(el("span", { text: `${minutes} min read` }));
    } catch {
      body.replaceChildren(el("p", { class: "empty", text: "This post couldn't load. Refresh the page to try again." }));
    }
    loadComments(p);
  }

  function closePost() {
    current = null;
    postView.hidden = true;
    listView.hidden = false;
    $("[data-comments]").replaceChildren();
    document.title = `${S.name} · Portfolio`;
  }

  // Each post has its own address (#post-its-slug) so it can be shared and bookmarked.
  function route() {
    const m = location.hash.match(/^#post-([a-z0-9-]+)$/);
    if (m) openPost(m[1]);
    else if (current) closePost();
    applyOwnerMode();
  }
  addEventListener("hashchange", route);
  $("[data-post-back]").addEventListener("click", () => (location.hash = "writing"));

    $("[data-post-share]").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const url = `${location.origin}${location.pathname}#post-${current.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      btn.textContent = "Link copied";
    } catch {
      btn.textContent = "Copy the address bar instead";
    }
    setTimeout(() => (btn.textContent = "Copy link"), 2500);
  });

  // Comments and reactions use giscus, which stores them in GitHub Discussions.
  function loadComments(p) {
    const box = $("[data-comments]");
    box.replaceChildren();
    const c = S.comments || {};
    if (!c.repoId || !c.categoryId) return;
    box.append(el("h4", { text: "Discussion" }), el("p", { class: "hint", text: "React or leave a comment with your GitHub account." }));
    const script = document.createElement("script");
    const attrs = {
      src: "https://giscus.app/client.js", "data-repo": c.repo, "data-repo-id": c.repoId,
      "data-category": c.category, "data-category-id": c.categoryId,
      "data-mapping": "specific", "data-term": p.slug, "data-reactions-enabled": "1",
      "data-input-position": "top", "data-theme": "transparent_dark", "data-lang": "en",
      "data-loading": "lazy", crossorigin: "anonymous",
    };
    Object.entries(attrs).forEach(([k, v]) => script.setAttribute(k, v));
    script.async = true;
    box.append(script);
  }

  (async () => {
    try {
      const res = await fetch(POSTS, { cache: "no-store" });
      if (!res.ok) throw new Error(res.status);
      posts = await res.json();
    } catch {
      posts = [];
    }
    renderPostList();
    route();
  })();
})();