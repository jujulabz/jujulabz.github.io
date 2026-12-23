// A small, safe Markdown renderer for blog posts.
// It builds real DOM nodes and only ever sets text with textContent, so
// nothing in a post can run as code. Supports: headings, paragraphs, bold,
// italic, inline code, code blocks, links, images, lists, quotes and rules.
window.renderMarkdown = (() => {
  // Links and images may only point to web pages, email, or files on this site.
  const safeUrl = (url) => (/^(https?:|mailto:)/i.test(url) || !/^[a-z][\w+.-]*:/i.test(url) ? url : "#");

  const node = (tag, text) => {
    const n = document.createElement(tag);
    if (text != null) n.textContent = text;
    return n;
  };

  // Inline: `code`, **bold**, *italic*, [link](url), ![image](url)
  const INLINE = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(!?\[[^\]]*\]\([^)\s]+\))/g;
  function inline(text) {
    const frag = document.createDocumentFragment();
    let last = 0;
    for (const m of text.matchAll(INLINE)) {
      frag.append(text.slice(last, m.index));
      const t = m[0];
      if (m[1]) frag.append(node("code", t.slice(1, -1)));
      else if (m[2]) frag.append(wrap("strong", t.slice(2, -2)));
      else if (m[3]) frag.append(wrap("em", t.slice(1, -1)));
      else {
        const [, bang, label, url] = t.match(/^(!?)\[([^\]]*)\]\(([^)\s]+)\)$/);
        if (bang) {
          const img = node("img");
          img.src = safeUrl(url);
          img.alt = label;
          img.loading = "lazy";
          frag.append(img);
        } else {
          const a = node("a");
          a.href = safeUrl(url);
          a.append(inline(label));
          if (/^https?:/i.test(url)) { a.target = "_blank"; a.rel = "noopener"; }
          frag.append(a);
        }
      }
      last = m.index + t.length;
    }
    frag.append(text.slice(last));
    return frag;
  }
  function wrap(tag, text) {
    const n = node(tag);
    n.append(inline(text));
    return n;
  }

  const isBlockStart = (line) => /^(#{1,4}\s|```|>\s?|\s*([-*]|\d+\.)\s|---\s*$)/.test(line);

  return function render(md) {
    const out = document.createDocumentFragment();
    const lines = String(md || "").replace(/\r\n?/g, "\n").split("\n");
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      let m;
      if (!line.trim()) { i++; continue; }

      if (line.startsWith("```")) {
        const code = [];
        i++;
        while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
        i++; // skip the closing ```
        const pre = node("pre");
        pre.append(node("code", code.join("\n")));
        out.append(pre);
      } else if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
        // A post's title is an h3, so # in a post becomes h3, ## becomes h4, and so on.
        out.append(wrap(`h${Math.min(6, m[1].length + 2)}`, m[2]));
        i++;
      } else if (/^---\s*$/.test(line)) {
        out.append(node("hr"));
        i++;
      } else if (/^>\s?/.test(line)) {
        const quote = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ""));
        const bq = node("blockquote");
        bq.append(wrap("p", quote.join(" ")));
        out.append(bq);
      } else if ((m = line.match(/^\s*([-*]|\d+\.)\s/))) {
        const ordered = /\d/.test(m[1]);
        const list = node(ordered ? "ol" : "ul");
        while (i < lines.length && /^\s*([-*]|\d+\.)\s/.test(lines[i])) {
          list.append(wrap("li", lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, "")));
        }
        out.append(list);
      } else {
        const para = [];
        while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) para.push(lines[i++].trim());
        out.append(wrap("p", para.join(" ")));
      }
    }
    return out;
  };
})();
