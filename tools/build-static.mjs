import { cpSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const publicDir = join(root, "public");

rmSync(publicDir, { recursive: true, force: true });
mkdirSync(publicDir, { recursive: true });

// resources.html is only included once content/resources.json has a resource to show
// (tools/render-resources.mjs fills it in). blog.html and blog/ are only included once tools/render-posts.mjs has built at least one post.
for (const file of [
  "index.html",
  "about.html",
  "privacy.html",
  "results.html",
  "styles.css",
  "scripts.js",
  "robots.txt",
  "sitemap.xml",
]) {
  copyFileSync(join(root, file), join(publicDir, file));
}

cpSync(join(root, "assets"), join(publicDir, "assets"), { recursive: true });

const { resources = [] } = JSON.parse(readFileSync(join(root, "content/resources.json"), "utf8"));
const showResources = resources.some((r) => r.status === "published" || process.env.DRAFTS === "1");
if (showResources) {
  copyFileSync(join(root, "resources.html"), join(publicDir, "resources.html"));
}

// Only published resource PDFs go to the live site, even if a draft's PDF is sitting in assets/resources.
const resourceDir = join(publicDir, "assets", "resources");
if (existsSync(resourceDir)) {
  const allowed = new Set(
    resources.filter((r) => r.status === "published" || process.env.DRAFTS === "1").map((r) => `${r.slug}.pdf`),
  );
  for (const file of readdirSync(resourceDir)) {
    if (!allowed.has(file)) rmSync(join(resourceDir, file));
  }
}

if (existsSync(join(root, "blog"))) {
  copyFileSync(join(root, "blog.html"), join(publicDir, "blog.html"));
  cpSync(join(root, "blog"), join(publicDir, "blog"), { recursive: true });
}
