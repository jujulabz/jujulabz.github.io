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
  const aboutBox = $("[data-about]");
  [].concat(S.about || []).forEach((para) => aboutBox.append(el("p", { text: para })));
  const facts = $("[data-facts]");
  (S.facts || []).forEach((f) => facts.append(el("div", { class: "fact" }, el("dt", { text: f.label }), el("dd", { text: f.value }))));
  if (!facts.children.length) $(".about-facts").hidden = true;
  $("[data-year]").textContent = new Date().getFullYear();
  document.title = `${S.name} · Portfolio`;
  const certList = $("[data-certs]");
  if (certList) {
    (S.certifications || []).forEach((c) => {
      const link = (kids) => c.url ? el("a", { href: c.url, target: "_blank", rel: "noopener" }, kids) : kids;
      const dates = [c.issued && `Issued ${c.issued}`, c.expires && `Expires ${c.expires}`].filter(Boolean).join(" · ");
      certList.append(el("li", { class: "cert" },
        c.badge ? link(el("img", { class: "cert-badge", src: c.badge, alt: `${c.name} badge`, loading: "lazy" })) : null,
        el("div", { class: "cert-info" },
          el("h3", { class: "cert-name" }, link(c.name)),
          c.issuer ? el("p", { class: "cert-meta", text: c.issuer }) : null,
          dates ? el("p", { class: "cert-meta", text: dates }) : null
        )
      ));
    });
  }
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
    const note = $("[data-email-note]");
    m.href = `mailto:${S.links.email}`;
    m.hidden = false;
    // mailto: does nothing when no desktop mail app is set up (common with webmail),
    // so also copy the address and show it on screen.
    m.addEventListener("click", () => {
      note.textContent = `${S.links.email}`;
      note.hidden = false;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(S.links.email)
          .then(() => (note.textContent = `Copied to clipboard: ${S.links.email}`))
          .catch(() => {});
      }
    });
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
  const bookcase = $("[data-finished]");
  let books = [];

  const isDone = (b) => (Number(b.progress) || 0) >= 100;

  // A coloured spine with the first letter: shown when a book has no cover, or its cover fails to load.
  function spine(b, i) {
    const c = spineColors[i % spineColors.length];
    const light = ["#39ff88", "#9aa3a9"].includes(c);
    return el("div", { class: "spine", style: `--c:${c};color:${light ? "#141618" : "#e3e8e6"}`, "aria-hidden": "true", text: (b.title || "?")[0] });
  }

  // The book's cover image, falling back to a spine. `alt` is empty where the title is already printed beside it.
  function coverOf(b, i, alt = "") {
    if (!b.cover) return spine(b, i);
    const img = el("img", { class: "cover", src: b.cover, alt, loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" });
    img.addEventListener("error", () => img.replaceWith(spine(b, i)), { once: true });
    return img;
  }

  const finishedNote = $("[data-finished-note]");
  let pickedBook = null;

  const finishedWhen = (b) =>
    b.finished ? `, finished ${new Date(b.finished + "T00:00").toLocaleDateString(undefined, { month: "short", year: "numeric" })}` : "";

  // The card under the bookcase: title, author, when it was finished and its note.
  function showFinishedNote() {
    finishedNote.hidden = !pickedBook;
    if (!pickedBook) return finishedNote.replaceChildren();
    const b = pickedBook;
    finishedNote.replaceChildren(
      el("h4", { text: b.title }),
      el("p", { class: "by", text: (b.author || "") + (b.author ? finishedWhen(b) : finishedWhen(b).replace(/^, f/, "F")) }),
      el("p", { class: "note", text: b.note || "No note for this one." })
    );
  }

  function renderBooks() {
    const reading = books.filter((b) => !isDone(b));
    const done = books.filter(isDone).sort((a, b) => (b.finished || "").localeCompare(a.finished || ""));

    $("[data-finished-count]").textContent = done.length ? `(${done.length})` : "";
    // Keep the open note on the same book across re-renders; otherwise start on the most recent one.
    pickedBook = done.find((b) => b.title === pickedBook?.title) || done[0] || null;
    bookcase.replaceChildren(
      ...(done.length
        ? done.map((b, i) => {
            const label = b.author ? `${b.title} by ${b.author}` : b.title;
            const btn = el("button", { type: "button", class: "book-btn", title: label + finishedWhen(b), "aria-pressed": String(b === pickedBook) },
              coverOf(b, i, label),
              b.note ? el("span", { class: "has-note", "aria-hidden": "true" }) : null
            );
            btn.addEventListener("click", () => { pickedBook = b; renderBooks(); bookcase.querySelectorAll(".book-btn")[i].focus(); });
            return el("li", {}, btn);
          })
        : [el("li", { class: "empty", text: "Finished books will line up here." })])
    );
    showFinishedNote();

    if (!reading.length) return shelf.replaceChildren(el("li", { class: "empty", text: "Nothing on the nightstand right now." }));
    shelf.replaceChildren(
      ...reading.map((b, i) => {
        const pct = Math.max(0, Math.min(100, Number(b.progress) || 0));
        return el("li", { class: "book" },
          el("div", { class: "book-art", "aria-hidden": "true" }, coverOf(b, i)),
          el("div", {},
            el("h3", { text: b.title }),
            el("p", { class: "by", text: b.author }),
            el("div", { class: "progress", role: "progressbar", "aria-valuenow": pct, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": `Progress on ${b.title}` },
              el("span", { style: `width:${pct}%` })
            ),
            el("div", { class: "pct", text: `${pct}% read` }),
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

  // A cover is either a web address (https://…) or a file in this repo (images/covers/…).
  const okCover = (v) => !v || /^https:\/\//i.test(v) || /^[\w][\w./-]*$/.test(v);

  // Look the book up on Open Library (free, no key) and return its cover address, or null.
  async function findCover(title, author) {
    const q = new URLSearchParams({ title, limit: "5", fields: "cover_i" });
    if (author) q.set("author", author);
    const res = await fetch(`https://openlibrary.org/search.json?${q}`);
    if (!res.ok) throw new Error("Open Library didn't answer. Try again in a moment, or upload a cover.");
    const hit = ((await res.json()).docs || []).find((d) => d.cover_i);
    return hit ? `https://covers.openlibrary.org/b/id/${hit.cover_i}-M.jpg` : null;
  }

  function addRow(b = { title: "", author: "", progress: 0, note: "", cover: "" }) {
    const coverInput = el("input", { name: "cover", value: b.cover || "", maxlength: "300", placeholder: "https://… or images/covers/…", spellcheck: "false" });
    const preview = el("img", { class: "cover-preview", alt: "", hidden: "" });
    const showPreview = (src = coverInput.value.trim()) => {
      preview.hidden = !src || !okCover(src);
      if (!preview.hidden) preview.src = src;
    };
    preview.addEventListener("error", () => (preview.hidden = true));
    coverInput.addEventListener("input", () => showPreview());

    const findBtn = el("button", { class: "link-btn", type: "button", text: "Find cover" });
    const uploadBtn = el("button", { class: "link-btn", type: "button", text: "Upload image" });
    const fileInput = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp", hidden: "" });

    const li = el("li", { class: "edit-book" },
      field("Title", el("input", { name: "title", value: b.title, maxlength: "120" })),
      field("Author", el("input", { name: "author", value: b.author, maxlength: "120" })),
      field("% read", el("input", { name: "progress", type: "number", min: "0", max: "100", step: "1", value: b.progress })),
      field("Note (optional)", el("input", { name: "note", value: b.note || "", maxlength: "200" }), "wide"),
      el("div", { class: "cover-row wide" },
        preview,
        el("div", { class: "cover-fields" },
          field("Cover image (optional)", coverInput),
          el("div", { class: "cover-actions" }, findBtn, uploadBtn, fileInput)
        )
      )
    );
    if (b.finished) li.dataset.finished = b.finished;
    showPreview();

    findBtn.addEventListener("click", async () => {
      const title = li.querySelector("[name=title]").value.trim();
      if (!title) return say(shelfDlg, "Type the book's title first, then Find cover.", "error");
      say(shelfDlg, `Looking up "${title}"…`);
      try {
        const url = await findCover(title, li.querySelector("[name=author]").value.trim());
        if (!url) return say(shelfDlg, `No cover found for "${title}". Check the spelling, or upload one.`, "error");
        coverInput.value = url;
        showPreview();
        say(shelfDlg, "Cover found. Save shelf to keep it.", "ok");
      } catch (err) {
        fail(shelfDlg, err);
      }
    });

    uploadBtn.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files[0];
      fileInput.value = "";
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) return say(shelfDlg, "That image is over 2 MB. A cover only needs to be about 400 pixels wide, so shrink it and try again.", "error");
      const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[file.type];
      if (!ext) return say(shelfDlg, "Covers need to be JPG, PNG or WebP images.", "error");
      const title = li.querySelector("[name=title]").value.trim() || "book";
      const path = `images/covers/${slugify(title) || "book"}-${Date.now().toString(36)}.${ext}`;
      say(shelfDlg, "Uploading cover to GitHub…");
      try {
        await putFile(path, bytesToBase64(new Uint8Array(await file.arrayBuffer())), `Add cover: ${title}`);
        coverInput.value = path;
        showPreview(URL.createObjectURL(file)); // the live site needs a minute to publish the new file
        say(shelfDlg, "Cover uploaded. Save shelf to attach it to this book.", "ok");
      } catch (err) {
        fail(shelfDlg, err);
      }
    });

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
    const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in your time zone
    const next = $$(".edit-book", editList).map((li) => {
      const b = {
        title: li.querySelector("[name=title]").value.trim(),
        author: li.querySelector("[name=author]").value.trim(),
        progress: Math.max(0, Math.min(100, Math.round(Number(li.querySelector("[name=progress]").value) || 0))),
        note: li.querySelector("[name=note]").value.trim(),
      };
      const cover = li.querySelector("[name=cover]").value.trim();
      if (cover) b.cover = cover;
      // Remember the day a book was first saved at 100%, so the bookcase shows newest finishes first.
      if (b.progress >= 100) b.finished = li.dataset.finished || today;
      return b;
    });
    if (next.some((b) => !b.title)) return say(shelfDlg, "Every book needs a title. Remove empty rows or fill them in.", "error");
    if (next.some((b) => !okCover(b.cover))) return say(shelfDlg, "A cover must be a web address starting with https:// or a file path like images/covers/book.jpg.", "error");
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
      bookcase.replaceChildren();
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
    const attached = post && paperOf(post);
    $("[data-pdf-current]").textContent = attached ? `Attached now: ${attached}. Choose a file to replace it.` : "";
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

  /* Word (.docx) import. The converter (mammoth.js) is only downloaded the first
     time you pick a Word file, and the integrity hash makes the browser refuse it
     if the CDN ever serves anything other than this exact version. */
  const MAMMOTH = {
    src: "https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js",
    integrity: "sha384-/cXAMbzovUIKbBERjPmR3SnPTh8siWr5lsvFYj1Uq4XP0yaJUZJmsh0YXyGv5P0y",
  };
  let mammothLoading = null;
  const loadMammoth = () =>
    (mammothLoading ||= new Promise((resolve, reject) => {
      const s = el("script", { src: MAMMOTH.src, integrity: MAMMOTH.integrity, crossorigin: "anonymous" });
      s.onload = () => resolve(window.mammoth);
      s.onerror = () => { mammothLoading = null; reject(new Error("Couldn't load the Word converter. Check your connection and pick the file again.")); };
      document.head.append(s);
    }));

  const isDocx = (file) => /\.docx$/i.test(file.name);

  // Turn the converter's HTML into the Markdown this site renders. DOMParser builds
  // an inert document (nothing in it runs), and only text and links are kept.
  // Images are left out: they'd be embedded in the post file and make it huge.
  function htmlToMarkdown(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    // "** bold **" doesn't render, so spaces Word left inside the bold go outside the marks.
    const mark = (text, m) => text.replace(/^(\s*)(.*?)(\s*)$/s, `$1${m}$2${m}$3`);
    const inlineMd = (n) =>
      [...n.childNodes].map((c) => {
        if (c.nodeType === Node.TEXT_NODE) return c.textContent.replace(/\s+/g, " ");
        if (c.nodeType !== Node.ELEMENT_NODE) return "";
        const inner = inlineMd(c);
        const tag = c.tagName.toLowerCase();
        if (!inner.trim()) return tag === "br" ? " " : "";
        if (tag === "strong" || tag === "b") return mark(inner, "**");
        if (tag === "em" || tag === "i") return mark(inner, "*");
        if (tag === "a" && /^(https?:|mailto:)/i.test(c.getAttribute("href") || "")) return `[${inner.trim()}](${c.getAttribute("href").replace(/[()\s]/g, encodeURIComponent)})`;
        return inner;
      }).join("");
    const blocks = [];
    const walk = (parent) => {
      for (const n of parent.children) {
        const tag = n.tagName.toLowerCase();
        const text = () => inlineMd(n).trim();
        if (/^h[1-6]$/.test(tag)) { if (text()) blocks.push(`${"#".repeat(Math.min(4, +tag[1]))} ${text()}`); }
        else if (tag === "p") { if (text()) blocks.push(text()); }
        else if (tag === "ul" || tag === "ol") {
          const items = [...n.children].filter((li) => li.tagName === "LI").map((li, i) => `${tag === "ol" ? `${i + 1}.` : "-"} ${inlineMd(li).trim()}`);
          if (items.length) blocks.push(items.join("\n"));
        } else if (tag === "blockquote") { if (text()) blocks.push(`> ${text()}`); }
        else if (tag === "table") {
          // Tables have no Markdown here, so each row becomes a line with cells separated by " · ".
          const rows = [...n.querySelectorAll("tr")].map((tr) => [...tr.children].map((td) => inlineMd(td).trim()).filter(Boolean).join(" · ")).filter(Boolean);
          rows.forEach((r) => blocks.push(r));
        } else walk(n);
      }
    };
    walk(doc.body);
    return blocks.join("\n\n");
  }

  pe("pdf").addEventListener("change", async () => {
    const file = pe("pdf").files[0];
    if (!file || !isDocx(file)) return;
    if (pe("body").value.trim() && !confirm("Replace what's in the Post box with the text of this Word document?")) return;
    say(postDlg, "Reading the Word document…");
    try {
      const mammoth = await loadMammoth();
      const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
      const md = htmlToMarkdown(value);
      if (!md) throw new Error("That Word document has no text to import. It'll still be attached as a download.");
      pe("body").value = md;
      if (!pe("title").value.trim()) pe("title").value = file.name.replace(/\.docx$/i, "").replace(/[_-]+/g, " ").trim();
      showPreview(true);
      say(postDlg, "Imported. Check the preview, then publish. Pictures from the document aren't included.", "ok");
    } catch (err) {
      fail(postDlg, err);
    }
  });

  $("[data-new-post]").addEventListener("click", () => requireOwner(() => openPostEditor(null)));
  $("[data-post-edit]").addEventListener("click", () => requireOwner(() => openPostEditor(current)));

    $("[data-publish]").addEventListener("click", async () => {
    const title = pe("title").value.trim();
    const body = pe("body").value.trim();
    const file = pe("pdf").files[0];
    if (!title) return say(postDlg, "Give the post a title.", "error");
    if (file && !/\.(pdf|docx)$/i.test(file.name)) return say(postDlg, "Attach a PDF or a Word .docx file. For an older .doc, save it as .docx in Word first.", "error");
    if (file && file.size > 20 * 1024 * 1024) return say(postDlg, "That file is over 20 MB. Compress it or link to it instead.", "error");
    if (!body && !file && !(editing && paperOf(editing))) return say(postDlg, "Write the post or attach a paper before publishing.", "error");
    if (!body && !pe("summary").value.trim()) return say(postDlg, "Add a short summary. With no post text, it's what readers see above the paper.", "error");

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
      paper: editing ? paperOf(editing) : "",
    };
    try {
      if (file) {
        say(postDlg, "Uploading the paper…");
        entry.paper = `papers/${slug}.${file.name.split(".").pop().toLowerCase()}`;
        await putFile(entry.paper, bytesToBase64(new Uint8Array(await file.arrayBuffer())), `Add paper: ${title}`);
      }
      if (!entry.paper) delete entry.paper;
      say(postDlg, "Saving the post…");
      await putFile(`posts/${slug}.md`, toBase64(body ? body + "\n" : ""), `${editing ? "Update" : "Publish"} post: ${title}`);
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
  // A post's attached paper. Older posts saved it as "pdf".
  const paperOf = (p) => p.paper || p.pdf || "";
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

  const disqusName = (S.disqus || {}).shortname;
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
            el("p", { class: "post-meta" },
              el("span", { class: "type", text: TYPES[p.type] || p.type }),
              el("time", { datetime: p.date, text: fmtDay(p.date) }),
              disqusName ? el("span", { class: "disqus-comment-count", "data-disqus-identifier": p.slug }) : null
            ),
            el("h3", { text: p.title }),
            el("p", { class: "summary", text: p.summary }),
            el("ul", { class: "tags" }, (p.tags || []).map((t) => el("li", { text: t })))
          )
        )
      )
    );
    loadCommentCounts();
  }

  // Disqus fills each .disqus-comment-count with "N Comments" for that post's thread.
  function loadCommentCounts() {
    if (!disqusName) return;
    if (window.DISQUSWIDGETS) return window.DISQUSWIDGETS.getCount({ reset: true });
    if (document.getElementById("dsq-count-scr")) return; // still loading; it scans the page when ready
    const s = el("script", { id: "dsq-count-scr", src: `https://${disqusName}.disqus.com/count.js` });
    s.async = true;
    document.body.append(s);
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
    const paper = paperOf(p);
    const paperLink = $("[data-post-pdf]");
    paperLink.hidden = !paper;
    if (paper) {
      paperLink.href = paper;
      // Browsers open PDFs in a tab; Word files download.
      const word = /\.docx$/i.test(paper);
      paperLink.textContent = word ? "Download the paper (Word)" : "Read the full paper (PDF)";
      paperLink.toggleAttribute("download", word);
    }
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
      // A paper posted without its own text shows its summary instead.
      if (!text.trim()) body.replaceChildren(el("p", { text: p.summary || "" }));
      else {
        body.replaceChildren(renderMarkdown(text));
        const minutes = Math.max(1, Math.round(text.split(/\s+/).length / 220));
        meta.append(el("span", { text: `${minutes} min read` }));
      }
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
    // "#!post-..." is the form Disqus links back to.
    const m = location.hash.match(/^#!?post-([a-z0-9-]+)$/);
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

  // Two comment systems, each shown only once it's configured in content.js:
  // Disqus (guest or social sign-in) and giscus (GitHub Discussions).
  function loadComments(p) {
    const box = $("[data-comments]");
    box.replaceChildren();
    const c = S.comments || {};
    const dq = (S.disqus || {}).shortname;
    if (dq) loadDisqus(box, p, dq);
    if (!c.repoId || !c.categoryId) return;
    box.append(
      el("h4", { text: dq ? "Discuss on GitHub" : "Discussion" }),
      el("p", { class: "hint", text: "React or leave a comment with your GitHub account." })
    );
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

  function loadDisqus(box, p, shortname) {
    box.append(
      el("h4", { text: "Comments" }),
      el("p", { class: "hint", text: "Comment as a guest or sign in with Disqus, Google, Facebook or X." }),
      el("div", { id: "disqus_thread", class: "disqus" })
    );
    // Each post is its own Disqus thread, keyed by slug.
    const config = function () {
      this.page.identifier = p.slug;
      // Disqus drops a plain "#..." from URLs but keeps "#!...", so each post gets its own address.
      this.page.url = `${location.origin}${location.pathname}#!post-${p.slug}`;
      this.page.title = p.title;
    };
    // embed.js loads once; switching posts afterwards resets it to the new thread.
    if (window.DISQUS) window.DISQUS.reset({ reload: true, config });
    else {
      window.disqus_config = config;
      if (!document.querySelector("script[data-disqus]")) {
        const s = el("script", { src: `https://${shortname}.disqus.com/embed.js`, "data-disqus": "", "data-timestamp": String(Date.now()) });
        s.async = true;
        document.body.append(s);
      }
    }
  }

  /* ---------- Reviews (approved by hand in content.js) ---------- */
  {
    const R = S.reviews || {};
    const approved = (R.approved || []).filter((r) => r && r.name && r.message);
    const list = $("[data-reviews]");
    const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
    const clampRating = (n) => Math.min(5, Math.max(1, Math.round(Number(n) || 0)));

    if (approved.length) {
      approved.forEach((r) => {
        const rating = r.rating ? clampRating(r.rating) : 0;
        const who = [r.name, r.role, r.date].filter(Boolean).join(" · ");
        list.append(el("li", { class: "review" },
          rating ? el("p", { class: "rating", "aria-label": `${rating} out of 5 stars`, text: stars(rating) }) : null,
          el("blockquote", { text: `“${r.message}”` }),
          el("p", { class: "who", text: `— ${who}` })
        ));
      });
      const rated = approved.filter((r) => r.rating);
      if (rated.length) {
        const avg = rated.reduce((s, r) => s + clampRating(r.rating), 0) / rated.length;
        $("[data-avg]").replaceChildren(
          el("strong", { text: avg.toFixed(1) }),
          ` / 5 from ${rated.length} review${rated.length === 1 ? "" : "s"}`
        );
      }
    } else {
      list.append(el("li", { class: "review-empty", text: "No reviews yet. Be the first!" }));
    }

    const form = $("[data-review-form]");
    const err = $("[data-form-error]");
    const ok = $("[data-form-ok]");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      err.textContent = "";
      ok.hidden = true;
      const data = new FormData(form);
      if (!String(data.get("name") || "").trim()) return (err.textContent = "Please add your name.");
      if (!data.get("rating")) return (err.textContent = "Please pick a star rating.");
      if (!String(data.get("message") || "").trim()) return (err.textContent = "Please write a short review.");
      if (!R.formEndpoint) return (err.textContent = "Reviews aren't open yet. Please check back soon.");

      data.append("_subject", `New portfolio review from ${data.get("name")}`);
      const btn = form.querySelector("[type=submit]");
      btn.disabled = true;
      btn.textContent = "Sending…";
      try {
        const res = await fetch(R.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(res.status);
        form.reset();
        ok.textContent = "Thanks! Your review was sent and will appear here once it's approved.";
        ok.hidden = false;
      } catch {
        err.textContent = "Sorry, that didn't send. Please try again in a moment.";
      } finally {
        btn.disabled = false;
        btn.textContent = "Post review";
      }
    });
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