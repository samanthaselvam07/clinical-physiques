// Renders Journal posts from content/posts/*.md into blog/<slug>.html and lists
// them on blog.html (between <!-- posts:start --> and <!-- posts:end -->).
//
// Only posts with "status: published" are built. Run with DRAFTS=1 (npm run
// build:drafts) to also build drafts and the starter templates in
// content/posts/_templates/, marked "Draft" and hidden from search engines.
//
// Three layouts, picked with "type:" in each post's front matter:
//   article     long-form education piece
//   case-study  one client's story, pulling photo, stats and testimonial from content/results.json
//   guide       step-by-step practical guide
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { marked } from "marked";

const root = process.cwd();
const includeDrafts = process.env.DRAFTS === "1";
const SITE = "https://clinicalphysiques.com";
const APPLY = "https://app.completecoach.fit/forms/respond/cmvr4w0t1000408l3wa9e3xii";

const AUTHORS = {
  Sammi: {
    role: "Performance Nutritionist & Coach",
    photo: "assets/sammi.webp",
    bio: "Sammi is a Performance Nutritionist and PT and a former elite dancer. She coaches high-performing women to fuel, train and build habits that fit a demanding life.",
  },
  Din: {
    role: "Professional Bodybuilder & Physique Coach",
    photo: "assets/din.webp",
    bio: "Din is a Professional Bodybuilder and Physique Coach with a biomedicine degree and six years in cancer treatment. He coached himself to his first win while working full time.",
  },
};

const TYPES = {
  article: { label: "Article" },
  "case-study": { label: "Client case study" },
  guide: { label: "Guide" },
};

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* ---------- Front matter (a small YAML subset: "key: value" and "- item" lists) ---------- */
function parsePost(source, file) {
  const match = source.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) throw new Error(`${file}: missing front matter between --- lines`);
  const data = {};
  let listKey = null;
  for (const line of match[1].split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && listKey) {
      data[listKey].push(unquote(item[1]));
      continue;
    }
    const pair = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!pair) throw new Error(`${file}: cannot read front matter line "${line}"`);
    const [, key, value] = pair;
    if (value === "") {
      data[key] = [];
      listKey = key;
    } else {
      data[key] = unquote(value);
      listKey = null;
    }
  }
  return { data, body: match[2] };
}

const unquote = (value) => value.trim().replace(/^(["'])(.*)\1$/, "$2");

/* ---------- Markdown with custom blocks ----------
   :::takeaways Key takeaways      bulleted summary box
   :::tip Coach's tip              highlighted advice
   :::mistake Common mistake       warning box
   :::checklist Before you start   tick list ("- item")
   :::steps                        each "### heading" inside becomes a numbered step
   :::pullquote                    large quote in the text column
   :::                             closes a block                                    */
const BLOCKS = {
  takeaways: { tag: "aside", cls: "post-box post-takeaways", title: "Key takeaways" },
  tip: { tag: "aside", cls: "post-box post-tip", title: "Coach's tip" },
  mistake: { tag: "aside", cls: "post-box post-mistake", title: "Common mistake" },
  checklist: { tag: "aside", cls: "post-box post-checklist", title: "Checklist" },
  steps: { tag: "div", cls: "post-steps" },
  pullquote: { tag: "blockquote", cls: "post-pullquote" },
};

function renderBody(markdown, file) {
  const out = [];
  let buffer = [];
  let open = null;
  const flush = () => {
    if (buffer.length) out.push(marked.parse(buffer.join("\n")));
    buffer = [];
  };
  for (const line of markdown.split("\n")) {
    const start = line.match(/^:::(\w+)\s*(.*)$/);
    if (start && !open) {
      const block = BLOCKS[start[1]];
      if (!block) throw new Error(`${file}: unknown block ":::${start[1]}"`);
      flush();
      open = { ...block, name: start[1], title: start[2].trim() || block.title };
      continue;
    }
    if (line.trim() === ":::" && open) {
      const inner = marked.parse(buffer.join("\n"));
      buffer = [];
      const heading = open.title && open.tag === "aside" ? `<p class="post-box-title">${esc(open.title)}</p>` : "";
      out.push(`<${open.tag} class="${open.cls}">${heading}${inner}</${open.tag}>`);
      open = null;
      continue;
    }
    buffer.push(line);
  }
  if (open) throw new Error(`${file}: ":::${open.name}" block is never closed with ":::"`);
  flush();
  return out.join("\n");
}

const wordCount = (text) => text.replace(/:::\w*.*$/gm, "").split(/\s+/).filter(Boolean).length;

function formatDate(iso) {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
}

/* ---------- Shared header and footer, borrowed from about.html ---------- */
const aboutHtml = readFileSync(join(root, "about.html"), "utf8");
const grab = (tag) => {
  const found = aboutHtml.match(new RegExp(`(    <${tag} class="site-${tag}">[\\s\\S]*?</${tag}>)`));
  if (!found) throw new Error(`about.html: cannot find the site ${tag}`);
  return found[1].replace(/\s*aria-current="page"/g, "");
};

// Posts live one folder down, so relative links need "../" in front
const nest = (html, prefix) =>
  prefix ? html.replace(/(href|src|srcset)="(?!https?:|mailto:|#|\/|data:)([^"]+)"/g, `$1="${prefix}$2"`) : html;

function page({ title, description, canonical, prefix, body, noindex, jsonLd, ogType = "website", ogImage }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
${noindex ? '    <meta name="robots" content="noindex, nofollow">\n' : ""}    <link rel="canonical" href="${canonical}">
    <meta name="theme-color" content="#f6f2eb">
    <meta property="og:type" content="${ogType}">
    <meta property="og:site_name" content="Clinical Physiques">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:image" content="${ogImage || `${SITE}/assets/og-image.jpg`}">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" type="image/png" sizes="32x32" href="${prefix}assets/favicon-32.png">
    <link rel="apple-touch-icon" href="${prefix}assets/apple-touch-icon.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,300..500;1,6..72,300..500&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="${prefix}styles.css">
${jsonLd ? `    <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>\n` : ""}    <script>document.documentElement.classList.add("js");</script>
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>

${nest(grab("header"), prefix)}

    <main id="main">
${body}
    </main>

${nest(grab("footer"), prefix)}

    <script src="${prefix}scripts.js" defer></script>
  </body>
</html>
`;
}

/* ---------- Layout pieces ---------- */
const { results } = JSON.parse(readFileSync(join(root, "content/results.json"), "utf8"));

function caseStudyResult(post) {
  const result = results.find((r) => r.image === post.data.result);
  if (!result) throw new Error(`${post.file}: "result: ${post.data.result}" does not match an image in content/results.json`);
  return result;
}

function postHero(post) {
  const { data } = post;
  const author = AUTHORS[data.author];
  const meta = [
    author ? `By ${esc(data.author)}` : "",
    data.date ? `<time datetime="${esc(data.date)}">${esc(formatDate(data.date))}</time>` : "",
    `${post.readTime} min read`,
  ].filter(Boolean).join('<span aria-hidden="true">&middot;</span>');

  let media = "";
  if (data.type === "case-study") {
    const result = caseStudyResult(post);
    const stats = Array.isArray(data.stats) && data.stats.length ? data.stats : result.stats;
    media = `
          <div class="post-case-hero">
            <figure class="post-case-photo">
              <img src="../assets/results/${esc(result.image)}.webp" alt="${esc(`${result.name || "Client"} before and after: ${result.stats.join("; ")}`)}" width="1080" height="1440">
            </figure>
            <dl class="post-case-stats">
              <div><dt>Client</dt><dd>${esc(result.name || data.client || "Clinical Physiques client")}</dd></div>
${stats.map((s, i) => `              <div><dt>${i === 0 ? "Phase" : "Result"}</dt><dd>${esc(s)}</dd></div>`).join("\n")}
${data.coach ? `              <div><dt>Coached by</dt><dd>${esc(data.coach)}</dd></div>` : ""}
            </dl>
          </div>`;
  } else if (data.image) {
    media = `
          <figure class="post-hero-image">
            <img src="../${esc(data.image)}" alt="${esc(data.imageAlt || "")}">
          </figure>`;
  }

  return `      <article class="post post-${esc(data.type)}">
        <header class="post-hero">
          <div class="container">
            <p class="post-kicker"><a href="../blog.html">Journal</a><span aria-hidden="true">/</span>${esc(data.topic || TYPES[data.type].label)}</p>
            <h1>${esc(data.title)}</h1>
            ${data.description ? `<p class="post-dek">${esc(data.description)}</p>` : ""}
            <p class="post-meta">${meta}</p>${media}
          </div>
        </header>`;
}

function testimonial(post) {
  if (post.data.type !== "case-study") return "";
  const result = caseStudyResult(post);
  if (!result.quote?.trim()) return "";
  const paragraphs = result.quote.trim().split(/\n\s*\n/).map((p) => `<p>${esc(p.trim())}</p>`).join("");
  return `
            <figure class="post-testimonial">
              <p class="post-box-title">In ${esc(result.pronoun === "his" ? "his" : "her")} words</p>
              <blockquote>${paragraphs}</blockquote>
              <figcaption>${esc(result.name)}</figcaption>
            </figure>`;
}

function authorCard(post) {
  const author = AUTHORS[post.data.author];
  if (!author) return "";
  return `
            <aside class="post-author" aria-label="About the author">
              <img src="../${author.photo}" alt="" width="96" height="96" loading="lazy">
              <div>
                <p class="post-author-role">${esc(author.role)}</p>
                <p class="post-author-name">Written by ${esc(post.data.author)}</p>
                <p>${esc(author.bio)}</p>
                <a class="arrow-link" href="../about.html">Meet the coaches</a>
              </div>
            </aside>`;
}

function renderPost(post) {
  const { data } = post;
  const canonical = `${SITE}/blog/${post.slug}.html`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: data.title,
    description: data.description,
    datePublished: data.date,
    author: { "@type": "Person", name: data.author },
    publisher: { "@type": "Organization", name: "Clinical Physiques", url: SITE },
    mainEntityOfPage: canonical,
  };
  const draftBanner = post.draft
    ? `      <p class="post-draft-banner" role="note">Draft preview${post.template ? " of a starter template" : ""}. This page is not published and is hidden from search engines.</p>\n`
    : "";
  const body = `${draftBanner}${postHero(post)}
        <div class="post-body">
          <div class="container">
            <div class="post-prose">
${renderBody(post.body, post.file)}
            </div>${testimonial(post)}${authorCard(post)}
          </div>
        </div>
      </article>

      <section class="section section-dark" aria-labelledby="post-cta-title">
        <div class="container">
          <div class="cta-band reveal">
            <div>
              <p class="eyebrow">Work with us</p>
              <h2 id="post-cta-title">Want a plan built around your body and your life?</h2>
              <p>Apply for online or hybrid mentorship and we will help you choose the right fit.</p>
            </div>
            <div class="button-row">
              <a class="button" href="${APPLY}" target="_blank" rel="noopener">Apply for Coaching<span class="visually-hidden"> (opens in a new tab)</span></a>
              <a class="button button-ghost" href="../blog.html">More from the Journal</a>
            </div>
          </div>
        </div>
      </section>`;

  return page({
    title: `${data.title} | Clinical Physiques`,
    description: data.description || "",
    canonical,
    prefix: "../",
    body,
    noindex: post.draft,
    jsonLd,
    ogType: "article",
  });
}

/* ---------- Load posts ---------- */
function load(dir, { template = false } = {}) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_") && f !== "README.md")
    .map((f) => {
      const file = join(dir, f).replace(`${root}/`, "");
      const { data, body } = parsePost(readFileSync(join(dir, f), "utf8"), file);
      for (const key of ["title", "type", "author", "status"]) {
        if (!data[key]) throw new Error(`${file}: front matter needs "${key}"`);
      }
      if (!TYPES[data.type]) throw new Error(`${file}: type must be one of ${Object.keys(TYPES).join(", ")}`);
      if (!AUTHORS[data.author]) throw new Error(`${file}: author must be one of ${Object.keys(AUTHORS).join(", ")}`);
      const slug = (template ? "template-" : "") + (data.slug || f.replace(/\.md$/, ""));
      const draft = template || data.status !== "published";
      return { file, data, body, slug, draft, template, readTime: Math.max(1, Math.round(wordCount(body) / 220)) };
    });
}

const postsDir = join(root, "content/posts");
const all = [...load(postsDir), ...load(join(postsDir, "_templates"), { template: true })];
const posts = all
  .filter((p) => includeDrafts || !p.draft)
  .sort((a, b) => String(b.data.date || "").localeCompare(String(a.data.date || "")));

const outDir = join(root, "blog");
rmSync(outDir, { recursive: true, force: true });
if (posts.length) mkdirSync(outDir, { recursive: true });
for (const post of posts) writeFileSync(join(outDir, `${post.slug}.html`), renderPost(post));

/* ---------- Journal index ---------- */
function listItem(post) {
  const { data } = post;
  return `            <li class="reveal">
              <a class="post-card" href="blog/${post.slug}.html">
                <span class="post-card-type">${esc(TYPES[data.type].label)}${post.draft ? ' <span class="pill">Draft</span>' : ""}</span>
                <span class="post-card-title">${esc(data.title)}</span>
                ${data.description ? `<span class="post-card-dek">${esc(data.description)}</span>` : ""}
                <span class="post-card-meta">${esc(data.author)}${data.date ? ` &middot; ${esc(formatDate(data.date))}` : ""} &middot; ${post.readTime} min read</span>
              </a>
            </li>
`;
}

const blogPath = join(root, "blog.html");
const blogHtml = readFileSync(blogPath, "utf8");
const pattern = /(<!-- posts:start -->\n)[\s\S]*?(<!-- posts:end -->)/;
if (!pattern.test(blogHtml)) throw new Error("blog.html is missing the <!-- posts:start --> / <!-- posts:end --> markers");
const empty = `            <li class="post-list-empty">New articles are on the way.</li>\n`;
writeFileSync(blogPath, blogHtml.replace(pattern, `$1${posts.length ? posts.map(listItem).join("") : empty}$2`));

const published = all.filter((p) => !p.draft).length;
console.log(`Rendered ${posts.length} posts (${published} published${includeDrafts ? `, ${posts.length - published} drafts/templates` : ""}).`);
